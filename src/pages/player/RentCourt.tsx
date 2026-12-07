import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { CalendarDays, Clock, Wallet } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { formatMinutes } from '../../lib/schedule'
import type { ScheduleBlock } from '../../lib/schedule'
import type { Court } from '../../types/court'
import DashboardHeader from '../../components/DashboardHeader'
import BackLink from '../../components/BackLink'
import { BadmintonIcon, PickleballIcon } from '../../components/SportIcons'
import GoogleGate from '../../components/GoogleGate'
import { sendBookingEmail } from '../../lib/bookingEmail'

interface BusyTime {
  start_at: string
  end_at: string
  kind: string
}

type Sport = 'pickleball' | 'badminton'
type PaymentMethod = 'gcash' | 'onsite'

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

function todayInManila() {
  return new Date(Date.now() + MANILA_OFFSET_MS).toISOString().slice(0, 10)
}

function formatTime(ms: number) {
  return new Date(ms).toLocaleTimeString('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function formatPeso(value: number) {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function isPast(ms: number) {
  return ms <= Date.now()
}

export default function RentCourt() {
  const { courtId } = useParams()
  const [court, setCourt] = useState<Court | null>(null)
  const [courtLoaded, setCourtLoaded] = useState(false)
  const [paddlePrice, setPaddlePrice] = useState(0)
  const [racketPrice, setRacketPrice] = useState(0)

  const [date, setDate] = useState(todayInManila())
  const [startTime, setStartTime] = useState('09:00')
  const [hours, setHours] = useState('1')
  const [sport, setSport] = useState<Sport>('pickleball')
  const [equipment, setEquipment] = useState('0')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('gcash')

  const [blocks, setBlocks] = useState<ScheduleBlock[]>([])
  const [busy, setBusy] = useState<BusyTime[]>([])
  const [loadedKey, setLoadedKey] = useState('')

  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [emailNote, setEmailNote] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      supabase
        .from('courts')
        .select('*')
        .eq('id', courtId ?? '')
        .maybeSingle(),
      supabase
        .from('app_settings')
        .select('paddle_price, racket_price')
        .eq('id', 1)
        .single(),
    ]).then(([courtResult, settingsResult]) => {
      if (cancelled) return
      setCourt((courtResult.data as Court | null) ?? null)
      setPaddlePrice(Number(settingsResult.data?.paddle_price ?? 0))
      setRacketPrice(Number(settingsResult.data?.racket_price ?? 0))
      setCourtLoaded(true)
    })
    return () => {
      cancelled = true
    }
  }, [courtId])

  useEffect(() => {
    if (!date || !courtId) return
    const dayStart = new Date(`${date}T00:00:00+08:00`).getTime()
    if (Number.isNaN(dayStart)) return
    const dow = new Date(`${date}T00:00:00Z`).getUTCDay()
    const key = `${courtId}-${date}`
    let cancelled = false

    Promise.all([
      supabase
        .from('schedule_blocks')
        .select('id, day_of_week, start_minute, end_minute, block_type')
        .eq('day_of_week', dow)
        .order('start_minute', { ascending: true }),
      supabase.rpc('get_court_busy_times', {
        p_court_id: courtId,
        p_from: new Date(dayStart).toISOString(),
        p_to: new Date(dayStart + DAY_MS).toISOString(),
      }),
    ]).then(([blocksResult, busyResult]) => {
      if (cancelled) return
      setBlocks((blocksResult.data as ScheduleBlock[]) ?? [])
      setBusy((busyResult.data as BusyTime[]) ?? [])
      setLoadedKey(key)
    })

    return () => {
      cancelled = true
    }
  }, [courtId, date])

  const isBadminton = sport === 'badminton'
  const equipmentName = isBadminton ? 'Rackets' : 'Paddles'
  const equipmentPrice = isBadminton ? racketPrice : paddlePrice

  const hoursNum = Number(hours)
  const equipmentNum = Number(equipment)
  const hoursValid = Number.isInteger(hoursNum) && hoursNum >= 1
  const equipmentValid = Number.isInteger(equipmentNum) && equipmentNum >= 0
  const startMs = new Date(`${date}T${startTime}:00+08:00`).getTime()
  const endMs = startMs + hoursNum * 60 * 60 * 1000
  const total =
    court && hoursValid && equipmentValid
      ? court.reserve_rate * hoursNum + equipmentNum * equipmentPrice
      : 0

  const dayStartMs = new Date(`${date}T00:00:00+08:00`).getTime()
  const blocksLoading = loadedKey !== `${courtId}-${date}`

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setEmailNote(null)

    if (!court) return
    if (!date || !startTime || Number.isNaN(startMs)) {
      setError('Choose a date and start time')
      return
    }
    if (!hoursValid) {
      setError('Hours must be a whole number of at least 1')
      return
    }
    if (!equipmentValid) {
      setError(`${equipmentName} must be a whole number, 0 or more`)
      return
    }
    if (isPast(startMs)) {
      setError('Start time must be in the future')
      return
    }

  setSubmitting(true)
    const { data: created, error: insertError } = await supabase
      .from('reservations')
      .insert({
        court_id: court.id,
        start_at: new Date(startMs).toISOString(),
        end_at: new Date(endMs).toISOString(),
        hours: hoursNum,
        payment_method: paymentMethod,
        sport,
        paddle_count: equipmentNum,
      })
      .select('id')
      .single()
    setSubmitting(false)

    if (insertError || !created) {
      setError(
        insertError?.code === '23P01'
          ? 'That time is already reserved'
          : (insertError?.message ?? 'Could not send the request'),
      )
      return
    }

    setSuccess(
      `Request sent for ${formatTime(startMs)} to ${formatTime(endMs)}. Total: ${formatPeso(total)}.`,
    )
    sendBookingEmail('rental', created.id).then(setEmailNote)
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
        <BackLink to="/player/courts" label="Back to courts" />

        {!courtLoaded ? (
          <p className="mt-8 text-slate-500">Loading...</p>
        ) : !court || !court.is_active ? (
          <div className="mt-8 rounded-2xl border border-dashed border-orange-500/40 bg-white p-10 text-center">
            <p className="font-display text-lg font-bold text-navy-900">
              This court is not available
            </p>
          </div>
        ) : (
          <>
            <div className="mt-4 animate-fade-up">
              <h1 className="text-3xl font-extrabold text-navy-900">
                Rent <span className="text-brand-gradient">{court.name}</span>
              </h1>
              <p className="mt-1 text-slate-500">
                {formatPeso(court.reserve_rate)} per hour. Up to{' '}
                {court.max_players} players.
              </p>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-5">
              <GoogleGate className="lg:col-span-3">
              <form
                onSubmit={handleSubmit}
                className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-3"
                >
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block text-sm font-medium text-navy-800 sm:col-span-1">
                    Date
                    <input
                      type="date"
                      min={todayInManila()}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                      className={inputClass}
                    />
                  </label>
                  <label className="block text-sm font-medium text-navy-800">
                    Start time
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      required
                      className={inputClass}
                    />
                  </label>
                  <label className="block text-sm font-medium text-navy-800">
                    Hours
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={hours}
                      onChange={(e) => setHours(e.target.value)}
                      required
                      className={inputClass}
                    />
                  </label>
                </div>

                {hoursValid && !Number.isNaN(startMs) && (
                  <p className="mt-3 flex items-center gap-2 rounded-xl bg-cream-100 px-3 py-2 text-sm text-navy-800">
                    <Clock className="h-4 w-4 text-orange-500" />
                    {formatTime(startMs)} to {formatTime(endMs)}
                  </p>
                )}

                <p className="mt-5 text-sm font-medium text-navy-800">Sport</p>
                <div className="mt-1 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSport('pickleball')}
                    className={`${choiceClass(sport === 'pickleball')} flex items-center justify-center gap-2`}
                  >
                    <PickleballIcon className="h-5 w-5" />
                    Pickleball
                  </button>
                  <button
                    type="button"
                    onClick={() => setSport('badminton')}
                    className={`${choiceClass(sport === 'badminton')} flex items-center justify-center gap-2`}
                  >
                    <BadmintonIcon className="h-5 w-5" />
                    Badminton
                  </button>
                </div>

                <label className="mt-5 block text-sm font-medium text-navy-800">
                  {equipmentName} to rent ({formatPeso(equipmentPrice)} each)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={equipment}
                    onChange={(e) => setEquipment(e.target.value)}
                    className={inputClass}
                  />
                </label>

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
                <p className="mt-2 text-xs text-slate-400">
                  Payment comes first. The admin approves your request after
                  payment is confirmed.
                </p>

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
                  disabled={submitting}
                  className="bg-brand-gradient shadow-glow mt-6 w-full rounded-xl py-3 font-display text-base font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-60"
                >
                  {submitting ? 'Sending...' : 'Send rental request'}
                </button>
              </form>
              </GoogleGate>
              <section className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-2">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/15 text-orange-600">
                    <CalendarDays className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-navy-900">
                      Schedule for this day
                    </h2>
                    <p className="text-sm text-slate-500">{court.name}</p>
                  </div>
                </div>

                {blocksLoading ? (
                  <p className="mt-5 text-sm text-slate-500">Loading...</p>
                ) : blocks.length === 0 ? (
                  <p className="mt-5 text-sm text-slate-500">
                    No schedule for this day.
                  </p>
                ) : (
                  <ul className="mt-5 space-y-2">
                    {blocks.map((block) => {
                      const blockStart =
                        dayStartMs + block.start_minute * 60 * 1000
                      const blockEnd = dayStartMs + block.end_minute * 60 * 1000
                      const rented = busy.some(
                        (b) =>
                          new Date(b.start_at).getTime() < blockEnd &&
                          new Date(b.end_at).getTime() > blockStart,
                      )
                      const label = rented
                        ? 'Rented'
                        : block.block_type === 'rental'
                          ? 'Court Rental'
                          : 'Open Play'
                      const chip = rented
                        ? 'bg-red-50 text-red-600'
                        : block.block_type === 'rental'
                          ? 'bg-orange-500/15 text-orange-600'
                          : 'bg-gold-400/25 text-gold-600'
                      return (
                        <li
                          key={block.id}
                          className="flex items-center justify-between rounded-xl bg-cream-100 px-3 py-3 text-sm"
                        >
                          <span className="font-medium text-navy-900">
                            {formatMinutes(block.start_minute)} to{' '}
                            {formatMinutes(block.end_minute)}
                          </span>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${chip}`}
                          >
                            {label}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                )}

                {busy.length > 0 && (
                  <div className="mt-5">
                    <p className="text-sm font-medium text-navy-800">
                      Reserved times
                    </p>
                    <ul className="mt-2 space-y-1 text-sm text-slate-600">
                      {busy.map((b) => (
                        <li key={`${b.start_at}-${b.end_at}`}>
                          {formatTime(new Date(b.start_at).getTime())} to{' '}
                          {formatTime(new Date(b.end_at).getTime())}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  )
}