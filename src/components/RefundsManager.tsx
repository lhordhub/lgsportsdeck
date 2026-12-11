import { useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../hooks/useRealtimeRefresh'
import {
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  X,
  XCircle,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import Avatar from './Avatar'
import ConfirmDialog from './ConfirmDialog'

interface RefundItem {
  id: string
  kind: 'rental' | 'open_play'
  amount: number
  method: 'onsite' | 'online'
  qr_path: string | null
  provider: string | null
  account_name: string | null
  account_number: string | null
  status: 'pending' | 'approved' | 'rejected'
  decision_note: string | null
  decided_at: string | null
  created_at: string
  player_id: string
  reservations: {
    start_at: string
    end_at: string
    sport: string
    courts: { name: string } | null
  } | null
  open_play_requests: {
    session_start: string
    session_end: string
  } | null
}

interface PlayerInfo {
  id: string
  username: string
  avatar: string | null
}

type Tab = 'pending' | 'approved' | 'rejected'
type Decision = 'approve' | 'reject' | null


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

function bookingSummary(item: RefundItem) {
  if (item.kind === 'rental' && item.reservations) {
    const r = item.reservations
    return `${r.courts?.name ?? 'Court'} rental, ${formatDate(r.start_at)}, ${formatTime(r.start_at)} to ${formatTime(r.end_at)}`
  }
  if (item.open_play_requests) {
    const o = item.open_play_requests
    return `Open play, ${formatDate(o.session_start)}, ${formatTime(o.session_start)} to ${formatTime(o.session_end)}`
  }
  return 'Booking'
}

function RefundCard({
  item,
  player,
  onChanged,
}: {
  item: RefundItem
  player: PlayerInfo | undefined
  onChanged: () => void
}) {
  const [note, setNote] = useState('')
  const [decision, setDecision] = useState<Decision>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [qrUrl, setQrUrl] = useState<string | null>(null)
  const [loadingQr, setLoadingQr] = useState(false)
  const [copied, setCopied] = useState(false)

  const pending = item.status === 'pending'
  const name = player?.username ?? 'Player'

  async function handleQr() {
    if (qrUrl) {
      setQrUrl(null)
      return
    }
    if (!item.qr_path) return
    setError(null)
    setLoadingQr(true)
    const { data, error: urlError } = await supabase.storage
      .from('refund-qr')
      .createSignedUrl(item.qr_path, 300)
    setLoadingQr(false)
    if (urlError || !data) {
      setError(urlError?.message ?? 'Could not load the QR code')
      return
    }
    setQrUrl(data.signedUrl)
  }

  async function handleCopy() {
    if (!item.account_number) return
    try {
      await navigator.clipboard.writeText(item.account_number)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  async function handleDecide() {
    if (!decision) return
    setError(null)
    setBusy(true)
    const { error: rpcError } = await supabase.rpc('decide_refund', {
      p_refund_id: item.id,
      p_approve: decision === 'approve',
      p_note: note.trim() || null,
    })
    setBusy(false)
    setDecision(null)

    if (rpcError) {
      setError(rpcError.message)
      return
    }
    onChanged()
  }

  const chip =
    item.status === 'approved'
      ? 'bg-emerald-50 text-emerald-700'
      : item.status === 'rejected'
        ? 'bg-red-50 text-red-600'
        : 'bg-gold-400/25 text-gold-600'

  return (
    <div className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar
            value={player?.avatar}
            name={name}
            className="h-12 w-12"
            textClassName="text-lg"
          />
          <div>
            <p className="font-bold text-navy-900">{name}</p>
            <p className="text-xs text-slate-500">
              Requested {formatDate(item.created_at)},{' '}
              {formatTime(item.created_at)}
            </p>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${chip}`}>
          {pending ? 'Waiting' : item.status === 'approved' ? 'Approved' : 'Rejected'}
        </span>
      </div>

      <p className="mt-3 text-sm text-slate-600">{bookingSummary(item)}</p>

      <div className="mt-3 flex items-center justify-between rounded-xl bg-navy-900 px-4 py-3 text-white">
        <span className="flex items-center gap-2 text-sm">
          <Banknote className="h-4 w-4 text-gold-400" />
          Refund amount
        </span>
        <span className="font-display text-xl font-bold text-gold-400">
          {formatPeso(item.amount)}
        </span>
      </div>

      <div className="mt-3 rounded-xl bg-cream-100 p-4 text-sm text-navy-800">
        {item.method === 'onsite' ? (
          <p>
            <span className="font-bold">Collect onsite.</span> The player will
            come to the venue to collect {formatPeso(item.amount)}.
          </p>
        ) : (
          <div>
            <p className="font-bold">Send to the player&apos;s account</p>
            {item.provider && <p className="mt-1">Provider: {item.provider}</p>}
            {item.account_name && <p>Name: {item.account_name}</p>}
            {item.account_number && (
              <p className="flex flex-wrap items-center gap-2">
                Number:{' '}
                <span className="font-display font-bold tabular-nums">
                  {item.account_number}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-navy-800 transition hover:border-orange-500"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy
                    </>
                  )}
                </button>
              </p>
            )}
            {item.qr_path && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={handleQr}
                  disabled={loadingQr}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-navy-800 transition hover:border-orange-500 disabled:opacity-60"
                >
                  <Eye className="h-4 w-4 text-orange-500" />
                  {loadingQr
                    ? 'Loading...'
                    : qrUrl
                      ? 'Hide QR code'
                      : 'View QR code'}
                </button>
                {qrUrl && (
                  <img
                    src={qrUrl}
                    alt="Player's refund QR code"
                    className="mt-3 max-h-80 w-full rounded-xl border border-cream-200 bg-white object-contain"
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {!pending && (
        <div className="mt-3 text-sm text-slate-600">
          {item.decided_at && (
            <p>
              Decided {formatDate(item.decided_at)}, {formatTime(item.decided_at)}
            </p>
          )}
          {item.decision_note && (
            <p className="font-semibold text-navy-900">
              Note: {item.decision_note}
            </p>
          )}
        </div>
      )}

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {pending && (
        <div className="mt-4">
          <label className="block text-sm font-medium text-navy-800">
            Note for the player (optional)
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={300}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-cream-50 px-3 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15"
            />
          </label>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setDecision('reject')}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white py-3 font-semibold text-red-600 transition hover:bg-red-50"
            >
              <X className="h-4 w-4" />
              Reject
            </button>
            <button
              type="button"
              onClick={() => setDecision('approve')}
              className="bg-brand-gradient shadow-glow inline-flex items-center justify-center gap-2 rounded-xl py-3 font-display font-bold text-navy-900 transition hover:brightness-105"
            >
              <Check className="h-4 w-4" />
              Approve
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={decision !== null}
        icon={decision === 'reject' ? XCircle : CheckCircle2}
        title={
          decision === 'reject'
            ? 'Reject this refund?'
            : `Approve ${formatPeso(item.amount)} refund?`
        }
        message={
          decision === 'reject'
            ? `${name} is told the refund is not approved, the booking stays cancelled, and the payment counts as revenue again.`
            : item.method === 'onsite'
              ? `${name} is told to collect ${formatPeso(item.amount)} at the venue.`
              : `${name} is told ${formatPeso(item.amount)} will be sent to their account. Send the money yourself using the details above.`
        }
        confirmLabel={decision === 'reject' ? 'Reject refund' : 'Approve refund'}
        cancelLabel="Back"
        loading={busy}
        onConfirm={handleDecide}
        onCancel={() => setDecision(null)}
      />
    </div>
  )
}

export default function RefundsManager({
  onPendingCount,
}: {
  onPendingCount: (count: number) => void
}) {
  const [items, setItems] = useState<RefundItem[]>([])
  const [players, setPlayers] = useState<Record<string, PlayerInfo>>({})
  const [tab, setTab] = useState<Tab>('pending')
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)

  useRealtimeRefresh(
    ['refunds', 'profiles', 'reservations', 'open_play_requests'],
    () => setReload((r) => r + 1),
  )

  useEffect(() => {
    let cancelled = false

    async function load() {
      const { data, error: loadError } = await supabase
        .from('refunds')
        .select(
          'id, kind, amount, method, qr_path, provider, account_name, account_number, status, decision_note, decided_at, created_at, player_id, reservations(start_at, end_at, sport, courts(name)), open_play_requests(session_start, session_end)',
        )
        .order('created_at', { ascending: false })
      if (cancelled) return

      if (loadError) {
        setError(loadError.message)
        setLoaded(true)
        return
      }

      const rows = (data as unknown as RefundItem[]) ?? []
      const ids = Array.from(new Set(rows.map((row) => row.player_id)))
      const map: Record<string, PlayerInfo> = {}
      if (ids.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, username, avatar')
          .in('id', ids)
        for (const profile of (profiles as PlayerInfo[] | null) ?? []) {
          map[profile.id] = profile
        }
      }
      if (cancelled) return

      setError(null)
      setItems(rows)
      setPlayers(map)
      setLoaded(true)
      onPendingCount(rows.filter((row) => row.status === 'pending').length)
    }

    load()

      return () => {
        cancelled = true
      }
    }, [reload, onPendingCount])

  const counts = {
    pending: items.filter((item) => item.status === 'pending').length,
    approved: items.filter((item) => item.status === 'approved').length,
    rejected: items.filter((item) => item.status === 'rejected').length,
  }
  const visible = items.filter((item) => item.status === tab)

  const tabs: { key: Tab; label: string }[] = [
    { key: 'pending', label: 'Pending' },
    { key: 'approved', label: 'Approved' },
    { key: 'rejected', label: 'Rejected' },
  ]

  return (
    <section>
      <h2 className="text-xl font-bold text-navy-900">
        Refund <span className="text-brand-gradient">requests</span>
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Players who cancelled a paid booking ask for their money back here. You
        send or hand over the money yourself, then approve.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={
              tab === key
                ? 'bg-brand-gradient rounded-full px-4 py-2 text-sm font-bold text-navy-900'
                : 'rounded-full bg-white px-4 py-2 text-sm font-medium text-navy-800 transition hover:bg-cream-200'
            }
          >
            {label} ({counts[key]})
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {!loaded ? (
        <p className="mt-6 text-slate-500">Loading...</p>
      ) : visible.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-orange-500/40 bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-navy-900">
            Nothing here
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {visible.map((item) => (
            <RefundCard
              key={item.id}
              item={item}
              player={players[item.player_id]}
              onChanged={() => setReload((value) => value + 1)}
            />
          ))}
        </div>
      )}
    </section>
  )
}