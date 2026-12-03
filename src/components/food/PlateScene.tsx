/** Foods drawn on the plate, offered as quick searches. */
const FOODS = [
  { name: "Mushrooms", query: "mushrooms", Icon: MushroomIcon },
  { name: "Avocado", query: "avocado", Icon: AvocadoIcon },
  { name: "Tomatoes", query: "tomatoes", Icon: TomatoIcon },
  { name: "Eggs", query: "egg", Icon: EggIcon },
] as const;

export function QuickSearches({ onSearch }: { onSearch: (query: string) => void }) {
  return (
    <ul aria-label="Quick searches" className="flex flex-wrap gap-2">
      {FOODS.map(({ name, query, Icon }) => (
        <li key={name}>
          <button type="button" aria-label={`Search ${name.toLowerCase()}`} onClick={() => onSearch(query)} className="focus-ring flex min-h-11 items-center gap-2 rounded-full border border-line bg-canvas px-3 text-sm font-semibold dark:border-white/8 dark:bg-white/5">
            <Icon />
            {name}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Decoration only: hidden from screen readers. */
export default function PlateScene({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" data-testid="food-image" className={`relative w-full overflow-hidden rounded-card bg-(--plate-wood) ${className}`}>
      <Plate />
      <p className="absolute left-4 top-4 rounded-card bg-white px-6 py-3 text-2xl leading-tight tracking-tight text-ink shadow-float lg:text-4xl">
        <span className="block font-extrabold text-brand-deep">Log</span>
        <span className="block font-light">Your Food</span>
      </p>
    </div>
  );
}

/** Wooden table, smoothie and plate of food. Decoration only. */
function Plate() {
  return (
    <svg viewBox="0 0 450 800" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full object-cover">
      <g fill="none" stroke="var(--plate-grain)" strokeWidth="3">
        <path d="M-10 60 C120 40 260 90 470 50 M-10 150 C150 130 300 180 470 140 M-10 250 C120 230 300 270 470 240 M-10 640 C140 620 300 670 470 640 M-10 730 C160 710 320 760 470 720" />
      </g>
      {/* Smoothie, seen from above */}
      <ellipse cx="135" cy="205" rx="78" ry="72" fill="var(--plate-glass)" />
      <ellipse cx="135" cy="200" rx="66" ry="60" fill="var(--plate-smoothie)" />
      <path d="M95 190 C115 165 155 165 172 185" fill="none" stroke="white" strokeOpacity=".5" strokeWidth="6" strokeLinecap="round" />
      {/* Plate */}
      <circle cx="225" cy="425" r="212" fill="black" opacity=".25" transform="translate(6 12)" />
      <circle cx="225" cy="425" r="212" fill="var(--plate-rim)" />
      <circle cx="225" cy="425" r="180" fill="var(--plate-well)" />
      {/* Avocado toast */}
      <g transform="translate(120 425) rotate(-24)">
        <rect x="-62" y="-82" width="124" height="164" rx="26" fill="var(--plate-crust)" />
        <rect x="-52" y="-72" width="104" height="144" rx="20" fill="var(--plate-bread)" />
        <path d="M-44 -50 C-20 -76 30 -70 44 -44 C54 -10 48 40 34 58 C6 74 -30 70 -44 44 C-52 10 -52 -24 -44 -50Z" fill="var(--plate-avocado)" />
        <path d="M-24 -38 l14 8 M10 -44 l12 10 M-30 4 l16 6 M8 0 l16 8 M-18 40 l14 6 M16 38 l10 -8" stroke="var(--plate-herb)" strokeWidth="7" strokeLinecap="round" />
      </g>
      {/* Mushroom toast */}
      <g transform="translate(265 325) rotate(14)">
        <rect x="-66" y="-66" width="132" height="132" rx="24" fill="var(--plate-crust)" />
        <rect x="-56" y="-56" width="112" height="112" rx="18" fill="var(--plate-bread)" />
        {[[-26, -24], [22, -28], [-6, 10], [32, 22], [-32, 32]].map(([x, y]) => (
          <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
            <path d="M-24 4 C-24 -26 24 -26 24 4 C16 10 8 8 8 8 L6 22 H-6 L-8 8 C-8 8 -16 10 -24 4Z" fill="var(--plate-mushroom)" stroke="var(--plate-mushroom-edge)" strokeWidth="4" />
          </g>
        ))}
      </g>
      {/* Tomatoes */}
      {[[318, 428], [362, 410], [346, 462], [296, 470], [384, 452]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <circle cx={x} cy={y} r="28" fill="var(--plate-tomato)" />
          <path d={`M${x - 14} ${y - 8} a18 18 0 0 1 14 -11`} fill="none" stroke="white" strokeOpacity=".7" strokeWidth="5" strokeLinecap="round" />
        </g>
      ))}
      {/* Eggs */}
      {[[200, 455], [170, 520], [238, 515], [300, 535], [235, 570]].map(([x, y], i) => (
        <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${i * 34})`}>
          <ellipse rx="36" ry="30" fill="white" />
          <ellipse rx="22" ry="18" fill="var(--plate-yolk)" />
        </g>
      ))}
    </svg>
  );
}

const ICON = { viewBox: "0 0 24 24", "aria-hidden": true, className: "h-6 w-6 shrink-0" } as const;
function AvocadoIcon() {
  return (
    <svg {...ICON}>
      <path d="M12 2 C16 5 20 10 19 16 C18 21 14 22 12 22 C10 22 6 21 5 16 C4 10 8 5 12 2Z" fill="var(--plate-herb)" />
      <path d="M12 5 C15 8 17 12 16.500 16 C16 19 14 20 12 20 C10 20 8 19 7.500 16 C7 12 9 8 12 5Z" fill="var(--plate-avocado)" />
      <circle cx="12" cy="15.500" r="3.200" fill="var(--plate-crust)" />
    </svg>
  );
}
function MushroomIcon() {
  return (
    <svg {...ICON}>
      <path d="M9 12 H15 L16 20 Q12 23 8 20Z" fill="var(--plate-mushroom)" stroke="var(--plate-mushroom-edge)" />
      <path d="M2 13 C2 1 22 1 22 13 Q12 16 2 13Z" fill="var(--plate-mushroom-edge)" />
    </svg>
  );
}
function TomatoIcon() {
  return (
    <svg {...ICON}>
      <circle cx="12" cy="14" r="9" fill="var(--plate-tomato)" />
      <path d="M12 7 L8 4 M12 7 L16 4 M12 7 V2" stroke="var(--plate-herb)" strokeWidth="2.500" strokeLinecap="round" />
    </svg>
  );
}
function EggIcon() {
  return (
    <svg {...ICON}>
      <ellipse cx="12" cy="13" rx="8" ry="10" fill="var(--color-canvas)" stroke="var(--color-track)" strokeWidth="1.500" />
    </svg>
  );
}
