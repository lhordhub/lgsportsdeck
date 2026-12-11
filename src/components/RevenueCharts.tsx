import { useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../hooks/useRealtimeRefresh'
import { BarChart3, ChevronLeft, ChevronRight, TrendingUp } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { DonutCard } from './DonutChart'

interface ChartRow {
  scope: 'week' | 'month'
  bucket: number
  rental_total: number
  open_play_total: number
}

interface Series {
  label: string
  color: string
  values: number[]
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

const RENTAL_COLOR = '#F5B301'
const OPEN_PLAY_COLOR = '#FF6B1A'

function currentYearMonth() {
  const d = new Date(Date.now() + 8 * 60 * 60 * 1000)
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 }
}

function formatPeso(value: number) {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatCompact(value: number) {
  if (value >= 1_000_000) return `₱${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `₱${(value / 1_000).toFixed(1)}K`
  return `₱${Math.round(value)}`
}

function niceMax(value: number) {
  if (value <= 0) return 100
  const exponent = Math.pow(10, Math.floor(Math.log10(value)))
  const fraction = value / exponent
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10
  return nice * exponent
}

function Legend() {
  return (
    <div className="flex flex-wrap gap-4 text-sm text-navy-800">
      <span className="flex items-center gap-2">
        <span
          className="h-3 w-3 rounded-full"
          style={{ backgroundColor: RENTAL_COLOR }}
        />
        Court rentals
      </span>
      <span className="flex items-center gap-2">
        <span
          className="h-3 w-3 rounded-full"
          style={{ backgroundColor: OPEN_PLAY_COLOR }}
        />
        Open play
      </span>
    </div>
  )
}

function BarChart({ labels, series }: { labels: string[]; series: Series[] }) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 50)
    return () => clearTimeout(timer)
  }, [])

  const W = 420
  const H = 240
  const L = 50
  const R = 10
  const T = 14
  const B = 30
  const plotW = W - L - R
  const plotH = H - T - B
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)))
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i)
  const groupW = plotW / labels.length
  const barW = Math.min(26, groupW * 0.28)
  const gap = 4
  const groupInner = series.length * barW + (series.length - 1) * gap

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label="Revenue bar graph"
    >
      {ticks.map((tick, index) => {
        const y = T + plotH - (tick / max) * plotH
        return (
          <g key={index}>
            <line
              x1={L}
              x2={W - R}
              y1={y}
              y2={y}
              stroke="#F4E9D1"
              strokeWidth="1"
            />
            <text
              x={L - 6}
              y={y + 3}
              textAnchor="end"
              className="fill-slate-500 text-[9px]"
            >
              {formatCompact(tick)}
            </text>
          </g>
        )
      })}

      {labels.map((label, i) => {
        const groupX = L + groupW * i + (groupW - groupInner) / 2
        return (
          <g key={label}>
            {series.map((s, si) => {
              const value = s.values[i]
              if (value <= 0) return null
              const h = Math.max((value / max) * plotH, 2)
              return (
                <rect
                  key={s.label}
                  x={groupX + si * (barW + gap)}
                  y={T + plotH - h}
                  width={barW}
                  height={h}
                  rx="4"
                  fill={s.color}
                  style={{
                    transformBox: 'fill-box',
                    transformOrigin: 'center bottom',
                    transform: ready ? 'scaleY(1)' : 'scaleY(0)',
                    transition: 'transform 0.8s ease',
                  }}
                >
                  <title>{`${label} ${s.label}: ${formatPeso(value)}`}</title>
                </rect>
              )
            })}
            <text
              x={L + groupW * i + groupW / 2}
              y={H - 10}
              textAnchor="middle"
              className="fill-slate-500 text-[10px]"
            >
              {label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function LineChart({ labels, series }: { labels: string[]; series: Series[] }) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 50)
    return () => clearTimeout(timer)
  }, [])

  const W = 620
  const H = 260
  const L = 52
  const R = 16
  const T = 16
  const B = 30
  const plotW = W - L - R
  const plotH = H - T - B
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)))
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i)
  const xFor = (i: number) => L + (plotW * i) / (labels.length - 1)
  const yFor = (value: number) => T + plotH - (value / max) * plotH

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label="Revenue line graph"
    >
      {ticks.map((tick, index) => {
        const y = yFor(tick)
        return (
          <g key={index}>
            <line
              x1={L}
              x2={W - R}
              y1={y}
              y2={y}
              stroke="#F4E9D1"
              strokeWidth="1"
            />
            <text
              x={L - 6}
              y={y + 3}
              textAnchor="end"
              className="fill-slate-500 text-[10px]"
            >
              {formatCompact(tick)}
            </text>
          </g>
        )
      })}

      {labels.map((label, i) => (
        <text
          key={label}
          x={xFor(i)}
          y={H - 10}
          textAnchor="middle"
          className="fill-slate-500 text-[10px]"
        >
          {label}
        </text>
      ))}

      {series.map((s) => {
        const path = s.values
          .map((value, i) => `${i === 0 ? 'M' : 'L'}${xFor(i)} ${yFor(value)}`)
          .join(' ')
        return (
          <g key={s.label}>
            <path
              d={path}
              fill="none"
              stroke={s.color}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={ready ? 0 : 1}
              style={{ transition: 'stroke-dashoffset 1.2s ease' }}
            />
            {s.values.map((value, i) => (
              <circle
                key={labels[i]}
                cx={xFor(i)}
                cy={yFor(value)}
                r="4"
                fill="#FFFFFF"
                stroke={s.color}
                strokeWidth="2.5"
                style={{
                  opacity: ready ? 1 : 0,
                  transition: 'opacity 0.6s ease 0.8s',
                }}
              >
                <title>{`${labels[i]} ${s.label}: ${formatPeso(value)}`}</title>
              </circle>
            ))}
          </g>
        )
      })}
    </svg>
  )
}

function NavButton({
  onClick,
  disabled,
  label,
  children,
}: {
  onClick: () => void
  disabled?: boolean
  label: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="rounded-xl border border-slate-200 bg-white p-2 text-navy-800 transition hover:border-orange-500 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  )
}

export default function RevenueCharts() {
  const [today] = useState(currentYearMonth)
  const [period, setPeriod] = useState(today)
  const [rows, setRows] = useState<ChartRow[]>([])
  const [loadedKey, setLoadedKey] = useState('')
  const [error, setError] = useState<string | null>(null)

  const [liveTick, setLiveTick] = useState(0)

  useRealtimeRefresh(
    ['reservations', 'open_play_requests', 'refunds'],
    () => setLiveTick((t) => t + 1),
  )

  const key = `${period.year}-${period.month}`
  const loading = loadedKey !== key

  useEffect(() => {
    let cancelled = false
    supabase
      .rpc('get_revenue_chart_data', {
        p_year: period.year,
        p_month: period.month,
      })
      .then(({ data, error: rpcError }) => {
        if (cancelled) return
        setError(rpcError ? rpcError.message : null)
        setRows((data as ChartRow[] | null) ?? [])
        setLoadedKey(`${period.year}-${period.month}`)
      })
    return () => {
      cancelled = true
    }
  }, [period, liveTick])

  function shiftMonth(delta: number) {
    setPeriod((p) => {
      let month = p.month + delta
      let year = p.year
      if (month < 1) {
        month = 12
        year -= 1
      } else if (month > 12) {
        month = 1
        year += 1
      }
      return { year, month }
    })
  }

  function shiftYear(delta: number) {
    setPeriod((p) => ({ ...p, year: p.year + delta }))
  }

  const pick = (
    scope: 'week' | 'month',
    count: number,
    field: 'rental_total' | 'open_play_total',
  ) =>
    Array.from({ length: count }, (_, i) =>
      Number(
        rows.find((r) => r.scope === scope && r.bucket === i + 1)?.[field] ?? 0,
      ),
    )

  const weekSeries: Series[] = [
    {
      label: 'Court rentals',
      color: RENTAL_COLOR,
      values: pick('week', 4, 'rental_total'),
    },
    {
      label: 'Open play',
      color: OPEN_PLAY_COLOR,
      values: pick('week', 4, 'open_play_total'),
    },
  ]

  const monthSeries: Series[] = [
    {
      label: 'Court rentals',
      color: RENTAL_COLOR,
      values: pick('month', 12, 'rental_total'),
    },
    {
      label: 'Open play',
      color: OPEN_PLAY_COLOR,
      values: pick('month', 12, 'open_play_total'),
    },
  ]

  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
  const monthTotal = sum(weekSeries[0].values) + sum(weekSeries[1].values)
  const yearTotal = sum(monthSeries[0].values) + sum(monthSeries[1].values)

  const monthNextDisabled =
    period.year * 12 + period.month >= today.year * 12 + today.month
  const yearNextDisabled = period.year >= today.year

  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-2">
      <DonutCard
        title="Monthly revenue"
        subtitle="Week 1 to Week 4, rentals and open play"
        icon={BarChart3}
        tone="bg-gold-400/20 text-gold-600"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <NavButton onClick={() => shiftMonth(-1)} label="Previous month">
              <ChevronLeft className="h-4 w-4" />
            </NavButton>
            <p className="min-w-36 text-center font-display text-sm font-bold text-navy-900">
              {MONTH_NAMES[period.month - 1]} {period.year}
            </p>
            <NavButton
              onClick={() => shiftMonth(1)}
              disabled={monthNextDisabled}
              label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </NavButton>
          </div>
          <p className="text-sm font-semibold text-navy-900">
            {formatPeso(monthTotal)}
          </p>
        </div>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="mt-4">
          {loading ? (
            <p className="py-16 text-center text-sm text-slate-500">
              Loading...
            </p>
          ) : (
            <BarChart
              key={`bar-${loadedKey}`}
              labels={['Week 1', 'Week 2', 'Week 3', 'Week 4']}
              series={weekSeries}
            />
          )}
        </div>

        <div className="mt-3">
          <Legend />
          <p className="mt-2 text-xs text-slate-400">
            Week 4 covers day 22 to the end of the month. Amounts include
            paddle rentals.
          </p>
        </div>
      </DonutCard>

      <DonutCard
        title="Yearly revenue"
        subtitle="January to December, rentals and open play"
        icon={TrendingUp}
        tone="bg-orange-500/15 text-orange-600"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <NavButton onClick={() => shiftYear(-1)} label="Previous year">
              <ChevronLeft className="h-4 w-4" />
            </NavButton>
            <p className="min-w-20 text-center font-display text-sm font-bold text-navy-900">
              {period.year}
            </p>
            <NavButton
              onClick={() => shiftYear(1)}
              disabled={yearNextDisabled}
              label="Next year"
            >
              <ChevronRight className="h-4 w-4" />
            </NavButton>
          </div>
          <p className="text-sm font-semibold text-navy-900">
            {formatPeso(yearTotal)}
          </p>
        </div>

        <div className="mt-4">
          {loading ? (
            <p className="py-16 text-center text-sm text-slate-500">
              Loading...
            </p>
          ) : (
            <LineChart
              key={`line-${loadedKey}`}
              labels={SHORT_MONTHS}
              series={monthSeries}
            />
          )}
        </div>

        <div className="mt-3">
          <Legend />
        </div>
      </DonutCard>
    </div>
  )
}