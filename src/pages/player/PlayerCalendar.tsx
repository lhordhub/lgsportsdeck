import { useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../../hooks/useRealtimeRefresh'
import { ChevronLeft, ChevronRight, Clock, Users } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useNow } from '../../lib/useNow'
import { useAuth } from '../../context/useAuth'
import { formatMinutes } from '../../lib/schedule'
import type { ScheduleBlock } from '../../lib/schedule'
import DashboardHeader from '../../components/DashboardHeader'
import BackLink from '../../components/BackLink'

interface CalendarEvent {
  kind: 'rental' | 'open_play'
  court_name: string | null
  start_at: string
  end_at: string
  players: number | null
  first_started: string | null
}

interface CourtRow {
  id: string
  name: string
}

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000
const MINUTE_MS = 60 * 1000
const DAY_MS = 24 * 60 * MINUTE_MS

function todayInManila() {
  return new Date(Date.now() + MANILA_OFFSET_MS).toISOString().slice(0, 10)
}

function addDays(dateStr: string, days: number) {
  const d = new Date(`${dateStr}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function mondayOf(dateStr: string) {
  const dow = new Date(`${dateStr}T00:00:00Z`).getUTCDay()
  return addDays(dateStr, -((dow + 6) % 7))
}

function formatClock(iso: string) {
  return new Date(iso).toLocaleTimeString('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function formatDayLabel(dateStr: string) {
  return new Date(`${dateStr}T00:00:00Z`).toLocaleDateString('en-PH', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  })
}

function formatShortDate(dateStr: string) {
  return new Date(`${dateStr}T00:00:00Z`).toLocaleDateString('en-PH', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function PlayerCalendar() {
  const { profile } = useAuth()
  const now = useNow()
  const [weekStart, setWeekStart] = useState(mondayOf(todayInManila()))
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([])
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [courts, setCourts] = useState<CourtRow[]>([])
  const [courtId, setCourtId] = useState('all')
  const [loadedKey, setLoadedKey] = useState('')
  const [liveTick, setLiveTick] = useState(0)

  useRealtimeRefresh(
    ['reservations', 'open_play_requests', 'schedule_blocks', 'courts'],
    () => setLiveTick((t) => t + 1),
  )
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase
      .from('schedule_blocks')
      .select('id, day_of_week, start_minute, end_minute, block_type')
      .order('start_minute', { ascending: true })
      .then(({ data }) => setBlocks((data as ScheduleBlock[]) ?? []))

    supabase
      .from('courts')
      .select('id, name')
      .eq('is_active', true)
      .order('created_at', { ascending: true })
      .then(({ data }) => setCourts((data as CourtRow[]) ?? []))
    }, [liveTick])

  useEffect(() => {
    const from = new Date(`${weekStart}T00:00:00+08:00`).getTime()
    let cancelled = false

    supabase
      .rpc('get_calendar_events', {
        p_from: new Date(from).toISOString(),
        p_to: new Date(from + 7 * DAY_MS).toISOString(),
      })
      .then(({ data, error: rpcError }) => {
        if (cancelled) return
        setError(rpcError ? rpcError.message : null)
        setEvents((data as CalendarEvent[]) ?? [])
        setLoadedKey(weekStart)
      })

    return () => {
      cancelled = true
    }
    }, [weekStart, liveTick])

  const loading = loadedKey !== weekStart
  const today =
    now > 0 ? new Date(now + MANILA_OFFSET_MS).toISOString().slice(0, 10) : ''
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const backPath =
    profile?.role === 'superadmin'
      ? '/superadmin'
      : profile?.role === 'admin'
        ? '/admin'
        : '/player'

  const selectedIndex = courts.findIndex((c) => c.id === courtId)
  const selectedCourt = selectedIndex >= 0 ? courts[selectedIndex] : null
  const rentalOnlyCourt = selectedCourt !== null && selectedIndex >= 2
  const courtOptions = [{ id: 'all', name: 'All courts' }, ...courts]

  const visibleEvents = events.filter((event) => {
    if (event.kind === 'rental') {
      return !selectedCourt || event.court_name === selectedCourt.name
    }
    return !selectedCourt || selectedIndex < 2
  })

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <BackLink to={backPath} />

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div className="animate-fade-up">
            <h1 className="text-3xl font-extrabold text-navy-900">
              Court <span className="text-brand-gradient">Calendar</span>
            </h1>
            <p className="mt-1 text-slate-500">
              {selectedCourt
                ? `Showing ${selectedCourt.name}`
                : 'See reserved times and open play sessions.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekStart(addDays(weekStart, -7))}
              className="rounded-xl border border-slate-200 bg-white p-2 text-navy-800 transition hover:border-orange-500"
              aria-label="Previous week"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setWeekStart(mondayOf(todayInManila()))}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy-800 transition hover:border-orange-500"
            >
              This week
            </button>
            <button
              type="button"
              onClick={() => setWeekStart(addDays(weekStart, 7))}
              className="rounded-xl border border-slate-200 bg-white p-2 text-navy-800 transition hover:border-orange-500"
              aria-label="Next week"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {courtOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setCourtId(option.id)}
              className={
                courtId === option.id
                  ? 'bg-brand-gradient rounded-full px-4 py-2 text-sm font-bold text-navy-900 shadow-glow'
                  : 'rounded-full border border-cream-200 bg-white px-4 py-2 text-sm font-medium text-navy-800 transition hover:border-orange-500'
              }
            >
              {option.name}
            </button>
          ))}
        </div>

        {rentalOnlyCourt && (
          <p className="mt-3 rounded-xl bg-cream-200/60 px-4 py-2 text-sm text-navy-800">
            {selectedCourt?.name} is rental only. Open play is not available on
            this court.
          </p>
        )}

        <p className="mt-4 font-display text-sm font-bold text-navy-900">
          {formatShortDate(weekStart)} to {formatShortDate(addDays(weekStart, 6))}
        </p>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        {loading ? (
          <p className="mt-8 text-slate-500">Loading...</p>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {days.map((date) => {
              const dow = new Date(`${date}T00:00:00Z`).getUTCDay()
              const dayStartMs = new Date(`${date}T00:00:00+08:00`).getTime()
              const dayEndMs = dayStartMs + DAY_MS
              const dayBlocks = blocks.filter((b) => b.day_of_week === dow)
              const dayEvents = visibleEvents.filter(
                (e) =>
                  new Date(e.start_at).getTime() < dayEndMs &&
                  new Date(e.end_at).getTime() > dayStartMs,
              )
              const rentals = dayEvents.filter((e) => e.kind === 'rental')
              const isToday = date === today
              const isPast = today !== '' && date < today

              return (
                <section
                  key={date}
                  className={`animate-fade-up rounded-2xl border bg-white p-5 shadow-sm ${
                    isToday
                      ? 'border-orange-500 ring-4 ring-orange-500/15'
                      : 'border-cream-200'
                  } ${isPast ? 'opacity-70' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-navy-900">
                      {formatDayLabel(date)}
                    </h2>
                    {isToday && (
                      <span className="bg-brand-gradient rounded-full px-3 py-1 text-xs font-bold text-navy-900">
                        Today
                      </span>
                    )}
                  </div>

                  {dayBlocks.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500">
                      No schedule for this day.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {dayBlocks.map((block) => {
                        const blockStart =
                          dayStartMs + block.start_minute * MINUTE_MS
                        const blockEnd = dayStartMs + block.end_minute * MINUTE_MS
                        const rented = rentals.some(
                          (r) =>
                            new Date(r.start_at).getTime() < blockEnd &&
                            new Date(r.end_at).getTime() > blockStart,
                        )
                        const showOpenPlay =
                          block.block_type === 'open_play' && !rentalOnlyCourt

                        return (
                          <li
                            key={block.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-cream-100 px-3 py-3 text-sm"
                          >
                            <span className="font-medium text-navy-900">
                              {formatMinutes(block.start_minute)} to{' '}
                              {formatMinutes(block.end_minute)}
                            </span>
                            <span className="flex flex-wrap gap-2">
                              {rented ? (
                                <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
                                  Rented
                                </span>
                              ) : (
                                <span
                                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                    showOpenPlay
                                      ? 'bg-gold-400/25 text-gold-600'
                                      : 'bg-orange-500/15 text-orange-600'
                                  }`}
                                >
                                  {showOpenPlay ? 'Open Play' : 'Court Rental'}
                                </span>
                              )}
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  )}

                  {dayEvents.length > 0 && (
                    <div className="mt-4 border-t border-cream-200 pt-3">
                      <p className="text-sm font-semibold text-navy-900">
                        Booked times
                      </p>
                      <ul className="mt-2 space-y-2">
                        {dayEvents.map((event) => {
                          const key = `${event.kind}-${event.court_name}-${event.start_at}-${event.end_at}`
                          if (event.kind === 'rental') {
                            return (
                              <li
                                key={key}
                                className="flex items-center gap-2 text-sm text-navy-800"
                              >
                                <Clock className="h-4 w-4 shrink-0 text-red-500" />
                                <span>
                                  <span className="font-semibold">
                                    {event.court_name}
                                  </span>{' '}
                                  rented, {formatClock(event.start_at)} to{' '}
                                  {formatClock(event.end_at)}
                                </span>
                              </li>
                            )
                          }
                          const started =
                            event.first_started !== null &&
                            now > 0 &&
                            new Date(event.first_started).getTime() <= now &&
                            now < new Date(event.end_at).getTime()
                          return (
                            <li
                              key={key}
                              className="flex items-start gap-2 text-sm text-navy-800"
                            >
                              <Users className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                              <span>
                                <span className="font-semibold">Open play</span>
                                , {formatClock(event.start_at)} to{' '}
                                {formatClock(event.end_at)} ({event.players}{' '}
                                {event.players === 1 ? 'player' : 'players'})
                                {started && event.first_started && (
                                  <span className="block text-xs font-semibold text-gold-600">
                                    Busy with open play since{' '}
                                    {formatClock(event.first_started)}
                                  </span>
                                )}
                              </span>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )}
                </section>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}