import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Clock,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  TimerOff,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { isUuid } from '../../lib/permit'
import DashboardHeader from '../../components/DashboardHeader'
import BackLink from '../../components/BackLink'
import Avatar from '../../components/Avatar'

type Kind = 'rental' | 'open_play'

type Verdict =
  | 'valid'
  | 'too_early'
  | 'expired'
  | 'already_checked_in'
  | 'not_confirmed'

interface RentalPermit {
  reservation_id: string
  verdict: Verdict
  status: string
  court_name: string
  username: string
  full_name: string | null
  avatar: string | null
  sport: 'pickleball' | 'badminton'
  start_at: string
  end_at: string
  hours: number
  paddle_count: number
  amount: number
  checked_in_at: string | null
}

interface OpenPlayPermit {
  request_id: string
  verdict: Verdict
  status: string
  username: string
  full_name: string | null
  avatar: string | null
  session_start: string
  session_end: string
  paddle_rental: boolean
  amount: number
  checked_in_at: string | null
}

interface PermitView {
  kind: Kind
  verdict: Verdict
  username: string
  fullName: string | null
  avatar: string | null
  startAt: string
  endAt: string
  checkedInAt: string | null
  rows: { label: string; value: string }[]
}

interface LoadResult {
  key: string
  view: PermitView | null
  error: string | null
}

const verdicts: Record<
  Verdict,
  { title: string; text: string; box: string; icon: LucideIcon }
> = {
  valid: {
    title: 'Valid permit',
    text: 'This booking is approved. You can let the player in.',
    box: 'border-emerald-300 bg-emerald-50 text-emerald-800',
    icon: ShieldCheck,
  },
  too_early: {
    title: 'Too early',
    text: 'This permit is not active yet. It works from 30 minutes before the start time.',
    box: 'border-yellow-300 bg-yellow-50 text-yellow-800',
    icon: Clock,
  },
  expired: {
    title: 'Permit expired',
    text: 'The booked time has already ended.',
    box: 'border-slate-300 bg-slate-100 text-slate-700',
    icon: TimerOff,
  },
  already_checked_in: {
    title: 'Already checked in',
    text: 'This permit was already used. Do not admit anyone else with it.',
    box: 'border-orange-300 bg-orange-50 text-orange-800',
    icon: ShieldAlert,
  },
  not_confirmed: {
    title: 'Not approved',
    text: 'This booking is not approved. It may still be pending, or it was rejected or cancelled.',
    box: 'border-red-300 bg-red-50 text-red-800',
    icon: ShieldX,
  },
}

function formatPeso(value: number) {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-PH', {
    timeZone: 'Asia/Manila',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function buildRental(p: RentalPermit): PermitView {
  return {
    kind: 'rental',
    verdict: p.verdict,
    username: p.username,
    fullName: p.full_name,
    avatar: p.avatar,
    startAt: p.start_at,
    endAt: p.end_at,
    checkedInAt: p.checked_in_at,
    rows: [
      { label: 'Court', value: p.court_name },
      { label: 'Date', value: formatDate(p.start_at) },
      {
        label: 'Time',
        value: `${formatTime(p.start_at)} to ${formatTime(p.end_at)}`,
      },
      {
        label: 'Sport',
        value: p.sport === 'badminton' ? 'Badminton' : 'Pickleball',
      },
      { label: 'Hours', value: String(p.hours) },
      {
        label: p.sport === 'badminton' ? 'Rackets' : 'Paddles',
        value: String(p.paddle_count),
      },
      { label: 'Total paid', value: formatPeso(p.amount) },
    ],
  }
}

function buildOpenPlay(p: OpenPlayPermit): PermitView {
  return {
    kind: 'open_play',
    verdict: p.verdict,
    username: p.username,
    fullName: p.full_name,
    avatar: p.avatar,
    startAt: p.session_start,
    endAt: p.session_end,
    checkedInAt: p.checked_in_at,
    rows: [
      { label: 'Session', value: 'Open play' },
      { label: 'Date', value: formatDate(p.session_start) },
      {
        label: 'Time',
        value: `${formatTime(p.session_start)} to ${formatTime(p.session_end)}`,
      },
      {
        label: 'Paddle',
        value: p.paddle_rental ? 'Rented' : 'Own paddle',
      },
      { label: 'Total paid', value: formatPeso(p.amount) },
    ],
  }
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <p className="flex justify-between gap-4 py-2 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-semibold text-navy-900">{value}</span>
    </p>
  )
}

