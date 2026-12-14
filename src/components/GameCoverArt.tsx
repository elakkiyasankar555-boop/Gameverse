import { useState } from 'react';
import { GameId } from '../types/game';
import { Gamepad2, Grid3X3, Hand, Hash, Layers, Rocket, Shield, Zap } from 'lucide-react';

interface GameCoverArtProps {
  id: GameId;
  title: string;
  coverImage?: string;
  className?: string;
}

function getGameIcon(id: GameId) {
  switch (id) {
    case 'snake':
      return Zap;
    case 'racing':
      return Rocket;
    case 'flappy':
      return Shield;
    case 'bubble':
      return Layers;
    case 'memory':
      return Grid3X3;
    case 'tictactoe':
      return Gamepad2;
    case 'rps':
      return Hand;
    case 'puzzle':
      return Hash;
  }
}

export function GameCoverArt({ id, title, coverImage, className = '' }: GameCoverArtProps) {
  const [imgError, setImgError] = useState(false);

  // Bespoke high-craft neon SVG artwork for slots 7 & 8 (beyond 6-image platform cap)
  if (id === 'rps') {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#080B14] ${className}`}>
        <svg viewBox="0 0 640 360" className="w-full h-full object-cover" aria-label={title}>
          <defs>
            <radialGradient id="rps-bg" cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor="#1E1438" />
              <stop offset="60%" stopColor="#0A0E1B" />
              <stop offset="100%" stopColor="#05070C" />
            </radialGradient>
            <linearGradient id="rps-blue" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#00D2FF" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
            <linearGradient id="rps-purple" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#C084FC" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#rps-bg)" />
          <g opacity="0.16" stroke="#38BDF8" strokeWidth="1">
            <line x1="0" y1="90" x2="640" y2="90" />
            <line x1="0" y1="180" x2="640" y2="180" />
            <line x1="0" y1="270" x2="640" y2="270" />
            <line x1="160" y1="0" x2="160" y2="360" />
            <line x1="320" y1="0" x2="320" y2="360" />
            <line x1="480" y1="0" x2="480" y2="360" />
          </g>
          {/* Triangle connection */}
          <polygon points="320,76 168,266 472,266" fill="none" stroke="#6366F1" strokeWidth="2" strokeDasharray="6 6" opacity="0.5" />
          {/* Left node - Rock */}
          <g transform="translate(168, 250)">
            <circle r="54" fill="#0B1222" stroke="url(#rps-blue)" strokeWidth="3" />
            <circle r="42" fill="none" stroke="#00D2FF" strokeWidth="1" opacity="0.35" />
            <polygon points="-18,-8 -6,-22 14,-20 24,-2 16,18 -10,20 -22,8" fill="none" stroke="#38BDF8" strokeWidth="3.5" strokeLinejoin="round" />
          </g>
          {/* Top node - Paper */}
          <g transform="translate(320, 96)">
            <circle r="54" fill="#130E26" stroke="url(#rps-purple)" strokeWidth="3" />
            <circle r="42" fill="none" stroke="#A855F7" strokeWidth="1" opacity="0.35" />
            <rect x="-18" y="-22" width="36" height="44" rx="4" fill="none" stroke="#C084FC" strokeWidth="3.5" />
            <line x1="-10" y1="-8" x2="10" y2="-8" stroke="#C084FC" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="-10" y1="2" x2="10" y2="2" stroke="#C084FC" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="-10" y1="12" x2="4" y2="12" stroke="#C084FC" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          {/* Right node - Scissors */}
          <g transform="translate(472, 250)">
            <circle r="54" fill="#0B1222" stroke="url(#rps-blue)" strokeWidth="3" />
            <circle r="42" fill="none" stroke="#00D2FF" strokeWidth="1" opacity="0.35" />
            <line x1="-16" y1="-16" x2="16" y2="16" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="16" y1="-16" x2="-16" y2="16" stroke="#A855F7" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="-16" cy="16" r="6" fill="#0B1222" stroke="#38BDF8" strokeWidth="2.5" />
            <circle cx="16" cy="16" r="6" fill="#0B1222" stroke="#A855F7" strokeWidth="2.5" />
          </g>
          {/* Center clash bolt */}
          <polygon points="324,182 308,206 320,206 314,228 334,200 322,200" fill="#38BDF8" opacity="0.9" />
        </svg>
      </div>
    );
  }

  if (id === 'puzzle') {
    const tiles = [
      { n: '01', x: 184, y: 44, accent: '#38BDF8' },
      { n: '02', x: 254, y: 44, accent: '#38BDF8' },
      { n: '03', x: 324, y: 44, accent: '#818CF8' },
      { n: '04', x: 394, y: 44, accent: '#A855F7' },
      { n: '05', x: 184, y: 114, accent: '#38BDF8' },
      { n: '06', x: 254, y: 114, accent: '#6366F1' },
      { n: '07', x: 324, y: 114, accent: '#A855F7' },
      { n: '08', x: 394, y: 114, accent: '#A855F7' },
      { n: '09', x: 184, y: 184, accent: '#38BDF8' },
      { n: '10', x: 254, y: 184, accent: '#818CF8' },
      { n: '11', x: 324, y: 184, accent: '#C084FC' },
      { n: '12', x: 394, y: 184, accent: '#38BDF8' },
      { n: '13', x: 184, y: 254, accent: '#6366F1' },
      { n: '14', x: 254, y: 254, accent: '#A855F7' },
      { n: '15', x: 324, y: 254, accent: '#00D2FF', active: true },
    ];
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#080B14] ${className}`}>
        <svg viewBox="0 0 640 360" className="w-full h-full object-cover" aria-label={title}>
          <defs>
            <radialGradient id="puz-bg" cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor="#121A34" />
              <stop offset="65%" stopColor="#080B14" />
              <stop offset="100%" stopColor="#05060A" />
            </radialGradient>
          </defs>
          <rect width="640" height="360" fill="url(#puz-bg)" />
          <rect x="172" y="32" width="296" height="296" rx="16" fill="#0B0F1C" stroke="#283553" strokeWidth="2" />
          {tiles.map((t) => (
            <g key={t.n} transform={`translate(${t.x}, ${t.y})`}>
              <rect
                width="60"
                height="60"
                rx="10"
                fill={t.active ? '#132445' : '#11182B'}
                stroke={t.accent}
                strokeWidth={t.active ? '2.5' : '1.4'}
                strokeOpacity={t.active ? '0.95' : '0.55'}
              />
              <text
                x="30"
                y="37"
                textAnchor="middle"
                fill={t.active ? '#E0F2FE' : '#CBD5E1'}
                fontFamily="JetBrains Mono, monospace"
                fontSize="20"
                fontWeight="700"
              >
                {t.n}
              </text>
            </g>
          ))}
          {/* Empty slot indicator */}
          <rect x="394" y="254" width="60" height="60" rx="10" fill="none" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="5 5" opacity="0.45" />
        </svg>
      </div>
    );
  }

  const Icon = getGameIcon(id);

  if (!coverImage || imgError) {
    return (
      <div className={`relative w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#111229] to-[#08090F] ${className}`}>
        <Icon className="w-12 h-12 text-cyan-400/80 mb-2" />
        <span className="text-sm font-display font-semibold text-slate-200 tracking-wide">{title}</span>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#090B12] ${className}`}>
      <img
        src={coverImage}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
}
