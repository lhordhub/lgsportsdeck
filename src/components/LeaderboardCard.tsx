import { useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../hooks/useRealtimeRefresh'
import { Crown, Star } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/useAuth'
import type { LeaderboardEntry } from '../types/stats'
import Avatar from './Avatar'
import RankBadge from './RankBadge'

function positionStyle(position: number) {
  if (position === 1) return 'bg-gold-400 text-navy-900'
  if (position === 2) return 'bg-slate-300 text-navy-900'
  if (position === 3) return 'bg-orange-400 text-white'
  return 'bg-navy-900 text-gold-400'
}

export default function LeaderboardCard() {
  const { profile } = useAuth()
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [liveTick, setLiveTick] = useState(0)

  useRealtimeRefresh(['player_stats', 'profiles', 'ranks'], () =>
    setLiveTick((t) => t + 1),
  )

  useEffect(() => {
    let cancelled = false

    function load() {
      supabase
        .rpc('get_leaderboard', { p_limit: 10 })
        .then(({ data, error: rpcError }) => {
          if (cancelled) return
          setError(rpcError ? rpcError.message : null)
          if (!rpcError) setEntries((data as LeaderboardEntry[] | null) ?? [])
          setLoaded(true)
        })
    }

    load()

      return () => {
        cancelled = true
      }
    }, [liveTick])

  return (
    <section className="animate-fade-up h-full rounded-3xl border border-cream-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="bg-brand-gradient flex h-11 w-11 items-center justify-center rounded-xl text-navy-900">
          <Crown className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-navy-900">
            Top 10 <span className="text-brand-gradient">players</span>
          </h2>
          <p className="text-sm text-slate-500">
            Ranked by stars from open play matches
          </p>
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {!loaded ? (
        <p className="mt-5 text-sm text-slate-500">Loading...</p>
      ) : entries.length === 0 ? (
        <p className="mt-5 rounded-xl bg-cream-100 px-4 py-4 text-sm text-slate-500">
          No ranked players yet. Join open play, win matches, and claim the top
          spot!
        </p>
      ) : (
        <ol className="mt-5 space-y-2">
          {entries.map((entry) => {
            const mine = entry.player_id === profile?.id
            return (
              <li
                key={entry.player_id}
                className={`flex items-center gap-3 rounded-2xl border px-3 py-2 ${
                  mine
                    ? 'border-orange-500 bg-orange-500/10 ring-4 ring-orange-500/15'
                    : 'border-cream-200 bg-cream-50'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ${positionStyle(entry.position)}`}
                >
                  {entry.position}
                </span>
                <Avatar
                  value={entry.avatar}
                  name={entry.username}
                  className="h-11 w-11"
                  textClassName="text-base"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-bold text-navy-900">
                    <span className="truncate">{entry.username}</span>
                    {mine && (
                      <span className="shrink-0 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
                        You
                      </span>
                    )}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {entry.rank_name ?? 'Unranked'} · {entry.wins}W{' '}
                    {entry.losses}L
                  </p>
                </div>
                <RankBadge
                  badge={entry.rank_badge}
                  className="h-10 w-10 shrink-0"
                />
                <div className="shrink-0 text-right">
                  <p className="flex items-center justify-end gap-1 font-display font-bold text-navy-900">
                    <Star className="h-3 w-3 fill-current text-gold-500" />
                    {entry.stars}
                  </p>
                  <p className="text-xs font-semibold text-emerald-600">
                    {entry.winrate}%
                  </p>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}