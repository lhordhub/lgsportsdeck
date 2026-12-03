import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { ImageUp, Trash2, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { PaymentAccount } from '../types/payment'

interface PaymentAccountFormProps {
  account: PaymentAccount | null
  nextOrder: number
  onSaved: () => void
  onClose: () => void
}

const providerSuggestions = [
  'GCash',
  'Maya',
  'GoTyme',
  'BDO',
  'BPI',
  'Metrobank',
  'UnionBank',
  'Landbank',
  'PNB',
  'Security Bank',
  'RCBC',
  'SeaBank',
]

export default function PaymentAccountForm({
  account,
  nextOrder,
  onSaved,
  onClose,
}: PaymentAccountFormProps) {
  const [provider, setProvider] = useState(account?.provider ?? '')
  const [accountName, setAccountName] = useState(account?.account_name ?? '')
  const [accountNumber, setAccountNumber] = useState(
    account?.account_number ?? '',
  )
  const [notes, setNotes] = useState(account?.notes ?? '')
  const [isActive, setIsActive] = useState(account?.is_active ?? true)
  const [qrFile, setQrFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [removeQr, setRemoveQr] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    },
    [previewUrl],
  )

  const existingUrl = account?.qr_path
    ? supabase.storage.from('gcash-qr').getPublicUrl(account.qr_path).data
        .publicUrl
    : null
  const shownQr = previewUrl ?? (removeQr ? null : existingUrl)

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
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

    setQrFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setRemoveQr(false)
  }

  function handleRemoveQr() {
    setQrFile(null)
    setPreviewUrl(null)
    setRemoveQr(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const providerValue = provider.trim()
    if (!providerValue) {
      setError('Provider is required, for example GCash or BDO')
      return
    }
    if (providerValue.length > 40) {
      setError('The provider name must be 40 characters or fewer')
      return
    }

    const keepsQr = qrFile !== null || (account?.qr_path && !removeQr)
    if (!accountNumber.trim() && !keepsQr) {
      setError(
        'Add an account number, a QR code, or both so players know where to pay',
      )
      return
    }

    setSaving(true)

    let newPath: string | null = null
    if (qrFile) {
      const extension = qrFile.name.split('.').pop()?.toLowerCase() ?? 'png'
      newPath = `qr-${Date.now()}.${extension}`
      const { error: uploadError } = await supabase.storage
        .from('gcash-qr')
        .upload(newPath, qrFile, { contentType: qrFile.type })
      if (uploadError) {
        setError(uploadError.message)
        setSaving(false)
        return
      }
    }

    const nextQr = newPath ?? (removeQr ? null : (account?.qr_path ?? null))

    const payload = {
      provider: providerValue,
      account_name: accountName.trim() || null,
      account_number: accountNumber.trim() || null,
      notes: notes.trim() || null,
      is_active: isActive,
      qr_path: nextQr,
    }

    const { error: saveError } = account
      ? await supabase
          .from('payment_accounts')
          .update(payload)
          .eq('id', account.id)
      : await supabase
          .from('payment_accounts')
          .insert({ ...payload, sort_order: nextOrder })

    if (saveError) {
      if (newPath) await supabase.storage.from('gcash-qr').remove([newPath])
      setError(saveError.message)
      setSaving(false)
      return
    }

    if (account?.qr_path && account.qr_path !== nextQr) {
      await supabase.storage.from('gcash-qr').remove([account.qr_path])
    }

    setSaving(false)
    onSaved()
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-cream-50 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15'

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-navy-900/60 px-4 py-6">
      <form
        onSubmit={handleSubmit}
        className="max-h-full w-full max-w-lg animate-fade-up overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-navy-900">
            {account ? 'Edit payment account' : 'Add payment account'}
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
          Provider
          <input
            type="text"
            list="payment-providers"
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            placeholder="GCash, BDO, BPI..."
            required
            className={inputClass}
          />
          <datalist id="payment-providers">
            {providerSuggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-navy-800">
            Account name
            <input
              type="text"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              maxLength={80}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium text-navy-800">
            Account number
            <input
              type="text"
              inputMode="numeric"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              maxLength={40}
              className={inputClass}
            />
          </label>
        </div>

        <label className="mt-4 block text-sm font-medium text-navy-800">
          Note for players (optional)
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            maxLength={200}
            placeholder="For example: Send the screenshot after paying"
            className={inputClass}
          />
        </label>

        <p className="mt-4 text-sm font-medium text-navy-800">QR code</p>
        <div className="mt-1 flex items-center gap-4">
          <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-cream-50">
            {shownQr ? (
              <img
                src={shownQr}
                alt="QR code preview"
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="px-2 text-center text-xs text-slate-400">
                No QR code
              </span>
            )}
          </div>
          <div className="space-y-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-50">
              <ImageUp className="h-4 w-4 text-orange-500" />
              {shownQr ? 'Replace QR code' : 'Upload QR code'}
              <input
                type="file"
                accept="image/*"
                onChange={handleFile}
                className="hidden"
              />
            </label>
            {shownQr && (
              <button
                type="button"
                onClick={handleRemoveQr}
                className="flex items-center gap-1 text-sm font-medium text-red-600 transition hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
                Remove QR code
              </button>
            )}
          </div>
        </div>

        <label className="mt-5 flex items-center gap-3 text-sm font-medium text-navy-800">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-orange-500"
          />
          Show this account to players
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
            disabled={saving}
            className="bg-brand-gradient shadow-glow w-full rounded-xl py-3 font-display font-bold text-navy-900 transition hover:brightness-105 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save account'}
          </button>
        </div>
      </form>
    </div>
  )
}