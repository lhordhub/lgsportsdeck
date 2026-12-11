import { useCallback, useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../hooks/useRealtimeRefresh'
import type { ChangeEvent } from 'react'
import { Clock, ImageUp, Timer } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/useAuth'
import type { PaymentAccount } from '../types/payment'
import PaymentAccountPicker from './PaymentAccountPicker'
import PermitQr from './PermitQr'
import CancelBooking from './CancelBooking'
import RefundNotice from './RefundNotice'
import type { RefundRow } from '../types/refund'

type Status =
  | 'awaiting_payment'
  | 'awaiting_confirmation'
  | 'confirmed'
  | 'cancelled'
  | 'rejected'

interface OpenPlayRequest {
  id: string
  session_start: string
  session_end: string
  paddle_rental: boolean
  amount: number
  payment_method: 'gcash' | 'onsite'
  status: Status
  receipt_path: string | null
  permit_token: string
  checked_in_at: string | null
  created_at: string
}

const statusInfo: Record<Status, { label: string; chip: string }> = {
  awaiting_payment: {
    label: 'Awaiting payment',
    chip: 'bg-orange-500/15 text-orange-600',
  },
  awaiting_confirmation: {
    label: 'Waiting for admin approval',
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

function RequestCard({
  request,
  accounts,
  refund,
  userId,
  now,
  onChanged,
}: {
  request: OpenPlayRequest
  accounts: PaymentAccount[]
  refund: RefundRow | null
  userId: string
  now: number
  onChanged: () => void
}) {

  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const info = statusInfo[request.status]

  let timerText: string | null = null
  if (request.status === 'confirmed' && now > 0) {
    const start = new Date(request.session_start).getTime()
    const end = new Date(request.session_end).getTime()
    if (now < start) {
      timerText = `Countdown starts in ${formatDate(request.session_start)}, ${formatTime(request.session_start)} to ${formatTime(request.session_end)}`
    } else if (now < end) {
      timerText = `Time left ${formatDuration(end - now)} (ends at ${formatTime(request.session_end)})`
    } else {
      timerText = 'Finished'
    }
  }

  async function handleReceipt(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setError(null)
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller')
      return
    }

    setUploading(true)
    const extension = file.name.split('.').pop()?.toLowerCase() ?? 'png'
    const path = `${userId}/op-${request.id}-${Date.now()}.${extension}`

    const { error: uploadError } = await supabase.storage
      .from('receipts')
      .upload(path, file, { contentType: file.type })

    if (uploadError) {
      setError(uploadError.message)
      setUploading(false)
      return
    }

    const { error: rpcError } = await supabase.rpc('submit_open_play_receipt', {
      p_request_id: request.id,
      p_path: path,
    })
    setUploading(false)

    if (rpcError) {
      setError(rpcError.message)
      return
    }
    onChanged()
  }

  return (
    <div className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-navy-900">Open play</h3>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
            <Clock className="h-4 w-4 text-orange-500" />
            {formatDate(request.session_start)},{' '}
            {formatTime(request.session_start)} to{' '}
            {formatTime(request.session_end)}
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
          <span>Paddle</span>
          <span className="font-semibold">
            {request.paddle_rental ? 'Rented' : 'Own paddle'}
          </span>
        </p>
        <p className="flex justify-between">
          <span>Payment</span>
          <span className="font-semibold">
            {request.payment_method === 'gcash' ? 'Online payment' : 'Onsite'}
          </span>
        </p>
        <p className="flex justify-between border-t border-cream-200 pt-2">
          <span>Total</span>
          <span className="font-display text-base font-bold">
            {formatPeso(request.amount)}
          </span>
        </p>
      </div>

      {timerText && (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-navy-900 px-3 py-3 text-sm font-semibold text-gold-400">
          <Timer className="h-4 w-4 shrink-0" />
          {timerText}
        </p>
      )}

      {request.status === 'confirmed' && (
        <PermitQr
          kind="open_play"
          token={request.permit_token}
          label="Open play"
          startAt={request.session_start}
          endAt={request.session_end}
          checkedInAt={request.checked_in_at}
          now={now}
        />
      )}

      {request.status === 'awaiting_payment' &&
        request.payment_method === 'gcash' && (
          <div className="mt-4 rounded-xl border border-dashed border-orange-500/40 p-4">
            <PaymentAccountPicker accounts={accounts} amount={request.amount} />

            <label className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-50">
              <ImageUp className="h-5 w-5 text-orange-500" />
              {uploading ? 'Uploading...' : 'Upload receipt screenshot'}
              <input
                type="file"
                accept="image/*"
                onChange={handleReceipt}
                disabled={uploading}
                className="hidden"
              />
            </label>
          </div>
        )}

      {request.status === 'awaiting_confirmation' &&
        request.payment_method === 'gcash' && (
          <p className="mt-4 rounded-xl bg-gold-400/15 px-3 py-3 text-sm text-navy-800">
            Receipt sent. The admin will approve your request after checking the
            payment.
          </p>
        )}

      {request.status === 'awaiting_confirmation' &&
        request.payment_method === 'onsite' && (
          <p className="mt-4 rounded-xl bg-gold-400/15 px-3 py-3 text-sm text-navy-800">
            Pay onsite. The admin will approve your request after receiving the
            payment.
          </p>
        )}

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {refund && <RefundNotice refund={refund} />}

      <CancelBooking
        target={{
          kind: 'open_play',
          id: request.id,
          status: request.status,
          paymentMethod: request.payment_method,
          receiptPath: request.receipt_path,
          createdAt: request.created_at,
          startAt: request.session_start,
          checkedInAt: request.checked_in_at,
          amount: request.amount,
        }}
        userId={userId}
        now={now}
        onChanged={onChanged}
      />
    </div>
  )
}

export default function OpenPlayRequests({ now }: { now: number }) {
  const { profile } = useAuth()
  const [requests, setRequests] = useState<OpenPlayRequest[]>([])
  const [accounts, setAccounts] = useState<PaymentAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refunds, setRefunds] = useState<RefundRow[]>([])

    const load = useCallback(async () => {
    const [requestsResult, accountsResult, refundsResult] = await Promise.all([
      supabase
        .from('open_play_requests')
        .select(
          'id, session_start, session_end, paddle_rental, amount, payment_method, status, receipt_path, permit_token, checked_in_at, created_at',
        )
        .order('session_start', { ascending: false }),
      supabase
        .from('payment_accounts')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('refunds')
        .select(
          'id, reservation_id, open_play_request_id, amount, method, status, decision_note',
        )
        .not('open_play_request_id', 'is', null),
    ])
    if (requestsResult.error) setError(requestsResult.error.message)
    setRequests((requestsResult.data as OpenPlayRequest[]) ?? [])
    setAccounts((accountsResult.data as PaymentAccount[]) ?? [])
    setRefunds((refundsResult.data as RefundRow[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  useRealtimeRefresh(
    ['open_play_requests', 'refunds', 'payment_accounts'],
    load,
  )

  return (
      <section>
      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {loading ? (
        <p className="mt-4 text-slate-500">Loading...</p>
      ) : requests.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-orange-500/40 bg-white p-8 text-center">
          <p className="font-display text-lg font-bold text-navy-900">
            No open play requests yet
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {requests.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              accounts={accounts}
              refund={
                refunds.find((item) => item.open_play_request_id === request.id) ??
                null
              }
              userId={profile?.id ?? ''}
              now={now}
              onChanged={load}
            />
          ))}
        </div>
      )}
    </section>
  )
}