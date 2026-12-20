import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ExternalLink, Info, Maximize2, Minimize2, Pause, Play, Search, Volume2, VolumeX } from 'lucide-react';
import LegalPage from './LegalPage';
import AboutDialog from './AboutDialog';
import { adultQueries } from './data/adultSearch';
import './style.css';

const orders = ['relevance', 'date', 'viewCount'];

function makeSession(ids, search = '') {
  const cursors = ids.length === 1 && ids[0] === 'adulto18'
    ? shuffle(adultQueries.map((_, variant) => ({ topic: 'adulto18', variant, page: '', orderIndex: 0, done: false })))
    : ids.map(topic => ({ topic, page: '', orderIndex: 0, done: false }));
  return {
    controller: new AbortController(), busy: false, pendingAdvance: false, cursorOffset: 0,
    cursors, search,
  };
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function readableTitle(title) {
  const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };
  return title.replace(/&(amp|quot|apos|lt|gt|#\d+|#x[\da-f]+);/gi, (match, name) => {
    if (name[0] !== '#') return entities[name.toLowerCase()] || match;
    const value = name[1]?.toLowerCase() === 'x'
      ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : match;
  });
}

function App() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [adultMode, setAdultMode] = useState(false);
  const ageDialog = useRef(null);
  const [feed, setFeed] = useState({ videos: [], index: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [exhausted, setExhausted] = useState(false);
  const infoDialog = useRef(null);
  const aboutDialog = useRef(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const session = useRef(null);
  const seen = useRef(new Set());
  const soundEnabled = useRef(true);
  const frame = useRef(null);
  const surface = useRef(null);
  const touchY = useRef(null);
  const lastMove = useRef(0);
  const wheelDelta = useRef(0);
  const wheelTime = useRef(0);
  const video = feed.videos[feed.index];
  const source = useMemo(() => {
    if (!video) return '';
    if (video.platform === 'tiktok') {
      return `https://www.tiktok.com/player/v1/${video.id}?autoplay=1&muted=${Number(!soundEnabled.current)}&controls=0`;
    }
    return `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&mute=${Number(!soundEnabled.current)}&playsinline=1&enablejsapi=1&controls=0`;
  }, [video]);

  const loadMore = useCallback(async () => {
    const current = session.current;
    if (!current || current.busy) return;
    current.busy = true;
    setLoading(true);
    setError('');
    try {
      let fresh = [];
      for (let round = 0; round < 2 && !fresh.length; round++) {
        const cursors = current.cursors;
        const available = [];
        for (let i = 0; i < cursors.length && available.length < 1; i++) {
          const cursor = cursors[(current.cursorOffset + i) % cursors.length];
          if (!cursor.done) available.push(cursor);
        }
        current.cursorOffset = (current.cursorOffset + Math.max(1, available.length)) % (cursors.length || 1);
        if (!available.length) break;
        const results = await Promise.allSettled(available.map(async cursor => {
          const query = new URLSearchParams({
            topic: cursor.topic, order: orders[cursor.orderIndex], page: cursor.page,
            ...(cursor.topic === 'busca' ? { q: current.search } : {}),
            ...(cursor.variant !== undefined ? { variant: String(cursor.variant) } : {}),
          });
          const response = await fetch(`/api/videos?${query}`, { signal: current.controller.signal });
          if (!response.headers.get('content-type')?.includes('application/json')) {
            throw new Error(import.meta.env.DEV
              ? 'Reinicie o servidor local para carregar a busca de vídeos.'
              : 'A busca de vídeos não está disponível agora.');
          }
          const data = await response.json();
          if (!response.ok) {
            const failure = new Error(data.error || 'Não foi possível buscar vídeos.');
            failure.status = response.status;
            throw failure;
          }
          return { cursor, data };
        }));
        if (session.current !== current) return;
        const pages = results.filter(result => result.status === 'fulfilled').map(result => result.value);
        if (!pages.length) {
          const failure = results[0].reason;
          throw failure;
        }
        for (const { cursor, data } of pages) {
          cursor.page = data.nextPage || '';
          if (!cursor.page) {
            cursor.orderIndex++;
            cursor.done = cursor.topic === 'em-alta' || cursor.orderIndex >= orders.length;
          }
          for (const item of data.videos) {
            const key = `${item.platform}:${item.id}`;
            if (seen.current.has(key)) continue;
            seen.current.add(key);
            fresh.push({ ...item, title: readableTitle(item.title),
              description: readableTitle(item.description || '') });
          }
        }
      }
      const done = current.cursors.every(cursor => cursor.done);
      setExhausted(done);
      if (fresh.length) {
        const pending = current.pendingAdvance;
        current.pendingAdvance = false;
        setFeed(previous => {
          const drop = Math.max(0, previous.index - 30);
          const advance = pending && previous.videos.length > 0 &&
            previous.index === previous.videos.length - 1;
          return {
            videos: [...previous.videos.slice(drop), ...shuffle(fresh)],
            index: previous.index - drop + (advance ? 1 : 0),
          };
        });
      } else {
        current.pendingAdvance = false;
        if (!done) setError('Nenhum vídeo novo nesta busca. Tente buscar mais.');
      }
    } catch (cause) {
      if (cause.name !== 'AbortError' && session.current === current) {
        current.pendingAdvance = false;
        setError(cause.message || 'Não foi possível buscar vídeos.');
      }
    } finally {
      if (session.current === current) {
        current.busy = false;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const current = makeSession(adultMode ? ['adulto18'] : searchTerm ? ['busca'] : ['em-alta'], searchTerm);
    session.current = current;
    seen.current.clear();
    setFeed({ videos: [], index: 0 });
    setExhausted(false);
    setError('');
    setPaused(false);
    setMuted(!soundEnabled.current);
    loadMore();
    return () => { session.current?.controller.abort(); session.current = null; };
  }, [adultMode, searchTerm, loadMore]);

  useEffect(() => {
    if (feed.videos.length && feed.index >= feed.videos.length - 3 &&
        !loading && !error && !exhausted) loadMore();
  }, [feed, loading, error, exhausted, loadMore]);

  const move = useCallback(direction => {
    if (direction < 0) {
      if (feed.index > 0) setFeed(current => ({ ...current, index: current.index - 1 }));
    } else if (feed.index < feed.videos.length - 1) {
      setFeed(current => ({ ...current, index: current.index + 1 }));
    } else if (!exhausted && session.current) {
      session.current.pendingAdvance = true;
      loadMore();
    }
    setPaused(false);
    setMuted(!soundEnabled.current);
  }, [feed, exhausted, loadMore]);

  useEffect(() => {
    const element = surface.current;
    function onWheel(event) {
      if (event.target.closest('button, a, dialog')) return;
      event.preventDefault();
      const now = Date.now();
      if (now - wheelTime.current > 180) wheelDelta.current = 0;
      wheelTime.current = now;
      if (now - lastMove.current < 700) return;
      wheelDelta.current += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 500 : 1);
      if (Math.abs(wheelDelta.current) >= 45) {
        move(wheelDelta.current > 0 ? 1 : -1);
        wheelDelta.current = 0;
        lastMove.current = now;
      }
    }
    function onKey(event) {
      if (event.altKey || event.ctrlKey || event.metaKey || ageDialog.current?.open || infoDialog.current?.open || aboutDialog.current?.open ||
          event.target.closest('input, textarea, select')) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        move(event.key === 'ArrowDown' ? 1 : -1);
      }
    }
    element.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    return () => {
      element.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
  }, [move]);

  useEffect(() => {
    function syncFullscreen() { setFullscreen(Boolean(document.fullscreenElement)); }
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  function control(action) {
    const target = frame.current?.contentWindow;
    if (!target || !video) return;
    if (video.platform === 'tiktok') {
      const commands = { pause: 'pause', play: 'play', mute: 'mute', unmute: 'unMute' };
      target.postMessage({ type: commands[action], 'x-tiktok-player': true }, 'https://www.tiktok.com');
    } else {
      const commands = { pause: 'pauseVideo', play: 'playVideo', mute: 'mute', unmute: 'unMute' };
      target.postMessage(JSON.stringify({ event: 'command', func: commands[action], args: [] }),
        'https://www.youtube-nocookie.com');
    }
  }

  function submitSearch(event) {
    event.preventDefault();
    const next = searchDraft.trim();
    setAdultMode(false);
    setSearchTerm(next);
    setSearchOpen(false);
  }

  return (
    <main ref={surface} className="feed" aria-label="Feed de vídeos"
      onTouchStart={event => {
        if (searchOpen || ageDialog.current?.open || infoDialog.current?.open || aboutDialog.current?.open) return;
        if (!event.target.closest('button, a, .filters-panel')) touchY.current = event.touches[0].clientY;
      }}
      onTouchEnd={event => {
        if (touchY.current === null) return;
        const distance = touchY.current - event.changedTouches[0].clientY;
        touchY.current = null;
        if (Math.abs(distance) > 55) move(distance > 0 ? 1 : -1);
      }}
      onTouchCancel={() => { touchY.current = null; }}>
      <div className="stage" onClick={() => { if (!paused) control('play'); }}>
        {video && <iframe key={`${video.platform}-${video.id}`} ref={frame} src={source}
          title={video.title} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen tabIndex={-1} />}
        {!video && <div className="empty" role="status">
          <p>{loading ? 'Buscando vídeos públicos…' : error || 'Não há vídeos novos disponíveis agora.'}</p>
          {!loading && !exhausted && <button onClick={event => { event.stopPropagation(); loadMore(); }}>Tentar novamente</button>}
        </div>}
      </div>
      <header className="topbar">
        <div className="brand">VERTICAL</div>
        <button className="adult-shortcut" aria-label="Conteúdo +18" title="Conteúdo +18"
          aria-pressed={adultMode} onClick={() => {
            if (adultMode) setAdultMode(false);
            else ageDialog.current?.showModal();
          }}>
          <img src="/vertical-bikini.png" alt="" />
        </button>
      </header>
      <aside className="actions video-tools" aria-label="Controles do vídeo">
        <button aria-label="Sobre o VERTICAL" title="Sobre o VERTICAL" aria-haspopup="dialog"
          onClick={() => aboutDialog.current?.showModal()}>
          <img src="/vertical-logo.png" alt="" />
        </button>
        <button aria-label="Buscar vídeos" title="Buscar vídeos" aria-expanded={searchOpen}
          onClick={() => { setSearchDraft(searchTerm); setSearchOpen(!searchOpen); }}><Search /></button>
        <>
          <button aria-label="Informações do vídeo" title="Informações do vídeo" aria-haspopup="dialog"
            disabled={!video} onClick={() => infoDialog.current?.showModal()}><Info /></button>
          <button aria-label={paused ? 'Retomar' : 'Pausar'} title={paused ? 'Retomar' : 'Pausar'}
            disabled={!video} onClick={() => { control(paused ? 'play' : 'pause'); setPaused(!paused); }}>
            {paused ? <Play /> : <Pause />}</button>
          <button aria-label={muted ? 'Ativar som' : 'Silenciar'} title={muted ? 'Ativar som' : 'Silenciar'}
            disabled={!video} onClick={() => {
              soundEnabled.current = muted;
              control(muted ? 'unmute' : 'mute');
              setMuted(!muted);
            }}>{muted ? <VolumeX /> : <Volume2 />}</button>
          {video ? <a href={video.platform === 'tiktok' ? `https://www.tiktok.com/video/${video.id}`
            : `https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer"
            aria-label="Abrir original" title="Abrir original"><ExternalLink /></a>
            : <button disabled aria-label="Abrir original"><ExternalLink /></button>}
        </>
        {document.fullscreenEnabled && <button aria-label={fullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          title={fullscreen ? 'Sair da tela cheia' : 'Tela cheia'} onClick={() => {
            if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
            else document.documentElement.requestFullscreen().catch(() => {});
          }}>{fullscreen ? <Minimize2 /> : <Maximize2 />}</button>}
      </aside>
      {searchOpen && <form className="direct-search" onSubmit={submitSearch}
        onKeyDown={event => { if (event.key === 'Escape') setSearchOpen(false); }}>
        <input type="search" autoFocus minLength={2} maxLength={100} placeholder="Buscar vídeos"
          aria-label="Buscar vídeos" value={searchDraft} onChange={event => setSearchDraft(event.target.value)} />
      </form>}
      <AboutDialog dialogRef={aboutDialog} />
      <dialog ref={ageDialog} className="age-dialog" aria-labelledby="age-title">
        <h2 id="age-title">Conteúdo +18</h2>
        <p>Você confirma que tem 18 anos ou mais?</p>
        <div>
          <button onClick={() => ageDialog.current?.close()}>Voltar</button>
          <button onClick={() => {
            setSearchOpen(false);
            setSearchTerm('');
            setAdultMode(true);
            ageDialog.current?.close();
          }}>Tenho 18 anos ou mais</button>
        </div>
      </dialog>
      {video && <dialog ref={infoDialog} className="topics-dialog video-details" aria-labelledby="video-details-title">
        <div className="topics-heading">
          <h2 id="video-details-title">Informações do vídeo</h2>
          <button onClick={() => infoDialog.current?.close()} aria-label="Fechar">×</button>
        </div>
        <h3>{video.title}</h3>
        <p>{video.description || 'Descrição indisponível.'}</p>
      </dialog>}
      <nav className="legal-links" aria-label="Documentos legais">
        <a href="/termos">Termos de Uso</a>
        <a href="/privacidade">Privacidade</a>
      </nav>
      {video && <div className="bottom-bar">
        <div className="video-info">
          <span>{video.platform === 'tiktok' ? 'TikTok' : 'YouTube'} - {video.topic === 'adulto18' ? '+18' : video.topic === 'busca' ? searchTerm : 'Em alta'}</span>
        </div>
        {error && <button className="feed-message" onClick={loadMore}>Buscar mais vídeos</button>}
        {exhausted && feed.index === feed.videos.length - 1 &&
          <span className="feed-message">Fim dos vídeos novos disponíveis nesta sessão.</span>}
      </div>}
    </main>
  );
}

const legalPath = window.location.pathname.replace(/\/$/, '');
createRoot(document.getElementById('root')).render(
  ['', '/'].includes(legalPath) ? <App /> :
    ['/termos', '/privacidade'].includes(legalPath) ? <LegalPage path={legalPath} /> :
      <main className="empty">
        <h1>Página não encontrada</h1>
        <a href="/">Voltar ao VERTICAL</a>
      </main>
);
