import React from 'react';
import { X } from 'lucide-react';
import './about.css';

const platforms = [
  { name: 'YouTube', className: 'youtube' },
  { name: 'Instagram', className: 'instagram' },
  { name: 'TikTok', className: 'tiktok' },
  { name: 'Facebook', className: 'facebook' },
  { name: 'X', className: 'x' },
];

const positions = [
  [3, -9, 10], [22, 6, 30], [46, -5, 53], [70, 8, 76], [82, -8, 20],
  [12, 7, 65], [34, -8, 85], [58, 5, 12], [76, -4, 45], [1, 8, 82],
];

export default function AboutDialog({ dialogRef }) {
  return (
    <dialog ref={dialogRef} className="about-dialog" aria-labelledby="about-title">
      <button className="about-close" aria-label="Fechar apresentação"
        onClick={() => dialogRef.current?.close()}><X /></button>
      <div className="about-layout">
        <div className="about-cascade" aria-hidden="true">
          {positions.map(([x, tilt, stillY], index) => {
            const platform = platforms[index % platforms.length];
            return (
              <div className={`about-card about-card-${platform.className}`} key={index}
                style={{ '--x': `${x}%`, '--tilt': `${tilt}deg`,
                  '--still-y': `${stillY}%`, '--delay': `${-index * 2.2}s` }}>
                <span>{platform.name}</span>
                <i />
              </div>
            );
          })}
        </div>
        <div className="about-copy">
          <img src="/vertical-mark.svg" alt="" />
          <p className="about-kicker">Vídeos curtos em um só lugar</p>
          <h2 id="about-title">VERTICAL</h2>
          <p>Explore vídeos verticais de diferentes plataformas em um feed organizado por temas.</p>
          <p className="about-note">A disponibilidade de cada plataforma depende das integrações ativas.</p>
        </div>
      </div>
    </dialog>
  );
}
