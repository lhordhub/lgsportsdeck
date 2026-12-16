import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CircleHelp, ImageIcon, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/useAuth'
import { tutorialSteps } from './tutorialSteps'

function StepPhoto({ src, alt }: { src: string; alt: string }) {
  const [missing, setMissing] = useState(false)

  if (missing) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-orange-500/40 bg-cream-100 px-3 text-center text-slate-500">
        <ImageIcon className="h-8 w-8 text-orange-500" />
        <p className="text-sm font-semibold">Photo coming soon</p>
        <p className="text-xs">public{src}</p>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setMissing(true)}
      className="aspect-video w-full rounded-2xl border border-cream-200 bg-cream-100 object-contain"
    />
  )
}

export default function PlayerTutorial() {
  const { session, profile } = useAuth()
  const [index, setIndex] = useState(0)
  const [dontShow, setDontShow] = useState(false)
  const [closed, setClosed] = useState(false)
  const [reopened, setReopened] = useState(false)
  const bodyRef = useRef<HTMLDivElement>(null)

  const user = session?.user
  const skipKey = `tutorial-skipped:${user?.id}`
  const signInStamp = user?.last_sign_in_at ?? ''

  const isPlayer = profile?.role === 'player' && !!user
  const dismissed = !!user?.user_metadata.tutorial_done
  const autoOpen =
    !closed && !dismissed && sessionStorage.getItem(skipKey) !== signInStamp
  const open = isPlayer && (reopened || autoOpen)

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0)
  }, [index])

  if (!isPlayer) return null

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setIndex(0)
          setReopened(true)
        }}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-orange-500/30 bg-orange-500/10 py-3 text-sm font-bold text-navy-900 transition hover:border-orange-500 hover:bg-orange-500/15"
      >
        <CircleHelp className="h-4 w-4 text-orange-600" />
        How to play guide
      </button>
    )
  }

  const step = tutorialSteps[index]
  const last = index === tutorialSteps.length - 1

  function close(permanent: boolean) {
    sessionStorage.setItem(skipKey, signInStamp)
    setClosed(true)
    setReopened(false)
    // Saved on the account, so it also applies on the player's other devices.
    if (permanent && !dismissed) {
      void supabase.auth.updateUser({ data: { tutorial_done: true } })
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-3 backdrop-blur-sm"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close(dontShow)
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
        className="flex max-h-full w-full max-w-lg animate-fade-up flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="bg-court px-5 py-4">
          <div className="flex items-center justify-between text-sm text-gold-300">
            <p aria-live="polite">
              Step {index + 1} of {tutorialSteps.length}
            </p>
            <button
              type="button"
              autoFocus
              onClick={() => close(dontShow)}
              className="flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition hover:bg-white/10"
            >
              {reopened ? 'Close' : 'Skip'}
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 flex gap-1" aria-hidden="true">
            {tutorialSteps.map((item, i) => (
              <span
                key={item.title}
                className={`h-1.5 flex-1 rounded-full ${i <= index ? 'bg-brand-gradient' : 'bg-white/20'}`}
              />
            ))}
          </div>
        </div>

        <div ref={bodyRef} className="min-h-0 overflow-y-auto p-5">
          <StepPhoto key={step.image} src={step.image} alt={step.title} />
          <h2 id="tutorial-title" className="mt-4 text-2xl font-extrabold text-navy-900">
            {step.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{step.intro}</p>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-navy-800 marker:font-bold marker:text-orange-500">
            {step.steps.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ol>
          {step.note && (
            <p className="mt-3 rounded-xl bg-gold-400/20 px-3 py-2 text-sm text-navy-800">
              {step.note}
            </p>
          )}
        </div>

        <div className="border-t border-cream-200 p-4">
          {!dismissed && (
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={dontShow}
                onChange={(e) => setDontShow(e.target.checked)}
                className="h-4 w-4 accent-orange-500"
              />
              Don&apos;t show this again
            </label>
          )}
          <div className="mt-3 grid grid-cols-2 gap-3 first:mt-0">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
              className="rounded-xl border border-slate-200 bg-white py-3 font-semibold text-navy-800 transition hover:bg-cream-50 disabled:opacity-40"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => (last ? close(true) : setIndex(index + 1))}
              className="bg-brand-gradient shadow-glow rounded-xl py-3 font-display font-bold text-navy-900 transition hover:brightness-105"
            >
              {last ? 'Finish' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}