import { useCallback, useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../../hooks/useRealtimeRefresh'
import type { ChangeEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarClock, Clock, ImageUp, Timer, Users } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useNow } from '../../lib/useNow'
import { useAuth } from '../../context/useAuth'
import type { PaymentAccount } from '../../types/payment'
import DashboardHeader from '../../components/DashboardHeader'
import BackLink from '../../components/BackLink'
import OpenPlayRequests from '../../components/OpenPlayRequests'
import PaymentAccountPicker from '../../components/PaymentAccountPicker'
import PermitQr from '../../components/PermitQr'
import CancelBooking from '../../components/CancelBooking'
import RefundNotice from '../../components/RefundNotice'
import type { RefundRow } from '../../types/refund'

type Status =
  | 'awaiting_payment'
  | 'awaiting_confirmation'
  | 'confirmed'
  | 'cancelled'
  | 'rejected'

type TabKey = 'rentals' | 'openplay'

interface Rental {
  id: string
  start_at: string
  end_at: string
  hours: number
  amount: number
  paddle_count: number
  sport: 'pickleball' | 'badminton'
  payment_method: 'gcash' | 'onsite'
  status: Status
  receipt_path: string | null
  created_at: string
  permit_token: string
  checked_in_at: string | null
  courts: { name: string } | null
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

function Countdown({ rental, now }: { rental: Rental; now: number }) {
  if (rental.status !== 'confirmed' || now === 0) return null

  const start = new Date(rental.start_at).getTime()
  const end = new Date(rental.end_at).getTime()

  let text = 'Finished'
  if (now < start) {
    text = `Countdown starts in ${formatDate(rental.start_at)}, ${formatTime(rental.start_at)} to ${formatTime(rental.end_at)}`
  } else if (now < end) {
    text = `Time left ${formatDuration(end - now)}`
  }

  return (
    <p className="mt-3 flex items-center gap-2 rounded-xl bg-navy-900 px-3 py-3 text-sm font-semibold text-gold-400">
      <Timer className="h-4 w-4 shrink-0" />
      {text}
    </p>
  )
}

function RentalCard({
  rental,
  accounts,
  refund,
  userId,
  now,
  onChanged,
}: {
  rental: Rental
  accounts: PaymentAccount[]
  refund: RefundRow | null
  userId: string
  now: number
  onChanged: () => void
}) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const info = statusInfo[rental.status]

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
    const path = `${userId}/${rental.id}-${Date.now()}.${extension}`

    const { error: uploadError } = await supabase.storage
      .from('receipts')
      .upload(path, file, { contentType: file.type })

    if (uploadError) {
      setError(uploadError.message)
      setUploading(false)
      return
    }

