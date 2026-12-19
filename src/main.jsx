import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { mockVideos, shuffleVideos, topics } from './data/mockVideos';
import './style.css';

function App() {
  const [selected, setSelected] = useState([]);
  const [order, setOrder] = useState(() => shuffleVideos(mockVideos));
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const videos = useMemo(
    () => order.filter(video => !selected.length || selected.includes(video.topic)),
    [order, selected]
  );
  const video = videos[index];

  function toggleTopic(topic) {
    setSelected(current => current.includes(topic)
      ? current.filter(item => item !== topic) : [...current, topic]);
    setIndex(0);
    setPlaying(false);
  }

  const move = useCallback((direction) => {
    setIndex(current => (current + direction + videos.length) % videos.length);
    setPlaying(false);
  }, [videos.length]);

  function reshuffle() {
    setOrder(shuffleVideos(mockVideos));
    setIndex(0);
    setPlaying(false);
  }

  useEffect(() => {
    function handleKey(event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        move(event.key === 'ArrowDown' ? 1 : -1);
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [move]);

  return (
    <div className="app">
      <header className="header">
        <div className="brand"><span className="brand-mark" aria-hidden="true">▶</span> VERTICAL</div>
        <span className="status"><span /> Modo visitante</span>
      </header>
      <main className="workspace">
        <section className="intro" aria-labelledby="heading">
          <p className="eyebrow">EXPLORE O FEED</p>
          <h1 id="heading">Vídeos em<br />movimento<span>.</span></h1>
          <p className="description">Descubra vídeos curtos e escolha os temas que quer acompanhar.</p>
          <div className="filters" aria-label="Filtrar por temas">
            <p className="filter-label">Temas</p>
            <div className="chips">
              <button className={!selected.length ? 'chip active' : 'chip'}
                aria-pressed={!selected.length}
                onClick={() => { setSelected([]); setIndex(0); setPlaying(false); }}>Todos</button>
              {topics.map(topic => (
                <button key={topic} className={selected.includes(topic) ? 'chip active' : 'chip'}
                  aria-pressed={selected.includes(topic)} onClick={() => toggleTopic(topic)}>
                  {topic}
                </button>
              ))}
            </div>
          </div>
        </section>
        <section className="feed" aria-label="Vídeo atual">
          {video && <div className="player">
            {playing ? (
              <iframe key={video.id} src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&playsinline=1`}
                title={video.title} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen />
            ) : (
              <div className={`facade ${video.topic}`}>
                <div className="rings" aria-hidden="true"><i /><i /><i /><i /><i /></div>
                <div className="facade-top"><span>YOUTUBE SHORTS</span><span>9:16</span></div>
                <button className="play" onClick={() => setPlaying(true)} aria-label={`Reproduzir: ${video.title}`}>▶</button>
                <div className="caption">
                  <span className="tag">{video.topic}</span>
                  <h2>{video.title}</h2>
                  <p>Toque para reproduzir</p>
                </div>
              </div>
            )}
          </div>}
        </section>
        <aside className="navigation" aria-label="Navegação do feed">
          <div className="position" aria-live="polite">
            <span className="filter-label">Vídeo</span>
            <strong>{String(index + 1).padStart(2, '0')} <small>/ {String(videos.length).padStart(2, '0')}</small></strong>
          </div>
          <div className="nav-buttons">
            <button onClick={() => move(-1)} disabled={videos.length < 2} aria-label="Vídeo anterior">↑ <span>Anterior</span></button>
            <button onClick={() => move(1)} disabled={videos.length < 2} aria-label="Próximo vídeo">↓ <span>Próximo</span></button>
          </div>
          <button className="shuffle" onClick={reshuffle}>⤨ <span>Embaralhar</span></button>
        </aside>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
