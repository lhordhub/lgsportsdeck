import { useState } from 'react'
import { Radio, Trophy, UserMinus, UserPlus, Users } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { OpenPlayCourt, SessionState } from '../types/openPlay'
import Avatar from './Avatar'
import MatchCard from './MatchCard'
import OpenPlayAdminPanel from './OpenPlayAdminPanel'
import PlayerChip from './PlayerChip'

interface SessionBoardProps {
  start: string
  end: string
  state: SessionState | null
  courts: OpenPlayCourt[]
  now: number
  isAdmin: boolean
  myId: string
  onChanged: () => void
}

const EARLY_MS = 30 * 60 * 1000

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function clockFor(now: number, start: string, end: string) {
  const startMs = new Date(start).getTime()
  const endMs = new Date(end).getTime()

  if (now === 0) {
    return { label: 'Upcoming', chip: 'bg-slate-100 text-slate-500', over: false }
  }
  if (now >= endMs) {
    return { label: 'Ended', chip: 'bg-slate-100 text-slate-500', over: true }
  }
  if (now >= startMs) {
    return {
      label: 'In progress',
      chip: 'bg-emerald-50 text-emerald-700',
      over: false,
    }
  }
  if (now >= startMs - EARLY_MS) {
    return {
      label: 'Check-in open',
      chip: 'bg-gold-400/25 text-gold-600',
      over: false,
    }
  }
  return { label: 'Upcoming', chip: 'bg-slate-100 text-slate-500', over: false }
}

