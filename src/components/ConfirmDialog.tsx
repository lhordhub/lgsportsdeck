import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { LucideIcon } from 'lucide-react'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  cancelLabel?: string
  icon: LucideIcon
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  icon: Icon,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !loading) onCancel()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, loading, onCancel])

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 px-4 backdrop-blur-sm"
      onClick={() => {
        if (!loading) onCancel()
      }}
      role="presentation"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm animate-fade-up rounded-3xl bg-white p-6 text-center shadow-2xl"
      >
        <span className="bg-brand-gradient shadow-glow mx-auto flex h-16 w-16 items-center justify-center rounded-full text-navy-900">
          <Icon className="h-7 w-7" />
        </span>

        <h2
          id="confirm-title"
          className="mt-4 text-xl font-extrabold text-navy-900"
        >
          {title}
        </h2>
        <p id="confirm-message" className="mt-1 text-sm text-slate-500">
          {message}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            disabled={loading}
            className="rounded-xl border border-slate-200 bg-white py-3 font-semibold text-navy-800 transition hover:bg-cream-50 disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="bg-brand-gradient shadow-glow rounded-xl py-3 font-display font-bold text-navy-900 transition hover:brightness-105 disabled:opacity-60"
          >
            {loading ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}