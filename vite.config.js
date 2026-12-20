import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import videos from './api/videos.js';

export default defineConfig(({ mode }) => {
  const projectRoot = fileURLToPath(new URL('.', import.meta.url));
  // Uma variável vazia herdada do terminal não deve sobrescrever o arquivo local.
  if (process.env.YOUTUBE_API_KEY === '') delete process.env.YOUTUBE_API_KEY;
  const { YOUTUBE_API_KEY } = loadEnv(mode, projectRoot, 'YOUTUBE_API_KEY');
  return {
    root: projectRoot,
    plugins: [{
      name: 'videos-locais',
      configureServer(server) {
        server.config.logger.info(YOUTUBE_API_KEY
          ? '[VERTICAL] Configuração do YouTube disponível.'
          : '[VERTICAL] Configuração do YouTube ausente.');
        server.middlewares.use((request, response, next) => {
          if (request.url?.split('?')[0] === '/api/videos') {
            videos(request, response, YOUTUBE_API_KEY);
          } else {
            next();
          }
        });
      },
    }],
  };
});
