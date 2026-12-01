import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  Clock,
  LayoutGrid,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useNow } from '../../lib/useNow'
import { useAuth } from '../../context/useAuth'
import DashboardHeader from '../../components/DashboardHeader'
import { PickleballBall, Shuttlecock } from '../../components/SportIcons'
import LiveClock from '../../components/LiveClock'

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

interface HomeData {
  rentalsToApprove: number
  openToApprove: number
  todayRentals: number
  courts: CourtRow[]
  events: CalendarEvent[]
}

type BadgeKey = 'bookings' | 'open' | 'calendar'

interface Tile {
  title: string
  text: string
  icon: typeof LayoutGrid
  to: string
  tone: string
  badge?: BadgeKey
  urgent?: boolean
}

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000
const REFRESH_MS = 30 * 1000

const tiles: Tile[] = [
  {
    title: 'Courts',
    text: 'Add, edit, and activate courts.',
    icon: LayoutGrid,
    to: '/admin/courts',
    tone: 'bg-gold-400/20 text-gold-600',
  },
  {
    title: 'Schedule & pricing',
    text: 'Weekly blocks, prices, and limits.',
    icon: CalendarClock,
    to: '/admin/schedule',
    tone: 'bg-orange-500/15 text-orange-600',
  },
  {
    title: 'Rental bookings',
    text: 'Review payments and approve rentals.',
    icon: ClipboardList,
    to: '/admin/bookings',
    tone: 'bg-navy-900/10 text-navy-800',
    badge: 'bookings',
    urgent: true,
  },
  {
    title: 'Open play',
    text: 'Approve players for each session.',
    icon: Users,
    to: '/admin/open-play',
    tone: 'bg-emerald-500/15 text-emerald-600',
    badge: 'open',
    urgent: true,
  },
  {
    title: 'Calendar',
    text: 'See reserved and open play times.',
    icon: CalendarDays,
    to: '/player/calendar',
    tone: 'bg-gold-400/20 text-gold-600',
    badge: 'calendar',
  },
  {
    title: 'Payment settings',
    text: 'GCash number and QR code.',
    icon: Wallet,
    to: '/admin/payment-settings',
    tone: 'bg-orange-500/15 text-orange-600',
  },
]

function todayInManila() {
  return new Date(Date.now() + MANILA_OFFSET_MS).toISOString().slice(0, 10)
}

function ms(iso: string) {
  return new Date(iso).getTime()
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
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

function dayKey(value: number) {
  return new Date(value).toLocaleDateString('en-CA', {
    timeZone: 'Asia/Manila',
  })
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

function NotificationBadge({
  count,
  urgent,
}: {
  count: number
  urgent: boolean
}) {
  return (
    <span
      className="absolute -right-2.5 -top-2.5 z-10 flex h-7 min-w-7 items-center justify-center"
      aria-label={`${count} new`}
    >
      {urgent && (
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-40" />
      )}
      <span
        className={`relative flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-white px-1.5 text-xs font-bold shadow-lg ${
          urgent ? 'bg-red-500 text-white' : 'bg-navy-900 text-gold-400'
        }`}
      >
        {count > 99 ? '99+' : count}
      </span>
    </span>
  )
}

export default function AdminDashboard() {
  const { profile } = useAuth()
  const now = useNow()
  const [data, setData] = useState<HomeData | null>(null)

  useEffect(() => {
    let cancelled = false

    function load() {
      const dayStart = new Date(`${todayInManila()}T00:00:00+08:00`).getTime()
      const startIso = new Date(dayStart).toISOString()
      const endIso = new Date(dayStart + DAY_MS).toISOString()
      const lookAheadIso = new Date(dayStart + 14 * DAY_MS).toISOString()

      Promise.all([
        supabase
          .from('reservations')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'awaiting_confirmation'),
        supabase
          .from('open_play_requests')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'awaiting_confirmation'),
        supabase
          .from('reservations')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'confirmed')
          .gte('start_at', startIso)
          .lt('start_at', endIso),
        supabase
          .from('courts')
          .select('id, name')
          .eq('is_active', true)
          .order('created_at', { ascending: true }),
        supabase.rpc('get_calendar_events', {
          p_from: startIso,
          p_to: lookAheadIso,
        }),
      ]).then(
        ([
          rentalApprove,
          openApprove,
          todayRentals,
          courtsResult,
          eventsResult,
        ]) => {
          if (cancelled) return
          setData({
            rentalsToApprove: rentalApprove.count ?? 0,
            openToApprove: openApprove.count ?? 0,
            todayRentals: todayRentals.count ?? 0,
            courts: (courtsResult.data as CourtRow[]) ?? [],
            events: (eventsResult.data as CalendarEvent[]) ?? [],
          })
        },
      )
    }

    load()
    const timer = setInterval(load, REFRESH_MS)

    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  const todaySessions = data
    ? data.events.filter(
        (e) =>
          e.kind === 'open_play' && dayKey(ms(e.start_at)) === todayInManila(),
      ).length
    : 0

  const counts: Record<BadgeKey, number> = {
    bookings: data?.rentalsToApprove ?? 0,
    open: data?.openToApprove ?? 0,
    calendar: data ? data.todayRentals + todaySessions : 0,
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
            <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-orange-500/20 blur-2xl" />
          </div>

          <div className="pointer-events-none absolute -right-3 -top-5 z-10 flex items-start sm:-right-6 sm:-top-8">
            <Shuttlecock className="animate-float -mr-3 mt-4 h-16 w-16 rotate-25 drop-shadow-xl sm:-mr-5 sm:mt-6 sm:h-28 sm:w-28" />
            <PickleballBall className="animate-bounce-ball h-14 w-14 drop-shadow-xl sm:h-24 sm:w-24" />
          </div>

          <div className="relative pr-24 sm:pr-56">
            <span className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-3 py-1 text-xs font-semibold text-gold-400">
              <ShieldCheck className="h-3 w-3" />
              Admin
            </span>
            <h1 className="mt-3 text-3xl font-extrabold text-navy-900 sm:text-4xl">
              {greetingFor(now)},{' '}
              <span className="text-brand-gradient">{profile?.username}</span>
            </h1>
            <p className="mt-1 text-slate-500">
              {todayLabel || 'Here is what is happening at the courts.'}
            </p>
            <div className="mt-3">
              <LiveClock />
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          <section className="animate-fade-up rounded-3xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-2">
            <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
              <Clock className="h-5 w-5 text-orange-500" />
              Courts <span className="text-brand-gradient">right now</span>
            </h2>

            {!data || now === 0 ? (
              <p className="mt-4 text-sm text-slate-500">Checking...</p>
            ) : data.courts.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No active courts. Add one in Courts.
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
                          <p className="text-xs text-slate-500">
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
          </section>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-3">
            {tiles.map(
              ({ title, text, icon: Icon, to, tone, badge, urgent }) => {
                const count = badge ? counts[badge] : 0
                return (
                  <Link
                    key={title}
                    to={to}
                    className="animate-fade-up group relative block rounded-2xl border border-cream-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-orange-500/40 hover:shadow-lg"
                  >
                    {count > 0 && (
                      <NotificationBadge count={count} urgent={urgent === true} />
                    )}
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${tone}`}
                    >
                      <Icon className="h-6 w-6" />
                    </span>
                    <h2 className="mt-4 flex items-center justify-between text-lg font-bold text-navy-900">
                      {title}
                      <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-orange-500" />
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">{text}</p>
                  </Link>
                )
              },
            )}
          </div>
        </div>
      </main>
    </div>
  )
}