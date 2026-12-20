export const aiAnimeQuery = 'AI generated anime|AI anime animation|anime feito com IA|anime generado por IA';

function normalize(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

export function isAiAnime(snippet) {
  const title = normalize(snippet.title || '');
  const text = normalize(`${snippet.title || ''} ${snippet.description || ''}`);
  const anime = /\banimes?\b/;
  const ai = /\b(ai|ia|aigenerated|aianime|animeai|animeia|iaanime|midjourney|stable diffusion)\b/;
  const tutorial = /\b(tutorial|how to|como fazer|como criar|como gerar|making of)\b/;
  return anime.test(title) && ai.test(text) && !tutorial.test(title);
}
