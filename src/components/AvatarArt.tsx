interface AvatarArtProps {
  id: string
  className?: string
}

function Bg({ name, from, to }: { name: string; from: string; to: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`av-bg-${name}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={from} />
          <stop offset="100%" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#av-bg-${name})`} />
    </>
  )
}

function Face({
  cy,
  spread = 9,
  scale = 1,
}: {
  cy: number
  spread?: number
  scale?: number
}) {
  const ry = 4 * scale
  const blink = `${ry};${ry};0.5;${ry};${ry}`
  return (
    <g>
      <ellipse cx={50 - spread} cy={cy} rx={3 * scale} ry={ry} fill="#0B1426">
        <animate
          attributeName="ry"
          values={blink}
          keyTimes="0;0.9;0.94;0.97;1"
          dur="3.6s"
          repeatCount="indefinite"
        />
      </ellipse>
      <ellipse cx={50 + spread} cy={cy} rx={3 * scale} ry={ry} fill="#0B1426">
        <animate
          attributeName="ry"
          values={blink}
          keyTimes="0;0.9;0.94;0.97;1"
          dur="3.6s"
          repeatCount="indefinite"
        />
      </ellipse>
      <circle
        cx={50 - spread - 4 * scale}
        cy={cy + 7 * scale}
        r={3 * scale}
        fill="#FF6B1A"
        opacity="0.3"
      />
      <circle
        cx={50 + spread + 4 * scale}
        cy={cy + 7 * scale}
        r={3 * scale}
        fill="#FF6B1A"
        opacity="0.3"
      />
      <path
        d={`M${50 - 5 * scale} ${cy + 6 * scale}Q50 ${cy + 13 * scale} ${50 + 5 * scale} ${cy + 6 * scale}`}
        fill="none"
        stroke="#0B1426"
        strokeWidth={2.4 * scale}
        strokeLinecap="round"
      />
    </g>
  )
}

function Sparkle({ cx, cy, begin }: { cx: number; cy: number; begin: string }) {
  return (
    <circle cx={cx} cy={cy} r="2" fill="#FFF3B0">
      <animate
        attributeName="opacity"
        values="0;1;0"
        dur="1.8s"
        begin={begin}
        repeatCount="indefinite"
      />
      <animate
        attributeName="r"
        values="0.5;2.6;0.5"
        dur="1.8s"
        begin={begin}
        repeatCount="indefinite"
      />
    </circle>
  )
}

const ballHoles: [number, number][] = [
  [28, 50],
  [72, 50],
  [37, 31],
  [63, 31],
  [37, 73],
  [63, 73],
  [50, 24],
  [50, 80],
]

const starPoints = Array.from({ length: 10 }, (_, i) => {
  const radius = i % 2 === 0 ? 36 : 17
  const angle = (-90 + i * 36) * (Math.PI / 180)
  return `${(50 + radius * Math.cos(angle)).toFixed(2)},${(54 + radius * Math.sin(angle)).toFixed(2)}`
}).join(' ')

