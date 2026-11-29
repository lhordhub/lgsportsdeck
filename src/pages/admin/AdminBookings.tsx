import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, Clock, Eye, Timer, User, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useNow } from '../../lib/useNow'
import { useAuth } from '../../context/useAuth'
import DashboardHeader from '../../components/DashboardHeader'

type Status =
  | 'awaiting_payment'
  | 'awaiting_confirmation'
  | 'confirmed'
  | 'cancelled'
  | 'rejected'

interface Booking {
  id: string
  player_id: string
  start_at: string
  end_at: string
  hours: number
  amount: number
  paddle_count: number
  sport: 'pickleball' | 'badminton'
  payment_method: 'gcash' | 'onsite'
  status: Status
  receipt_path: string | null
  courts: { name: string } | null
}

type Tab = 'pending' | 'approved' | 'closed'

const statusInfo: Record<Status, { label: string; chip: string }> = {
  awaiting_payment: {
    label: 'Awaiting payment',
    chip: 'bg-orange-500/15 text-orange-600',
  },
  awaiting_confirmation: {
    label: 'Needs approval',
    chip: 'bg-gold-400/25 text-gold-600',
  },
  confirmed: { label: 'Approved', chip: 'bg-emerald-50 text-emerald-700' },
  cancelled: { label: 'Cancelled', chip: 'bg-slate-100 text-slate-500' },
  rejected: { label: 'Rejected', chip: 'bg-red-50 text-red-600' },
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
    weekday: 'short',
    month: 'short',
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

function formatDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = String(Math.floor(total / 3600)).padStart(2, '0')
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0')
  const s = String(total % 60).padStart(2, '0')
  return `${h}:${m}:${s}`
}

function nowIso() {
  return new Date().toISOString()
}

