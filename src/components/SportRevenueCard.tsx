import { useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../hooks/useRealtimeRefresh'
import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Swords } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { DonutCard } from './DonutChart'
import { BadmintonIcon, PickleballIcon } from './SportIcons'

interface SportRow {
  m_month: number
  m_sport: 'pickleball' | 'badminton'
  m_total: number
  m_games: number
}

const PICKLEBALL_COLOR = '#F5B301'
const BADMINTON_COLOR = '#1A2A4A'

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

function currentYear() {
  return new Date(Date.now() + 8 * 60 * 60 * 1000).getUTCFullYear()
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

function SplitBar({
  pickleball,
  badminton,
}: {
  pickleball: number
  badminton: number
}) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 50)
    return () => clearTimeout(timer)
  }, [])

  const total = pickleball + badminton
  const pickleballPercent = total > 0 ? (pickleball / total) * 100 : 0

  return (
    <div className="flex h-4 overflow-hidden rounded-full bg-cream-200">
      {total > 0 && (
        <>
          <div
            style={{
              width: ready ? `${pickleballPercent}%` : '0%',
              backgroundColor: PICKLEBALL_COLOR,
              transition: 'width 0.9s ease',
            }}
          />
          <div
            style={{
              width: ready ? `${100 - pickleballPercent}%` : '0%',
              backgroundColor: BADMINTON_COLOR,
              transition: 'width 0.9s ease',
            }}
          />
        </>
      )}
    </div>
  )
}

