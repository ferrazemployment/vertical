import { topicIds, topicLabel } from '../src/data/topics.js';
import { adultQueries, matchesAdultSearch } from '../src/data/adultSearch.js';
import { aiAnimeQuery, isAiAnime } from '../src/data/aiAnime.js';

const topics = [...topicIds, 'adulto18', 'em-alta', 'busca'];
const orders = ['relevance', 'date', 'viewCount'];
const cache = new Map();
let backoffUntil = 0;
let backoffFailure = null;

function respond(response, status, body) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(body));
}

async function youtubeError(response) {
  const data = await response.json().catch(() => ({}));
  const reasons = (data.error?.errors || []).map(error => error.reason);
  if (reasons.some(reason => ['quotaExceeded', 'dailyLimitExceeded'].includes(reason))) {
    return { status: 429, error: 'A cota da API do YouTube foi atingida. Tente novamente após a renovação da cota.' };
  }
  if (response.status === 429 || reasons.some(reason => ['rateLimitExceeded', 'userRateLimitExceeded'].includes(reason))) {
    return { status: 429, error: 'O YouTube recebeu muitas consultas. Tente novamente mais tarde.' };
  }
  return { status: 503, error: 'O YouTube não está disponível para esta consulta.' };
}

function shortDuration(duration) {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(duration || '');
  if (!match) return false;
  const seconds = Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
  return seconds > 0 && seconds <= 180;
}

export default async function videos(request, response, apiKey = process.env.YOUTUBE_API_KEY) {
  if (request.method !== 'GET') return respond(response, 405, { error: 'Método não permitido.' });
  const params = new URL(request.url, 'http://localhost').searchParams;
  const topic = params.get('topic');
  const order = params.get('order') || 'relevance';
  const page = params.get('page') || '';
  const variant = params.get('variant') || '0';
  const search = (params.get('q') || '').trim();
  if (!topics.includes(topic) || !orders.includes(order) ||
      (topic === 'busca' && (search.length < 2 || search.length > 100 || /[\u0000-\u001f]/.test(search))) ||
      (topic === 'adulto18' && (!/^\d+$/.test(variant) || Number(variant) >= adultQueries.length)) ||
      (page && !/^[A-Za-z0-9_=-]{1,512}$/.test(page))) {
    return respond(response, 400, { error: 'Consulta inválida.' });
  }
  if (!apiKey) {
    return respond(response, 503, { error: 'A busca ao vivo do YouTube ainda não foi configurada.' });
  }
  const cacheKey = JSON.stringify([topic, order, page, topic === 'adulto18' ? variant : '', topic === 'busca' ? search : '']);
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.time < 600000) return respond(response, 200, cached.body);
  if (topic !== 'em-alta' && Date.now() < backoffUntil && backoffFailure) {
    if (cached) return respond(response, 200, cached.body);
    return respond(response, backoffFailure.status, { error: backoffFailure.error });
  }

  try {
    if (topic === 'em-alta') {
      const chart = new URL('https://www.googleapis.com/youtube/v3/videos');
      chart.search = new URLSearchParams({
        key: apiKey, part: 'snippet,contentDetails,status', chart: 'mostPopular',
        regionCode: 'BR', maxResults: '50', ...(page ? { pageToken: page } : {}),
      }).toString();
      const result = await fetch(chart, { signal: AbortSignal.timeout(8000) });
      if (!result.ok) {
        const failure = await youtubeError(result);
        return respond(response, failure.status, { error: failure.error });
      }
      const data = await result.json();
      const body = {
        videos: (data.items || []).filter(item => item.status?.embeddable && shortDuration(item.contentDetails?.duration))
          .map(item => ({
            platform: 'youtube', id: item.id, title: item.snippet.title,
            description: item.snippet.description || '', topic: 'em-alta',
          })),
        nextPage: data.nextPageToken || '',
      };
      if (cache.size >= 100) cache.delete(cache.keys().next().value);
      cache.set(cacheKey, { time: Date.now(), body });
      return respond(response, 200, body);
    }
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.search = new URLSearchParams({
      key: apiKey,
      part: 'snippet',
      type: 'video',
      q: topic === 'adulto18' ? adultQueries[Number(variant)].terms.join('|')
        : topic === 'busca' ? search
        : topic === 'animes-ia' ? aiAnimeQuery
        : `${topicLabel(topic)} shorts -sexy -sensual -sedutora -twerking`,
      videoDuration: 'short',
      videoEmbeddable: 'true',
      safeSearch: topic === 'adulto18' || topic === 'busca' ? 'moderate' : 'strict',
      ...(topic === 'adulto18' ? { relevanceLanguage: adultQueries[Number(variant)].language }
        : topic === 'animes-ia' ? {} : { relevanceLanguage: 'pt', regionCode: 'BR' }),
      maxResults: '50',
      order,
      ...(page ? { pageToken: page } : {}),
    }).toString();
    const result = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!result.ok) {
      const failure = await youtubeError(result);
      if (failure.status === 429) {
        backoffFailure = failure;
        backoffUntil = Date.now() + 60000;
      }
      if (cached) return respond(response, 200, cached.body);
      return respond(response, failure.status, { error: failure.error });
    }
    const data = await result.json();
    let items = (data.items || []).filter(item => item.id?.videoId);
    if (topic === 'animes-ia') items = items.filter(item => isAiAnime(item.snippet));
    if (topic === 'adulto18' && items.length) {
      const detailsUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
      detailsUrl.search = new URLSearchParams({
        key: apiKey, part: 'snippet', id: items.map(item => item.id.videoId).join(','),
      }).toString();
      const details = await fetch(detailsUrl, { signal: AbortSignal.timeout(8000) });
      if (!details.ok) return respond(response, 503, { error: 'Não foi possível conferir os vídeos agora.' });
      const metadata = await details.json();
      const matching = new Set((metadata.items || [])
        .filter(item => item.snippet && matchesAdultSearch(item.snippet)).map(item => item.id));
      items = items.filter(item => matching.has(item.id.videoId));
    }
    const body = {
      videos: items.map(item => ({
        platform: 'youtube',
        id: item.id.videoId,
        title: item.snippet.title,
        description: item.snippet.description || '',
        topic,
      })),
      nextPage: data.nextPageToken || '',
    };
    if (cache.size >= 100) cache.delete(cache.keys().next().value);
    cache.set(cacheKey, { time: Date.now(), body });
    return respond(response, 200, body);
  } catch {
    return respond(response, 503, { error: 'Não foi possível consultar o YouTube agora.' });
  }
}