function BookingCard({
  booking,
  username,
  adminId,
  now,
  onChanged,
}: {
  booking: Booking
  username: string
  adminId: string
  now: number
  onChanged: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null)
  const [loadingReceipt, setLoadingReceipt] = useState(false)

  const info = statusInfo[booking.status]
  const canApprove = booking.status === 'awaiting_confirmation'
  const canReject =
    booking.status === 'awaiting_payment' ||
    booking.status === 'awaiting_confirmation'

  async function handleDecision(next: 'confirmed' | 'rejected') {
    setError(null)
    const question =
      next === 'confirmed'
        ? 'Approve this rental? Confirm that the payment was received.'
        : 'Reject this rental request?'
    if (!window.confirm(question)) return

    setBusy(true)
    const { error: updateError } = await supabase
      .from('reservations')
      .update({
        status: next,
        confirmed_by: adminId,
        confirmed_at: nowIso(),
      })
      .eq('id', booking.id)
    setBusy(false)

    if (updateError) {
      setError(
        updateError.code === '23P01'
          ? 'Another rental was already approved for that time'
          : updateError.message,
      )
      return
    }
    onChanged()
  }

  async function handleViewReceipt() {
    if (receiptUrl) {
      setReceiptUrl(null)
      return
    }
    if (!booking.receipt_path) return
    setError(null)
    setLoadingReceipt(true)
    const { data, error: urlError } = await supabase.storage
      .from('receipts')
      .createSignedUrl(booking.receipt_path, 300)
    setLoadingReceipt(false)
    if (urlError || !data) {
      setError(urlError?.message ?? 'Could not load the receipt')
      return
    }
    setReceiptUrl(data.signedUrl)
  }

  let timerText: string | null = null
  if (booking.status === 'confirmed' && now > 0) {
    const start = new Date(booking.start_at).getTime()
    const end = new Date(booking.end_at).getTime()
    if (now < start) {
      timerText = `Countdown starts in ${formatDate(booking.start_at)}, ${formatTime(booking.start_at)} to ${formatTime(booking.end_at)}`
    } else if (now < end) {
      timerText = `Time left ${formatDuration(end - now)}`
    } else {
      timerText = 'Finished'
    }
  }

  return (
    <div className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-900">
            {booking.courts?.name ?? 'Court'}
          </h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
            <User className="h-4 w-4 text-orange-500" />
            {username}
          </p>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
            <Clock className="h-4 w-4 text-orange-500" />
            {formatDate(booking.start_at)}, {formatTime(booking.start_at)} to{' '}
            {formatTime(booking.end_at)}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${info.chip}`}
        >
          {info.label}
        </span>
      </div>

      <div className="mt-4 grid gap-1 rounded-xl bg-cream-100 p-3 text-sm text-navy-800">
        <p className="flex justify-between">
          <span>Sport</span>
          <span className="font-semibold capitalize">{booking.sport}</span>
        </p>
        <p className="flex justify-between">
          <span>Hours</span>
          <span className="font-semibold">{booking.hours}</span>
        </p>
        <p className="flex justify-between">
          <span>Paddles</span>
          <span className="font-semibold">{booking.paddle_count}</span>
        </p>
        <p className="flex justify-between">
          <span>Payment</span>
          <span className="font-semibold">
            {booking.payment_method === 'gcash' ? 'GCash' : 'Onsite'}
          </span>
        </p>
        <p className="flex justify-between border-t border-cream-200 pt-2">
          <span>Total</span>
          <span className="font-display text-base font-bold">
            {formatPeso(booking.amount)}
          </span>
        </p>
      </div>

        {timerText && (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-navy-900 px-3 py-3 text-sm font-semibold text-gold-400">
          <Timer className="h-4 w-4 shrink-0" />
          {timerText}
        </p>
      )}

      {booking.receipt_path && (
        <div className="mt-3">
          <button
            type="button"
            onClick={handleViewReceipt}
            disabled={loadingReceipt}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-50 disabled:opacity-60"
          >
            <Eye className="h-4 w-4 text-orange-500" />
            {loadingReceipt
              ? 'Loading...'
              : receiptUrl
                ? 'Hide receipt'
                : 'View receipt'}
          </button>
          {receiptUrl && (
            <img
              src={receiptUrl}
              alt="Payment receipt"
              className="mt-3 max-h-96 w-full rounded-xl border border-cream-200 object-contain"
            />
          )}
        </div>
      )}

      {booking.status === 'awaiting_payment' && (
        <p className="mt-3 rounded-xl bg-orange-500/10 px-3 py-3 text-sm text-navy-800">
          Waiting for the player to pay and upload a receipt.
        </p>
      )}

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {(canApprove || canReject) && (
        <div className="mt-4 flex gap-3">
          {canReject && (
            <button
              type="button"
              onClick={() => handleDecision('rejected')}
              disabled={busy}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white py-3 font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              <X className="h-4 w-4" />
              Reject
            </button>
          )}
          {canApprove && (
            <button
              type="button"
              onClick={() => handleDecision('confirmed')}
              disabled={busy}
              className="bg-brand-gradient shadow-glow inline-flex flex-1 items-center justify-center gap-2 rounded-xl py-3 font-display font-bold text-navy-900 transition hover:brightness-105 disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              Approve
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default function AdminBookings() {
  const { profile } = useAuth()
  const now = useNow()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [usernames, setUsernames] = useState<Record<string, string>>({})
  const [tab, setTab] = useState<Tab>('pending')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('reservations')
      .select(
        'id, player_id, start_at, end_at, hours, amount, paddle_count, sport, payment_method, status, receipt_path, courts(name)',
      )
      .order('start_at', { ascending: true })

    if (loadError) setError(loadError.message)
    const rows = (data as unknown as Booking[]) ?? []
    setBookings(rows)

    const ids = Array.from(new Set(rows.map((r) => r.player_id)))
    if (ids.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, username')
        .in('id', ids)
      const map: Record<string, string> = {}
      for (const p of (profiles as { id: string; username: string }[]) ?? []) {
        map[p.id] = p.username
      }
      setUsernames(map)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  const filtered = bookings.filter((b) => {
    if (tab === 'pending')
      return (
        b.status === 'awaiting_payment' || b.status === 'awaiting_confirmation'
      )
    if (tab === 'approved') return b.status === 'confirmed'
    return b.status === 'rejected' || b.status === 'cancelled'
  })

  const tabs: { key: Tab; label: string }[] = [
    { key: 'pending', label: 'Needs action' },
    { key: 'approved', label: 'Approved' },
    { key: 'closed', label: 'Rejected / Cancelled' },
  ]

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link
          to="/admin"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-orange-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div className="animate-fade-up">
            <h1 className="text-3xl font-extrabold text-navy-900">
              <span className="text-brand-gradient">Bookings</span>
            </h1>
            <p className="mt-1 text-slate-500">
              Review payments and approve rental requests.
            </p>
          </div>
          {now > 0 && (
            <p className="rounded-xl bg-navy-900 px-4 py-2 font-display text-sm font-bold text-gold-400">
              Now:{' '}
              {new Date(now).toLocaleTimeString('en-PH', {
                timeZone: 'Asia/Manila',
                hour: 'numeric',
                minute: '2-digit',
                second: '2-digit',
              })}
            </p>
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={
                tab === t.key
                  ? 'bg-brand-gradient rounded-full px-4 py-2 text-sm font-bold text-navy-900'
                  : 'rounded-full bg-white px-4 py-2 text-sm font-medium text-navy-800 transition hover:bg-cream-200'
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        {loading ? (
          <p className="mt-8 text-slate-500">Loading...</p>
        ) : filtered.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-orange-500/40 bg-white p-10 text-center">
            <p className="font-display text-lg font-bold text-navy-900">
              Nothing here
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {filtered.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                username={usernames[booking.player_id] ?? 'Unknown'}
                adminId={profile?.id ?? ''}
                now={now}
                onChanged={load}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}