export default function AvatarArt({ id, className }: AvatarArtProps) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {id === 'ball' && (
        <>
          <Bg name="ball" from="#FFF0C9" to="#FFC95C" />
          <defs>
            <radialGradient id="av-ball-body" cx="35%" cy="30%" r="80%">
              <stop offset="0%" stopColor="#FFE98A" />
              <stop offset="60%" stopColor="#F5B301" />
              <stop offset="100%" stopColor="#D17A00" />
            </radialGradient>
          </defs>
          <ellipse cx="50" cy="86" rx="18" ry="4" fill="#0B1426" opacity="0.18">
            <animate
              attributeName="rx"
              values="18;11;18"
              dur="1.2s"
              repeatCount="indefinite"
            />
          </ellipse>
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0;0 -9;0 0"
              keyTimes="0;0.5;1"
              calcMode="spline"
              keySplines="0.4 0 0.6 1;0.4 0 0.6 1"
              dur="1.2s"
              repeatCount="indefinite"
            />
            <circle cx="50" cy="52" r="30" fill="url(#av-ball-body)" />
            {ballHoles.map(([x, y]) => (
              <circle
                key={`${x}-${y}`}
                cx={x}
                cy={y}
                r="2.6"
                fill="#B87300"
                opacity="0.7"
              />
            ))}
            <Face cy={50} />
          </g>
        </>
      )}

      {id === 'shuttle' && (
        <>
          <Bg name="shuttle" from="#D7E8FF" to="#8DB8FF" />
          <defs>
            <radialGradient id="av-shuttle-cork" cx="38%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="50%" stopColor="#EFD9A8" />
              <stop offset="100%" stopColor="#B88A4A" />
            </radialGradient>
          </defs>
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="-8 50 55;8 50 55;-8 50 55"
              dur="2.4s"
              repeatCount="indefinite"
            />
            <path
              d="M36 22 64 22 58 62 42 62Z"
              fill="#FFFFFF"
              stroke="#CDB98C"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <g stroke="#E2D5B5" strokeWidth="1.2">
              <line x1="42" y1="62" x2="36" y2="22" />
              <line x1="46" y1="62" x2="43" y2="22" />
              <line x1="50" y1="62" x2="50" y2="22" />
              <line x1="54" y1="62" x2="57" y2="22" />
              <line x1="58" y1="62" x2="64" y2="22" />
            </g>
            <path
              d="M36 22Q50 17 64 22"
              fill="none"
              stroke="#FF6B1A"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path d="M38 62h24a12 12 0 0 1-24 0z" fill="url(#av-shuttle-cork)" />
            <Face cy={44} spread={7} scale={0.9} />
          </g>
        </>
      )}

      {id === 'paddle' && (
        <>
          <Bg name="paddle" from="#FFE3D1" to="#FF9B6A" />
          <defs>
            <linearGradient id="av-paddle-face" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFB36B" />
              <stop offset="100%" stopColor="#FF6B1A" />
            </linearGradient>
          </defs>
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="-6 50 82;6 50 82;-6 50 82"
              dur="2s"
              repeatCount="indefinite"
            />
            <rect x="44" y="60" width="12" height="24" rx="5" fill="#1A2A4A" />
            <rect
              x="26"
              y="14"
              width="48"
              height="52"
              rx="22"
              fill="url(#av-paddle-face)"
              stroke="#C94A00"
              strokeWidth="2.5"
            />
            <Face cy={38} scale={1.1} />
          </g>
        </>
      )}

      {id === 'trophy' && (
        <>
          <Bg name="trophy" from="#2A3B66" to="#0B1426" />
          <defs>
            <linearGradient id="av-trophy-cup" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFE08A" />
              <stop offset="55%" stopColor="#F5B301" />
              <stop offset="100%" stopColor="#D99A00" />
            </linearGradient>
          </defs>
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0;0 -2.5;0 0"
              dur="2s"
              repeatCount="indefinite"
            />
            <path
              d="M30 26H22c0 12 5 18 13 19"
              fill="none"
              stroke="#D99A00"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M70 26h8c0 12-5 18-13 19"
              fill="none"
              stroke="#D99A00"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M30 20h40v16c0 14-9 22-20 22S30 50 30 36z"
              fill="url(#av-trophy-cup)"
            />
            <rect x="45" y="58" width="10" height="10" fill="#D99A00" />
            <rect
              x="34"
              y="68"
              width="32"
              height="9"
              rx="3"
              fill="#1A2A4A"
              stroke="#F5B301"
              strokeWidth="2"
            />
            <Face cy={36} scale={0.95} />
          </g>
          <Sparkle cx={20} cy={18} begin="0s" />
          <Sparkle cx={80} cy={38} begin="0.6s" />
          <Sparkle cx={78} cy={14} begin="1.2s" />
        </>
      )}

      {id === 'flame' && (
        <>
          <Bg name="flame" from="#4A2470" to="#14091F" />
          <defs>
            <linearGradient id="av-flame-outer" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFD75E" />
              <stop offset="55%" stopColor="#FF8A2B" />
              <stop offset="100%" stopColor="#E84A00" />
            </linearGradient>
            <linearGradient id="av-flame-inner" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFF3B0" />
              <stop offset="100%" stopColor="#FFC83D" />
            </linearGradient>
          </defs>
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="-3 50 84;3 50 84;-3 50 84"
              dur="1.1s"
              repeatCount="indefinite"
            />
            <path
              d="M50 12C54 28 74 34 74 56c0 16-11 26-24 26S26 72 26 56c0-10 6-16 10-22 2 7 5 10 9 11-3-12-1-22 5-33z"
              fill="url(#av-flame-outer)"
            />
            <path
              d="M50 40c2 9 15 14 15 28 0 9-7 15-15 15s-15-6-15-15c0-8 6-12 9-18 1 5 3 7 6 8-1-7 0-13 0-18z"
              fill="url(#av-flame-inner)"
            />
            <Face cy={64} spread={8} scale={0.9} />
          </g>
        </>
      )}

      {id === 'sun' && (
        <>
          <Bg name="sun" from="#C9EDFF" to="#6CC5F5" />
          <defs>
            <radialGradient id="av-sun-body" cx="40%" cy="35%" r="75%">
              <stop offset="0%" stopColor="#FFF3B0" />
              <stop offset="60%" stopColor="#FFC83D" />
              <stop offset="100%" stopColor="#FF9F1A" />
            </radialGradient>
          </defs>
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 50 50;360 50 50"
              dur="14s"
              repeatCount="indefinite"
            />
            {Array.from({ length: 12 }, (_, i) => (
              <rect
                key={i}
                x="47.5"
                y="9"
                width="5"
                height="12"
                rx="2.5"
                fill="#FFB300"
                transform={`rotate(${i * 30} 50 50)`}
              />
            ))}
          </g>
          <circle cx="50" cy="50" r="24" fill="url(#av-sun-body)" />
          <Face cy={47} scale={1.05} />
        </>
      )}

      {id === 'star' && (
        <>
          <Bg name="star" from="#E3D7FF" to="#9B7CF0" />
          <defs>
            <linearGradient id="av-star-body" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFE98A" />
              <stop offset="100%" stopColor="#F5B301" />
            </linearGradient>
          </defs>
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="-8 50 54;8 50 54;-8 50 54"
              dur="3s"
              repeatCount="indefinite"
            />
            <polygon
              points={starPoints}
              fill="url(#av-star-body)"
              stroke="#D99A00"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <Face cy={52} spread={7} scale={0.8} />
          </g>
          <Sparkle cx={18} cy={22} begin="0s" />
          <Sparkle cx={84} cy={30} begin="0.7s" />
          <Sparkle cx={80} cy={82} begin="1.3s" />
        </>
      )}

      {id === 'crown' && (
        <>
          <Bg name="crown" from="#D3F5E1" to="#6FD3A0" />
          <defs>
            <linearGradient id="av-crown-body" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFE08A" />
              <stop offset="100%" stopColor="#F5B301" />
            </linearGradient>
          </defs>
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0;0 -3;0 0"
              dur="1.8s"
              repeatCount="indefinite"
            />
            <path
              d="M20 66 14 30 34 46 50 22 66 46 86 30 80 66Z"
              fill="url(#av-crown-body)"
              stroke="#D99A00"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <rect x="20" y="66" width="60" height="12" rx="4" fill="#1A2A4A" />
            <circle cx="14" cy="30" r="4" fill="#FF6B1A" />
            <circle cx="50" cy="22" r="4" fill="#FF6B1A" />
            <circle cx="86" cy="30" r="4" fill="#FF6B1A" />
            <circle cx="35" cy="72" r="2.2" fill="#FFD75E" />
            <circle cx="50" cy="72" r="2.2" fill="#FFD75E" />
            <circle cx="65" cy="72" r="2.2" fill="#FFD75E" />
            <Face cy={54} scale={0.9} />
          </g>
        </>
      )}
    </svg>
  )
}