import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Flame,
  Medal,
  Percent,
  Star,
  Swords,
  Trophy,
  XCircle,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/useAuth'
import type { MyStats } from '../types/stats'
import RankBadge from './RankBadge'
import { useRealtimeRefresh } from '../hooks/useRealtimeRefresh'

interface MyStatsCardProps {
  variant?: 'full' | 'compact'
}

function StatTile({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon
  label: string
  value: string
  tone: string
}) {
  return (
    <div className="rounded-2xl border border-cream-200 bg-cream-50 p-3">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}
      >
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-2 font-display text-2xl font-bold text-navy-900">
        {value}
      </p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  )
}

function RankProgress({ stats, ready }: { stats: MyStats; ready: boolean }) {
  const next = stats.next_rank_min
  const span = next !== null ? next - stats.rank_min : 0
  const percent =
    next !== null && span > 0
      ? Math.min(100, Math.max(0, ((stats.stars - stats.rank_min) / span) * 100))
      : 100
  const remaining = next !== null ? next - stats.stars : 0

  return (
    <div>
      <div className="h-3 overflow-hidden rounded-full bg-cream-200">
        <div
          className="bg-brand-gradient h-full rounded-full transition-all duration-700"
          style={{ width: ready ? `${percent}%` : '0%' }}
        />
      </div>
      <p className="mt-2 text-sm text-slate-500">
        {next !== null && stats.next_rank_name
          ? `${remaining} more ${remaining === 1 ? 'star' : 'stars'} to reach ${stats.next_rank_name}`
          : 'You reached the highest rank!'}
      </p>
    </div>
  )
}

export default function MyStatsCard({ variant = 'full' }: MyStatsCardProps) {
  const { profile } = useAuth()
  const [stats, setStats] = useState<MyStats | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [liveTick, setLiveTick] = useState(0)

  useRealtimeRefresh(['player_stats', 'ranks'], () =>
    setLiveTick((t) => t + 1),
  )

  useEffect(() => {
    let cancelled = false

    supabase.rpc('get_my_stats').then(({ data, error: rpcError }) => {
      if (cancelled) return
      if (rpcError) setError(rpcError.message)
      else setStats(data as MyStats)
    })

    return () => {
      cancelled = true
    }
  }, [liveTick])

  useEffect(() => {
    if (!stats) return
    const timer = setTimeout(() => setReady(true), 50)
    return () => clearTimeout(timer)
  }, [stats])

  const games = stats ? stats.wins + stats.losses : 0
  if (stats && games === 0 && profile?.role !== 'player') return null

  if (error) {
    return (
      <section className="rounded-3xl border border-cream-200 bg-white p-6 shadow-sm">
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      </section>
    )
  }

  if (!stats) {
    return (
      <section className="rounded-3xl border border-cream-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-500">Loading your stats...</p>
      </section>
    )
  }

  const winrate = games > 0 ? Math.round((stats.wins * 100) / games) : 0
  const rankName = stats.rank_name ?? 'Unranked'

  if (variant === 'compact') {
    return (
      <section className="animate-fade-up h-full rounded-3xl border border-cream-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
            <Trophy className="h-5 w-5 text-orange-500" />
            My <span className="text-brand-gradient">rank</span>
          </h2>
          <Link
            to="/settings"
            className="inline-flex items-center gap-1 text-sm font-semibold text-orange-600 transition hover:underline"
          >
            Full stats
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <RankBadge badge={stats.rank_badge} className="h-24 w-24 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl font-extrabold text-navy-900">
              {rankName}
            </p>
            <p className="flex items-center gap-1 text-sm font-semibold text-gold-600">
              <Star className="h-4 w-4 fill-current" />
              {stats.stars} stars
            </p>
            <div className="mt-3">
              <RankProgress stats={stats} ready={ready} />
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-cream-100 px-2 py-2">
            <p className="font-display text-lg font-bold text-navy-900">
              {games}
            </p>
            <p className="text-xs text-slate-500">Games</p>
          </div>
          <div className="rounded-xl bg-cream-100 px-2 py-2">
            <p className="font-display text-lg font-bold text-navy-900">
              {stats.wins}-{stats.losses}
            </p>
            <p className="text-xs text-slate-500">Wins-Losses</p>
          </div>
          <div className="rounded-xl bg-cream-100 px-2 py-2">
            <p className="font-display text-lg font-bold text-navy-900">
              {winrate}%
            </p>
            <p className="text-xs text-slate-500">Winrate</p>
          </div>
        </div>

        <p className="mt-3 text-center text-sm text-slate-500">
          {stats.position !== null
            ? `You are #${stats.position} of ${stats.total_ranked} ranked players`
            : 'Win open play matches to join the leaderboard'}
        </p>
      </section>
    )
  }

  return (
    <section className="animate-fade-up rounded-3xl border border-cream-200 bg-white p-6 shadow-sm">
      <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
        <Trophy className="h-5 w-5 text-orange-500" />
        My open play <span className="text-brand-gradient">stats</span>
      </h2>

      <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
        <div className="flex shrink-0 flex-col items-center text-center">
          <RankBadge badge={stats.rank_badge} className="h-32 w-32" />
          <p className="mt-1 font-display text-xl font-extrabold text-navy-900">
            {rankName}
          </p>
          <p className="flex items-center gap-1 text-sm font-semibold text-gold-600">
            <Star className="h-4 w-4 fill-current" />
            {stats.stars} stars
          </p>
        </div>

        <div className="w-full">
          <RankProgress stats={stats} ready={ready} />

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatTile
              icon={Swords}
              label="Games played"
              value={String(games)}
              tone="bg-gold-400/20 text-gold-600"
            />
            <StatTile
              icon={Trophy}
              label="Wins"
              value={String(stats.wins)}
              tone="bg-emerald-500/15 text-emerald-600"
            />
            <StatTile
              icon={XCircle}
              label="Losses"
              value={String(stats.losses)}
              tone="bg-red-50 text-red-600"
            />
            <StatTile
              icon={Percent}
              label="Winrate"
              value={`${winrate}%`}
              tone="bg-orange-500/15 text-orange-600"
            />
            <StatTile
              icon={Flame}
              label={`Win streak, best ${stats.best_streak}`}
              value={String(stats.current_streak)}
              tone="bg-orange-500/15 text-orange-600"
            />
            <StatTile
              icon={Medal}
              label={
                stats.position !== null
                  ? `Leaderboard, of ${stats.total_ranked}`
                  : 'Leaderboard'
              }
              value={stats.position !== null ? `#${stats.position}` : '-'}
              tone="bg-navy-900/10 text-navy-800"
            />
          </div>
        </div>
      </div>

      {games === 0 && (
        <p className="mt-5 rounded-xl bg-cream-100 px-4 py-3 text-sm text-slate-500">
          No games yet. Join an open play session and win matches to earn stars
          and climb the ranks.
        </p>
      )}
    </section>
  )
}