export default function SessionBoard({
  start,
  end,
  state,
  courts,
  now,
  isAdmin,
  myId,
  onChanged,
}: SessionBoardProps) {
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const session = state?.session ?? null
  const players = state?.players ?? []
  const removed = state?.removed ?? []
  const matches = state?.matches ?? []
  const approved = state?.approved ?? 0

  const clock = clockFor(now, start, end)
  const queuing = session?.status === 'queuing'
  const playingMatches = matches.filter((m) => m.status === 'playing')
  const finished = matches.filter((m) => m.status === 'finished').slice(0, 6)
  const waiting = players.filter((p) => p.state !== 'playing')
  const busyCourts = new Set(playingMatches.map((m) => m.court_id))
  const freeCourts = courts.filter((c) => c.is_active && !busyCourts.has(c.id))
  const courtName = (id: string | null) =>
    courts.find((c) => c.id === id)?.name ?? 'its court'

  const me = players.find((p) => p.player_id === myId)
  const myMatch = playingMatches.find((m) =>
    m.players.some((p) => p.player_id === myId),
  )
  const myPosition =
    me && me.state !== 'playing'
      ? waiting.findIndex((p) => p.player_id === myId) + 1
      : 0
  const notCheckedIn = Math.max(0, approved - players.length - removed.length)

  async function changeQueue(
    fn: 'remove_from_open_play_queue' | 'return_to_open_play_queue',
    playerId: string,
  ) {
    setActionError(null)
    setBusyId(playerId)
    const { error } = await supabase.rpc(fn, {
      p_session_start: start,
      p_player_id: playerId,
    })
    setBusyId(null)
    if (error) {
      setActionError(error.message)
      return
    }
    onChanged()
  }

  return (
    <section
      className={`animate-fade-up overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-sm ${
        clock.over && !queuing ? 'opacity-80' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-navy-900 px-5 py-4">
        <div className="flex items-center gap-3">
          <Users className="h-5 w-5 text-gold-400" />
          <div>
            <p className="font-display text-lg font-bold text-white">
              {formatTime(start)} to {formatTime(end)}
            </p>
            <p className="text-xs text-gold-300">
              {players.length} checked in, {approved} approved
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {session && (
            <>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-gold-300">
                {session.mode === 'automatic' ? 'Automatic' : 'Manual'} grouping
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-gold-300">
                {session.winner_rule === 'stay_on_court'
                  ? 'Winner stays on court'
                  : 'Back of the list'}
              </span>
            </>
          )}
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${clock.chip}`}
          >
            {session?.status === 'closed' ? 'Queuing ended' : clock.label}
          </span>
        </div>
      </div>

      <div className="space-y-6 p-5">
        {myMatch && (
          <div className="flex items-center gap-3 rounded-2xl bg-orange-500 px-4 py-3 text-white shadow-lg">
            <Trophy className="h-6 w-6 shrink-0" />
            <p className="font-display text-base font-bold">
              You are playing on {myMatch.court_name} now. Good luck!
            </p>
          </div>
        )}
        {!myMatch && me && queuing && me.state === 'staying' && (
          <div className="rounded-2xl bg-gold-400/25 px-4 py-3 font-display text-base font-bold text-navy-900">
            You won! You stay on {courtName(me.stay_court_id)} and play next
            there.
          </div>
        )}
        {!myMatch && me && queuing && me.state === 'waiting' && myPosition > 0 && (
          <div className="rounded-2xl bg-gold-400/25 px-4 py-3 font-display text-base font-bold text-navy-900">
            You are #{myPosition} in line. Stay close to the courts!
          </div>
        )}

        {playingMatches.length > 0 && (
          <div>
            <h3 className="text-base font-bold text-navy-900">
              Now <span className="text-brand-gradient">playing</span>
            </h3>
            <div className="mt-3 grid gap-4 lg:grid-cols-2">
              {playingMatches.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  now={now}
                  isAdmin={isAdmin}
                  myId={myId}
                  onChanged={onChanged}
                />
              ))}
            </div>
          </div>
        )}

        {isAdmin && (
          <OpenPlayAdminPanel
            sessionStart={start}
            session={session}
            checkedInCount={players.length}
            waiting={waiting}
            freeCourts={freeCourts}
            hasPlaying={playingMatches.length > 0}
            sessionOver={clock.over}
            onChanged={onChanged}
          />
        )}

        {actionError && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {actionError}
          </p>
        )}

        <div>
          <h3 className="text-base font-bold text-navy-900">
            {queuing ? 'Waiting' : 'Checked-in'}{' '}
            <span className="text-brand-gradient">
              {queuing ? 'list' : 'players'}
            </span>
          </h3>

          {waiting.length === 0 ? (
            <p className="mt-3 flex items-center gap-2 rounded-xl bg-cream-100 px-4 py-4 text-sm text-slate-500">
              <Radio className="h-4 w-4 text-orange-500" />
              {players.length === 0
                ? 'No one has checked in yet. Show your QR code to the admin when you arrive.'
                : 'Everyone checked in is playing right now.'}
            </p>
          ) : (
            <ol className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {waiting.map((player, index) => {
                const mine = player.player_id === myId
                return (
                  <li
                    key={player.player_id}
                    className={`rounded-2xl border px-3 py-3 ${
                      mine
                        ? 'border-orange-500 bg-orange-500/10 ring-4 ring-orange-500/15'
                        : 'border-cream-200 bg-cream-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-gold-400">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <PlayerChip
                          username={player.username}
                          avatar={player.avatar}
                          rankName={player.rank_name}
                          rankBadge={player.rank_badge}
                          stars={player.stars}
                          you={mine}
                        />
                      </div>
                    </div>
                    {player.state === 'staying' && (
                      <p className="mt-2 rounded-lg bg-gold-400/25 px-2 py-1 text-xs font-semibold text-navy-800">
                        Stays on {courtName(player.stay_court_id)}
                      </p>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          changeQueue('remove_from_open_play_queue', player.player_id)
                        }
                        disabled={busyId === player.player_id}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-red-600 transition hover:text-red-700 disabled:opacity-60"
                      >
                        <UserMinus className="h-3 w-3" />
                        Remove from queue
                      </button>
                    )}
                  </li>
                )
              })}
            </ol>
          )}

          {notCheckedIn > 0 && !clock.over && (
            <p className="mt-3 text-sm text-slate-500">
              {notCheckedIn}{' '}
              {notCheckedIn === 1
                ? 'approved player has'
                : 'approved players have'}{' '}
              not checked in yet.
            </p>
          )}
        </div>

        {isAdmin && removed.length > 0 && (
          <div>
            <h3 className="text-base font-bold text-navy-900">
              Removed <span className="text-brand-gradient">players</span>
            </h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {removed.map((player) => (
                <li
                  key={player.player_id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-cream-100 px-3 py-2"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar
                      value={player.avatar}
                      name={player.username}
                      className="h-9 w-9"
                      textClassName="text-sm"
                    />
                    <span className="truncate text-sm font-bold text-navy-900">
                      {player.username}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      changeQueue('return_to_open_play_queue', player.player_id)
                    }
                    disabled={busyId === player.player_id}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-navy-800 transition hover:border-orange-500 disabled:opacity-60"
                  >
                    <UserPlus className="h-3 w-3" />
                    Return
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {finished.length > 0 && (
          <div>
            <h3 className="text-base font-bold text-navy-900">
              Recent <span className="text-brand-gradient">results</span>
            </h3>
            <div className="mt-3 grid gap-4 lg:grid-cols-2">
              {finished.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  now={now}
                  isAdmin={false}
                  myId={myId}
                  onChanged={onChanged}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}