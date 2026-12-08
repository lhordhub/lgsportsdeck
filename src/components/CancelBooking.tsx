import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { ImageUp, Trash2, X, XCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { cancelState } from '../lib/cancellation'
import type { CancelTarget } from '../lib/cancellation'
import ConfirmDialog from './ConfirmDialog'

interface CancelBookingProps {
  target: CancelTarget
  userId: string
  now: number
  onChanged: () => void
}

type RefundChoice = 'onsite' | 'online'

const providers = [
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

function formatPeso(value: number) {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatDeadline(ms: number) {
  return new Date(ms).toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function CancelBooking({
  target,
  userId,
  now,
  onChanged,
}: CancelBookingProps) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [refundOpen, setRefundOpen] = useState(false)
  const [choice, setChoice] = useState<RefundChoice | null>(null)
  const [provider, setProvider] = useState('')
  const [accountName, setAccountName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [qrFile, setQrFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dialogError, setDialogError] = useState<string | null>(null)

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    },
    [previewUrl],
  )

  const state = cancelState(target, now)
  if (state.kind === 'hidden') return null
  if (state.kind === 'closed') {
    return (
      <p className="mt-4 text-xs text-slate-400">
        The 24-hour cancellation window has passed.
      </p>
    )
  }

  const paid = state.paid
  const deadline = state.deadline

  function resetRefundForm() {
    setChoice(null)
    setProvider('')
    setAccountName('')
    setAccountNumber('')
    setQrFile(null)
    setPreviewUrl(null)
    setDialogError(null)
  }

  function openFlow() {
    setError(null)
    if (paid) {
      resetRefundForm()
      setRefundOpen(true)
    } else {
      setConfirmOpen(true)
    }
  }

  function closeRefund() {
    if (busy) return
    setRefundOpen(false)
    resetRefundForm()
  }

  async function handleUnpaid() {
    setBusy(true)
    setError(null)
    const { error: rpcError } = await supabase.rpc('cancel_booking', {
      p_kind: target.kind,
      p_id: target.id,
    })
    setBusy(false)
    setConfirmOpen(false)

    if (rpcError) {
      setError(rpcError.message)
      return
    }
    onChanged()
  }

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setDialogError(null)
    if (!file.type.startsWith('image/')) {
      setDialogError('Please choose an image file')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setDialogError('Image must be 5 MB or smaller')
      return
    }

    setQrFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  async function handleRefundSubmit(e: FormEvent) {
    e.preventDefault()
    setDialogError(null)

    if (!choice) {
      setDialogError('Choose how you want your refund')
      return
    }
    if (choice === 'online' && !qrFile && !accountNumber.trim()) {
      setDialogError('Upload your QR code or enter your account number')
      return
    }

    setBusy(true)

    let qrPath: string | null = null
    if (choice === 'online' && qrFile) {
      const extension = qrFile.name.split('.').pop()?.toLowerCase() ?? 'png'
      qrPath = `${userId}/${target.id}-${Date.now()}.${extension}`
      const { error: uploadError } = await supabase.storage
        .from('refund-qr')
        .upload(qrPath, qrFile, { contentType: qrFile.type })
      if (uploadError) {
        setDialogError(uploadError.message)
        setBusy(false)
        return
      }
    }

    const online = choice === 'online'
    const { error: rpcError } = await supabase.rpc('cancel_booking', {
      p_kind: target.kind,
      p_id: target.id,
      p_refund_method: choice,
      p_qr_path: qrPath,
      p_provider: online ? provider.trim() || null : null,
      p_account_name: online ? accountName.trim() || null : null,
      p_account_number: online ? accountNumber.trim() || null : null,
    })
    setBusy(false)

    if (rpcError) {
      setDialogError(rpcError.message)
      return
    }

    setRefundOpen(false)
    resetRefundForm()
    onChanged()
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-cream-50 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15'

  const choiceClass = (active: boolean) =>
    active
      ? 'bg-brand-gradient rounded-xl px-4 py-3 text-left text-sm font-bold text-navy-900'
      : 'rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-50'

  return (
    <div className="mt-4 border-t border-cream-200 pt-3">
      <p className="text-xs text-slate-500">
        You can cancel this booking until {formatDeadline(deadline)}.
      </p>
      <button
        type="button"
        onClick={openFlow}
        className="mt-2 inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
      >
        <XCircle className="h-4 w-4" />
        Cancel booking
      </button>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={confirmOpen}
        icon={XCircle}
        title="Cancel this booking?"
        message="Your booking will be cancelled and the time slot will be released. You have not paid yet, so there is nothing to refund."
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        loading={busy}
        onConfirm={handleUnpaid}
        onCancel={() => setConfirmOpen(false)}
      />

      {refundOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 px-4 py-6 backdrop-blur-sm">
            <form
              onSubmit={handleRefundSubmit}
              className="max-h-full w-full max-w-lg animate-fade-up overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-xl font-bold text-navy-900">
                  Cancel booking and request a refund
                </h2>
                <button
                  type="button"
                  onClick={closeRefund}
                  className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-navy-800"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="mt-3 text-sm text-slate-600">
                You paid{' '}
                <span className="font-bold text-navy-900">
                  {formatPeso(target.amount)}
                </span>
                . Your booking is cancelled right away and the time slot is
                released. Choose how you want your refund. The super admin
                reviews every refund request.
              </p>

              <p className="mt-5 text-sm font-medium text-navy-800">
                How do you want your refund?
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setChoice('onsite')}
                  className={choiceClass(choice === 'onsite')}
                >
                  Collect onsite
                  <span className="block text-xs font-medium opacity-80">
                    Get your money at the venue
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setChoice('online')}
                  className={choiceClass(choice === 'online')}
                >
                  Send to my account
                  <span className="block text-xs font-medium opacity-80">
                    GCash or bank, with your QR code
                  </span>
                </button>
              </div>

              {choice === 'onsite' && (
                <p className="mt-4 rounded-xl bg-cream-100 px-4 py-3 text-sm text-navy-800">
                  After your refund is approved, visit the venue to collect{' '}
                  {formatPeso(target.amount)}.
                </p>
              )}

              {choice === 'online' && (
                <div className="mt-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-medium text-navy-800">
                      Provider (optional)
                      <input
                        type="text"
                        list="refund-providers"
                        value={provider}
                        onChange={(e) => setProvider(e.target.value)}
                        maxLength={40}
                        placeholder="GCash, BDO..."
                        className={inputClass}
                      />
                      <datalist id="refund-providers">
                        {providers.map((name) => (
                          <option key={name} value={name} />
                        ))}
                      </datalist>
                    </label>
                    <label className="block text-sm font-medium text-navy-800">
                      Account name (optional)
                      <input
                        type="text"
                        value={accountName}
                        onChange={(e) => setAccountName(e.target.value)}
                        maxLength={80}
                        className={inputClass}
                      />
                    </label>
                  </div>

                  <label className="mt-4 block text-sm font-medium text-navy-800">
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

                  <p className="mt-4 text-sm font-medium text-navy-800">
                    Your QR code
                  </p>
                  <div className="mt-1 flex items-center gap-4">
                    <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-cream-50">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt="Your QR code"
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
                        {previewUrl ? 'Replace QR code' : 'Upload QR code'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFile}
                          className="hidden"
                        />
                      </label>
                      {previewUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setQrFile(null)
                            setPreviewUrl(null)
                          }}
                          className="flex items-center gap-1 text-sm font-medium text-red-600 transition hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    Upload your QR code, enter your account number, or both.
                  </p>
                </div>
              )}

              {dialogError && (
                <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                  {dialogError}
                </p>
              )}

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={closeRefund}
                  disabled={busy}
                  className="w-full rounded-xl border border-slate-200 py-3 font-semibold text-navy-800 transition hover:bg-cream-50"
                >
                  Keep booking
                </button>
                <button
                  type="submit"
                  disabled={busy || !choice}
                  className="bg-brand-gradient shadow-glow w-full rounded-xl py-3 font-display font-bold text-navy-900 transition hover:brightness-105 disabled:opacity-60"
                >
                  {busy ? 'Cancelling...' : 'Cancel and request refund'}
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}
    </div>
  )
}