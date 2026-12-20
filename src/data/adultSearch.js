export const adultQueries = [
  { language: 'pt', terms: ['dança sensual', 'dança sexy', 'funk sensual', 'safada dançando', 'dançasensual'] },
  { language: 'pt', terms: ['biquíni sexy', 'modelo de biquíni sensual', 'ensaio sensual praia'] },
  { language: 'en', terms: ['sexy dance', 'sensual dance', 'sensual bachata', 'sexy heels dance', 'twerking'] },
  { language: 'en', terms: ['sexy bikini', 'hot bikini', 'sexy beach model', 'sensual swimwear'] },
  { language: 'es', terms: ['baile sensual', 'baile sexy', 'reggaeton sensual', 'danza sexy'] },
  { language: 'es', terms: ['bikini sexy', 'modelo bikini sexy', 'sesión sensual playa'] },
  { language: 'fr', terms: ['danse sensuelle', 'danse sexy', 'bikini sexy'] },
];

function normalize(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

const compact = text => normalize(text).replace(/ /g, '');
const signals = adultQueries.flatMap(query => query.terms).map(compact);
const visualContext = /\b(danca|dancando|dancarina|funk|dance|dancing|twerking|baile|bailando|danza|danse|bikini|biquini|swimwear|beach|praia|playa|plage)\b/;
const sensualContext = /\b(sexy|sensual|sensuelle|sensuosa|sedutora|seductive|sensualite)\b/;

export function matchesAdultSearch(snippet) {
  const title = normalize(snippet.title || '');
  if (!title) return false;
  const titleCompact = compact(title);
  if (signals.some(signal => titleCompact.includes(signal))) return true;
  if (!visualContext.test(title) || !sensualContext.test(title)) return false;
  return (snippet.tags || []).map(compact)
    .some(tag => signals.some(signal => tag.includes(signal)));
}
