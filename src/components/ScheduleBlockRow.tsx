import { useState } from 'react'
import { Save, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { minutesToTime, timeToMinutes } from '../lib/schedule'
import type { BlockType, ScheduleBlock } from '../lib/schedule'

interface ScheduleBlockRowProps {
  block: ScheduleBlock
  others: ScheduleBlock[]
  onChanged: () => void
}

export default function ScheduleBlockRow({
  block,
  others,
  onChanged,
}: ScheduleBlockRowProps) {
  const [start, setStart] = useState(minutesToTime(block.start_minute))
  const [end, setEnd] = useState(minutesToTime(block.end_minute))
  const [type, setType] = useState<BlockType>(block.block_type)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const dirty =
    start !== minutesToTime(block.start_minute) ||
    end !== minutesToTime(block.end_minute) ||
    type !== block.block_type

  async function handleSave() {
    setError(null)
    const s = timeToMinutes(start, false)
    const e = timeToMinutes(end, true)

    if (Number.isNaN(s) || Number.isNaN(e)) {
      setError('Enter a valid start and end time')
      return
    }
    if (e <= s) {
      setError('End time must be after the start time')
      return
    }
    if (others.some((o) => s < o.end_minute && e > o.start_minute)) {
      setError('This block overlaps another block')
      return
    }

    setBusy(true)
    const { error: saveError } = await supabase
      .from('schedule_blocks')
      .update({ start_minute: s, end_minute: e, block_type: type })
      .eq('id', block.id)
    setBusy(false)

    if (saveError) {
      setError(
        saveError.code === '23505'
          ? 'Another block already starts at that time'
          : saveError.message,
      )
      return
    }
    onChanged()
  }

  async function handleDelete() {
    setError(null)
    if (!window.confirm('Delete this block?')) return
    setBusy(true)
    const { error: deleteError } = await supabase
      .from('schedule_blocks')
      .delete()
      .eq('id', block.id)
    setBusy(false)
    if (deleteError) {
      setError(deleteError.message)
      return
    }
    onChanged()
  }

  const inputClass =
    'rounded-xl border border-slate-200 bg-cream-50 px-3 py-2 text-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15'

  return (
    <div className="rounded-xl border border-cream-200 bg-white p-3">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="time"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          className={inputClass}
        />
        <span className="text-slate-400">to</span>
        <input
          type="time"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
          className={inputClass}
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value as BlockType)}
          className={`${inputClass} font-semibold ${
            type === 'open_play' ? 'text-gold-600' : 'text-orange-600'
          }`}
        >
          <option value="open_play">Open Play</option>
          <option value="rental">Court Rental</option>
        </select>

        <div className="ml-auto flex items-center gap-1">
          {dirty && (
            <button
              type="button"
              onClick={handleSave}
              disabled={busy}
              className="bg-brand-gradient inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-bold text-navy-900 transition hover:brightness-105 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              Save
            </button>
          )}
          <button
            type="button"
            onClick={handleDelete}
            disabled={busy}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            aria-label="Delete block"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  )
}