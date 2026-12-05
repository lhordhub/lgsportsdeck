interface RankBadgeProps {
  badge: number
  className?: string
}

type Emblem =
  | 'dot'
  | 'chevron1'
  | 'chevron2'
  | 'chevron3'
  | 'star'
  | 'stars3'
  | 'none'

interface Tier {
  rim: [string, string]
  face: [string, string]
  ink: string
  emblem: Emblem
  wings: 0 | 1 | 2
  crown: boolean
  gem: string | null
  aura: string | null
  sparkle: boolean
  shine: boolean
}

const tiers: Tier[] = [
  {
    rim: ['#CBD5E1', '#64748B'],
    face: ['#F1F5F9', '#CBD5E1'],
    ink: '#64748B',
    emblem: 'dot',
    wings: 0,
    crown: false,
    gem: null,
    aura: null,
    sparkle: false,
    shine: false,
  },
  {
    rim: ['#E3A266', '#8A4B1F'],
    face: ['#F2C79A', '#C98544'],
    ink: '#6B3A14',
    emblem: 'chevron1',
    wings: 0,
    crown: false,
    gem: null,
    aura: null,
    sparkle: false,
    shine: false,
  },
  {
    rim: ['#E3A266', '#8A4B1F'],
    face: ['#F2C79A', '#C98544'],
    ink: '#6B3A14',
    emblem: 'chevron2',
    wings: 0,
    crown: false,
    gem: null,
    aura: null,
    sparkle: false,
    shine: false,
  },
  {
    rim: ['#F1F5F9', '#94A3B8'],
    face: ['#FFFFFF', '#CBD5E1'],
    ink: '#64748B',
    emblem: 'chevron3',
    wings: 0,
    crown: false,
    gem: null,
    aura: null,
    sparkle: false,
    shine: false,
  },
  {
    rim: ['#F1F5F9', '#94A3B8'],
    face: ['#FFFFFF', '#CBD5E1'],
    ink: '#64748B',
    emblem: 'star',
    wings: 0,
    crown: false,
    gem: null,
    aura: null,
    sparkle: false,
    shine: false,
  },
  {
    rim: ['#FFE08A', '#D99A00'],
    face: ['#FFF3B0', '#F5B301'],
    ink: '#8A5A00',
    emblem: 'star',
    wings: 0,
    crown: false,
    gem: null,
    aura: null,
    sparkle: false,
    shine: false,
  },
  {
    rim: ['#FFE08A', '#D99A00'],
    face: ['#FFF3B0', '#F5B301'],
    ink: '#8A5A00',
    emblem: 'stars3',
    wings: 1,
    crown: false,
    gem: null,
    aura: null,
    sparkle: false,
    shine: false,
  },
  {
    rim: ['#FFE08A', '#D99A00'],
    face: ['#FFF3B0', '#F5B301'],
    ink: '#8A5A00',
    emblem: 'star',
    wings: 1,
    crown: true,
    gem: null,
    aura: null,
    sparkle: false,
    shine: false,
  },
  {
    rim: ['#99F6E4', '#0F766E'],
    face: ['#CCFBF1', '#2DD4BF'],
    ink: '#0F766E',
    emblem: 'none',
    wings: 2,
    crown: true,
    gem: '#0EA5E9',
    aura: null,
    sparkle: false,
    shine: false,
  },
  {
    rim: ['#DDD6FE', '#6D28D9'],
    face: ['#EDE9FE', '#8B5CF6'],
    ink: '#4C1D95',
    emblem: 'none',
    wings: 2,
    crown: true,
    gem: '#F472B6',
    aura: null,
    sparkle: true,
    shine: false,
  },
  {
    rim: ['#BAE6FD', '#0284C7'],
    face: ['#E0F2FE', '#38BDF8'],
    ink: '#075985',
    emblem: 'none',
    wings: 2,
    crown: true,
    gem: '#0EA5E9',
    aura: '#38BDF8',
    sparkle: true,
    shine: true,
  },
  {
    rim: ['#FFD75E', '#FF6B1A'],
    face: ['#FFF3B0', '#FF8A47'],
    ink: '#9A3412',
    emblem: 'none',
    wings: 2,
    crown: true,
    gem: '#EF4444',
    aura: '#FF6B1A',
    sparkle: true,
    shine: true,
  },
]

const OUTER =
  'M50 24 L72 31 V52 C72 68 62 78 50 84 C38 78 28 68 28 52 V31 Z'
const INNER =
  'M50 28.5 L68 34.5 V52 C68 65 60 73.5 50 78.5 C40 73.5 32 65 32 52 V34.5 Z'
const WING =
  'M28 36 C18 28 8 30 2 42 C9 41 14 43 17 47 C9 48 4 53 2 62 C9 58 15 58 19 61 C13 64 10 70 10 78 C17 72 23 71 28 72 Z'

