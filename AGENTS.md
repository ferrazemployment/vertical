# AGENTS.md — VERTICAL

- **Projeto:** VERTICAL (agregador web responsivo de vídeos curtos verticais).
- **Atuação:** Todos os agentes (Claude, GPT, Gemini e Grok) têm autonomia para atuar em **qualquer área** do projeto (frontend, backend, UI, segurança e performance).

## 1. Regras Inegociáveis (Prioridade Máxima)

### Segurança Pessoal

- **NUNCA** execute comandos destrutivos, instalações globais, scripts de rede ou alterações fora da pasta do projeto sem aprovação explícita.
- **NUNCA** acesse, leia, exponha ou commite arquivos `.env`, chaves de API, tokens OAuth, dumps do Postgres ou URLs do Ngrok.
- Antes de rodar qualquer comando de terminal, informe exatamente o que ele faz e aguarde confirmação.

### Economia de Tokens

- **Respostas curtas:** quando não estiver editando código, responda em no máximo 3–5 linhas objetivas. Sem introduções longas ou recapitulações.
- **Escopo mínimo:** resolva apenas o que foi pedido. Não refatore código fora da tarefa.
- **Zero especulação:** não crie abstrações prematuras, testes desnecessários ou bibliotecas extras sem necessidade real. Leia apenas os arquivos relevantes.

### Performance

- **Iframes/embeds são pesados:** monte apenas o vídeo atual (e no máximo 1 vizinho) no DOM; desmonte (`unmount`) os demais ao rolar o feed.
- Use `loading="lazy"`, _facade/placeholder_ antes da interação e carregamento sob demanda dos scripts externos (Meta, TikTok, X).
- Evite re-renders desnecessários no feed e no filtro de temas.

### Responsividade (Mobile-First)

- O app é **React (Web)**, focado em vídeo vertical (`9:16`), sem React Native inicialmente.
- Deve funcionar perfeitamente em celulares, tablets e desktops via navegador.
- Use `100dvh` para altura do player vertical, `max-width` centralizado no desktop e controles acessíveis por toque e teclado.

## 2. Arquitetura do Projeto

- **Frontend:** React hospedado na **Vercel**.
- **Backend:** **NestJS** + **PostgreSQL local** (exposto via **Ngrok** quando ativo).
- **Modo Offline (CRÍTICO):** se a API/Ngrok estiver offline ou falhar, o site **não pode cair**. Detecte a indisponibilidade (timeout curto), desabilite login/salvamento remoto e entre em modo visitante com feed aleatório local/estático de todas as plataformas (sem preferências salvas).
- **Core do Produto:**
  - Feed vertical intercalando aleatoriamente embeds oficiais de **YouTube Shorts, Instagram Reels, Facebook Reels, TikTok e X**.
  - Seletor dinâmico de temas (1, vários ou nenhum — ex.: humor, memes, receitas, nutrição, religião), podendo adicionar/remover a qualquer momento.
  - Aba de **Favoritos** pessoal com filtro por tema.
- **Autenticação:** OAuth padrão (Google/Gmail, Meta, X). Sem senhas locais.

## 3. Fluxo de Git (Obrigatório)

- **Branch de trabalho:** desenvolva e faça commits **diretamente na branch `develop`** (sem criar feature branches extras, a menos que o usuário peça).
- **Promoção para produção (`main`):** a branch `main` é a que a Vercel usa para deploy. Quando uma entrega estiver pronta para ir ao ar, gere um Pull Request ou aplique `cherry-pick` dos commits específicos da `develop` para a `main` — **nunca** dê push direto na `main` nem force push (`--force`) sem permissão explícita.
- **Confirmação:** antes de executar comandos que enviem código ou alterem o remoto (`push`, `cherry-pick`, `merge`, `PR`), informe o que será feito e aguarde confirmação (mantendo a regra de segurança).
