import { useCallback, useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../hooks/useRealtimeRefresh'
import { Building2, Pencil, Plus, Sun, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Court } from '../types/court'
import CourtForm from './CourtForm'
import ConfirmDialog from './ConfirmDialog'
import VenueLocationCard from './VenueLocationCard'

function formatPeso(value: number) {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export default function CourtsManager() {
  const [courts, setCourts] = useState<Court[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Court | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Court | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadCourts = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('courts')
      .select('*')
      .order('created_at', { ascending: true })
    if (loadError) setError(loadError.message)
    setCourts((data as Court[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCourts()
  }, [loadCourts])

  useRealtimeRefresh(['courts'], loadCourts)

  function openAdd() {
    setError(null)
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(court: Court) {
    setError(null)
    setEditing(court)
    setFormOpen(true)
  }

  async function handleSaved() {
    setFormOpen(false)
    setEditing(null)
    await loadCourts()
  }

  async function toggleActive(court: Court) {
    setError(null)
    const { error: updateError } = await supabase
      .from('courts')
      .update({ is_active: !court.is_active })
      .eq('id', court.id)
    if (updateError) {
      setError(updateError.message)
      return
    }
    await loadCourts()
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setError(null)
    setDeleting(true)

    const { error: deleteError } = await supabase
      .from('courts')
      .delete()
      .eq('id', deleteTarget.id)
    setDeleting(false)
    setDeleteTarget(null)

    if (deleteError) {
      setError(
        deleteError.code === '23503'
          ? 'This court has bookings, so it cannot be deleted. Deactivate it instead.'
          : deleteError.message,
      )
      return
    }
    await loadCourts()
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-navy-900">
            Manage <span className="text-brand-gradient">courts</span>
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Add courts, set rental rates, and control availability.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="bg-brand-gradient shadow-glow inline-flex items-center gap-2 rounded-xl px-4 py-3 font-display font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105"
        >
          <Plus className="h-5 w-5" />
          Add court
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {loading ? (
        <p className="mt-6 text-slate-500">Loading...</p>
      ) : courts.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-orange-500/40 bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-navy-900">
            No courts yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Click Add court to create your first one.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courts.map((court) => (
            <div
              key={court.id}
              className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-navy-900">
                    {court.name}
                  </h3>
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-cream-200 px-3 py-1 text-xs font-semibold text-orange-600">
                    {court.court_type === 'indoor' ? (
                      <Building2 className="h-3 w-3" />
                    ) : (
                      <Sun className="h-3 w-3" />
                    )}
                    {court.court_type === 'indoor' ? 'Indoor' : 'Outdoor'}
                  </span>
                </div>
                <span
                  className={
                    court.is_active
                      ? 'rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700'
                      : 'rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500'
                  }
                >
                  {court.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>

              <p className="mt-3 min-h-10 text-sm text-slate-500">
                {court.description ?? 'No description'}
              </p>

              <div className="mt-4 space-y-1 rounded-xl bg-cream-100 p-3 text-sm">
                <p className="flex justify-between text-navy-800">
                  <span>Rental</span>
                  <span className="font-semibold">
                    {formatPeso(court.reserve_rate)} / court / hr
                  </span>
                </p>
                <p className="flex justify-between text-navy-800">
                  <span>Max players</span>
                  <span className="font-semibold">{court.max_players}</span>
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => toggleActive(court)}
                  className="text-sm font-medium text-slate-500 transition hover:text-orange-600"
                >
                  {court.is_active ? 'Deactivate' : 'Activate'}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(court)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-navy-800 transition hover:bg-cream-100"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(court)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8">
        <VenueLocationCard />
      </div>

      {formOpen && (
        <CourtForm
          key={editing?.id ?? 'new'}
          court={editing}
          onSaved={handleSaved}
          onClose={() => setFormOpen(false)}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        icon={Trash2}
        title="Delete this court?"
        message={
          deleteTarget
            ? `${deleteTarget.name} will be removed. This cannot be undone.`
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