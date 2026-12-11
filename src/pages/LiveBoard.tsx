import { useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../hooks/useRealtimeRefresh'
import { supabase } from '../lib/supabase'
import { useNow } from '../lib/useNow'
import { useAuth } from '../context/useAuth'
import { homePathFor } from '../lib/roles'
import type { OpenPlayCourt, SessionState } from '../types/openPlay'
import DashboardHeader from '../components/DashboardHeader'
import BackLink from '../components/BackLink'
import SessionBoard from '../components/SessionBoard'

interface BoardRow {
  session_start: string
  session_end: string
}

interface SessionEntry {
  start: string
  end: string
  state: SessionState | null
}

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

function todayInManila() {
  return new Date(Date.now() + MANILA_OFFSET_MS).toISOString().slice(0, 10)
}

export default function LiveBoard() {
  const { profile } = useAuth()
  const now = useNow()
  const [entries, setEntries] = useState<SessionEntry[]>([])
  const [courts, setCourts] = useState<OpenPlayCourt[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  useRealtimeRefresh(
    [
      'open_play_sessions',
      'open_play_matches',
      'open_play_match_players',
      'open_play_requests',
      'courts',
      'player_stats',
    ],
    () => setReload((r) => r + 1),
  )

  const isAdmin = profile?.role === 'admin' || profile?.role === 'superadmin'

  useEffect(() => {
    supabase
      .from('courts')
      .select('id, name, is_active')
      .order('created_at', { ascending: true })
      .limit(2)
      .then(({ data }) => setCourts((data as OpenPlayCourt[]) ?? []))
  }, [reload])

  useEffect(() => {
    let cancelled = false

    async function load() {
      const dayStart = new Date(`${todayInManila()}T00:00:00+08:00`).getTime()

      const board = await supabase.rpc('get_open_play_board', {
        p_from: new Date(dayStart).toISOString(),
        p_to: new Date(dayStart + DAY_MS).toISOString(),
      })
      if (cancelled) return

      if (board.error) {
        setError(board.error.message)
        setLoaded(true)
        return
      }

      const seen = new Map<string, string>()
      for (const row of (board.data as BoardRow[] | null) ?? []) {
        if (!seen.has(row.session_start)) {
          seen.set(row.session_start, row.session_end)
        }
      }
      const sessions = Array.from(seen.entries())

      const states = await Promise.all(
        sessions.map(([sessionStart]) =>
          supabase.rpc('get_session_state', { p_session_start: sessionStart }),
        ),
      )
      if (cancelled) return

      setError(states.find((result) => result.error)?.error?.message ?? null)
      setEntries(
        sessions.map(([sessionStart, sessionEnd], index) => ({
          start: sessionStart,
          end: sessionEnd,
          state: (states[index].data as SessionState | null) ?? null,
        })),
      )
      setLoaded(true)
    }

    load()

    return () => {
      cancelled = true
    }
  }, [reload])

  const backPath = profile ? homePathFor(profile.role) : '/player'

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <BackLink to={backPath} />

        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div className="animate-fade-up">
            <h1 className="text-3xl font-extrabold text-navy-900">
              Open play <span className="text-brand-gradient">Board</span>
            </h1>
            <p className="mt-1 text-slate-500">
              Today&apos;s sessions, the waiting list, and the matches.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
            </span>
            Live, updates automatically
          </span>
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        {!loaded ? (
          <p className="mt-8 text-slate-500">Loading...</p>
        ) : entries.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-orange-500/40 bg-white p-10 text-center">
            <p className="font-display text-lg font-bold text-navy-900">
              No open play sessions today
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Sessions appear here once players are approved to join.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {entries.map((entry) => (
              <SessionBoard
                key={entry.start}
                start={entry.start}
                end={entry.end}
                state={entry.state}
                courts={courts}
                now={now}
                isAdmin={isAdmin}
                myId={profile?.id ?? ''}
                onChanged={() => setReload((value) => value + 1)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}