import { useState } from 'react'
import { Flag, Play, Shuffle, Swords } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type {
  OpenPlayCourt,
  QueueMode,
  QueuePlayer,
  SessionInfo,
  WinnerRule,
} from '../types/openPlay'
import Avatar from './Avatar'
import ConfirmDialog from './ConfirmDialog'

interface OpenPlayAdminPanelProps {
  sessionStart: string
  session: SessionInfo | null
  checkedInCount: number
  waiting: QueuePlayer[]
  freeCourts: OpenPlayCourt[]
  hasPlaying: boolean
  sessionOver: boolean
  onChanged: () => void
}

type RpcResult = PromiseLike<{ error: { message: string } | null }>

function choice(active: boolean) {
  return active
    ? 'bg-brand-gradient rounded-xl px-4 py-3 text-left text-sm font-bold text-navy-900'
    : 'rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-50'
}

export default function OpenPlayAdminPanel({
  sessionStart,
  session,
  checkedInCount,
  waiting,
  freeCourts,
  hasPlaying,
  sessionOver,
  onChanged,
}: OpenPlayAdminPanelProps) {
  const [startOpen, setStartOpen] = useState(false)
  const [mode, setMode] = useState<QueueMode>('automatic')
  const [rule, setRule] = useState<WinnerRule>('stay_on_court')
  const [courtChoice, setCourtChoice] = useState('')
  const [teamSize, setTeamSize] = useState<1 | 2>(2)
  const [team1, setTeam1] = useState<string[]>([])
  const [team2, setTeam2] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [endOpen, setEndOpen] = useState(false)

  async function run(action: () => RpcResult, after?: () => void) {
    setError(null)
    setBusy(true)
    const { error: rpcError } = await action()
    setBusy(false)
    if (rpcError) {
      setError(rpcError.message)
      return
    }
    after?.()
    onChanged()
  }

  const activeCourt = freeCourts.some((c) => c.id === courtChoice)
    ? courtChoice
    : (freeCourts[0]?.id ?? '')

  const waitingIds = new Set(waiting.map((p) => p.player_id))
  const team1Ids = team1.filter((id) => waitingIds.has(id))
  const team2Ids = team2.filter((id) => waitingIds.has(id))
  const manualReady =
    team1Ids.length > 0 &&
    team1Ids.length === team2Ids.length &&
    team1Ids.length <= 2

  function assign(id: string, team: 1 | 2) {
    if (team === 1) {
      if (team1.includes(id)) {
        setTeam1(team1.filter((x) => x !== id))
        return
      }
      if (team1Ids.length >= 2) return
      setTeam2(team2.filter((x) => x !== id))
      setTeam1([...team1, id])
      return
    }
    if (team2.includes(id)) {
      setTeam2(team2.filter((x) => x !== id))
      return
    }
    if (team2Ids.length >= 2) return
    setTeam1(team1.filter((x) => x !== id))
    setTeam2([...team2, id])
  }

  function handleStart() {
    run(
      () =>
        supabase.rpc('start_open_play_queue', {
          p_session_start: sessionStart,
          p_mode: mode,
          p_winner_rule: rule,
        }),
      () => setStartOpen(false),
    )
  }

  function handleAuto() {
    run(() =>
      supabase.rpc('auto_open_play_match', {
        p_session_start: sessionStart,
        p_court_id: activeCourt,
        p_team_size: teamSize,
      }),
    )
  }

  function handleManual() {
    run(
      () =>
        supabase.rpc('create_open_play_match', {
          p_session_start: sessionStart,
          p_court_id: activeCourt,
          p_team1: team1Ids,
          p_team2: team2Ids,
        }),
      () => {
        setTeam1([])
        setTeam2([])
      },
    )
  }

  function handleEnd() {
    run(
      () =>
        supabase.rpc('end_open_play_session', {
          p_session_start: sessionStart,
        }),
      () => setEndOpen(false),
    )
  }

  const courtButtons = (
    <div className="mt-2 flex flex-wrap gap-2">
      {freeCourts.map((court) => (
        <button
          key={court.id}
          type="button"
          onClick={() => setCourtChoice(court.id)}
          className={choice(activeCourt === court.id)}
        >
          {court.name}
        </button>
      ))}
    </div>
  )

  if (!session) {
    if (sessionOver) return null

    return (
      <div className="rounded-2xl border border-orange-500/30 bg-orange-500/5 p-4">
        {!startOpen ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-base font-bold text-navy-900">
                Ready to start?
              </p>
              <p className="text-sm text-slate-500">
                {checkedInCount < 2
                  ? 'At least 2 players need to be checked in.'
                  : `${checkedInCount} players are checked in.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStartOpen(true)}
              disabled={checkedInCount < 2}
              className="bg-brand-gradient shadow-glow inline-flex items-center gap-2 rounded-xl px-5 py-3 font-display font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              Start queuing
            </button>
          </div>
        ) : (
          <div>
            <p className="font-display text-base font-bold text-navy-900">
              Start queuing
            </p>
            <p className="text-sm text-slate-500">
              Choose how players are grouped and what happens after each match.
              This cannot be changed once queuing starts.
            </p>

            <p className="mt-4 text-sm font-medium text-navy-800">Grouping</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode('automatic')}
                className={choice(mode === 'automatic')}
              >
                Automatic
                <span className="block text-xs font-medium opacity-80">
                  The system picks teams from the waiting list
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMode('manual')}
                className={choice(mode === 'manual')}
              >
                Manual
                <span className="block text-xs font-medium opacity-80">
                  You choose the teams, opponents, and court
                </span>
              </button>
            </div>

            <p className="mt-4 text-sm font-medium text-navy-800">
              After each match
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setRule('stay_on_court')}
                className={choice(rule === 'stay_on_court')}
              >
                Winner stays on court
                <span className="block text-xs font-medium opacity-80">
                  Winners play the next match on the same court
                </span>
              </button>
              <button
                type="button"
                onClick={() => setRule('back_of_list')}
                className={choice(rule === 'back_of_list')}
              >
                Back of the list
                <span className="block text-xs font-medium opacity-80">
                  Everyone goes to the end of the waiting list
                </span>
              </button>
            </div>

            {error && (
              <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={handleStart}
                disabled={busy}
                className="bg-brand-gradient inline-flex items-center gap-2 rounded-xl px-5 py-3 font-display font-bold text-navy-900 transition hover:brightness-105 disabled:opacity-60"
              >
                <Play className="h-4 w-4" />
                {busy ? 'Starting...' : 'Start'}
              </button>
              <button
                type="button"
                onClick={() => setStartOpen(false)}
                disabled={busy}
                className="rounded-xl border border-slate-200 bg-white px-5 py-3 font-semibold text-navy-800 transition hover:bg-cream-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  if (session.status === 'closed') {
    return (
      <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-600">
        Queuing has ended for this session.
      </p>
    )
  }

  return (
    <div className="rounded-2xl border border-orange-500/30 bg-orange-500/5 p-4">
      <p className="flex items-center gap-2 font-display text-base font-bold text-navy-900">
        {session.mode === 'automatic' ? (
          <Shuffle className="h-4 w-4 text-orange-500" />
        ) : (
          <Swords className="h-4 w-4 text-orange-500" />
        )}
        New match
      </p>

      {freeCourts.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">
          Every open play court has a match in progress. Record a result to free
          a court.
        </p>
      ) : (
        <>
          <p className="mt-3 text-sm font-medium text-navy-800">Court</p>
          {courtButtons}

          {session.mode === 'automatic' ? (
            <>
              <p className="mt-4 text-sm font-medium text-navy-800">Format</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setTeamSize(2)}
                  className={choice(teamSize === 2)}
                >
                  2 vs 2 (doubles)
                </button>
                <button
                  type="button"
                  onClick={() => setTeamSize(1)}
                  className={choice(teamSize === 1)}
                >
                  1 vs 1 (singles)
                </button>
              </div>

              <p className="mt-3 text-sm text-slate-500">
                {waiting.length} waiting.
                {waiting.some((p) => p.stay_court_id === activeCourt) &&
                  ' Winners who stay on this court play next.'}
              </p>

              <button
                type="button"
                onClick={handleAuto}
                disabled={busy || !activeCourt || waiting.length < teamSize * 2}
                className="bg-brand-gradient shadow-glow mt-3 inline-flex items-center gap-2 rounded-xl px-5 py-3 font-display font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-50"
              >
                <Shuffle className="h-4 w-4" />
                {busy ? 'Making match...' : 'Make a match'}
              </button>
              {waiting.length < teamSize * 2 && (
                <p className="mt-2 text-xs text-slate-400">
                  Not enough waiting players for{' '}
                  {teamSize === 2 ? 'doubles' : 'singles'}.
                </p>
              )}
            </>
          ) : (
            <>
              <p className="mt-4 text-sm font-medium text-navy-800">
                Choose the teams
              </p>
              <ul className="mt-2 space-y-2">
                {waiting.map((player) => {
                  const in1 = team1Ids.includes(player.player_id)
                  const in2 = team2Ids.includes(player.player_id)
                  return (
                    <li
                      key={player.player_id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2"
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
                      <span className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => assign(player.player_id, 1)}
                          className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                            in1
                              ? 'bg-orange-500 text-white'
                              : 'border border-slate-200 text-navy-800 hover:border-orange-500'
                          }`}
                        >
                          Team 1
                        </button>
                        <button
                          type="button"
                          onClick={() => assign(player.player_id, 2)}
                          className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                            in2
                              ? 'bg-navy-900 text-gold-400'
                              : 'border border-slate-200 text-navy-800 hover:border-navy-900'
                          }`}
                        >
                          Team 2
                        </button>
                      </span>
                    </li>
                  )
                })}
              </ul>

              <p className="mt-3 text-sm text-slate-500">
                Team 1: {team1Ids.length} · Team 2: {team2Ids.length}. Both teams
                need the same number of players (1 or 2).
              </p>

              <button
                type="button"
                onClick={handleManual}
                disabled={busy || !activeCourt || !manualReady}
                className="bg-brand-gradient shadow-glow mt-3 inline-flex items-center gap-2 rounded-xl px-5 py-3 font-display font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-50"
              >
                <Swords className="h-4 w-4" />
                {busy ? 'Starting...' : 'Start match'}
              </button>
            </>
          )}
        </>
      )}

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="mt-4 border-t border-orange-500/20 pt-4">
        <button
          type="button"
          onClick={() => setEndOpen(true)}
          disabled={hasPlaying}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy-800 transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
        >
          <Flag className="h-4 w-4" />
          End session
        </button>
        {hasPlaying && (
          <p className="mt-2 text-xs text-slate-400">
            Finish or cancel the matches in progress first.
          </p>
        )}
      </div>

      <ConfirmDialog
        open={endOpen}
        icon={Flag}
        title="End this session?"
        message="Queuing stops and no more matches can be made for this session."
        confirmLabel="End session"
        loading={busy}
        onConfirm={handleEnd}
        onCancel={() => setEndOpen(false)}
      />
    </div>
  )
}