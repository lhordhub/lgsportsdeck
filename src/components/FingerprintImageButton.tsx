import { useState } from 'react'

interface FingerprintImageButtonProps {
  onClick: () => void
  disabled?: boolean
}

const IMAGE_SRC = '/fingerprint-login.png'
const SIZE = 'h-24 w-24'
const LABEL = 'Sign in with fingerprint or face'

export default function FingerprintImageButton({
  onClick,
  disabled = false,
}: FingerprintImageButtonProps) {
  const [missing, setMissing] = useState(false)

  return (
    <div className="mt-5 flex justify-center">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={LABEL}
        title={LABEL}
        style={{ animationDelay: '0.5s' }}
        className="group relative rounded-3xl p-1 outline-none transition duration-300 ease-out hover:-translate-y-1 focus-visible:ring-4 focus-visible:ring-orange-500/30 active:translate-y-0 active:scale-95 disabled:cursor-wait disabled:opacity-60 motion-safe:animate-slide-up"
      >
        <span className="bg-brand-gradient pointer-events-none absolute inset-0 rounded-3xl opacity-0 blur-xl transition duration-300 group-hover:opacity-40" />

        {missing ? (
          <span
            className={`${SIZE} relative flex flex-col items-center justify-center gap-1 break-all rounded-2xl border-2 border-dashed border-orange-500/50 bg-cream-50 px-2 text-center text-[9px] font-semibold leading-tight text-orange-600`}
          >
            Add your PNG
            <span className="font-normal text-slate-400">
              public/fingerprint-login.png
            </span>
          </span>
        ) : (
          <img
            src={IMAGE_SRC}
            alt=""
            draggable={false}
            onError={() => setMissing(true)}
            className={`${SIZE} relative select-none object-contain drop-shadow-lg transition duration-300 group-hover:scale-110`}
          />
        )}
      </button>
    </div>
  )
}