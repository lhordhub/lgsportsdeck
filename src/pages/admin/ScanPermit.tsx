import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import jsQR from 'jsqr'
import { Camera, CameraOff, Keyboard } from 'lucide-react'
import DashboardHeader from '../../components/DashboardHeader'
import BackLink from '../../components/BackLink'
import { extractToken } from '../../lib/permit'
 import FaceScan from '../../components/FaceScan'

export default function ScanPermit() {
  const navigate = useNavigate()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const frameRef = useRef(0)

  const [faceMode, setFaceMode] = useState(false)
  const [running, setRunning] = useState(false)
  const [starting, setStarting] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const [manual, setManual] = useState('')
  const [manualError, setManualError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      cancelAnimationFrame(frameRef.current)
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [])

  function stopCamera() {
    cancelAnimationFrame(frameRef.current)
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setRunning(false)
  }

  function tick() {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    if (video.readyState >= 2 && video.videoWidth > 0) {
      const scale = Math.min(1, 640 / video.videoWidth)
      const width = Math.floor(video.videoWidth * scale)
      const height = Math.floor(video.videoHeight * scale)
      canvas.width = width
      canvas.height = height

      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (context) {
        context.drawImage(video, 0, 0, width, height)
        const image = context.getImageData(0, 0, width, height)
        const code = jsQR(image.data, width, height, {
          inversionAttempts: 'dontInvert',
        })

        if (code) {
          const token = extractToken(code.data)
          if (token) {
            stopCamera()
            navigate(`/admin/permit/${token}`)
            return
          }
          setHint('That QR code is not a court permit. Try another one.')
        }
      }
    }

    frameRef.current = requestAnimationFrame(tick)
  }

  async function startCamera() {
    setCameraError(null)
    setHint(null)

    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'The camera needs a secure address (https). It works on localhost and on your hosted site. You can type or paste the permit code below instead.',
      )
      return
    }

    setStarting(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      streamRef.current = stream

      const video = videoRef.current
      if (video) {
        video.srcObject = stream
        await video.play()
      }

      setRunning(true)
      frameRef.current = requestAnimationFrame(tick)
    } catch (failure) {
      const name = failure instanceof DOMException ? failure.name : ''
      setCameraError(
        name === 'NotAllowedError'
          ? 'Camera access was blocked. Allow the camera in your browser settings and try again.'
          : name === 'NotFoundError'
            ? 'No camera was found on this device.'
            : 'Could not start the camera.',
      )
    }
    setStarting(false)
  }

  function handleManual(e: FormEvent) {
    e.preventDefault()
    setManualError(null)

    const token = extractToken(manual)
    if (!token) {
      setManualError('That is not a valid permit code or link.')
      return
    }
    stopCamera()
    navigate(`/admin/permit/${token}`)
  }

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <BackLink to="/admin" />

        <div className="mt-4 animate-fade-up">
          <h1 className="text-3xl font-extrabold text-navy-900">
            Scan <span className="text-brand-gradient">Permit</span>
          </h1>
          <p className="mt-1 text-slate-500">
            Scan the renter&apos;s QR code to check their court entry permit.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            stopCamera()
            setFaceMode(!faceMode)
          }}
          className="mt-4 w-full rounded-xl border border-slate-200 bg-white py-3 font-semibold text-navy-800"
        >
          {faceMode ? 'Use QR scanner' : 'Use face verification'}
        </button>

        {faceMode && <FaceScan />}
        <section className={`${faceMode ? 'hidden' : ''} animate-fade-up mt-6 rounded-3xl border border-cream-200 bg-white p-5 shadow-sm`}>
          <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-3xl bg-navy-900">
            <video
              ref={videoRef}
              playsInline
              muted
              className="h-full w-full object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />

            {!running && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-slate-300">
                <CameraOff className="h-12 w-12 text-gold-400" />
                <p className="text-sm">The camera is off</p>
              </div>
            )}

            {running && (
              <div className="pointer-events-none absolute inset-8 animate-pulse rounded-3xl border-4 border-gold-400/80" />
            )}
          </div>

          {running ? (
            <button
              type="button"
              onClick={stopCamera}
              className="mx-auto mt-4 flex w-full max-w-md items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 font-semibold text-navy-800 transition hover:bg-cream-50"
            >
              Stop camera
            </button>
          ) : (
            <button
              type="button"
              onClick={startCamera}
              disabled={starting}
              className="bg-brand-gradient shadow-glow mx-auto mt-4 flex w-full max-w-md items-center justify-center gap-2 rounded-xl py-3 font-display font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-60"
            >
              <Camera className="h-5 w-5" />
              {starting ? 'Starting camera...' : 'Start scanning'}
            </button>
          )}

          {running && (
            <p className="mt-3 text-center text-sm text-slate-500">
              Hold the QR code inside the gold frame.
            </p>
          )}
          {hint && (
            <p className="mx-auto mt-3 max-w-md rounded-lg bg-gold-400/20 px-3 py-2 text-center text-sm text-navy-800">
              {hint}
            </p>
          )}
          {cameraError && (
            <p className="mx-auto mt-3 max-w-md rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {cameraError}
            </p>
          )}
        </section>

        <form
          onSubmit={handleManual}
          className="animate-fade-up mt-6 rounded-2xl border border-cream-200 bg-white p-5 shadow-sm"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-navy-900">
            <Keyboard className="h-4 w-4 text-orange-500" />
            No camera? Enter the permit code
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Paste the permit link or code from the renter&apos;s screen.
          </p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              placeholder="Permit code or link"
              className="w-full rounded-xl border border-slate-200 bg-cream-50 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15"
            />
            <button
              type="submit"
              className="rounded-xl bg-navy-900 px-6 py-3 font-semibold text-gold-400 transition hover:brightness-125"
            >
              Check
            </button>
          </div>
          {manualError && (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {manualError}
            </p>
          )}
        </form>
      </main>
    </div>
  )
}