import { useEffect, useState } from 'react'
import { CalendarDays, CalendarRange, Coins, Receipt } from 'lucide-react'
import { supabase } from '../lib/supabase'

interface RevenueSummary {
  today_total: number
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

export default function RevenueSection() {
  const [summary, setSummary] = useState<RevenueSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase.rpc('get_revenue_summary').then(({ data, error: rpcError }) => {
      if (rpcError) setError(rpcError.message)
      const row = (data as RevenueSummary[] | null)?.[0] ?? null
      setSummary(row)
      setLoading(false)
    })
  }, [])

  const cards = summary
    ? [
        {
          label: 'Today',
          value: summary.today_total,
          icon: CalendarDays,
          tone: 'bg-gold-400/20 text-gold-600',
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

  const total =
    summary === null
      ? 0
      : Number(summary.rental_total) +
        Number(summary.open_play_total) +
        Number(summary.paddle_total)

  const breakdown = summary
    ? [
        {
          label: 'Court rentals',
          value: Number(summary.rental_total),
          bar: 'bg-gold-500',
        },
        {
          label: 'Open play',
          value: Number(summary.open_play_total),
          bar: 'bg-orange-500',
        },
        {
          label: 'Paddle rentals',
          value: Number(summary.paddle_total),
          bar: 'bg-navy-700',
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
          Counts approved payments only. Dates use the approval time.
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
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {cards.map(({ label, value, icon: Icon, tone }) => (
              <div
                key={label}
                className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${tone}`}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-sm text-slate-500">{label}</p>
                    <p className="font-display text-2xl font-bold text-navy-900">
                      {formatPeso(value)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 animate-fade-up rounded-2xl border border-cream-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                <Receipt className="h-4 w-4 text-orange-500" />
                Revenue breakdown
              </p>
              <p className="text-sm text-slate-500">
                {summary.approved_count} approved transactions
              </p>
            </div>

            <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-cream-200">
              {total > 0 &&
                breakdown.map((item) => (
                  <div
                    key={item.label}
                    className={item.bar}
                    style={{ width: `${(item.value / total) * 100}%` }}
                  />
                ))}
            </div>

            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {breakdown.map((item) => (
                <li key={item.label} className="flex items-center gap-3">
                  <span className={`h-3 w-3 rounded-full ${item.bar}`} />
                  <div>
                    <p className="text-xs text-slate-500">{item.label}</p>
                    <p className="text-sm font-semibold text-navy-900">
                      {formatPeso(item.value)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : null}
    </section>
  )
}