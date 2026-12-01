import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarClock, Plus, Tag } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { dayNames, dayOrder } from '../../lib/schedule'
import type { AppSettings, ScheduleBlock } from '../../lib/schedule'
import DashboardHeader from '../../components/DashboardHeader'
import BackLink from '../../components/BackLink'
import ScheduleBlockRow from '../../components/ScheduleBlockRow'

export default function ScheduleSettings() {
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([])
  const [activeDay, setActiveDay] = useState(1)
  const [paddlePrice, setPaddlePrice] = useState('')
  const [racketPrice, setRacketPrice] = useState('')
  const [openPlayPrice, setOpenPlayPrice] = useState('')
  const [maxTwo, setMaxTwo] = useState('')
  const [maxOne, setMaxOne] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [blockError, setBlockError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [blocksResult, settingsResult] = await Promise.all([
      supabase
        .from('schedule_blocks')
        .select('id, day_of_week, start_minute, end_minute, block_type')
        .order('day_of_week', { ascending: true })
        .order('start_minute', { ascending: true }),
      supabase.from('app_settings').select('*').eq('id', 1).single(),
    ])
    setBlocks((blocksResult.data as ScheduleBlock[]) ?? [])
    const s = settingsResult.data as AppSettings | null
    if (s) {
      setPaddlePrice(String(s.paddle_price))
      setRacketPrice(String(s.racket_price))
      setOpenPlayPrice(String(s.open_play_price))
      setMaxTwo(String(s.open_play_max_two_courts))
      setMaxOne(String(s.open_play_max_one_court))
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const paddle = Number(paddlePrice)
    const racket = Number(racketPrice)
    const openPlay = Number(openPlayPrice)
    const two = Number(maxTwo)
    const one = Number(maxOne)

    if (Number.isNaN(paddle) || paddle < 0) {
      setError('Paddle price must be a valid amount')
      return
    }
    if (Number.isNaN(racket) || racket < 0) {
      setError('Racket price must be a valid amount')
      return
    }
    if (Number.isNaN(openPlay) || openPlay < 0) {
      setError('Open play price must be a valid amount')
      return
    }
    if (!Number.isInteger(two) || two < 1 || !Number.isInteger(one) || one < 1) {
      setError('Player limits must be whole numbers of at least 1')
      return
    }

    setSaving(true)
    const { error: saveError } = await supabase
      .from('app_settings')
      .update({
        paddle_price: paddle,
        racket_price: racket,
        open_play_price: openPlay,
        open_play_max_two_courts: two,
        open_play_max_one_court: one,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)
    setSaving(false)

    if (saveError) {
      setError(saveError.message)
      return
    }
    setSuccess('Pricing and limits saved')
  }

  const dayBlocks = blocks.filter((b) => b.day_of_week === activeDay)

  async function handleAddBlock() {
    setBlockError(null)
    const last = dayBlocks[dayBlocks.length - 1]
    let start = 360
    if (last) {
      if (last.end_minute >= 1440) {
        setBlockError('This day is already full. Edit or delete a block first.')
        return
      }
      start = last.end_minute
    }
    const end = Math.min(start + 180, 1440)

    const { error: addError } = await supabase.from('schedule_blocks').insert({
      day_of_week: activeDay,
      start_minute: start,
      end_minute: end,
      block_type: 'open_play',
    })
    if (addError) {
      setBlockError(addError.message)
      return
    }
    await load()
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-cream-50 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15'

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <BackLink to="/admin" />

        <div className="mt-4 animate-fade-up">
          <h1 className="text-3xl font-extrabold text-navy-900">
            Schedule & <span className="text-brand-gradient">Pricing</span>
          </h1>
          <p className="mt-1 text-slate-500">
            Set the weekly blocks, prices, and open play limits.
          </p>
        </div>

        {loading ? (
          <p className="mt-8 text-slate-500">Loading...</p>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <section className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/15 text-orange-600">
                  <CalendarClock className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-navy-900">
                    Weekly schedule
                  </h2>
                  <p className="text-sm text-slate-500">
                    Blocks repeat every week
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {dayOrder.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setActiveDay(d)
                      setBlockError(null)
                    }}
                    className={
                      activeDay === d
                        ? 'bg-brand-gradient rounded-full px-4 py-2 text-sm font-bold text-navy-900'
                        : 'rounded-full bg-cream-100 px-4 py-2 text-sm font-medium text-navy-800 transition hover:bg-cream-200'
                    }
                  >
                    {dayNames[d].slice(0, 3)}
                  </button>
                ))}
              </div>

              <h3 className="mt-5 text-base font-bold text-navy-900">
                {dayNames[activeDay]}
              </h3>

              <div className="mt-3 space-y-3">
                {dayBlocks.length === 0 && (
                  <p className="rounded-xl border border-dashed border-orange-500/40 p-4 text-sm text-slate-500">
                    No blocks for this day.
                  </p>
                )}
                {dayBlocks.map((block) => (
                  <ScheduleBlockRow
                    key={`${block.id}-${block.start_minute}-${block.end_minute}-${block.block_type}`}
                    block={block}
                    others={dayBlocks.filter((b) => b.id !== block.id)}
                    onChanged={load}
                  />
                ))}
              </div>

              {blockError && (
                <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                  {blockError}
                </p>
              )}

              <button
                type="button"
                onClick={handleAddBlock}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-50"
              >
                <Plus className="h-4 w-4 text-orange-500" />
                Add block
              </button>
              <p className="mt-3 text-xs text-slate-400">
                An end time of 12:00 AM means midnight. Click Save on a row after
                changing it.
              </p>
            </section>

            <form
              onSubmit={handleSaveSettings}
              className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-2"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-400/20 text-gold-600">
                  <Tag className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-navy-900">
                    Pricing & limits
                  </h2>
                  <p className="text-sm text-slate-500">Flat prices in pesos</p>
                </div>
              </div>

              <label className="mt-5 block text-sm font-medium text-navy-800">
                Paddle price (₱ per paddle, pickleball)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={paddlePrice}
                  onChange={(e) => setPaddlePrice(e.target.value)}
                  required
                  className={inputClass}
                />
              </label>

              <label className="mt-4 block text-sm font-medium text-navy-800">
                Racket price (₱ per racket, badminton)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={racketPrice}
                  onChange={(e) => setRacketPrice(e.target.value)}
                  required
                  className={inputClass}
                />
              </label>

              <label className="mt-4 block text-sm font-medium text-navy-800">
                Open play price (₱ per player per block)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={openPlayPrice}
                  onChange={(e) => setOpenPlayPrice(e.target.value)}
                  required
                  className={inputClass}
                />
              </label>

              <label className="mt-4 block text-sm font-medium text-navy-800">
                Max open play players (both courts free)
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={maxTwo}
                  onChange={(e) => setMaxTwo(e.target.value)}
                  required
                  className={inputClass}
                />
              </label>

              <label className="mt-4 block text-sm font-medium text-navy-800">
                Max open play players (one court rented)
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={maxOne}
                  onChange={(e) => setMaxOne(e.target.value)}
                  required
                  className={inputClass}
                />
              </label>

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

              <button
                type="submit"
                disabled={saving}
                className="bg-brand-gradient shadow-glow mt-6 w-full rounded-xl py-3 font-display font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save pricing'}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}