function SportPanel({
  name,
  icon,
  tone,
  total,
  games,
  share,
  leading,
}: {
  name: string
  icon: ReactNode
  tone: string
  total: number
  games: number
  share: number
  leading: boolean
}) {
  return (
    <div
      className={`rounded-2xl border bg-cream-50 p-4 ${
        leading
          ? 'border-orange-500 ring-4 ring-orange-500/15'
          : 'border-cream-200'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-3">
          <span
            className={`flex h-11 w-11 items-center justify-center rounded-full ${tone}`}
          >
            {icon}
          </span>
          <span className="text-base font-bold text-navy-900">{name}</span>
        </span>
        {leading && (
          <span className="bg-brand-gradient rounded-full px-3 py-1 text-xs font-bold text-navy-900">
            Leading
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-2xl font-bold text-navy-900">
        {formatPeso(total)}
      </p>
      <p className="text-sm text-slate-500">
        {games} {games === 1 ? 'game' : 'games'} · {Math.round(share)}% share
      </p>
    </div>
  )
}

function GroupedBars({
  pickleball,
  badminton,
}: {
  pickleball: number[]
  badminton: number[]
}) {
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
  const max = niceMax(Math.max(0, ...pickleball, ...badminton))
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i)
  const groupW = plotW / 12
  const barW = Math.min(14, groupW * 0.3)
  const gap = 3
  const inner = barW * 2 + gap
  const series = [
    { label: 'Pickleball', color: PICKLEBALL_COLOR, values: pickleball },
    { label: 'Badminton', color: BADMINTON_COLOR, values: badminton },
  ]

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label="Pickleball and badminton revenue by month"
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
              className="fill-slate-500 text-[10px]"
            >
              {formatCompact(tick)}
            </text>
          </g>
        )
      })}

      {SHORT_MONTHS.map((label, i) => {
        const startX = L + groupW * i + (groupW - inner) / 2
        return (
          <g key={label}>
            {series.map((s, si) => {
              const value = s.values[i]
              if (value <= 0) return null
              const h = Math.max((value / max) * plotH, 2)
              return (
                <rect
                  key={s.label}
                  x={startX + si * (barW + gap)}
                  y={T + plotH - h}
                  width={barW}
                  height={h}
                  rx="3"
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

export default function SportRevenueCard() {
  const [thisYear] = useState(currentYear)
  const [year, setYear] = useState(thisYear)
  const [rows, setRows] = useState<SportRow[]>([])
  const [loadedYear, setLoadedYear] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [liveTick, setLiveTick] = useState(0)

  useRealtimeRefresh(['reservations', 'open_play_requests'], () =>
    setLiveTick((t) => t + 1),
  )

  const loading = loadedYear !== year

  useEffect(() => {
    let cancelled = false
    supabase
      .rpc('get_sport_revenue', { p_year: year })
      .then(({ data, error: rpcError }) => {
        if (cancelled) return
        setError(rpcError ? rpcError.message : null)
        setRows((data as SportRow[] | null) ?? [])
        setLoadedYear(year)
      })
    return () => {
      cancelled = true
    }
  }, [year, liveTick])

  const monthly = (sport: 'pickleball' | 'badminton') =>
    Array.from({ length: 12 }, (_, i) =>
      Number(
        rows.find((r) => r.m_month === i + 1 && r.m_sport === sport)
          ?.m_total ?? 0,
      ),
    )

  const gamesFor = (sport: 'pickleball' | 'badminton') =>
    rows
      .filter((r) => r.m_sport === sport)
      .reduce((sum, r) => sum + Number(r.m_games), 0)

  const pickleballMonthly = monthly('pickleball')
  const badmintonMonthly = monthly('badminton')
  const pickleballTotal = pickleballMonthly.reduce((a, b) => a + b, 0)
  const badmintonTotal = badmintonMonthly.reduce((a, b) => a + b, 0)
  const total = pickleballTotal + badmintonTotal
  const pickleballShare = total > 0 ? (pickleballTotal / total) * 100 : 0
  const badmintonShare = total > 0 ? (badmintonTotal / total) * 100 : 0

  return (
    <DonutCard
      title="Pickleball vs Badminton"
      subtitle="Approved court rentals, including paddle fees"
      icon={Swords}
      tone="bg-navy-900/10 text-navy-800"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setYear((y) => y - 1)}
            aria-label="Previous year"
            className="rounded-xl border border-slate-200 bg-white p-2 text-navy-800 transition hover:border-orange-500"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <p className="min-w-20 text-center font-display text-sm font-bold text-navy-900">
            {year}
          </p>
          <button
            type="button"
            onClick={() => setYear((y) => y + 1)}
            disabled={year >= thisYear}
            aria-label="Next year"
            className="rounded-xl border border-slate-200 bg-white p-2 text-navy-800 transition hover:border-orange-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <p className="text-sm font-semibold text-navy-900">
          {formatPeso(total)}
        </p>
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {loading ? (
        <p className="py-16 text-center text-sm text-slate-500">Loading...</p>
      ) : (
        <div key={`sport-${year}`}>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <SportPanel
              name="Pickleball"
              icon={<PickleballIcon className="h-6 w-6" />}
              tone="bg-gold-400/20 text-gold-600"
              total={pickleballTotal}
              games={gamesFor('pickleball')}
              share={pickleballShare}
              leading={total > 0 && pickleballTotal > badmintonTotal}
            />
            <SportPanel
              name="Badminton"
              icon={<BadmintonIcon className="h-6 w-6" />}
              tone="bg-navy-900/10 text-navy-800"
              total={badmintonTotal}
              games={gamesFor('badminton')}
              share={badmintonShare}
              leading={total > 0 && badmintonTotal > pickleballTotal}
            />
          </div>

          <div className="mt-5">
            <SplitBar pickleball={pickleballTotal} badminton={badmintonTotal} />
            {total === 0 && (
              <p className="mt-2 text-center text-xs text-slate-400">
                No approved rentals in {year} yet.
              </p>
            )}
          </div>

          <div className="mt-6">
            <GroupedBars
              pickleball={pickleballMonthly}
              badminton={badmintonMonthly}
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-4 text-sm text-navy-800">
            <span className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: PICKLEBALL_COLOR }}
              />
              Pickleball
            </span>
            <span className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: BADMINTON_COLOR }}
              />
              Badminton
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Open play is not included, because open play requests do not record
            a sport.
          </p>
        </div>
      )}
    </DonutCard>
  )
}