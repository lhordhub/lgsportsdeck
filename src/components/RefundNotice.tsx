import { CheckCircle2, Hourglass, XCircle } from 'lucide-react'
import type { RefundRow } from '../types/refund'

function formatPeso(value: number) {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export default function RefundNotice({ refund }: { refund: RefundRow }) {
  const amount = formatPeso(refund.amount)
  const onsite = refund.method === 'onsite'

  let tone = 'bg-gold-400/20 text-navy-800'
  let Icon = Hourglass
  let title = 'Refund requested'
  let text = onsite
    ? `You asked to collect ${amount} onsite. The super admin will review your request.`
    : `You asked for ${amount} to be sent to your account. The super admin will review your request.`

  if (refund.status === 'approved') {
    tone = 'bg-emerald-50 text-emerald-800'
    Icon = CheckCircle2
    title = 'Refund approved'
    text = onsite
      ? `Please collect ${amount} at the venue.`
      : `${amount} will be sent to the account you provided.`
  } else if (refund.status === 'rejected') {
    tone = 'bg-red-50 text-red-800'
    Icon = XCircle
    title = 'Refund not approved'
    text = 'Your booking stays cancelled. Please ask the club if you have questions.'
  }

  return (
    <div className={`mt-4 flex items-start gap-3 rounded-xl px-4 py-3 ${tone}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <p className="font-bold">{title}</p>
        <p className="text-sm">{text}</p>
        {refund.decision_note && (
          <p className="mt-1 text-sm font-semibold">
            Note from the super admin: {refund.decision_note}
          </p>
        )}
      </div>
    </div>
  )
}