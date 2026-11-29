import { useCallback, useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ImageUp, QrCode, Wallet } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import DashboardHeader from '../../components/DashboardHeader'

interface PaymentSettingsRow {
  gcash_number: string | null
  gcash_account_name: string | null
  qr_path: string | null
}

export default function PaymentSettings() {
  const [gcashNumber, setGcashNumber] = useState('')
  const [accountName, setAccountName] = useState('')
  const [qrPath, setQrPath] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadSettings = useCallback(async () => {
    const { data } = await supabase
      .from('payment_settings')
      .select('gcash_number, gcash_account_name, qr_path')
      .eq('id', 1)
      .single()
    const row = data as PaymentSettingsRow | null
    setGcashNumber(row?.gcash_number ?? '')
    setAccountName(row?.gcash_account_name ?? '')
    setQrPath(row?.qr_path ?? null)
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSettings()
  }, [loadSettings])

  const qrUrl = qrPath
    ? supabase.storage.from('gcash-qr').getPublicUrl(qrPath).data.publicUrl
    : null

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setSaving(true)

    const { error: saveError } = await supabase
      .from('payment_settings')
      .update({
        gcash_number: gcashNumber.trim() || null,
        gcash_account_name: accountName.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)

    setSaving(false)
    if (saveError) {
      setError(saveError.message)
      return
    }
    setSuccess('Payment details saved')
  }

  async function handleQrChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setError(null)
    setSuccess(null)

    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller')
      return
    }

    setUploading(true)
    const extension = file.name.split('.').pop()?.toLowerCase() ?? 'png'
    const path = `qr-${Date.now()}.${extension}`

    const { error: uploadError } = await supabase.storage
      .from('gcash-qr')
      .upload(path, file, { contentType: file.type })

    if (uploadError) {
      setError(uploadError.message)
      setUploading(false)
      return
    }

    const { error: updateError } = await supabase
      .from('payment_settings')
      .update({ qr_path: path, updated_at: new Date().toISOString() })
      .eq('id', 1)

    if (updateError) {
      setError(updateError.message)
      setUploading(false)
      return
    }

    if (qrPath) {
      await supabase.storage.from('gcash-qr').remove([qrPath])
    }

    setQrPath(path)
    setUploading(false)
    setSuccess('QR code updated')
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-cream-50 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15'

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link
          to="/admin"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-orange-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>

        <div className="mt-4 animate-fade-up">
          <h1 className="text-3xl font-extrabold text-navy-900">
            Payment <span className="text-brand-gradient">Settings</span>
          </h1>
          <p className="mt-1 text-slate-500">
            The GCash account players pay to when reserving a court.
          </p>
        </div>

        {loading ? (
          <p className="mt-8 text-slate-500">Loading...</p>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <form
              onSubmit={handleSave}
              className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-400/20 text-gold-600">
                  <Wallet className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-navy-900">
                    GCash account
                  </h2>
                  <p className="text-sm text-slate-500">Number and name</p>
                </div>
              </div>

              <label className="mt-5 block text-sm font-medium text-navy-800">
                GCash number
                <input
                  type="text"
                  inputMode="tel"
                  value={gcashNumber}
                  onChange={(e) => setGcashNumber(e.target.value)}
                  placeholder="09XX XXX XXXX"
                  className={inputClass}
                />
              </label>

              <label className="mt-4 block text-sm font-medium text-navy-800">
                Account name
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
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
                {saving ? 'Saving...' : 'Save details'}
              </button>
            </form>

            <section className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/15 text-orange-600">
                  <QrCode className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-navy-900">QR code</h2>
                  <p className="text-sm text-slate-500">
                    Shown to players when they pay
                  </p>
                </div>
              </div>

              <div className="mt-5 flex aspect-square items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-cream-50">
                {qrUrl ? (
                  <img
                    src={qrUrl}
                    alt="GCash QR code"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <p className="px-6 text-center text-sm text-slate-400">
                    No QR code uploaded yet
                  </p>
                )}
              </div>

              <label className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-50">
                <ImageUp className="h-5 w-5 text-orange-500" />
                {uploading
                  ? 'Uploading...'
                  : qrUrl
                    ? 'Replace QR code'
                    : 'Upload QR code'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleQrChange}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}