export default function PermitCheck() {
  const { token = '' } = useParams()
  const validFormat = isUuid(token)

  const [reload, setReload] = useState(0)
  const [result, setResult] = useState<LoadResult | null>(null)
  const [admitting, setAdmitting] = useState(false)
  const [admitError, setAdmitError] = useState<string | null>(null)
  const [admitted, setAdmitted] = useState(false)

  const key = `${token}:${reload}`
  const loading = validFormat && result?.key !== key

  useEffect(() => {
    if (!validFormat) return
    let cancelled = false
    const currentKey = `${token}:${reload}`

    async function load() {
      const rental = await supabase.rpc('get_permit', { p_token: token })
      let view: PermitView | null = null
      let message: string | null = rental.error ? rental.error.message : null

      const rentalRow = (rental.data as RentalPermit[] | null)?.[0]
      if (rentalRow) {
        view = buildRental(rentalRow)
      } else {
        const open = await supabase.rpc('get_open_play_permit', {
          p_token: token,
        })
        if (open.error) message = open.error.message
        const openRow = (open.data as OpenPlayPermit[] | null)?.[0]
        if (openRow) view = buildOpenPlay(openRow)
      }

      if (!cancelled) {
        setResult({ key: currentKey, view, error: view ? null : message })
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [token, reload, validFormat])

  const view = result?.view ?? null
  const info = view ? verdicts[view.verdict] : null
  const Icon = info?.icon ?? ShieldX
  const isOpenPlay = view?.kind === 'open_play'

  async function handleAdmit() {
    if (!view) return
    setAdmitError(null)
    setAdmitting(true)

    const { error } = await supabase.rpc(
      view.kind === 'rental' ? 'check_in_permit' : 'check_in_open_play',
      { p_token: token },
    )
    setAdmitting(false)

    if (error) {
      setAdmitError(error.message)
      setReload((value) => value + 1)
      return
    }

    setAdmitted(true)
    setReload((value) => value + 1)
  }

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <BackLink to="/admin/scan" label="Back to scanner" />

        <div className="mt-4 animate-fade-up">
          <h1 className="text-3xl font-extrabold text-navy-900">
            Permit <span className="text-brand-gradient">Check</span>
          </h1>
        </div>

        {!validFormat ? (
          <div className="mt-6 rounded-2xl border border-red-300 bg-red-50 p-6 text-red-800">
            <p className="font-display text-lg font-bold">Invalid permit code</p>
            <p className="mt-1 text-sm">
              This is not a court permit. Scan a player&apos;s QR code again.
            </p>
          </div>
        ) : loading ? (
          <p className="mt-8 text-slate-500">Checking permit...</p>
        ) : !view ? (
          <div className="mt-6 rounded-2xl border border-red-300 bg-red-50 p-6 text-red-800">
            <p className="font-display text-lg font-bold">Permit not found</p>
            <p className="mt-1 text-sm">
              {result?.error ?? 'No booking matches this QR code.'}
            </p>
          </div>
        ) : (
          <>
            {admitted ? (
              <div className="animate-fade-up mt-6 flex items-start gap-4 rounded-2xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-800">
                <ShieldCheck className="h-8 w-8 shrink-0" />
                <div>
                  <p className="font-display text-xl font-bold">
                    {isOpenPlay ? 'Player checked in' : 'Player admitted'}
                  </p>
                  <p className="text-sm">
                    Checked in
                    {view.checkedInAt
                      ? ` at ${formatTime(view.checkedInAt)}`
                      : ''}
                    .{' '}
                    {isOpenPlay
                      ? 'They are now on the open play player list.'
                      : 'This permit can no longer be used.'}
                  </p>
                </div>
              </div>
            ) : (
              info && (
                <div
                  className={`animate-fade-up mt-6 flex items-start gap-4 rounded-2xl border p-5 ${info.box}`}
                >
                  <Icon className="h-8 w-8 shrink-0" />
                  <div>
                    <p className="font-display text-xl font-bold">
                      {info.title}
                    </p>
                    <p className="text-sm">{info.text}</p>
                    {view.verdict === 'already_checked_in' &&
                      view.checkedInAt && (
                        <p className="mt-1 text-sm font-semibold">
                          Checked in at {formatTime(view.checkedInAt)}
                        </p>
                      )}
                  </div>
                </div>
              )
            )}

            <section className="animate-fade-up mt-4 rounded-2xl border border-cream-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-4 border-b border-cream-200 pb-4">
                <Avatar
                  value={view.avatar}
                  name={view.fullName ?? view.username}
                  className="h-16 w-16"
                  textClassName="text-2xl"
                />
                <div className="min-w-0">
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                      isOpenPlay
                        ? 'bg-orange-500/15 text-orange-600'
                        : 'bg-gold-400/25 text-gold-600'
                    }`}
                  >
                    {isOpenPlay ? 'Open play' : 'Court rental'}
                  </span>
                  <p className="mt-1 truncate font-display text-xl font-bold text-navy-900">
                    {view.fullName ?? view.username}
                  </p>
                  <p className="text-sm text-slate-500">@{view.username}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Match this person to the player in front of you.
                  </p>
                </div>
              </div>

              <div className="mt-2 divide-y divide-cream-200">
                {view.rows.map((row) => (
                  <Row key={row.label} label={row.label} value={row.value} />
                ))}
              </div>
            </section>

            {admitError && (
              <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                {admitError}
              </p>
            )}

            {view.verdict === 'valid' && !admitted && (
              <button
                type="button"
                onClick={handleAdmit}
                disabled={admitting}
                className="bg-brand-gradient shadow-glow mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-4 font-display text-lg font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-60"
              >
                <ShieldCheck className="h-6 w-6" />
                {admitting
                  ? 'Please wait...'
                  : isOpenPlay
                    ? 'Check in player'
                    : 'Admit player'}
              </button>
            )}

            <Link
              to="/admin/scan"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-50"
            >
              <ScanLine className="h-5 w-5 text-orange-500" />
              Scan next permit
            </Link>
          </>
        )}
      </main>
    </div>
  )
}