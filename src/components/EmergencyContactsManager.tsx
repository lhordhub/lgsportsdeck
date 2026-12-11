import { useCallback, useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../hooks/useRealtimeRefresh'
import type { FormEvent } from 'react'
import { Check, Pencil, Phone, Plus, Siren, Trash2, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { isValidPhone } from '../lib/phone'
import ConfirmDialog from './ConfirmDialog'
import { DonutCard } from './DonutChart'

interface Contact {
  id: string
  label: string
  name: string | null
  phone: string
  sort_order: number
}

function validate(label: string, phone: string) {
  if (!label.trim()) return 'Enter a label, for example "Venue manager"'
  if (label.trim().length > 60) return 'The label must be 60 characters or fewer'
  if (!isValidPhone(phone)) {
    return 'Enter a valid phone number, for example 0917 123 4567 or +63 917 123 4567'
  }
  return null
}

export default function EmergencyContactsManager() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [label, setLabel] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [adding, setAdding] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editLabel, setEditLabel] = useState('')
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadContacts = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('emergency_contacts')
      .select('id, label, name, phone, sort_order')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
    if (loadError) setError(loadError.message)
    setContacts((data as Contact[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadContacts()
  }, [loadContacts])

  useRealtimeRefresh(['emergency_contacts'], loadContacts)

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const problem = validate(label, phone)
    if (problem) {
      setError(problem)
      return
    }

    const nextOrder = contacts.reduce((max, c) => Math.max(max, c.sort_order), 0) + 1

    setAdding(true)
    const { error: insertError } = await supabase
      .from('emergency_contacts')
      .insert({
        label: label.trim(),
        name: name.trim() || null,
        phone: phone.trim(),
        sort_order: nextOrder,
      })
    setAdding(false)

    if (insertError) {
      setError(insertError.message)
      return
    }

    setLabel('')
    setName('')
    setPhone('')
    setSuccess('Contact added')
    await loadContacts()
  }

  function startEdit(contact: Contact) {
    setError(null)
    setSuccess(null)
    setEditingId(contact.id)
    setEditLabel(contact.label)
    setEditName(contact.name ?? '')
    setEditPhone(contact.phone)
  }

  async function handleSaveEdit() {
    if (!editingId) return
    setError(null)
    setSuccess(null)

    const problem = validate(editLabel, editPhone)
    if (problem) {
      setError(problem)
      return
    }

    setSaving(true)
    const { error: updateError } = await supabase
      .from('emergency_contacts')
      .update({
        label: editLabel.trim(),
        name: editName.trim() || null,
        phone: editPhone.trim(),
      })
      .eq('id', editingId)
    setSaving(false)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setEditingId(null)
    setSuccess('Contact updated')
    await loadContacts()
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setError(null)
    setSuccess(null)

    setDeleting(true)
    const { error: deleteError } = await supabase
      .from('emergency_contacts')
      .delete()
      .eq('id', deleteTarget.id)
    setDeleting(false)

    if (deleteError) {
      setError(deleteError.message)
      setDeleteTarget(null)
      return
    }

    setDeleteTarget(null)
    setSuccess('Contact removed')
    await loadContacts()
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-cream-50 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15'

  return (
    <>
      <DonutCard
        title="Emergency contacts"
        subtitle="Players can call these numbers with one tap"
        icon={Siren}
        tone="bg-red-50 text-red-600"
      >
        <form onSubmit={handleAdd}>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm font-medium text-navy-800">
              Label
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Venue manager"
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium text-navy-800">
              Name (optional)
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Juan Dela Cruz"
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium text-navy-800">
              Phone number
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0917 123 4567"
                className={inputClass}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={adding}
            className="bg-brand-gradient shadow-glow mt-4 inline-flex items-center gap-2 rounded-xl px-5 py-3 font-display font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {adding ? 'Adding...' : 'Add contact'}
          </button>
        </form>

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

        {loading ? (
          <p className="mt-5 text-sm text-slate-500">Loading...</p>
        ) : contacts.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-orange-500/40 p-4 text-sm text-slate-500">
            No emergency contacts yet. Add the first one above.
          </p>
        ) : (
          <ul className="mt-5 space-y-3">
            {contacts.map((contact) =>
              editingId === contact.id ? (
                <li
                  key={contact.id}
                  className="rounded-xl border border-orange-500/40 bg-cream-50 p-4"
                >
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      value={editLabel}
                      onChange={(e) => setEditLabel(e.target.value)}
                      aria-label="Label"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      aria-label="Name"
                      placeholder="Name (optional)"
                      className={inputClass}
                    />
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      aria-label="Phone number"
                      className={inputClass}
                    />
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={handleSaveEdit}
                      disabled={saving}
                      className="bg-brand-gradient inline-flex items-center gap-1 rounded-lg px-4 py-2 text-sm font-bold text-navy-900 transition hover:brightness-105 disabled:opacity-60"
                    >
                      <Check className="h-4 w-4" />
                      {saving ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy-800 transition hover:bg-cream-50"
                    >
                      <X className="h-4 w-4" />
                      Cancel
                    </button>
                  </div>
                </li>
              ) : (
                <li
                  key={contact.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cream-100 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-navy-900">{contact.label}</p>
                    {contact.name && (
                      <p className="text-sm text-slate-500">{contact.name}</p>
                    )}
                    <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-navy-800">
                      <Phone className="h-4 w-4 text-red-500" />
                      {contact.phone}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(contact)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-navy-800 transition hover:bg-white"
                    >
                      <Pencil className="h-4 w-4" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(contact)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                  </div>
                </li>
              ),
            )}
          </ul>
        )}
      </DonutCard>

      <ConfirmDialog
        open={deleteTarget !== null}
        icon={Trash2}
        title="Remove this contact?"
        message={
          deleteTarget
            ? `${deleteTarget.label} (${deleteTarget.phone}) will no longer appear for players.`
            : ''
        }
        confirmLabel="Remove"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  )
}