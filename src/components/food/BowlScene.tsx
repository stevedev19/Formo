/** Salad bowl seen from above, drawn here. Decoration only: hidden from screen readers. */
const LEAVES: [number, number, number][] = [[95, 150, 20], [70, 205, -30], [88, 265, 15], [140, 310, -20], [200, 335, 10], [265, 325, 30], [325, 290, -15], [150, 110, 40], [205, 75, -10], [300, 95, 25], [165, 225, -40], [215, 180, 12], [120, 190, 60], [250, 265, 70]];
const SALMON: [number, number, number][] = [[205, 108, -12], [248, 92, 18], [292, 118, 30], [232, 142, 8], [276, 152, -18], [318, 148, 12], [252, 186, 24], [296, 188, -8]];
const OLIVES: [number, number][] = [[92, 212], [118, 238], [98, 256], [138, 262], [160, 240], [132, 290], [165, 286]];
const CUCUMBER: [number, number][] = [[178, 300], [202, 284], [196, 318], [224, 306]];

export default function BowlScene({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" data-testid="food-image" className={className}>
      <defs>
        <radialGradient id="bowl-in" cx=".5" cy=".42" r=".6">
          <stop offset="0" stopColor="var(--bowl-inner)" />
          <stop offset="1" stopColor="var(--bowl-dark)" />
        </radialGradient>
        <linearGradient id="bowl-salmon" x2="1" y2="1">
          <stop offset="0" stopColor="var(--bowl-salmon-light)" />
          <stop offset="1" stopColor="var(--bowl-salmon)" />
        </linearGradient>
        <radialGradient id="bowl-olive" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="var(--bowl-olive-light)" />
          <stop offset="1" stopColor="var(--bowl-olive)" />
        </radialGradient>
        <radialGradient id="bowl-yolk" cx=".4" cy=".35" r=".8">
          <stop offset="0" stopColor="var(--plate-yolk)" />
          <stop offset="1" stopColor="var(--bowl-yolk)" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="194" fill="var(--bowl-rim)" />
      <circle cx="200" cy="200" r="188" fill="url(#bowl-in)" />
      <path d="M40 140 A172 172 0 0 1 210 17" fill="none" stroke="white" strokeOpacity=".25" strokeWidth="3" strokeLinecap="round" />
      {LEAVES.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M0 -44 q12 4 10 14 q16 0 12 14 q16 6 8 18 q10 12 -4 20 q0 14 -14 14 q-12 8 -22 0 q-16 0 -16 -14 q-12 -8 -4 -20 q-8 -12 8 -18 q-4 -14 12 -14 q-2 -10 10 -14Z" fill={i % 3 ? "var(--bowl-leaf)" : "var(--bowl-leaf-light)"} />
          <path d="M0 -34 V30 M0 -10 l14 -10 M0 6 l-16 -10 M0 18 l15 -8" fill="none" stroke="var(--bowl-vein)" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
      {/* Avocado, fanned */}
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={`translate(${352 - i * 5} ${150 + i * 18}) rotate(${-28 + i * 6})`}>
          <path d="M-58 0 C-50 -20 10 -24 22 0 C12 14 -40 16 -58 0Z" fill="var(--plate-herb)" />
          <path d="M-54 -2 C-46 -18 8 -21 17 -2 C8 9 -38 10 -54 -2Z" fill="var(--bowl-avocado)" />
          <path d="M-40 -5 C-28 -11 -8 -12 2 -7" fill="none" stroke="white" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
      {SALMON.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M-22 -14 L2 -26 L25 -14 L22 14 L0 25 L-23 13Z" fill="var(--bowl-salmon-dark)" />
          <path d="M-22 -14 L2 -26 L25 -14 L0 -2Z" fill="url(#bowl-salmon)" />
          <path d="M-22 -14 L0 -2 L0 25 L-23 13Z" fill="var(--bowl-salmon)" />
          <path d="M-12 -15 L10 -7 M-2 -20 L18 -12" stroke="white" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      {/* Lemon */}
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${118 + i * 18} ${160 - i * 6}) rotate(${-70 + i * 14})`}>
          <path d="M-34 0 A34 34 0 0 1 34 0Z" fill="var(--plate-yolk)" />
          <path d="M-28 -2 A28 28 0 0 1 28 -2Z" fill="var(--bowl-lemon)" />
          <path d="M0 -2 V-26 M0 -2 L-19 -18 M0 -2 L19 -18" stroke="white" strokeOpacity=".7" strokeWidth="2" />
        </g>
      ))}
      {CUCUMBER.map(([x, y]) => (
        <g key={`${x}${y}`}>
          <circle cx={x} cy={y} r="21" fill="var(--plate-herb)" />
          <circle cx={x} cy={y} r="18" fill="var(--bowl-cucumber)" />
          <circle cx={x} cy={y} r="8" fill="none" stroke="white" strokeOpacity=".5" strokeWidth="3" strokeDasharray="3 4" />
        </g>
      ))}
      {OLIVES.map(([x, y]) => (
        <g key={`${x}${y}`}>
          <ellipse cx={x} cy={y} rx="16" ry="14" fill="url(#bowl-olive)" />
          <circle cx={x + 5} cy={y + 2} r="3.5" fill="var(--bowl-olive-hole)" />
          <path d={`M${x - 9} ${y - 5} q5 -6 11 -5`} fill="none" stroke="white" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      {[[262, 258, 24], [268, 322, -14]].map(([x, y, r]) => (
        <g key={y} transform={`translate(${x} ${y}) rotate(${r})`}>
          <ellipse rx="42" ry="33" fill="var(--bowl-egg-shade)" />
          <ellipse cx="-1" cy="-2" rx="40" ry="30" fill="white" />
          <ellipse cx="2" rx="23" ry="19" fill="url(#bowl-yolk)" />
          <path d="M-8 -8 q6 -6 13 -4" fill="none" stroke="white" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}
