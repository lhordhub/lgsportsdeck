import { useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../../hooks/useRealtimeRefresh'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  Clock,
  CreditCard,
  Receipt,
  User,
  Timer,
  Users,
  Navigation,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useNow } from '../../lib/useNow'
import { useAuth } from '../../context/useAuth'
import DashboardHeader from '../../components/DashboardHeader'
import PhotoTile from '../../components/PhotoTile'
import { PickleballBall, Shuttlecock } from '../../components/SportIcons'
import LiveClock from '../../components/LiveClock'
import EmergencyContactsCard from '../../components/EmergencyContactsCard'
import MyStatsCard from '../../components/MyStatsCard'
import LeaderboardCard from '../../components/LeaderboardCard'
import PlayerTutorial from '../../components/PlayerTutorial'


interface NextGame {
  title: string
  subtitle: string
  start: string
  end: string
}

interface CourtRow {
  id: string
  name: string
}

interface CalendarEvent {
  kind: 'rental' | 'open_play'
  court_name: string | null
  start_at: string
  end_at: string
  players: number | null
  first_started: string | null
}

interface RentalRow {
  start_at: string
  end_at: string
  hours: number
  sport: string
  courts: { name: string } | null
}

interface OpenPlayRow {
  session_start: string
  session_end: string
}

interface HomeData {
  next: NextGame | null
  pending: number
  courts: CourtRow[]
  events: CalendarEvent[]
}

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

const tiles = [
  {
    title: 'Rent a court',
    text: 'Pick a time and play with your group.',
    icon: CalendarPlus,
    to: '/player/courts',
    tone: 'bg-gold-400/20 text-gold-600',
    image: '/tiles/rent.jpg',
  },
  {
    title: 'Open play',
    text: 'Join a session and pay per player.',
    icon: Clock,
    to: '/player/open-play',
    tone: 'bg-orange-500/15 text-orange-600',
    image: '/tiles/open-play.jpg',
  },
  {
    title: 'Calendar',
    text: 'See reserved and open play times.',
    icon: CalendarDays,
    to: '/player/calendar',
    tone: 'bg-emerald-500/15 text-emerald-600',
    image: '/tiles/calendar.jpg',
  },
  {
    title: 'My bookings and requests',
    text: 'Track requests, payments, and games.',
    icon: Receipt,
    to: '/player/rentals',
    tone: 'bg-navy-900/10 text-navy-800',
    image: '/tiles/rentals.jpg',
  },
]

function todayInManila() {
  return new Date(Date.now() + MANILA_OFFSET_MS).toISOString().slice(0, 10)
}

