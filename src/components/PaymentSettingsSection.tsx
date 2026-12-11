import { useCallback, useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../hooks/useRealtimeRefresh'
import { Pause, Pencil, Play, Plus, Trash2, Wallet } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { PaymentAccount } from '../types/payment'
import ConfirmDialog from './ConfirmDialog'
import PaymentAccountForm from './PaymentAccountForm'

export default function PaymentSettingsSection() {
  const [accounts, setAccounts] = useState<PaymentAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<PaymentAccount | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<PaymentAccount | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadAccounts = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('payment_accounts')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
    if (loadError) setError(loadError.message)
    setAccounts((data as PaymentAccount[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAccounts()
  }, [loadAccounts])

  useRealtimeRefresh(['payment_accounts'], loadAccounts)

  const nextOrder = accounts.reduce((max, a) => Math.max(max, a.sort_order), 0) + 1

  function openAdd() {
    setError(null)
    setSuccess(null)
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(account: PaymentAccount) {
    setError(null)
    setSuccess(null)
    setEditing(account)
    setFormOpen(true)
  }

  async function handleSaved() {
    setFormOpen(false)
    setEditing(null)
    setSuccess('Payment account saved')
    await loadAccounts()
  }

  async function toggleActive(account: PaymentAccount) {
    setError(null)
    setSuccess(null)
    setBusyId(account.id)
    const { error: updateError } = await supabase
      .from('payment_accounts')
      .update({ is_active: !account.is_active })
      .eq('id', account.id)
    setBusyId(null)

    if (updateError) {
      setError(updateError.message)
      return
    }
    setSuccess(
      account.is_active
        ? `${account.provider} is hidden from players`
        : `${account.provider} is visible to players`,
    )
    await loadAccounts()
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setError(null)
    setSuccess(null)
    setDeleting(true)

    const { error: deleteError } = await supabase
      .from('payment_accounts')
      .delete()
      .eq('id', deleteTarget.id)

    if (deleteError) {
      setError(deleteError.message)
      setDeleting(false)
      setDeleteTarget(null)
      return
    }

    if (deleteTarget.qr_path) {
      await supabase.storage.from('gcash-qr').remove([deleteTarget.qr_path])
    }

    setDeleting(false)
    setDeleteTarget(null)
    setSuccess('Payment account removed')
    await loadAccounts()
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-navy-900">
            Payment <span className="text-brand-gradient">settings</span>
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            The accounts players can pay to. Add GCash, bank accounts, or any
            other account with its own QR code.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="bg-brand-gradient shadow-glow inline-flex items-center gap-2 rounded-xl px-4 py-3 font-display font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105"
        >
          <Plus className="h-5 w-5" />
          Add payment account
        </button>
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

      {loading ? (
        <p className="mt-6 text-slate-500">Loading...</p>
      ) : accounts.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-orange-500/40 bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-navy-900">
            No payment accounts yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Click Add payment account to create the first one.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {accounts.map((account) => {
            const qrUrl = account.qr_path
              ? supabase.storage
                  .from('gcash-qr')
                  .getPublicUrl(account.qr_path).data.publicUrl
              : null

            return (
              <div
                key={account.id}
                className={`animate-fade-up rounded-2xl border border-cream-200 bg-white p-5 shadow-sm transition ${
                  account.is_active ? '' : 'opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-400/20 text-gold-600">
                      <Wallet className="h-5 w-5" />
                    </span>
                    <h3 className="text-lg font-bold text-navy-900">
                      {account.provider}
                    </h3>
                  </div>
                  <span
                    className={
                      account.is_active
                        ? 'rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700'
                        : 'rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500'
                    }
                  >
                    {account.is_active ? 'Visible' : 'Hidden'}
                  </span>
                </div>

                <div className="mt-4 flex gap-4">
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="text-slate-500">Account name</p>
                    <p className="font-semibold text-navy-900">
                      {account.account_name ?? '-'}
                    </p>
                    <p className="mt-2 text-slate-500">Account number</p>
                    <p className="font-display text-base font-bold tabular-nums text-navy-900">
                      {account.account_number ?? '-'}
                    </p>
                    {account.notes && (
                      <p className="mt-2 text-xs text-slate-500">
                        {account.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-cream-50">
                    {qrUrl ? (
                      <img
                        src={qrUrl}
                        alt={`${account.provider} QR code`}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="px-2 text-center text-xs text-slate-400">
                        No QR code
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-cream-200 pt-3">
                  <button
                    type="button"
                    onClick={() => toggleActive(account)}
                    disabled={busyId === account.id}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-slate-500 transition hover:text-orange-600 disabled:opacity-60"
                  >
                    {account.is_active ? (
                      <>
                        <Pause className="h-4 w-4" />
                        Hide from players
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        Show to players
                      </>
                    )}
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(account)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-navy-800 transition hover:bg-cream-100"
                    >
                      <Pencil className="h-4 w-4" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(account)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {formOpen && (
        <PaymentAccountForm
          key={editing?.id ?? 'new'}
          account={editing}
          nextOrder={nextOrder}
          onSaved={handleSaved}
          onClose={() => setFormOpen(false)}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        icon={Trash2}
        title="Delete this payment account?"
        message={
          deleteTarget
            ? `${deleteTarget.provider} will be removed and its QR code deleted. Past payments are not affected.`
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