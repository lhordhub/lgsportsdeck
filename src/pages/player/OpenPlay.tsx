import { useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../../hooks/useRealtimeRefresh'
import type { FormEvent } from 'react'
import { Clock, Users, Wallet } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useNow } from '../../lib/useNow'
import { formatMinutes } from '../../lib/schedule'
import type { ScheduleBlock } from '../../lib/schedule'
import DashboardHeader from '../../components/DashboardHeader'
import BackLink from '../../components/BackLink'
import GoogleGate from '../../components/GoogleGate'
import { sendBookingEmail } from '../../lib/bookingEmail'

interface Availability {
  free_courts: number
  capacity: number
  approved: number
}

type PaymentMethod = 'gcash' | 'onsite'

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000
const MINUTE_MS = 60 * 1000

function todayInManila() {
  return new Date(Date.now() + MANILA_OFFSET_MS).toISOString().slice(0, 10)
}

function formatPeso(value: number) {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatClock(ms: number) {
  return new Date(ms).toLocaleTimeString('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function OpenPlay() {
  const now = useNow()
  const [date, setDate] = useState(todayInManila())
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([])
  const [availability, setAvailability] = useState<
    Record<string, Availability>
  >({})
  const [loadedKey, setLoadedKey] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [liveTick, setLiveTick] = useState(0)

  useRealtimeRefresh(
    ['open_play_requests', 'schedule_blocks', 'courts', 'app_settings'],
    () => setLiveTick((t) => t + 1),
  )

  const [openPlayPrice, setOpenPlayPrice] = useState(0)
  const [paddlePrice, setPaddlePrice] = useState(0)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [paddleRental, setPaddleRental] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('gcash')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [emailNote, setEmailNote] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    supabase
      .from('app_settings')
      .select('paddle_price, open_play_price')
      .eq('id', 1)
      .single()
      .then(({ data }) => {
        setOpenPlayPrice(Number(data?.open_play_price ?? 0))
        setPaddlePrice(Number(data?.paddle_price ?? 0))
      })
    }, [liveTick])

  useEffect(() => {
    if (!date) return
    const dayStart = new Date(`${date}T00:00:00+08:00`).getTime()
    if (Number.isNaN(dayStart)) return
    const dow = new Date(`${date}T00:00:00Z`).getUTCDay()
    const key = `${date}-${refresh}`
    let cancelled = false

    supabase
      .from('schedule_blocks')
      .select('id, day_of_week, start_minute, end_minute, block_type')
      .eq('day_of_week', dow)
      .order('start_minute', { ascending: true })
      .then(async ({ data }) => {
        const rows = (data as ScheduleBlock[]) ?? []
        const entries = await Promise.all(
          rows
            .filter((b) => b.block_type === 'open_play')
            .map(async (b) => {
              const { data: result } = await supabase.rpc(
                'open_play_availability',
                {
                  p_start: new Date(
                    dayStart + b.start_minute * MINUTE_MS,
                  ).toISOString(),
                  p_end: new Date(
                    dayStart + b.end_minute * MINUTE_MS,
                  ).toISOString(),
                },
              )
              const row = (result as Availability[] | null)?.[0]
              return [
                b.id,
                row ?? { free_courts: 0, capacity: 0, approved: 0 },
              ] as const
            }),
        )
        if (cancelled) return
        setBlocks(rows)
        setAvailability(Object.fromEntries(entries))
        setLoadedKey(key)
      })

    return () => {
      cancelled = true
    }
  }, [date, refresh, liveTick])

  const loading = loadedKey !== `${date}-${refresh}`
  const dayStartMs = new Date(`${date}T00:00:00+08:00`).getTime()
  const selected = blocks.find((b) => b.id === selectedId) ?? null
  const total = openPlayPrice + (paddleRental ? paddlePrice : 0)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setEmailNote(null)
    if (!selected) return

  setSubmitting(true)
    const { data: created, error: insertError } = await supabase
      .from('open_play_requests')
      .insert({
        block_id: selected.id,
        play_date: date,
        paddle_rental: paddleRental,
        payment_method: paymentMethod,
      })
      .select('id')
      .single()
    setSubmitting(false)

    if (insertError || !created) {
      setError(
        insertError?.code === '23505'
          ? 'You already have a request for this session'
          : (insertError?.message ?? 'Could not send the request'),
      )
      return
    }

    setSuccess(
      `Request sent for ${formatMinutes(selected.start_minute)} to ${formatMinutes(selected.end_minute)}. Total: ${formatPeso(total)}. Complete your payment in My bookings and requests.`,
    )
    sendBookingEmail('open_play', created.id).then(setEmailNote)
    setSelectedId(null)
    setRefresh((r) => r + 1)
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-cream-50 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15'

  const choiceClass = (active: boolean) =>
    active
      ? 'bg-brand-gradient rounded-xl px-4 py-3 text-sm font-bold text-navy-900'
      : 'rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-50'

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <BackLink to="/player" />

        <div className="mt-4 animate-fade-up">
          <h1 className="text-3xl font-extrabold text-navy-900">
            Open <span className="text-brand-gradient">Play</span>
          </h1>
          <p className="mt-1 text-slate-500">
            {formatPeso(openPlayPrice)} per player per session. Pay first, then
            the admin approves your request.
          </p>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          <section className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-3">
            <label className="block text-sm font-medium text-navy-800">
              Date
              <input
                type="date"
                min={todayInManila()}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value)
                  setSelectedId(null)
                  setSuccess(null)
                  setError(null)
                }}
                required
                className={inputClass}
              />
            </label>

            {loading ? (
              <p className="mt-5 text-sm text-slate-500">Loading...</p>
            ) : blocks.length === 0 ? (
              <p className="mt-5 text-sm text-slate-500">
                No schedule for this day.
              </p>
            ) : (
              <ul className="mt-5 space-y-3">
                {blocks.map((block) => {
                  const start = dayStartMs + block.start_minute * MINUTE_MS
                  const end = dayStartMs + block.end_minute * MINUTE_MS
                  const range = `${formatMinutes(block.start_minute)} to ${formatMinutes(block.end_minute)}`

                  if (block.block_type === 'rental') {
                    return (
                      <li
                        key={block.id}
                        className="flex items-center justify-between rounded-xl bg-cream-100 px-4 py-3 text-sm"
                      >
                        <span className="font-medium text-navy-900">
                          {range}
                        </span>
                        <span className="rounded-full bg-orange-500/15 px-3 py-1 text-xs font-semibold text-orange-600">
                          Court Rental
                        </span>
                      </li>
                    )
                  }

                  const a = availability[block.id] ?? {
                    free_courts: 0,
                    capacity: 0,
                    approved: 0,
                  }
                  const ended = now > 0 && now >= end
                  const started = now > 0 && now >= start
                  const closed = a.free_courts === 0
                  const full = !closed && a.approved >= a.capacity
                  const joinable = !ended && !closed && !full
                  const spotsLeft = Math.max(0, a.capacity - a.approved)

                  let label = 'Open'
                  let chip = 'bg-emerald-50 text-emerald-700'
                  if (ended) {
                    label = 'Ended'
                    chip = 'bg-slate-100 text-slate-500'
                  } else if (closed) {
                    label = 'Closed (courts rented)'
                    chip = 'bg-red-50 text-red-600'
                  } else if (full) {
                    label = 'Full'
                    chip = 'bg-red-50 text-red-600'
                  } else if (started) {
                    label = 'In progress'
                    chip = 'bg-gold-400/25 text-gold-600'
                  }

                  const active = selectedId === block.id

                  return (
                    <li key={block.id}>
                      <button
                        type="button"
                        disabled={!joinable}
                        onClick={() => {
                          setSelectedId(block.id)
                          setSuccess(null)
                          setError(null)
                        }}
                        className={`w-full rounded-xl border px-4 py-3 text-left transition ${
                          active
                            ? 'border-orange-500 bg-orange-500/10 ring-4 ring-orange-500/15'
                            : joinable
                              ? 'border-cream-200 bg-cream-50 hover:border-orange-500'
                              : 'border-cream-200 bg-cream-100 opacity-70'
                        }`}
                      >
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                            <Clock className="h-4 w-4 text-orange-500" />
                            {range}
                          </span>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${chip}`}
                          >
                            {label}
                          </span>
                        </span>
                        {!ended && !closed && (
                          <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {a.approved} of {a.capacity} players, {spotsLeft}{' '}
                              spots left
                            </span>
                            <span>{a.free_courts} of 2 courts free</span>
                            {a.approved > 0 && started && (
                              <span className="font-semibold text-gold-600">
                                Busy with open play since {formatClock(start)}
                              </span>
                            )}
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
          <GoogleGate className="lg:col-span-2">
          <form
            onSubmit={handleSubmit}
            className="animate-fade-up h-fit rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-2"
            >
            <h2 className="text-lg font-bold text-navy-900">Your request</h2>

            {selected ? (
              <p className="mt-2 rounded-xl bg-cream-100 px-3 py-2 text-sm text-navy-800">
                {formatMinutes(selected.start_minute)} to{' '}
                {formatMinutes(selected.end_minute)}
              </p>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                Choose an open session on the left.
              </p>
            )}

            <p className="mt-5 text-sm font-medium text-navy-800">Paddle</p>
            <div className="mt-1 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaddleRental(false)}
                className={choiceClass(!paddleRental)}
              >
                I have my own
              </button>
              <button
                type="button"
                onClick={() => setPaddleRental(true)}
                className={choiceClass(paddleRental)}
              >
                Rent ({formatPeso(paddlePrice)})
              </button>
            </div>

            <p className="mt-5 text-sm font-medium text-navy-800">Payment</p>
            <div className="mt-1 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('gcash')}
                className={choiceClass(paymentMethod === 'gcash')}
              >
                Online payment
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('onsite')}
                className={choiceClass(paymentMethod === 'onsite')}
              >
                Onsite
              </button>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl bg-navy-900 px-4 py-3 text-white">
              <span className="flex items-center gap-2 text-sm">
                <Wallet className="h-4 w-4 text-gold-400" />
                Total
              </span>
              <span className="font-display text-xl font-bold text-gold-400">
                {formatPeso(total)}
              </span>
            </div>

            {error && (
              <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                {error}
              </p>
            )}
            {success && (
              <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {success}
              </p>
            )}
            {emailNote && (
              <p className="mt-3 rounded-lg bg-gold-400/20 px-3 py-2 text-sm text-navy-800">
                {emailNote}
              </p>
            )}

            <button
              type="submit"
              disabled={!selected || submitting}
              className="bg-brand-gradient shadow-glow mt-6 w-full rounded-xl py-3 font-display text-base font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-60"
            >
              {submitting ? 'Sending...' : 'Send open play request'}
            </button>
          </form>
          </GoogleGate>
        </div>
      </main>
    </div>
  )
}