function starPoints(cx: number, cy: number, outer: number, inner: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? outer : inner
    const angle = (-90 + i * 36) * (Math.PI / 180)
    return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`
  }).join(' ')
}

function Sparkle({ cx, cy, begin }: { cx: number; cy: number; begin: string }) {
  return (
    <circle cx={cx} cy={cy} r="2" fill="#FFFFFF">
      <animate
        attributeName="opacity"
        values="0;1;0"
        dur="2s"
        begin={begin}
        repeatCount="indefinite"
      />
      <animate
        attributeName="r"
        values="0.5;2.8;0.5"
        dur="2s"
        begin={begin}
        repeatCount="indefinite"
      />
    </circle>
  )
}

export default function RankBadge({ badge, className }: RankBadgeProps) {
  if (badge < 1 || badge > tiers.length) {
    return (
      <svg
        viewBox="0 0 100 100"
        className={className}
        role="img"
        aria-label="Unranked"
      >
        <path
          d={OUTER}
          fill="#F1F5F9"
          stroke="#94A3B8"
          strokeWidth="3"
          strokeDasharray="5 4"
          strokeLinejoin="round"
        />
        <text
          x="50"
          y="62"
          textAnchor="middle"
          fontSize="28"
          fontWeight="700"
          fill="#94A3B8"
        >
          ?
        </text>
      </svg>
    )
  }

  const tier = tiers[badge - 1]
  const id = `rb${badge}`
  const wingScale = tier.wings === 2 ? 1 : 0.78

  let emblem = null
  if (tier.emblem === 'dot') {
    emblem = <circle cx="50" cy="54" r="6.5" fill={tier.ink} opacity="0.75" />
  } else if (
    tier.emblem === 'chevron1' ||
    tier.emblem === 'chevron2' ||
    tier.emblem === 'chevron3'
  ) {
    const count = Number(tier.emblem.slice(-1))
    const top = 54 - count * 4
    emblem = (
      <g
        fill="none"
        stroke={tier.ink}
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {Array.from({ length: count }, (_, i) => (
          <path
            key={i}
            d={`M40 ${top + i * 8} L50 ${top + i * 8 + 8} L60 ${top + i * 8}`}
          />
        ))}
      </g>
    )
  } else if (tier.emblem === 'star') {
    emblem = (
      <polygon
        points={starPoints(50, 54, 13, 5.5)}
        fill={tier.ink}
        stroke={tier.ink}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    )
  } else if (tier.emblem === 'stars3') {
    emblem = (
      <g fill={tier.ink} stroke={tier.ink} strokeWidth="1" strokeLinejoin="round">
        <polygon points={starPoints(50, 48, 7.5, 3.2)} />
        <polygon points={starPoints(41, 61, 6, 2.6)} />
        <polygon points={starPoints(59, 61, 6, 2.6)} />
      </g>
    )
  }

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-label={`Rank badge ${badge}`}
    >
      <defs>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={tier.rim[0]} />
          <stop offset="100%" stopColor={tier.rim[1]} />
        </linearGradient>
        <linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={tier.face[0]} />
          <stop offset="100%" stopColor={tier.face[1]} />
        </linearGradient>
        <radialGradient id={`${id}-aura`}>
          <stop offset="0%" stopColor={tier.aura ?? '#ffffff'} stopOpacity="0.6" />
          <stop offset="100%" stopColor={tier.aura ?? '#ffffff'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rb-crown" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE08A" />
          <stop offset="100%" stopColor="#D99A00" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <path d={INNER} />
        </clipPath>
      </defs>

      {tier.aura && (
        <circle cx="50" cy="54" r="44" fill={`url(#${id}-aura)`}>
          <animate
            attributeName="r"
            values="40;47;40"
            dur="2.6s"
            repeatCount="indefinite"
          />
        </circle>
      )}

      {tier.wings > 0 && (
        <>
          <g transform={`translate(28 52) scale(${wingScale}) translate(-28 -52)`}>
            <path
              d={WING}
              fill={`url(#${id}-rim)`}
              stroke={tier.ink}
              strokeOpacity="0.35"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </g>
          <g
            transform={`translate(72 52) scale(${wingScale}) translate(-72 -52) translate(100 0) scale(-1 1)`}
          >
            <path
              d={WING}
              fill={`url(#${id}-rim)`}
              stroke={tier.ink}
              strokeOpacity="0.35"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </g>
        </>
      )}

      <path
        d={OUTER}
        fill={`url(#${id}-rim)`}
        stroke={tier.ink}
        strokeOpacity="0.4"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d={INNER} fill={`url(#${id}-face)`} />

      {emblem}

      {tier.gem && (
        <g>
          <polygon
            points="50,42 62,54 50,68 38,54"
            fill={tier.gem}
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon points="50,42 62,54 50,54" fill="#FFFFFF" opacity="0.35" />
        </g>
      )}

      {tier.shine && (
        <g clipPath={`url(#${id}-clip)`}>
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="-50 0;60 0"
              dur="3s"
              repeatCount="indefinite"
            />
            <rect
              x="20"
              y="20"
              width="12"
              height="70"
              fill="#FFFFFF"
              opacity="0.55"
              transform="rotate(20 50 54)"
            />
          </g>
        </g>
      )}

      {tier.crown && (
        <g>
          <path
            d="M37 24 L39 10 L45 17 L50 6 L55 17 L61 10 L63 24 Z"
            fill="url(#rb-crown)"
            stroke="#B87500"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <circle cx="39" cy="10" r="2.2" fill={tier.gem ?? '#FF6B1A'} />
          <circle cx="50" cy="6" r="2.2" fill={tier.gem ?? '#FF6B1A'} />
          <circle cx="61" cy="10" r="2.2" fill={tier.gem ?? '#FF6B1A'} />
        </g>
      )}

      {tier.sparkle && (
        <>
          <Sparkle cx={12} cy={22} begin="0s" />
          <Sparkle cx={90} cy={26} begin="0.7s" />
          <Sparkle cx={82} cy={90} begin="1.3s" />
        </>
      )}
    </svg>
  )
}