    const { error: rpcError } = await supabase.rpc('submit_receipt', {
      p_reservation_id: rental.id,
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
          <h2 className="text-lg font-bold text-navy-900">
            {rental.courts?.name ?? 'Court'}
          </h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
            <Clock className="h-4 w-4 text-orange-500" />
            {formatDate(rental.start_at)}, {formatTime(rental.start_at)} to{' '}
            {formatTime(rental.end_at)}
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
          <span className="font-semibold capitalize">{rental.sport}</span>
        </p>
        <p className="flex justify-between">
          <span>Hours</span>
          <span className="font-semibold">{rental.hours}</span>
        </p>
        <p className="flex justify-between">
          <span>{rental.sport === 'badminton' ? 'Rackets' : 'Paddles'}</span>
          <span className="font-semibold">{rental.paddle_count}</span>
        </p>
        <p className="flex justify-between">
          <span>Payment</span>
          <span className="font-semibold">
            {rental.payment_method === 'gcash' ? 'Online payment' : 'Onsite'}
          </span>
        </p>
        <p className="flex justify-between border-t border-cream-200 pt-2">
          <span>Total</span>
          <span className="font-display text-base font-bold">
            {formatPeso(rental.amount)}
          </span>
        </p>
      </div>

      <Countdown rental={rental} now={now} />

      {rental.status === 'confirmed' && (
        <PermitQr
          kind="rental"
          token={rental.permit_token}
          label={rental.courts?.name ?? 'Court'}
          startAt={rental.start_at}
          endAt={rental.end_at}
          checkedInAt={rental.checked_in_at}
          now={now}
        />
      )}

      {rental.status === 'awaiting_payment' &&
        rental.payment_method === 'gcash' && (
          <div className="mt-4 rounded-xl border border-dashed border-orange-500/40 p-4">
            <PaymentAccountPicker accounts={accounts} amount={rental.amount} />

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

      {rental.status === 'awaiting_confirmation' &&
        rental.payment_method === 'gcash' && (
          <p className="mt-4 rounded-xl bg-gold-400/15 px-3 py-3 text-sm text-navy-800">
            Receipt sent. The admin will approve your rental after checking the
            payment.
          </p>
        )}

      {rental.status === 'awaiting_confirmation' &&
        rental.payment_method === 'onsite' && (
          <p className="mt-4 rounded-xl bg-gold-400/15 px-3 py-3 text-sm text-navy-800">
            Pay onsite. The admin will approve your rental after receiving the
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
          kind: 'rental',
          id: rental.id,
          status: rental.status,
          paymentMethod: rental.payment_method,
          receiptPath: rental.receipt_path,
          createdAt: rental.created_at,
          startAt: rental.start_at,
          checkedInAt: rental.checked_in_at,
          amount: rental.amount,
        }}
        userId={userId}
        now={now}
        onChanged={onChanged}
      />
    </div>
  )
}

export default function MyRentals() {
  const { profile } = useAuth()
  const now = useNow()
  const [searchParams, setSearchParams] = useSearchParams()
  const [rentals, setRentals] = useState<Rental[]>([])
  const [openCount, setOpenCount] = useState(0)
  const [accounts, setAccounts] = useState<PaymentAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refunds, setRefunds] = useState<RefundRow[]>([])

  const tab: TabKey =
    searchParams.get('tab') === 'openplay' ? 'openplay' : 'rentals'

  function selectTab(next: TabKey) {
    setSearchParams(next === 'rentals' ? {} : { tab: next }, { replace: true })
  }

  const load = useCallback(async () => {
    const [rentalsResult, accountsResult, openResult, refundsResult] =
      await Promise.all([
        supabase
          .from('reservations')
          .select(
            'id, start_at, end_at, hours, amount, paddle_count, sport, payment_method, status, receipt_path, created_at, permit_token, checked_in_at, courts(name)',
          )
          .order('start_at', { ascending: false }),
        supabase
          .from('payment_accounts')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
        supabase
          .from('open_play_requests')
          .select('id', { count: 'exact', head: true }),
        supabase
          .from('refunds')
          .select(
            'id, reservation_id, open_play_request_id, amount, method, status, decision_note',
          )
          .not('reservation_id', 'is', null),
      ])
    if (rentalsResult.error) setError(rentalsResult.error.message)
    setRentals((rentalsResult.data as unknown as Rental[]) ?? [])
    setAccounts((accountsResult.data as PaymentAccount[]) ?? [])
    setOpenCount(openResult.count ?? 0)
    setRefunds((refundsResult.data as RefundRow[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])
  
  useRealtimeRefresh(
    ['reservations', 'open_play_requests', 'refunds', 'payment_accounts'],
    load,
  )

  const tabs: {
    key: TabKey
    label: string
    icon: typeof CalendarClock
    count: number
  }[] = [
    {
      key: 'rentals',
      label: 'Court rentals',
      icon: CalendarClock,
      count: rentals.length,
    },
    {
      key: 'openplay',
      label: 'Open play requests',
      icon: Users,
      count: openCount,
    },
  ]

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <BackLink to="/player" />

        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div className="animate-fade-up">
            <h1 className="text-3xl font-extrabold text-navy-900">
              My <span className="text-brand-gradient">Bookings</span>
            </h1>
            <p className="mt-1 text-slate-500">
              Track your requests, payments, and game time.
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

        <div
          role="tablist"
          aria-label="Choose what to show"
          className="mt-6 grid grid-cols-2 gap-3"
        >
          {tabs.map(({ key, label, icon: Icon, count }) => {
            const active = tab === key
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectTab(key)}
                className={`flex flex-wrap items-center justify-center gap-2 rounded-2xl border px-3 py-4 font-display text-sm font-bold transition sm:text-base ${
                  active
                    ? 'bg-brand-gradient shadow-glow border-transparent text-navy-900'
                    : 'border-cream-200 bg-white text-navy-800 shadow-sm hover:-translate-y-0.5 hover:border-orange-500/40 hover:shadow-lg'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {label}
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                    active
                      ? 'bg-navy-900 text-gold-400'
                      : 'bg-cream-200 text-navy-800'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <div key={tab} className="animate-fade-up mt-6">
          {tab === 'openplay' ? (
            <OpenPlayRequests now={now} />
          ) : loading ? (
            <p className="text-slate-500">Loading...</p>
          ) : rentals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-orange-500/40 bg-white p-10 text-center">
              <p className="font-display text-lg font-bold text-navy-900">
                No rentals yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Rent a court from the Courts page.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {rentals.map((rental) => (
                <RentalCard
                  key={rental.id}
                  rental={rental}
                  accounts={accounts}
                  refund={
                    refunds.find((item) => item.reservation_id === rental.id) ??
                    null
                  }
                  userId={profile?.id ?? ''}
                  now={now}
                  onChanged={load}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}