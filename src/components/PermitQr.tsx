import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { CheckCircle2, Download, Ticket, TimerOff } from 'lucide-react'
import { siteUrl } from '../lib/site'
import { supabase } from '../lib/supabase'

interface PermitQrProps {
  kind: 'rental' | 'open_play'
  token: string
  label: string
  startAt: string
  endAt: string
  checkedInAt: string | null
  now: number
}

const EARLY_MS = 30 * 60 * 1000

const copy = {
  rental: {
    title: 'Court entry permit',
    message:
      'Present this QR Code to court admin to have this as your permit to enter the court',
    expired: 'The rental time has already ended.',
    checkedIn: 'Your permit was used. Enjoy your game!',
    startWord: 'start time',
  },
  open_play: {
    title: 'Open play permit',
    message:
      'Present this QR Code to court admin to check in and join the open play queue',
    expired: 'The open play session has already ended.',
    checkedIn: 'You are checked in for open play. Get ready to play!',
    startWord: 'session start',
  },
} as const

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function PermitQr({
  kind,
  token,
  label,
  startAt,
  endAt,
  checkedInAt,
  now,
}: PermitQrProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)
  const text = copy[kind]
  const [hasFace, setHasFace] = useState(false)
  const [wantQr, setWantQr] = useState(false)

  useEffect(() => {
    supabase.from('face_profiles').select('user_id').maybeSingle()
      .then(({ data }) => setHasFace(!!data))
  }, [])

  const start = new Date(startAt).getTime()
  const end = new Date(endAt).getTime()
  const checkedIn = checkedInAt !== null
  const expired = !checkedIn && now > 0 && now > end
  const showQr = !checkedIn && !expired

  useEffect(() => {
    if (!showQr) return
    let cancelled = false

    const link = `${siteUrl()}/admin/permit/${token}`
    QRCode.toDataURL(link, {
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B1426', light: '#FFFFFF' },
    }).then((url) => {
      if (!cancelled) setDataUrl(url)
    })

    return () => {
      cancelled = true
    }
  }, [token, showQr])

  if (checkedIn && checkedInAt) {
    return (
      <div className="mt-4 flex items-start gap-3 rounded-xl bg-emerald-50 px-4 py-4 text-emerald-800">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-bold">Checked in at {formatTime(checkedInAt)}</p>
          <p className="text-sm">{text.checkedIn}</p>
        </div>
      </div>
    )
  }

  if (expired) {
    return (
      <div className="mt-4 flex items-start gap-3 rounded-xl bg-slate-100 px-4 py-4 text-slate-600">
        <TimerOff className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-bold">This permit has expired</p>
          <p className="text-sm">{text.expired}</p>
        </div>
      </div>
    )
  }

  const tooEarly = now > 0 && now < start - EARLY_MS
  if (hasFace && !wantQr) {
    return (
      <div className="mt-4 rounded-2xl border border-gold-400/50 bg-white p-4">
        <p className="font-bold text-navy-900">Face verification ready</p>
        <p className="text-sm text-slate-500">
          Let the court admin scan your face. {label}, {formatTime(startAt)} to {formatTime(endAt)}.
          Works from 30 minutes before the {text.startWord}.
        </p>
        <button type="button" onClick={() => setWantQr(true)} className="mt-2 text-sm font-semibold text-orange-600">
          Show QR instead
        </button>
      </div>
    )
  }

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-gold-400/50 bg-white shadow-sm">
      <div className="flex items-center gap-2 bg-navy-900 px-4 py-3 text-gold-400">
        <Ticket className="h-5 w-5" />
        <p className="font-display text-sm font-bold">{text.title}</p>
      </div>

      <div className="flex flex-col items-center gap-4 p-5 sm:flex-row sm:items-center">
        <div className="shrink-0 rounded-2xl border border-cream-200 bg-white p-2 shadow-lg">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={`${text.title} QR code for ${label}`}
              className="h-52 w-52"
            />
          ) : (
            <div className="flex h-52 w-52 items-center justify-center text-sm text-slate-400">
              Making your QR code...
            </div>
          )}
        </div>

        <div className="text-center sm:text-left">
          <p className="font-bold text-navy-900">{text.message}</p>
          <p className="mt-2 text-sm text-slate-500">
            {label}, {formatTime(startAt)} to {formatTime(endAt)}. Works once,
            from 30 minutes before the {text.startWord}.
          </p>
          {tooEarly && (
            <p className="mt-2 rounded-lg bg-gold-400/20 px-3 py-2 text-sm font-medium text-navy-800">
              Your permit becomes active at{' '}
              {formatTime(new Date(start - EARLY_MS).toISOString())}.
            </p>
          )}
          {dataUrl && (
            <a
              href={dataUrl}
              download={`${kind === 'rental' ? 'court' : 'open-play'}-permit-${token.slice(0, 8)}.png`}
              className="mt-3 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-50"
            >
              <Download className="h-4 w-4 text-orange-500" />
              Save QR image
            </a>
          )}
        </div>
      </div>
    </div>
  )
}