export const CANCEL_WINDOW_MS = 24 * 60 * 60 * 1000

export interface CancelTarget {
  kind: 'rental' | 'open_play'
  id: string
  status: string
  paymentMethod: 'gcash' | 'onsite'
  receiptPath: string | null
  createdAt: string
  startAt: string
  checkedInAt: string | null
  amount: number
}

export type CancelState =
  | { kind: 'hidden' }
  | { kind: 'closed' }
  | { kind: 'open'; deadline: number; paid: boolean }

const ACTIVE = ['awaiting_payment', 'awaiting_confirmation', 'confirmed']

export function cancelState(target: CancelTarget, now: number): CancelState {
  if (now === 0) return { kind: 'hidden' }
  if (!ACTIVE.includes(target.status)) return { kind: 'hidden' }

  const start = new Date(target.startAt).getTime()
  if (target.checkedInAt || now >= start) return { kind: 'hidden' }

  const windowEnd = new Date(target.createdAt).getTime() + CANCEL_WINDOW_MS
  if (now > windowEnd) return { kind: 'closed' }

  const paid =
    target.amount > 0 &&
    ((target.paymentMethod === 'gcash' &&
      (target.receiptPath !== null || target.status === 'confirmed')) ||
      (target.paymentMethod === 'onsite' && target.status === 'confirmed'))

  return { kind: 'open', deadline: Math.min(windowEnd, start), paid }
}