function ms(iso: string) {
  return new Date(iso).getTime()
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-PH', {
    timeZone: 'Asia/Manila',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatShortDay(iso: string) {
  return new Date(iso).toLocaleDateString('en-PH', {
    timeZone: 'Asia/Manila',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function formatDuration(value: number) {
  const total = Math.max(0, Math.floor(value / 1000))
  const h = String(Math.floor(total / 3600)).padStart(2, '0')
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0')
  const s = String(total % 60).padStart(2, '0')
  return `${h}:${m}:${s}`
}

function dayKey(value: number) {
  return new Date(value).toLocaleDateString('en-CA', {
    timeZone: 'Asia/Manila',
  })
}

function greetingFor(now: number) {
  if (now === 0) return 'Welcome'
  const hour =
    Number(
      new Date(now).toLocaleString('en-US', {
        timeZone: 'Asia/Manila',
        hour: 'numeric',
        hour12: false,
      }),
    ) % 24
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function courtStatus(
  court: CourtRow,
  index: number,
  events: CalendarEvent[],
  now: number,
) {
  const rentalNow = events.find(
    (e) =>
      e.kind === 'rental' &&
      e.court_name === court.name &&
      ms(e.start_at) <= now &&
      now < ms(e.end_at),
  )
  if (rentalNow) {
    return {
      label: 'Rented',
      detail: `Until ${formatTime(rentalNow.end_at)}`,
      dot: 'bg-red-500',
      chip: 'bg-red-50 text-red-600',
      live: true,
    }
  }

  const openNow =
    index < 2
      ? events.find(
          (e) =>
            e.kind === 'open_play' &&
            ms(e.start_at) <= now &&
            now < ms(e.end_at),
        )
      : undefined
  if (openNow) {
    return {
      label: 'Open play',
      detail: `${openNow.players ?? 0} players until ${formatTime(openNow.end_at)}`,
      dot: 'bg-gold-500',
      chip: 'bg-gold-400/25 text-gold-600',
      live: true,
    }
  }

  const nextRental = events.find(
    (e) =>
      e.kind === 'rental' &&
      e.court_name === court.name &&
      ms(e.start_at) > now,
  )

  let detail = 'No upcoming rentals'
  if (nextRental) {
    detail =
      dayKey(ms(nextRental.start_at)) === dayKey(now)
        ? `Next rental ${formatTime(nextRental.start_at)}`
        : `Next rental ${formatShortDay(nextRental.start_at)}, ${formatTime(nextRental.start_at)}`
  }

  return {
    label: 'Free',
    detail,
    dot: nextRental ? 'bg-yellow-400' : 'bg-emerald-500',
    chip: nextRental
      ? 'bg-yellow-100 text-yellow-700'
      : 'bg-emerald-50 text-emerald-700',
    live: false,
  }
}

export default function PlayerHome() {
  const { profile } = useAuth()
  const now = useNow()
  const [data, setData] = useState<HomeData | null>(null)
  const [liveTick, setLiveTick] = useState(0)

  useRealtimeRefresh(
    ['reservations', 'open_play_requests', 'courts', 'schedule_blocks'],
    () => setLiveTick((t) => t + 1),
  )

  useEffect(() => {
    if (!profile?.id) return
    const userId = profile.id
    const dayStart = new Date(`${todayInManila()}T00:00:00+08:00`).getTime()
    const nowIso = new Date().toISOString()
    let cancelled = false

    Promise.all([
      supabase
        .from('reservations')
        .select('start_at, end_at, hours, sport, courts(name)')
        .eq('player_id', userId)
        .eq('status', 'confirmed')
        .gt('end_at', nowIso)
        .order('start_at', { ascending: true })
        .limit(1),
      supabase
        .from('open_play_requests')
        .select('session_start, session_end')
        .eq('player_id', userId)
        .eq('status', 'confirmed')
        .gt('session_end', nowIso)
        .order('session_start', { ascending: true })
        .limit(1),
      supabase
        .from('reservations')
        .select('id', { count: 'exact', head: true })
        .eq('player_id', userId)
        .eq('status', 'awaiting_payment'),
      supabase
        .from('open_play_requests')
        .select('id', { count: 'exact', head: true })
        .eq('player_id', userId)
        .eq('status', 'awaiting_payment'),
      supabase
        .from('courts')
        .select('id, name')
        .eq('is_active', true)
        .order('created_at', { ascending: true }),
      supabase.rpc('get_calendar_events', {
        p_from: new Date(dayStart).toISOString(),
        p_to: new Date(dayStart + 14 * DAY_MS).toISOString(),
      }),
    ]).then(
      ([
        rentalResult,
        openResult,
        pendingRentals,
        pendingOpen,
        courtsResult,
        eventsResult,
      ]) => {
        if (cancelled) return

        const rental = (rentalResult.data as unknown as RentalRow[] | null)?.[0]
        const open = (openResult.data as OpenPlayRow[] | null)?.[0]

        const candidates: NextGame[] = []
        if (rental) {
          candidates.push({
            title: `${rental.courts?.name ?? 'Court'} rental`,
            subtitle: `${rental.hours} ${rental.hours === 1 ? 'hour' : 'hours'} of ${
              rental.sport === 'badminton' ? 'badminton' : 'pickleball'
            }`,
            start: rental.start_at,
            end: rental.end_at,
          })
        }
        if (open) {
          candidates.push({
            title: 'Open play',
            subtitle: 'Shared session',
            start: open.session_start,
            end: open.session_end,
          })
        }
        candidates.sort((a, b) => ms(a.start) - ms(b.start))

        setData({
          next: candidates[0] ?? null,
          pending: (pendingRentals.count ?? 0) + (pendingOpen.count ?? 0),
          courts: (courtsResult.data as CourtRow[]) ?? [],
          events: (eventsResult.data as CalendarEvent[]) ?? [],
        })
      },
    )

    return () => {
      cancelled = true
    }
    }, [profile?.id, liveTick])

  let nextText = ''
  if (data?.next && now > 0) {
    const start = ms(data.next.start)
    const end = ms(data.next.end)
    if (now < start) {
      nextText = `${formatDate(data.next.start)}, ${formatTime(data.next.start)} to ${formatTime(data.next.end)}`
    } else if (now < end) {
      nextText = `Time left ${formatDuration(end - now)}`
    } else {
      nextText = 'Finished'
    }
  }

  const todayLabel =
    now > 0
      ? new Date(now).toLocaleDateString('en-PH', {
          timeZone: 'Asia/Manila',
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
      : ''

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <section className="animate-fade-up relative rounded-3xl border border-cream-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
            <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-gold-400/30 blur-2xl" />
          </div>

          <div className="pointer-events-none absolute -right-3 -top-5 z-10 flex items-start sm:-right-6 sm:-top-8">
            <Shuttlecock className="animate-float -mr-3 mt-4 h-16 w-16 rotate-25 drop-shadow-xl sm:-mr-5 sm:mt-6 sm:h-28 sm:w-28" />
            <PickleballBall className="animate-bounce-ball h-14 w-14 drop-shadow-xl sm:h-24 sm:w-24" />
          </div>

          <div className="relative pr-24 sm:pr-56">
            <span className="inline-flex items-center gap-2 rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-600">
              <User className="h-3 w-3" />
              Player
            </span>
            <h1 className="mt-3 text-3xl font-extrabold text-navy-900 sm:text-4xl">
              {greetingFor(now)},{' '}
              <span className="text-brand-gradient">{profile?.username}</span>
            </h1>
            <p className="mt-1 text-slate-500">
              {todayLabel || 'Find a court and get your next game going.'}
            </p>
            <div className="mt-3">
              <LiveClock />
            </div>
          </div>
        </section>

        {data && data.pending > 0 && (
          <Link
            to="/player/rentals"
            className="animate-fade-up mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-500/30 bg-orange-500/10 px-5 py-4 transition hover:bg-orange-500/15"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-navy-900">
              <CreditCard className="h-5 w-5 text-orange-600" />
              {data.pending === 1
                ? 'You have 1 request waiting for payment'
                : `You have ${data.pending} requests waiting for payment`}
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-bold text-orange-600">
              Pay now
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          <section className="animate-fade-up bg-brand-gradient shadow-glow rounded-3xl p-6 text-navy-900 lg:col-span-3">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Timer className="h-4 w-4" />
              Your next game
            </p>

            {!data ? (
              <p className="mt-4 text-sm">Loading...</p>
            ) : data.next ? (
              <>
                <h2 className="mt-3 text-3xl font-extrabold">
                  {data.next.title}
                </h2>
                <p className="text-sm font-medium opacity-80">
                  {data.next.subtitle}
                </p>
                <p className="mt-4 rounded-xl bg-white/40 px-4 py-3 font-display text-lg font-bold">
                  {nextText}
                </p>
              </>
            ) : (
              <>
                <h2 className="mt-3 text-2xl font-extrabold">
                  No upcoming games yet
                </h2>
                <p className="mt-1 text-sm font-medium opacity-80">
                  Rent a court or join an open play session to get started.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    to="/player/courts"
                    className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-bold text-gold-400 transition hover:-translate-y-0.5"
                  >
                    Rent a court
                  </Link>
                  <Link
                    to="/player/open-play"
                    className="rounded-xl bg-white/50 px-4 py-2 text-sm font-bold text-navy-900 transition hover:-translate-y-0.5"
                  >
                    Join open play
                  </Link>
                </div>
              </>
            )}
          </section>

          <section className="animate-fade-up rounded-3xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-2">
            <h2 className="text-lg font-bold text-navy-900">
              Courts <span className="text-brand-gradient">right now</span>
            </h2>

            {!data || now === 0 ? (
              <p className="mt-4 text-sm text-slate-500">Checking...</p>
            ) : data.courts.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No courts available yet.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {data.courts.map((court, index) => {
                  const status = courtStatus(court, index, data.events, now)
                  return (
                    <li
                      key={court.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-cream-100 px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="relative flex h-3 w-3">
                          {status.live && (
                            <span
                              className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${status.dot}`}
                            />
                          )}
                          <span
                            className={`relative inline-flex h-3 w-3 rounded-full ${status.dot}`}
                          />
                        </span>
                        <div>
                          <p className="text-sm font-bold text-navy-900">
                            {court.name}
                          </p>
                          <p className="flex items-center gap-1 text-xs text-slate-500">
                            {status.label === 'Open play' && (
                              <Users className="h-3 w-3" />
                            )}
                            {status.detail}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${status.chip}`}
                      >
                        {status.label}
                      </span>
                    </li>
                  )
                })}
                            </ul>
            )}

            <Link
              to="/board"
              className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-gold-400/50 bg-gold-400/15 py-3 text-sm font-bold text-navy-900 transition hover:border-gold-500 hover:bg-gold-400/25"
            >
              <Users className="h-4 w-4 text-gold-600" />
              Open play live board
            </Link>
            <Link
              to="/player/directions"
              className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-orange-500/30 bg-orange-500/10 py-3 text-sm font-bold text-navy-900 transition hover:border-orange-500 hover:bg-orange-500/15"
            >
              <Navigation className="h-4 w-4 text-orange-600" />
              Get directions to the venue
            </Link>
          </section>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <MyStatsCard variant="compact" />
          </div>
          <div className="lg:col-span-3">
            <LeaderboardCard />
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map((tile) => (
            <PhotoTile key={tile.title} {...tile} />
          ))}
        </div>
        <EmergencyContactsCard />
        <PlayerTutorial />
      </main>
    </div>
  )
}