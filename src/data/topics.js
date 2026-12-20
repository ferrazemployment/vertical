export const topics = [
  ['humor', 'Humor'], ['receitas', 'Receitas'], ['tecnologia', 'Tecnologia'],
  ['natureza', 'Natureza'], ['musica', 'Música'], ['esportes', 'Esportes'],
  ['jogos', 'Jogos'], ['noticias', 'Notícias'], ['educacao', 'Educação'],
  ['ciencia', 'Ciência'], ['saude', 'Saúde'], ['viagens', 'Viagens'],
  ['animais', 'Animais'], ['moda', 'Moda'], ['beleza', 'Beleza'],
  ['arte', 'Arte'], ['cinema', 'Cinema'], ['historia', 'História'],
  ['curiosidades', 'Curiosidades'], ['financas', 'Finanças'],
  ['animes-ia', 'Animes feitos por IA'],
].map(([id, label]) => ({ id, label }));

export const topicIds = topics.map(topic => topic.id);
export const topicLabel = id => id === 'em-alta' ? 'Em alta' : topics.find(topic => topic.id === id)?.label || id;
