import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  Clock,
  Eye,
  Timer,
  User,
  Users,
  X,
} from 'lucide-react'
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

interface OpenPlayRow {
  id: string
  player_id: string
  session_start: string
  session_end: string
  paddle_rental: boolean
  amount: number
  payment_method: 'gcash' | 'onsite'
  status: Status
  receipt_path: string | null
  confirmed_at: string | null
}

interface Availability {
  free_courts: number
  capacity: number
  approved: number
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

function RequestCard({
  row,
  username,
  adminId,
  now,
  onChanged,
}: {
  row: OpenPlayRow
  username: string
  adminId: string
  now: number
  onChanged: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null)
  const [loadingReceipt, setLoadingReceipt] = useState(false)

  const info = statusInfo[row.status]
  const canApprove = row.status === 'awaiting_confirmation'
  const canReject =
    row.status === 'awaiting_payment' || row.status === 'awaiting_confirmation'

  async function handleDecision(next: 'confirmed' | 'rejected') {
    setError(null)
    const question =
      next === 'confirmed'
        ? 'Approve this player? Confirm that the payment was received.'
        : 'Reject this open play request?'
    if (!window.confirm(question)) return

    setBusy(true)
    const { error: updateError } = await supabase
      .from('open_play_requests')
      .update({
        status: next,
        confirmed_by: adminId,
        confirmed_at: nowIso(),
      })
      .eq('id', row.id)
    setBusy(false)

    if (updateError) {
      setError(updateError.message)
      return
    }
    onChanged()
  }

  async function handleViewReceipt() {
    if (receiptUrl) {
      setReceiptUrl(null)
      return
    }
    if (!row.receipt_path) return
    setError(null)
    setLoadingReceipt(true)
    const { data, error: urlError } = await supabase.storage
      .from('receipts')
      .createSignedUrl(row.receipt_path, 300)
    setLoadingReceipt(false)
    if (urlError || !data) {
      setError(urlError?.message ?? 'Could not load the receipt')
      return
    }
    setReceiptUrl(data.signedUrl)
  }

  let timerText: string | null = null
  let joinedText: string | null = null
  if (row.status === 'confirmed' && now > 0) {
    const sessionStart = new Date(row.session_start).getTime()
    const end = new Date(row.session_end).getTime()
    const approvedAt = row.confirmed_at
      ? new Date(row.confirmed_at).getTime()
      : sessionStart
    const started = Math.max(approvedAt, sessionStart)

    if (now < started) {
      timerText = `Countdown starts in ${formatDate(row.session_start)}, ${formatTime(row.session_start)} to ${formatTime(row.session_end)}`
    } else if (now < end) {
      timerText = `Time left ${formatDuration(end - now)}`
      joinedText = `Started ${formatTime(new Date(started).toISOString())}, ends ${formatTime(row.session_end)}`
    } else {
      timerText = 'Finished'
      joinedText = `Started ${formatTime(new Date(started).toISOString())}, ended ${formatTime(row.session_end)}`
    }
  }

  return (
    <div className="rounded-2xl border border-cream-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-lg font-bold text-navy-900">
            <User className="h-4 w-4 text-orange-500" />
            {username}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {row.paddle_rental ? 'Renting a paddle' : 'Own paddle'} ·{' '}
            {row.payment_method === 'gcash' ? 'GCash' : 'Onsite'} ·{' '}
            <span className="font-semibold text-navy-900">
              {formatPeso(row.amount)}
            </span>
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${info.chip}`}
        >
          {info.label}
        </span>
      </div>

      {timerText && (
        <div className="mt-3 rounded-xl bg-navy-900 px-3 py-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-gold-400">
            <Timer className="h-4 w-4 shrink-0" />
            {timerText}
          </p>
          {joinedText && (
            <p className="mt-1 text-xs text-gold-300">{joinedText}</p>
          )}
        </div>
      )}

      {row.receipt_path && (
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

      {row.status === 'awaiting_payment' && (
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

export default function AdminOpenPlay() {
  const { profile } = useAuth()
  const now = useNow()
  const [rows, setRows] = useState<OpenPlayRow[]>([])
  const [usernames, setUsernames] = useState<Record<string, string>>({})
  const [availability, setAvailability] = useState<
    Record<string, Availability>
  >({})
  const [tab, setTab] = useState<Tab>('pending')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('open_play_requests')
      .select(
        'id, player_id, session_start, session_end, paddle_rental, amount, payment_method, status, receipt_path, confirmed_at',
      )
      .order('session_start', { ascending: true })
      .order('created_at', { ascending: true })

    if (loadError) setError(loadError.message)
    const list = (data as OpenPlayRow[]) ?? []
    setRows(list)

    const ids = Array.from(new Set(list.map((r) => r.player_id)))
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

    const sessions = new Map<string, string>()
    for (const r of list) sessions.set(r.session_start, r.session_end)
    const entries = await Promise.all(
      Array.from(sessions.entries()).map(async ([start, end]) => {
        const { data: result } = await supabase.rpc('open_play_availability', {
          p_start: start,
          p_end: end,
        })
        const row = (result as Availability[] | null)?.[0]
        return [
          start,
          row ?? { free_courts: 0, capacity: 0, approved: 0 },
        ] as const
      }),
    )
    setAvailability(Object.fromEntries(entries))
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  const filtered = rows.filter((r) => {
    if (tab === 'pending')
      return (
        r.status === 'awaiting_payment' || r.status === 'awaiting_confirmation'
      )
    if (tab === 'approved') return r.status === 'confirmed'
    return r.status === 'rejected' || r.status === 'cancelled'
  })

  const groups: { start: string; end: string; items: OpenPlayRow[] }[] = []
  for (const r of filtered) {
    const last = groups[groups.length - 1]
    if (last && last.start === r.session_start) last.items.push(r)
    else groups.push({ start: r.session_start, end: r.session_end, items: [r] })
  }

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
              Open <span className="text-brand-gradient">Play</span>
            </h1>
            <p className="mt-1 text-slate-500">
              Review payments and approve players for each session.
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
        ) : groups.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-orange-500/40 bg-white p-10 text-center">
            <p className="font-display text-lg font-bold text-navy-900">
              Nothing here
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            {groups.map((group) => {
              const a = availability[group.start]
              return (
                <section key={group.start} className="animate-fade-up">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-navy-900 px-4 py-3">
                    <p className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Clock className="h-4 w-4 text-gold-400" />
                      {formatDate(group.start)}, {formatTime(group.start)} to{' '}
                      {formatTime(group.end)}
                    </p>
                    {a && (
                      <p className="flex items-center gap-2 text-xs text-gold-300">
                        <Users className="h-3 w-3" />
                        {a.free_courts === 0
                          ? 'Closed (both courts rented)'
                          : `${a.approved} of ${a.capacity} players, ${a.free_courts} of 2 courts free`}
                      </p>
                    )}
                  </div>
                  <div className="mt-3 space-y-3">
                    {group.items.map((row) => (
                      <RequestCard
                        key={row.id}
                        row={row}
                        username={usernames[row.player_id] ?? 'Unknown'}
                        adminId={profile?.id ?? ''}
                        now={now}
                        onChanged={load}
                      />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}