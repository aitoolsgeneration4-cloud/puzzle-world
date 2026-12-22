import React, { useState } from 'react';
import { GameMeta } from '../types';

export const GameThumbnail: React.FC<{ game: GameMeta }> = ({ game }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (game.thumbnail && !imgFailed) {
    return (
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-sky-100">
        <img
          src={game.thumbnail}
          alt={`${game.name} cartoon preview`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-900/20 to-transparent pointer-events-none" />
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-[4/3] overflow-hidden bg-sky-100">
      <div className="w-full h-full transition-transform duration-300 group-hover:scale-105">
        {renderCartoonSvg(game.id)}
      </div>
    </div>
  );
};

function renderCartoonSvg(id: GameMeta['id']) {
  switch (id) {
    case 'sliding':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full">
          <defs>
            <linearGradient id="slBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#A78BFA" />
              <stop offset="100%" stopColor="#6D28D9" />
            </linearGradient>
            <filter id="slSh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#2E1065" floodOpacity="0.35" />
            </filter>
          </defs>
          <rect width="400" height="300" fill="url(#slBg)" />
          <circle cx="52" cy="52" r="38" fill="#FFFFFF" opacity="0.14" />
          <circle cx="352" cy="242" r="56" fill="#FACC15" opacity="0.18" />
          <g transform="translate(94, 42)" filter="url(#slSh)">
            <rect width="212" height="212" rx="28" fill="#3B0764" opacity="0.5" />
            <rect x="0" y="-4" width="212" height="212" rx="28" fill="#EEF2FF" stroke="#FFFFFF" strokeWidth="6" />
            {[
              { x: 14, y: 10, n: '1', c: '#3B82F6', d: '#1D4ED8' },
              { x: 76, y: 10, n: '2', c: '#FACC15', d: '#CA8A04' },
              { x: 138, y: 10, n: '3', c: '#FB923C', d: '#C2410C' },
              { x: 14, y: 72, n: '4', c: '#A855F7', d: '#7E22CE' },
              { x: 76, y: 72, n: '5', c: '#38BDF8', d: '#0284C7' },
              { x: 138, y: 72, n: '6', c: '#F472B6', d: '#BE185D' },
              { x: 14, y: 134, n: '7', c: '#FB923C', d: '#C2410C' },
              { x: 76, y: 134, n: '8', c: '#60A5FA', d: '#1D4ED8' },
            ].map((t) => (
              <g key={t.n}>
                <rect x={t.x} y={t.y + 5} width="56" height="54" rx="14" fill={t.d} />
                <rect x={t.x} y={t.y} width="56" height="54" rx="14" fill={t.c} />
                <rect x={t.x + 7} y={t.y + 5} width="42" height="10" rx="5" fill="#FFFFFF" opacity="0.38" />
                <text x={t.x + 28} y={t.y + 37} textAnchor="middle" fontSize="28" fontWeight="800" fill={t.n === '2' ? '#1E293B' : '#FFFFFF'} fontFamily="Fredoka, sans-serif">
                  {t.n}
                </text>
              </g>
            ))}
            <rect x="138" y="134" width="56" height="56" rx="14" fill="#CBD5E1" opacity="0.6" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 5" />
          </g>
        </svg>
      );

    case 'memory':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full">
          <defs>
            <linearGradient id="memBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="55%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#F97316" />
            </linearGradient>
            <filter id="memSh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#7C2D12" floodOpacity="0.28" />
            </filter>
          </defs>
          <rect width="400" height="300" fill="url(#memBg)" />
          <circle cx="340" cy="52" r="46" fill="#FFFFFF" opacity="0.22" />
          <circle cx="48" cy="240" r="64" fill="#FEF08A" opacity="0.24" />
          <g filter="url(#memSh)">
            {/* Back blue card */}
            <g transform="translate(60, 62) rotate(-10)">
              <rect width="110" height="142" rx="22" fill="#1D4ED8" y="8" />
              <rect width="110" height="142" rx="22" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="6" />
              <text x="55" y="92" textAnchor="middle" fontSize="64" fontWeight="800" fill="#FEF08A" fontFamily="Fredoka, sans-serif">?</text>
            </g>
            {/* Front matched yellow star card */}
            <g transform="translate(152, 48) rotate(3)">
              <rect width="118" height="154" rx="22" fill="#E2E8F0" y="8" />
              <rect width="118" height="154" rx="22" fill="#FFFFFF" stroke="#FACC15" strokeWidth="6" />
              <polygon points="59,36 72,66 104,69 80,91 87,122 59,105 31,122 38,91 14,69 46,66" fill="#FACC15" stroke="#EA580C" strokeWidth="5" strokeLinejoin="round" />
            </g>
            {/* Right flipped purple star card */}
            <g transform="translate(244, 78) rotate(12)">
              <rect width="108" height="140" rx="22" fill="#6D28D9" y="8" />
              <rect width="108" height="140" rx="22" fill="#8B5CF6" stroke="#FFFFFF" strokeWidth="6" />
              <polygon points="54,32 66,58 94,61 73,80 79,108 54,93 29,108 35,80 14,61 42,58" fill="#FEF08A" stroke="#F59E0B" strokeWidth="4" strokeLinejoin="round" />
            </g>
          </g>
        </svg>
      );

    case 'ball-sort':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full">
          <defs>
            <linearGradient id="bsBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#DDD6FE" />
              <stop offset="50%" stopColor="#93C5FD" />
              <stop offset="100%" stopColor="#C4B5FD" />
            </linearGradient>
            <radialGradient id="bBlue" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="50%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </radialGradient>
            <radialGradient id="bPurp" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#F5D0FE" />
              <stop offset="50%" stopColor="#9333EA" />
              <stop offset="100%" stopColor="#581C87" />
            </radialGradient>
            <radialGradient id="bOrg" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FED7AA" />
              <stop offset="50%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#9A3412" />
            </radialGradient>
            <radialGradient id="bYel" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FEF9C3" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#A16207" />
            </radialGradient>
          </defs>
          <rect width="400" height="300" fill="url(#bsBg)" />
          <rect x="46" y="242" width="308" height="22" rx="11" fill="#FDE68A" stroke="#D97706" strokeWidth="4" />
          {[
            { x: 96, balls: ['bBlue', 'bBlue', 'bBlue'] },
            { x: 170, balls: ['bPurp', 'bPurp', 'bOrg'] },
            { x: 244, balls: ['bYel', 'bYel', 'bYel'] },
            { x: 318, balls: ['bOrg', 'bOrg'] },
          ].map((tube, idx) => (
            <g key={idx}>
              <rect x={tube.x - 28} y="76" width="56" height="172" rx="28" fill="#FFFFFF" opacity="0.48" stroke="#FFFFFF" strokeWidth="5" />
              <rect x={tube.x - 32} y="68" width="64" height="12" rx="6" fill="#E0F2FE" stroke="#FFFFFF" strokeWidth="3" />
              {tube.balls.map((c, bi) => (
                <circle key={bi} cx={tube.x} cy={220 - bi * 46} r="21" fill={`url(#${c})`} />
              ))}
              <rect x={tube.x - 19} y="92" width="6" height="130" rx="3" fill="#FFFFFF" opacity="0.55" />
            </g>
          ))}
          {/* Floating bouncing orange ball above tube 2 */}
          <path d="M 170 50 Q 244 2 318 82" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="8 7" strokeLinecap="round" />
          <circle cx="244" cy="36" r="21" fill="url(#bOrg)" />
        </svg>
      );

    case 'maze':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full">
          <defs>
            <linearGradient id="mzBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#4F46E5" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#mzBg)" />
          <g transform="translate(80, 32)">
            <rect width="240" height="236" rx="26" fill="#1E1B4B" opacity="0.35" y="10" />
            <rect width="240" height="236" rx="26" fill="#EFF6FF" stroke="#FFFFFF" strokeWidth="7" />
            {/* Glowing path */}
            <path d="M 44 44 L 44 120 L 120 120 L 120 44 L 196 44 L 196 194" fill="none" stroke="#FDE047" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
            {/* Maze walls */}
            <path d="M 82 14 L 82 88 M 82 152 L 82 222 M 158 84 L 158 190 M 14 152 L 82 152 M 158 84 L 226 84" stroke="#2563EB" strokeWidth="16" strokeLinecap="round" />
            {/* Start Buddy */}
            <circle cx="44" cy="44" r="20" fill="#F97316" stroke="#FFFFFF" strokeWidth="4" />
            <circle cx="38" cy="40" r="3.5" fill="#1E293B" />
            <circle cx="50" cy="40" r="3.5" fill="#1E293B" />
            <path d="M 38 49 Q 44 55 50 49" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
            {/* Goal Star */}
            <polygon points="196,170 203,186 221,188 208,199 211,216 196,207 181,216 184,199 171,188 189,186" fill="#FACC15" stroke="#D97706" strokeWidth="3.5" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'tic-tac-toe':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full">
          <defs>
            <linearGradient id="ttBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F97316" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#ttBg)" />
          <g transform="translate(88, 36)">
            <rect width="224" height="224" rx="28" fill="#B45309" opacity="0.28" y="8" />
            <rect width="224" height="224" rx="28" fill="#FFFFFF" stroke="#FEF9C3" strokeWidth="6" />
            <line x1="78" y1="22" x2="78" y2="202" stroke="#CBD5E1" strokeWidth="8" strokeLinecap="round" />
            <line x1="146" y1="22" x2="146" y2="202" stroke="#CBD5E1" strokeWidth="8" strokeLinecap="round" />
            <line x1="22" y1="78" x2="202" y2="78" stroke="#CBD5E1" strokeWidth="8" strokeLinecap="round" />
            <line x1="22" y1="146" x2="202" y2="146" stroke="#CBD5E1" strokeWidth="8" strokeLinecap="round" />
            {/* X marks */}
            {[
              [46, 46],
              [112, 112],
              [178, 178],
            ].map(([cx, cy], i) => (
              <g key={i} stroke="#2563EB" strokeWidth="13" strokeLinecap="round">
                <line x1={cx - 17} y1={cy - 17} x2={cx + 17} y2={cy + 17} />
                <line x1={cx + 17} y1={cy - 17} x2={cx - 17} y2={cy + 17} />
              </g>
            ))}
            {/* O marks */}
            <circle cx="178" cy="46" r="19" fill="none" stroke="#9333EA" strokeWidth="12" />
            <circle cx="46" cy="178" r="19" fill="none" stroke="#9333EA" strokeWidth="12" />
            {/* Winning diagonal */}
            <line x1="28" y1="28" x2="196" y2="196" stroke="#FACC15" strokeWidth="10" strokeLinecap="round" opacity="0.82" />
          </g>
        </svg>
      );

    case 'merge-2048':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full">
          <defs>
            <linearGradient id="m48Bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#m48Bg)" />
          <g transform="translate(88, 34)">
            <rect width="224" height="224" rx="28" fill="#7C2D12" opacity="0.32" y="8" />
            <rect width="224" height="224" rx="28" fill="#FFFBEB" stroke="#FFFFFF" strokeWidth="6" />
            {[
              { x: 16, y: 16, t: '512', bg: '#7C3AED', fg: '#FFFFFF', s: 24 },
              { x: 118, y: 16, t: '256', bg: '#3B82F6', fg: '#FFFFFF', s: 24 },
              { x: 16, y: 118, t: '1024', bg: '#F97316', fg: '#FFFFFF', s: 21 },
              { x: 118, y: 118, t: '2048', bg: '#FACC15', fg: '#1E293B', s: 23 },
            ].map((c) => (
              <g key={c.t}>
                <rect x={c.x} y={c.y + 6} width="90" height="88" rx="18" fill="#000000" opacity="0.2" />
                <rect x={c.x} y={c.y} width="90" height="88" rx="18" fill={c.bg} />
                <rect x={c.x + 10} y={c.y + 7} width="70" height="12" rx="6" fill="#FFFFFF" opacity="0.35" />
                <text x={c.x + 45} y={c.y + 53} textAnchor="middle" fontSize={c.s} fontWeight="800" fill={c.fg} fontFamily="Fredoka, sans-serif">
                  {c.t}
                </text>
              </g>
            ))}
          </g>
        </svg>
      );

    case 'connect-colors':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full">
          <defs>
            <linearGradient id="ccBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#ccBg)" />
          <g transform="translate(88, 36)">
            <rect width="224" height="224" rx="28" fill="#1E1B4B" opacity="0.35" y="8" />
            <rect width="224" height="224" rx="28" fill="#0F172A" stroke="#93C5FD" strokeWidth="6" />
            {/* Grid cells */}
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3].map((c) => (
                <rect key={`${r}-${c}`} x={18 + c * 49} y={18 + r * 49} width="42" height="42" rx="10" fill="#1E293B" />
              ))
            )}
            {/* Pipes */}
            <path d="M 39 39 L 137 39 L 137 88 L 186 88" fill="none" stroke="#F97316" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 39 88 L 39 186 L 137 186" fill="none" stroke="#FACC15" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 88 137 L 186 137 L 186 186" fill="none" stroke="#38BDF8" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
            {/* Dots */}
            {[
              [39, 39, '#FB923C'],
              [186, 88, '#FB923C'],
              [39, 88, '#FEF08A'],
              [137, 186, '#FEF08A'],
              [88, 137, '#7DD3FC'],
              [186, 186, '#7DD3FC'],
            ].map(([cx, cy, fill], i) => (
              <circle key={i} cx={cx as number} cy={cy as number} r="15" fill={fill as string} stroke="#FFFFFF" strokeWidth="4" />
            ))}
          </g>
        </svg>
      );

    case 'shape-match':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full">
          <defs>
            <linearGradient id="smBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="50%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#FACC15" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#smBg)" />
          <g transform="translate(52, 46)">
            {/* Shadow silhouettes */}
            <circle cx="62" cy="146" r="40" fill="#7C2D12" opacity="0.28" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="7 6" />
            <polygon points="150,104 192,184 108,184" fill="#7C2D12" opacity="0.28" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="7 6" strokeLinejoin="round" />
            <rect x="206" y="108" width="76" height="76" rx="18" fill="#7C2D12" opacity="0.28" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="7 6" />
            {/* Colorful floating cartoon shapes */}
            <circle cx="62" cy="54" r="36" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="6" />
            <polygon points="150,8 190,82 110,82" fill="#A855F7" stroke="#FFFFFF" strokeWidth="6" strokeLinejoin="round" />
            <rect x="208" y="16" width="72" height="72" rx="16" fill="#FACC15" stroke="#FFFFFF" strokeWidth="6" />
          </g>
        </svg>
      );

    case 'sudoku':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full">
          <defs>
            <linearGradient id="sdBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#sdBg)" />
          <g transform="translate(88, 36)">
            <rect width="224" height="224" rx="26" fill="#1E1B4B" opacity="0.32" y="8" />
            <rect width="224" height="224" rx="26" fill="#FFFFFF" stroke="#E0E7FF" strokeWidth="6" />
            {[
              [0, 0, '5', '#EFF6FF', '#1E3A8A'],
              [1, 0, '3', '#FFFFFF', '#2563EB'],
              [2, 0, '9', '#FEF9C3', '#B45309'],
              [0, 1, '7', '#FFFFFF', '#7C3AED'],
              [1, 1, '4', '#DBEAFE', '#1D4ED8'],
              [2, 1, '1', '#FFFFFF', '#1E293B'],
              [0, 2, '2', '#F3E8FF', '#6D28D9'],
              [1, 2, '8', '#FFFFFF', '#EA580C'],
              [2, 2, '6', '#EFF6FF', '#1E3A8A'],
            ].map(([c, r, n, bg, fg]) => (
              <g key={`${c}-${r}`}>
                <rect x={16 + (c as number) * 64} y={16 + (r as number) * 64} width="60" height="60" rx="12" fill={bg as string} stroke="#CBD5E1" strokeWidth="2.5" />
                <text x={46 + (c as number) * 64} y={56 + (r as number) * 64} textAnchor="middle" fontSize="30" fontWeight="800" fill={fg as string} fontFamily="Fredoka, sans-serif">
                  {n}
                </text>
              </g>
            ))}
          </g>
        </svg>
      );

    case 'tile-match':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full">
          <defs>
            <linearGradient id="tmBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#818CF8" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#tmBg)" />
          <g transform="translate(64, 52)">
            {[
              { x: 0, y: 18, bg: '#FEF08A', lip: '#D97706', icon: 'star' },
              { x: 96, y: 0, bg: '#DBEAFE', lip: '#2563EB', icon: 'heart' },
              { x: 192, y: 18, bg: '#F3E8FF', lip: '#7C3AED', icon: 'star' },
              { x: 48, y: 84, bg: '#FFEDD5', lip: '#EA580C', icon: 'sun' },
              { x: 144, y: 84, bg: '#DCFCE7', lip: '#16A34A', icon: 'star' },
            ].map((t, idx) => (
              <g key={idx}>
                <rect x={t.x} y={t.y + 10} width="82" height="92" rx="18" fill={t.lip} />
                <rect x={t.x} y={t.y} width="82" height="92" rx="18" fill={t.bg} stroke="#FFFFFF" strokeWidth="5" />
                {t.icon === 'star' && (
                  <polygon points={`${t.x + 41},${t.y + 20} ${t.x + 49},${t.y + 39} ${t.x + 69},${t.y + 41} ${t.x + 54},${t.y + 54} ${t.x + 58},${t.y + 73} ${t.x + 41},${t.y + 62} ${t.x + 24},${t.y + 73} ${t.x + 28},${t.y + 54} ${t.x + 13},${t.y + 41} ${t.x + 33},${t.y + 39}`} fill="#F59E0B" />
                )}
                {t.icon === 'heart' && (
                  <path d={`M ${t.x + 41} ${t.y + 70} C ${t.x + 10} ${t.y + 48} ${t.x + 14} ${t.y + 22} ${t.x + 41} ${t.y + 36} C ${t.x + 68} ${t.y + 22} ${t.x + 72} ${t.y + 48} ${t.x + 41} ${t.y + 70} Z`} fill="#EF4444" />
                )}
                {t.icon === 'sun' && (
                  <circle cx={t.x + 41} cy={t.y + 46} r="22" fill="#F97316" />
                )}
              </g>
            ))}
          </g>
        </svg>
      );

    case 'word-search':
    default:
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full">
          <defs>
            <linearGradient id="wsBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#0891B2" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#wsBg)" />
          <g transform="translate(70, 38)">
            <rect width="260" height="220" rx="26" fill="#164E63" opacity="0.32" y="8" />
            <rect width="260" height="220" rx="26" fill="#FFFFFF" stroke="#E0F2FE" strokeWidth="6" />
            {/* Highlighted word pill */}
            <rect x="20" y="24" width="220" height="44" rx="22" fill="#FDE047" />
            <rect x="20" y="84" width="44" height="114" rx="22" fill="#DDD6FE" />
            {[
              ['P', 'L', 'A', 'Y', 'S'],
              ['U', 'M', 'A', 'R', 'T'],
              ['Z', 'O', 'O', 'M', 'A'],
              ['Z', 'E', 'B', 'R', 'A'],
            ].map((row, ri) =>
              row.map((ch, ci) => (
                <text key={`${ri}-${ci}`} x={42 + ci * 44} y={55 + ri * 46} textAnchor="middle" fontSize="24" fontWeight="800" fill={ri === 0 ? '#1E293B' : ci === 0 ? '#6D28D9' : '#334155'} fontFamily="Fredoka, sans-serif">
                  {ch}
                </text>
              ))
            )}
          </g>
        </svg>
      );
  }
}
