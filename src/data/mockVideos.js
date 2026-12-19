export const topics = ['humor', 'receitas', 'tecnologia'];

export const mockVideos = [
  { id: '95SZbbU90Ew', topic: 'humor', title: 'Gatos que fazem a gente rir' },
  { id: 'P4kv_uRQ2DI', topic: 'receitas', title: 'Receitas simples' },
  { id: 'gktaN741-4E', topic: 'receitas', title: 'Uma receita rápida para o jantar' },
  { id: 'fL0RUm831Ms', topic: 'receitas', title: 'Frango fácil de fazer' },
  { id: 'kRepyQNLVyY', topic: 'tecnologia', title: 'Dicas para comprar celular' },
];

export function shuffleVideos(videos) {
  const shuffled = [...videos];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
