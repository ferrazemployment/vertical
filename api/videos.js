const topics = ['humor', 'receitas', 'tecnologia', 'natureza'];
const orders = ['relevance', 'date', 'viewCount'];
const cache = new Map();

function respond(response, status, body) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(body));
}

export default async function videos(request, response, apiKey = process.env.YOUTUBE_API_KEY) {
  if (request.method !== 'GET') return respond(response, 405, { error: 'Método não permitido.' });
  const params = new URL(request.url, 'http://localhost').searchParams;
  const topic = params.get('topic');
  const order = params.get('order') || 'relevance';
  const page = params.get('page') || '';
  if (!topics.includes(topic) || !orders.includes(order) ||
      (page && !/^[A-Za-z0-9_=-]{1,512}$/.test(page))) {
    return respond(response, 400, { error: 'Consulta inválida.' });
  }
  if (!apiKey) {
    return respond(response, 503, { error: 'A busca ao vivo do YouTube ainda não foi configurada.' });
  }
  const cacheKey = JSON.stringify([topic, order, page]);
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.time < 600000) return respond(response, 200, cached.body);

  try {
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.search = new URLSearchParams({
      key: apiKey,
      part: 'snippet',
      type: 'video',
      q: `${topic} shorts`,
      videoDuration: 'short',
      videoEmbeddable: 'true',
      relevanceLanguage: 'pt',
      regionCode: 'BR',
      maxResults: '50',
      order,
      ...(page ? { pageToken: page } : {}),
    }).toString();
    const result = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!result.ok) return respond(response, 503, { error: 'O YouTube não está disponível para esta consulta.' });
    const data = await result.json();
    const body = {
      videos: (data.items || []).filter(item => item.id?.videoId).map(item => ({
        platform: 'youtube',
        id: item.id.videoId,
        title: item.snippet.title,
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
