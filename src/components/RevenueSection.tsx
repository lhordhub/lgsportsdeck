import { useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../hooks/useRealtimeRefresh'
import {
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Coins,
  Receipt,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { DonutCard, DonutChart } from './DonutChart'
import RevenueCharts from './RevenueCharts'
import SportRevenueCard from './SportRevenueCard'

interface RevenueSummary {
  today_total: number
  week_total: number
  month_total: number
  all_total: number
  rental_total: number
  open_play_total: number
  paddle_total: number
  approved_count: number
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

export default function RevenueSection() {
  const [summary, setSummary] = useState<RevenueSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [liveTick, setLiveTick] = useState(0)

  useRealtimeRefresh(
    ['reservations', 'open_play_requests', 'refunds'],
    () => setLiveTick((t) => t + 1),
  )

  useEffect(() => {
    supabase.rpc('get_revenue_summary').then(({ data, error: rpcError }) => {
      if (rpcError) setError(rpcError.message)
      setSummary((data as RevenueSummary[] | null)?.[0] ?? null)
      setLoading(false)
    })
  }, [liveTick])

  const periods = summary
    ? [
        {
          label: 'Today',
          value: summary.today_total,
          icon: CalendarDays,
          tone: 'bg-gold-400/20 text-gold-600',
        },
        {
          label: 'This week',
          value: summary.week_total,
          icon: CalendarClock,
          tone: 'bg-navy-900/10 text-navy-800',
        },
        {
          label: 'This month',
          value: summary.month_total,
          icon: CalendarRange,
          tone: 'bg-orange-500/15 text-orange-600',
        },
        {
          label: 'All time',
          value: summary.all_total,
          icon: Coins,
          tone: 'bg-emerald-500/15 text-emerald-600',
        },
      ]
    : []

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-xl font-bold text-navy-900">
          Revenue <span className="text-brand-gradient">overview</span>
        </h2>
        <p className="text-xs text-slate-400">
          Counts approved payments only. Dates use the approval time. Weeks run
          Monday to Sunday.
        </p>
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {loading ? (
        <p className="mt-4 text-slate-500">Loading...</p>
      ) : summary ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <DonutCard
              title="Revenue breakdown"
              subtitle={`${summary.approved_count} approved transactions`}
              icon={Receipt}
              tone="bg-gold-400/20 text-gold-600"
            >
              <DonutChart
                segments={[
                  {
                    label: 'Court rentals',
                    value: Number(summary.rental_total),
                    color: '#F5B301',
                  },
                  {
                    label: 'Open play',
                    value: Number(summary.open_play_total),
                    color: '#FF6B1A',
                  },
                  {
                    label: 'Paddle rentals',
                    value: Number(summary.paddle_total),
                    color: '#1A2A4A',
                  },
                ]}
                centerValue={formatCompact(Number(summary.all_total))}
                centerLabel="All time"
                formatValue={formatPeso}
              />
            </DonutCard>
          </div>

          <div className="grid gap-3 lg:col-span-2">
            {periods.map(({ label, value, icon: Icon, tone }) => (
              <div
                key={label}
                className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm text-slate-500">{label}</p>
                    <p className="font-display text-xl font-bold text-navy-900">
                      {formatPeso(value)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <RevenueCharts />

      <div className="mt-6">
        <SportRevenueCard />
      </div>
    </section>
  )
}