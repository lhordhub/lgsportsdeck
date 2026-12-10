import { useEffect, useRef, useState } from 'react'

let models: Promise<typeof import('@vladmandic/face-api')> | null = null
function loadFaceApi() {
  models ??= import('@vladmandic/face-api')
    .then(async (api) => {
      await Promise.all([
        api.nets.tinyFaceDetector.loadFromUri('/models'),
        api.nets.faceLandmark68Net.loadFromUri('/models'),
        api.nets.faceRecognitionNet.loadFromUri('/models'),
      ])
      return api
    })
    .catch((e) => {
      models = null
      throw e
    })
  return models
}

interface Props {
  facing: 'user' | 'environment'
  action: string
  onFace: (descriptor: number[]) => Promise<void>
}

export default function FaceCamera({ facing, action, onFace }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    const video = videoRef.current
    let stream: MediaStream | null = null
    let closed = false
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: { ideal: facing } } })
      .then((s) => {
        if (closed) return s.getTracks().forEach((t) => t.stop())
        stream = s
        if (video) video.srcObject = s
      })
      .catch(() => setMessage('Could not open the camera. Check permission.'))
    return () => {
      closed = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [facing])

  async function capture() {
    const video = videoRef.current
    if (!video || video.readyState < 2) return
    setBusy(true)
    setMessage(null)
    try {
      const api = await loadFaceApi()
      const faces = await api
        .detectAllFaces(video, new api.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptors()
      if (faces.length === 1) await onFace(Array.from(faces[0].descriptor))
      else setMessage('Make sure exactly one face is clearly visible.')
    } catch {
      setMessage('Face check failed. Please try again.')
    }
    setBusy(false)
  }

  return (
    <div className="mt-4">
      <video ref={videoRef} autoPlay playsInline muted className="aspect-square w-full rounded-2xl bg-navy-900 object-cover" />
      <button type="button" onClick={capture} disabled={busy} className="bg-brand-gradient mt-3 w-full rounded-xl py-3 font-bold text-navy-900 disabled:opacity-60">
        {busy ? 'Checking...' : action}
      </button>
      {message && <p className="mt-2 text-sm text-red-600">{message}</p>}
    </div>
  )
}
