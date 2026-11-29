interface IconProps {
  className?: string
}

export function PickleballIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <g fill="currentColor" stroke="none">
        <circle cx="8" cy="9" r="1.2" />
        <circle cx="13" cy="7.5" r="1.2" />
        <circle cx="16" cy="11.5" r="1.2" />
        <circle cx="11.5" cy="12" r="1.2" />
        <circle cx="8" cy="15" r="1.2" />
        <circle cx="14" cy="16.5" r="1.2" />
      </g>
    </svg>
  )
}

export function BadmintonIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g transform="rotate(35 12 12)">
        <path d="M9.5 16.5 6 4.5" />
        <path d="M14.5 16.5 18 4.5" />
        <path d="M6 4.5c3.8-1.4 8.2-1.4 12 0" />
        <path d="M12 16.5V3.8" />
        <path d="M10.75 16.5 9 4.1" />
        <path d="M13.25 16.5 15 4.1" />
        <path d="M9.5 16.5h5a2.5 2.5 0 0 1-5 0z" />
      </g>
    </svg>
  )
}

const ballHoles: [number, number][] = [
  [50, 50],
  [65, 50],
  [57.5, 63],
  [42.5, 63],
  [35, 50],
  [42.5, 37],
  [57.5, 37],
  [80, 50],
  [76, 65],
  [65, 76],
  [50, 80],
  [35, 76],
  [24, 65],
  [20, 50],
  [24, 35],
  [35, 24],
  [50, 20],
  [65, 24],
  [76, 35],
]

export function PickleballBall({ className }: IconProps) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="pb-body" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#FFE98A" />
          <stop offset="55%" stopColor="#F5B301" />
          <stop offset="100%" stopColor="#D17A00" />
        </radialGradient>
        <radialGradient id="pb-shade" cx="68%" cy="72%" r="60%">
          <stop offset="55%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#5A2D00" stopOpacity="0.35" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill="url(#pb-body)" />
      <circle cx="50" cy="50" r="46" fill="url(#pb-shade)" />
      {ballHoles.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="4.2" fill="#8A4C00" opacity="0.8" />
          <circle cx={x + 1.2} cy={y + 1.4} r="2.6" fill="#C9820A" opacity="0.6" />
        </g>
      ))}
      <ellipse
        cx="34"
        cy="26"
        rx="14"
        ry="7"
        fill="#FFFFFF"
        opacity="0.35"
        transform="rotate(-30 34 26)"
      />
    </svg>
  )
}

export function Shuttlecock({ className }: IconProps) {
  const feathers = Array.from({ length: 8 }, (_, i) => ({
    bottom: 38 + i * (24 / 7),
    top: 18 + i * (64 / 7),
    topY: 12 - 5 * Math.sin((Math.PI * i) / 7),
  }))

  return (
    <svg viewBox="10 0 80 80" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sc-skirt" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#F6EEDC" />
          <stop offset="100%" stopColor="#E2D0A8" />
        </linearGradient>
        <radialGradient id="sc-cork" cx="38%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="50%" stopColor="#EFD9A8" />
          <stop offset="100%" stopColor="#B88A4A" />
        </radialGradient>
      </defs>
      <path
        d="M38 62 18 12Q50 2 82 12L62 62Z"
        fill="url(#sc-skirt)"
        stroke="#D9C7A0"
        strokeWidth="1"
      />
      {feathers.map((f) => (
        <line
          key={f.top}
          x1={f.bottom}
          y1="62"
          x2={f.top}
          y2={f.topY}
          stroke="#CDB98C"
          strokeWidth="0.9"
          opacity="0.8"
        />
      ))}
      <path
        d="M28 37Q50 43 72 37"
        fill="none"
        stroke="#E8A317"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M18 12Q50 2 82 12"
        fill="none"
        stroke="#FF6B1A"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path d="M36 62h28a14 14 0 0 1-28 0z" fill="url(#sc-cork)" />
      <path d="M36 62h28" stroke="#FF6B1A" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="45" cy="68" rx="5" ry="2.6" fill="#FFFFFF" opacity="0.5" />
    </svg>
  )
}