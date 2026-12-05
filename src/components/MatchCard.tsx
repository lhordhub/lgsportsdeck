import { useState } from 'react'
import { Timer, Trophy, XCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { OpenPlayMatch } from '../types/openPlay'
import ConfirmDialog from './ConfirmDialog'
import PlayerChip from './PlayerChip'

interface MatchCardProps {
  match: OpenPlayMatch
  now: number
  isAdmin: boolean
  myId: string
  onChanged: () => void
}

type Pending = 'team1' | 'team2' | 'cancel' | null

function formatRunning(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = String(Math.floor((total % 3600) / 60)).padStart(2, '0')
  const seconds = String(total % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${minutes}:${seconds}` : `${minutes}:${seconds}`
}

export default function MatchCard({
  match,
  now,
  isAdmin,
  myId,
  onChanged,
}: MatchCardProps) {
  const [pending, setPending] = useState<Pending>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const playing = match.status === 'playing'
  const start = new Date(match.started_at).getTime()
  const end = match.ended_at ? new Date(match.ended_at).getTime() : start
  const elapsed = playing ? (now > 0 ? now - start : 0) : end - start
  const mine = match.players.some((p) => p.player_id === myId)

  const teamPlayers = (team: 1 | 2) =>
    match.players.filter((p) => p.team === team)
  const names = (team: 1 | 2) =>
    teamPlayers(team)
      .map((p) => p.username)
      .join(' & ')

  async function handleConfirm() {
    if (!pending) return
    setBusy(true)
    setError(null)

    const { error: rpcError } =
      pending === 'cancel'
        ? await supabase.rpc('cancel_open_play_match', { p_match_id: match.id })
        : await supabase.rpc('record_match_result', {
            p_match_id: match.id,
            p_winner_team: pending === 'team1' ? 1 : 2,
          })

    setBusy(false)
    setPending(null)
    if (rpcError) {
      setError(rpcError.message)
      return
    }
    onChanged()
  }

  function sideClass(team: 1 | 2) {
    if (!playing) {
      return match.winner_team === team
        ? 'border-emerald-300 bg-emerald-50'
        : 'border-cream-200 bg-cream-50 opacity-70'
    }
    return team === 1
      ? 'border-orange-500/40 bg-orange-500/5'
      : 'border-navy-900/20 bg-navy-900/5'
  }

  const teams: (1 | 2)[] = [1, 2]

  return (
    <div
      className={`animate-fade-up overflow-hidden rounded-2xl border bg-white shadow-sm ${
        mine && playing
          ? 'border-orange-500 ring-4 ring-orange-500/15'
          : 'border-cream-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 bg-navy-900 px-4 py-3">
        <p className="font-display text-base font-bold text-white">
          {match.court_name}
          <span className="ml-2 text-xs font-medium text-gold-300">
            {match.team_size === 2 ? 'Doubles' : 'Singles'}
          </span>
        </p>
        <p className="flex items-center gap-2 font-display text-lg font-bold tabular-nums text-gold-400">
          <Timer className="h-4 w-4" />
          {formatRunning(elapsed)}
          <span className="text-xs font-medium text-gold-300">
            {playing ? 'running' : 'played'}
          </span>
        </p>
      </div>

      <div className="grid gap-3 p-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        {teams.map((team) => (
          <div
            key={team}
            className={`rounded-2xl border p-3 ${sideClass(team)} ${
              team === 2 ? 'sm:order-3' : ''
            }`}
          >
            <p className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-500">
              Team {team}
              {!playing && match.winner_team === team && (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <Trophy className="h-3 w-3" />
                  Winner
                </span>
              )}
            </p>
            <div className="space-y-3">
              {teamPlayers(team).map((p) => (
                <PlayerChip
                  key={p.player_id}
                  username={p.username}
                  avatar={p.avatar}
                  rankName={p.rank_name}
                  rankBadge={p.rank_badge}
                  stars={p.stars}
                  you={p.player_id === myId}
                />
              ))}
            </div>
          </div>
        ))}

        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy-900 font-display text-lg font-extrabold text-gold-400 shadow-lg sm:order-2">
          VS
        </span>
      </div>

      {error && (
        <p className="mx-4 mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {isAdmin && playing && (
        <div className="grid gap-2 border-t border-cream-200 p-4 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setPending('team1')}
            className="bg-brand-gradient inline-flex items-center justify-center gap-2 rounded-xl py-3 font-display font-bold text-navy-900 transition hover:brightness-105"
          >
            <Trophy className="h-4 w-4" />
            Team 1 won
          </button>
          <button
            type="button"
            onClick={() => setPending('team2')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 font-display font-bold text-gold-400 transition hover:brightness-125"
          >
            <Trophy className="h-4 w-4" />
            Team 2 won
          </button>
          <button
            type="button"
            onClick={() => setPending('cancel')}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white py-3 font-semibold text-red-600 transition hover:bg-red-50"
          >
            <XCircle className="h-4 w-4" />
            Cancel match
          </button>
        </div>
      )}

      <ConfirmDialog
        open={pending !== null}
        icon={pending === 'cancel' ? XCircle : Trophy}
        title={
          pending === 'cancel'
            ? 'Cancel this match?'
            : `Team ${pending === 'team2' ? 2 : 1} won?`
        }
        message={
          pending === 'cancel'
            ? 'The match is removed and no stars change. The players go back to the waiting list.'
            : `${names(pending === 'team2' ? 2 : 1)} win and earn stars. The other team loses stars. This cannot be undone.`
        }
        confirmLabel={pending === 'cancel' ? 'Cancel match' : 'Confirm result'}
        cancelLabel="Back"
        loading={busy}
        onConfirm={handleConfirm}
        onCancel={() => setPending(null)}
      />
    </div>
  )
}