import { useState } from 'react'
import type { FormEvent } from 'react'
import { X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Court, CourtType } from '../types/court'

interface CourtFormProps {
  court: Court | null
  onSaved: () => void
  onClose: () => void
}

export default function CourtForm({ court, onSaved, onClose }: CourtFormProps) {
  const [name, setName] = useState(court?.name ?? '')
  const [description, setDescription] = useState(court?.description ?? '')
  const [courtType, setCourtType] = useState<CourtType>(
    court?.court_type ?? 'indoor',
  )
  const [reserveRate, setReserveRate] = useState(
    court ? String(court.reserve_rate) : '',
  )
  const [maxPlayers, setMaxPlayers] = useState(
    court ? String(court.max_players) : '4',
  )
  const [isActive, setIsActive] = useState(court?.is_active ?? true)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const reserve = Number(reserveRate)
    const max = Number(maxPlayers)

    if (!name.trim()) {
      setError('Court name is required')
      return
    }
    if (Number.isNaN(reserve) || reserve < 0) {
      setError('Rental rate must be a valid amount')
      return
    }
    if (!Number.isInteger(max) || max < 1 || max > 50) {
      setError('Maximum players must be a whole number from 1 to 50')
      return
    }

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      court_type: courtType,
      reserve_rate: reserve,
      max_players: max,
      is_active: isActive,
    }

    setLoading(true)
    const { error: saveError } = court
      ? await supabase.from('courts').update(payload).eq('id', court.id)
      : await supabase.from('courts').insert(payload)
    setLoading(false)

    if (saveError) {
      setError(
        saveError.code === '23505'
          ? 'A court with that name already exists'
          : saveError.message,
      )
      return
    }

    onSaved()
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-cream-50 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15'

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-navy-900/60 px-4 py-6">
      <form
        onSubmit={handleSubmit}
        className="max-h-full w-full max-w-md animate-fade-up overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-navy-900">
            {court ? 'Edit court' : 'Add court'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-navy-800"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <label className="mt-5 block text-sm font-medium text-navy-800">
          Court name
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className={inputClass}
          />
        </label>

        <label className="mt-4 block text-sm font-medium text-navy-800">
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className={inputClass}
          />
        </label>

        <label className="mt-4 block text-sm font-medium text-navy-800">
          Court type
          <select
            value={courtType}
            onChange={(e) => setCourtType(e.target.value as CourtType)}
            className={inputClass}
          >
            <option value="indoor">Indoor</option>
            <option value="outdoor">Outdoor</option>
          </select>
        </label>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-navy-800">
            Rental rate (₱ per court / hour)
            <input
              type="number"
              min="0"
              step="0.01"
              value={reserveRate}
              onChange={(e) => setReserveRate(e.target.value)}
              required
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-medium text-navy-800">
            Maximum players per rental
            <input
              type="number"
              min="1"
              max="50"
              step="1"
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(e.target.value)}
              required
              className={inputClass}
            />
          </label>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Open play prices are set on the Schedule & pricing page.
        </p>

        <label className="mt-4 flex items-center gap-3 text-sm font-medium text-navy-800">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-orange-500"
          />
          Court is active and available to players
        </label>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-slate-200 py-3 font-semibold text-navy-800 transition hover:bg-cream-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="bg-brand-gradient shadow-glow w-full rounded-xl py-3 font-display font-bold text-navy-900 transition hover:brightness-105 disabled:opacity-60"
          >
            {loading ? 'Saving...' : 'Save court'}
          </button>
        </div>
      </form>
    </div>
  )
}