import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Medal, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import ConfirmDialog from './ConfirmDialog'
import RankBadge from './RankBadge'

interface Rank {
  id: string
  name: string
  min_stars: number
  badge: number
}

interface RankInput {
  name: string
  stars: number
  badge: number
}

interface RankEditorProps {
  initial: { name: string; stars: string; badge: number }
  submitLabel: string
  saving: boolean
  onSave: (values: RankInput) => void
  onCancel: () => void
}

const BADGE_COUNT = 12

function describeError(error: { code?: string; message: string }) {
  if (error.code === '23505') {
    return error.message.includes('ranks_name_idx')
      ? 'A rank with that name already exists'
      : 'Another rank already needs that many stars'
  }
  return error.message
}

function RankEditor({
  initial,
  submitLabel,
  saving,
  onSave,
  onCancel,
}: RankEditorProps) {
  const [name, setName] = useState(initial.name)
  const [stars, setStars] = useState(initial.stars)
  const [badge, setBadge] = useState(initial.badge)
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    const value = Number(stars)

    if (!trimmed) {
      setError('Enter a rank name')
      return
    }
    if (trimmed.length > 30) {
      setError('The rank name must be 30 characters or fewer')
      return
    }
    if (!Number.isInteger(value) || value < 0) {
      setError('Stars needed must be a whole number, 0 or more')
      return
    }

    setError(null)
    onSave({ name: trimmed, stars: value, badge })
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-cream-50 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15'

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-orange-500/40 bg-cream-50 p-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-navy-800">
          Rank name
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={30}
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium text-navy-800">
          Stars needed
          <input
            type="number"
            min="0"
            step="1"
            value={stars}
            onChange={(e) => setStars(e.target.value)}
            className={inputClass}
          />
        </label>
      </div>

      <p className="mt-4 text-sm font-medium text-navy-800">Badge</p>
      <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
        {Array.from({ length: BADGE_COUNT }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setBadge(n)}
            aria-label={`Badge ${n}`}
            className={`rounded-xl p-1 transition ${
              badge === n
                ? 'bg-orange-500/10 ring-4 ring-orange-500/20'
                : 'hover:bg-white'
            }`}
          >
            <RankBadge badge={n} className="mx-auto h-12 w-12" />
            <span className="block text-center text-[10px] font-semibold text-slate-400">
              {n}
            </span>
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="mt-4 flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="bg-brand-gradient rounded-xl px-5 py-2 font-display font-bold text-navy-900 transition hover:brightness-105 disabled:opacity-60"
        >
          {saving ? 'Saving...' : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-xl border border-slate-200 bg-white px-5 py-2 font-semibold text-navy-800 transition hover:bg-cream-50"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

export default function RankingSettingsSection() {
  const [wins, setWins] = useState('')
  const [losses, setLosses] = useState('')
  const [ranks, setRanks] = useState<Rank[]>([])
  const [loading, setLoading] = useState(true)

  const [savingStars, setSavingStars] = useState(false)
  const [starError, setStarError] = useState<string | null>(null)
  const [starSuccess, setStarSuccess] = useState<string | null>(null)

  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [savingRank, setSavingRank] = useState(false)
  const [rankError, setRankError] = useState<string | null>(null)
  const [rankSuccess, setRankSuccess] = useState<string | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<Rank | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    const [settingsResult, ranksResult] = await Promise.all([
      supabase
        .from('ranking_settings')
        .select('stars_per_win, stars_per_loss')
        .eq('id', 1)
        .single(),
      supabase
        .from('ranks')
        .select('id, name, min_stars, badge')
        .order('min_stars', { ascending: true }),
    ])
    const settings = settingsResult.data as {
      stars_per_win: number
      stars_per_loss: number
    } | null
    if (settings) {
      setWins(String(settings.stars_per_win))
      setLosses(String(settings.stars_per_loss))
    }
    setRanks((ranksResult.data as Rank[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  async function handleSaveStars(e: FormEvent) {
    e.preventDefault()
    setStarError(null)
    setStarSuccess(null)

    const win = Number(wins)
    const loss = Number(losses)
    if (
      !Number.isInteger(win) ||
      win < 0 ||
      !Number.isInteger(loss) ||
      loss < 0
    ) {
      setStarError('Enter whole numbers, 0 or more')
      return
    }

    setSavingStars(true)
    const { error } = await supabase
      .from('ranking_settings')
      .update({
        stars_per_win: win,
        stars_per_loss: loss,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)
    setSavingStars(false)

    if (error) {
      setStarError(error.message)
      return
    }
    setStarSuccess('Star rules saved')
  }

  async function handleSaveRank(values: RankInput, id: string | null) {
    setRankError(null)
    setRankSuccess(null)
    setSavingRank(true)

    const payload = {
      name: values.name,
      min_stars: values.stars,
      badge: values.badge,
    }
    const { error } = id
      ? await supabase.from('ranks').update(payload).eq('id', id)
      : await supabase.from('ranks').insert(payload)
    setSavingRank(false)

    if (error) {
      setRankError(describeError(error))
      return
    }

    setAdding(false)
    setEditingId(null)
    setRankSuccess(id ? 'Rank updated' : 'Rank added')
    await load()
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setRankError(null)
    setRankSuccess(null)
    setDeleting(true)

    const { error } = await supabase
      .from('ranks')
      .delete()
      .eq('id', deleteTarget.id)
    setDeleting(false)

    if (error) {
      setRankError(error.message)
      setDeleteTarget(null)
      return
    }

    setDeleteTarget(null)
    setRankSuccess('Rank removed')
    await load()
  }

  const highestStars = ranks.reduce((max, r) => Math.max(max, r.min_stars), 0)
  const highestBadge = ranks.reduce((max, r) => Math.max(max, r.badge), 0)
  const first = ranks[0]

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-cream-50 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15'

  return (
    <section>
      <h2 className="text-xl font-bold text-navy-900">
        Ranking <span className="text-brand-gradient">standard</span>
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Players earn stars from open play matches. Their stars decide their rank
        and badge.
      </p>

      {loading ? (
        <p className="mt-4 text-slate-500">Loading...</p>
      ) : (
        <div className="mt-4 grid gap-6 lg:grid-cols-5">
          <form
            onSubmit={handleSaveStars}
            className="animate-fade-up h-fit rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-2"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-400/20 text-gold-600">
                <Star className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-navy-900">
                  Stars per match
                </h3>
                <p className="text-sm text-slate-500">Win and loss rules</p>
              </div>
            </div>

            <label className="mt-5 block text-sm font-medium text-navy-800">
              Stars gained for a win
              <input
                type="number"
                min="0"
                step="1"
                value={wins}
                onChange={(e) => setWins(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="mt-4 block text-sm font-medium text-navy-800">
              Stars lost for a loss
              <input
                type="number"
                min="0"
                step="1"
                value={losses}
                onChange={(e) => setLosses(e.target.value)}
                className={inputClass}
              />
            </label>
            <p className="mt-2 text-xs text-slate-400">
              A player&apos;s stars never drop below 0.
            </p>

            {starError && (
              <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                {starError}
              </p>
            )}
            {starSuccess && (
              <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {starSuccess}
              </p>
            )}

            <button
              type="submit"
              disabled={savingStars}
              className="bg-brand-gradient shadow-glow mt-5 w-full rounded-xl py-3 font-display font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-60"
            >
              {savingStars ? 'Saving...' : 'Save star rules'}
            </button>
          </form>

          <div className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/15 text-orange-600">
                  <Medal className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-navy-900">Ranks</h3>
                  <p className="text-sm text-slate-500">
                    Lowest to highest, with a badge for each
                  </p>
                </div>
              </div>
              {!adding && (
                <button
                  type="button"
                  onClick={() => {
                    setRankError(null)
                    setRankSuccess(null)
                    setEditingId(null)
                    setAdding(true)
                  }}
                  className="bg-brand-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2 font-display font-bold text-navy-900 transition hover:brightness-105"
                >
                  <Plus className="h-4 w-4" />
                  Add rank
                </button>
              )}
            </div>

            {rankError && (
              <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                {rankError}
              </p>
            )}
            {rankSuccess && (
              <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {rankSuccess}
              </p>
            )}

            {adding && (
              <div className="mt-4">
                <RankEditor
                  initial={{
                    name: '',
                    stars: String(highestStars + 10),
                    badge: Math.min(highestBadge + 1, BADGE_COUNT) || 1,
                  }}
                  submitLabel="Add rank"
                  saving={savingRank}
                  onSave={(values) => handleSaveRank(values, null)}
                  onCancel={() => setAdding(false)}
                />
              </div>
            )}

            <ul className="mt-4 space-y-3">
              <li className="flex items-center gap-4 rounded-xl bg-cream-100 px-4 py-3">
                <RankBadge badge={0} className="h-14 w-14 shrink-0" />
                <div>
                  <p className="font-bold text-navy-900">Unranked</p>
                  <p className="text-sm text-slate-500">
                    {first
                      ? first.min_stars > 0
                        ? `0–${first.min_stars - 1} stars`
                        : 'Not used'
                      : 'Everyone'}
                  </p>
                </div>
              </li>

              {ranks.map((rank, index) => {
                if (editingId === rank.id) {
                  return (
                    <li key={rank.id}>
                      <RankEditor
                        initial={{
                          name: rank.name,
                          stars: String(rank.min_stars),
                          badge: rank.badge,
                        }}
                        submitLabel="Save rank"
                        saving={savingRank}
                        onSave={(values) => handleSaveRank(values, rank.id)}
                        onCancel={() => setEditingId(null)}
                      />
                    </li>
                  )
                }

                const next = ranks[index + 1]
                return (
                  <li
                    key={rank.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cream-100 px-4 py-3"
                  >
                    <div className="flex items-center gap-4">
                      <RankBadge
                        badge={rank.badge}
                        className="h-14 w-14 shrink-0"
                      />
                      <div>
                        <p className="font-bold text-navy-900">{rank.name}</p>
                        <p className="text-sm text-slate-500">
                          {next
                            ? `${rank.min_stars}–${next.min_stars - 1} stars`
                            : `${rank.min_stars}+ stars`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRankError(null)
                          setRankSuccess(null)
                          setAdding(false)
                          setEditingId(rank.id)
                        }}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-navy-800 transition hover:bg-white"
                      >
                        <Pencil className="h-4 w-4" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(rank)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-red-600 transition hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        icon={Trash2}
        title="Delete this rank?"
        message={
          deleteTarget
            ? `${deleteTarget.name} will be removed. Players who had it move to the rank below automatically.`
            : ''
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  )
}