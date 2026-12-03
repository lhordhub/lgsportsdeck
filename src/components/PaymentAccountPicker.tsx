import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { PaymentAccount } from '../types/payment'

interface PaymentAccountPickerProps {
  accounts: PaymentAccount[]
  amount: number
}

function formatPeso(value: number) {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export default function PaymentAccountPicker({
  accounts,
  amount,
}: PaymentAccountPickerProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  if (accounts.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No payment account is available right now. Please contact the club, or
        ask about paying onsite.
      </p>
    )
  }

  const selected = accounts.find((a) => a.id === selectedId) ?? accounts[0]
  const qrUrl = selected.qr_path
    ? supabase.storage.from('gcash-qr').getPublicUrl(selected.qr_path).data
        .publicUrl
    : null

  async function handleCopy() {
    if (!selected.account_number) return
    try {
      await navigator.clipboard.writeText(selected.account_number)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div>
      <p className="text-sm font-semibold text-navy-900">
        Pay {formatPeso(amount)} to any account below
      </p>

      {accounts.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {accounts.map((account) => (
            <button
              key={account.id}
              type="button"
              onClick={() => {
                setSelectedId(account.id)
                setCopied(false)
              }}
              className={
                account.id === selected.id
                  ? 'bg-brand-gradient rounded-full px-4 py-2 text-sm font-bold text-navy-900'
                  : 'rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-navy-800 transition hover:border-orange-500'
              }
            >
              {account.provider}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row sm:items-start">
        {qrUrl && (
          <img
            src={qrUrl}
            alt={`${selected.provider} QR code`}
            className="h-44 w-44 shrink-0 rounded-xl border border-cream-200 bg-white object-contain"
          />
        )}

        <div className="min-w-0 text-sm text-navy-800">
          <p className="font-bold text-navy-900">{selected.provider}</p>
          {selected.account_name && (
            <p className="mt-1">
              Name:{' '}
              <span className="font-semibold">{selected.account_name}</span>
            </p>
          )}
          {selected.account_number && (
            <p className="mt-1 flex flex-wrap items-center gap-2">
              Number:{' '}
              <span className="font-display text-base font-bold tabular-nums">
                {selected.account_number}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-navy-800 transition hover:border-orange-500"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>
            </p>
          )}
          {selected.notes && (
            <p className="mt-2 text-xs text-slate-500">{selected.notes}</p>
          )}
          {qrUrl && (
            <p className="mt-2 text-xs text-slate-400">
              On a phone, take a screenshot of the QR code and open it in your
              payment app.
            </p>
          )}
          <p className="mt-2 text-xs text-slate-400">
            After paying, upload a screenshot of your receipt.
          </p>
        </div>
      </div>
    </div>
  )
}