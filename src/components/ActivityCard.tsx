import { useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../hooks/useRealtimeRefresh'
import { Activity } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { DonutCard, DonutChart } from './DonutChart'
import type { DonutSegment } from './DonutChart'

interface StatusRow {
  status: string
}

export default function ActivityCard() {
  const [segments, setSegments] = useState<DonutSegment[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [liveTick, setLiveTick] = useState(0)

  useRealtimeRefresh(['reservations', 'open_play_requests'], () =>
    setLiveTick((t) => t + 1),
  )

  useEffect(() => {
    Promise.all([
      supabase.from('reservations').select('status'),
      supabase.from('open_play_requests').select('status'),
    ]).then(([rentals, openPlay]) => {
      const failure = rentals.error ?? openPlay.error
      if (failure) setError(failure.message)

      const rows = [
        ...((rentals.data as StatusRow[]) ?? []),
        ...((openPlay.data as StatusRow[]) ?? []),
      ]
      const count = (...statuses: string[]) =>
        rows.filter((row) => statuses.includes(row.status)).length

      setSegments([
        { label: 'Approved', value: count('confirmed'), color: '#10B981' },
        {
          label: 'Needs approval',
          value: count('awaiting_confirmation'),
          color: '#F5B301',
        },
        {
          label: 'Awaiting payment',
          value: count('awaiting_payment'),
          color: '#FF6B1A',
        },
        {
          label: 'Rejected / cancelled',
          value: count('rejected', 'cancelled'),
          color: '#94A3B8',
        },
      ])
    })
  }, [liveTick])

  const total = segments?.reduce((sum, s) => sum + s.value, 0) ?? 0

  return (
    <DonutCard
      title="Requests"
      subtitle="Rentals and open play"
      icon={Activity}
      tone="bg-orange-500/15 text-orange-600"
    >
      {error && (
        <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}
      {segments ? (
        <DonutChart
          segments={segments}
          centerValue={String(total)}
          centerLabel="Total requests"
        />
      ) : (
        <p className="text-sm text-slate-500">Loading...</p>
      )}
    </DonutCard>
  )
}