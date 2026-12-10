import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import FaceCamera from './FaceCamera'

interface Match {
  token: string
  full_name: string | null
  username: string
  label: string
  start_at: string
}

export default function FaceScan() {
  const [matches, setMatches] = useState<Match[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function find(descriptor: number[]) {
    setMatches(null)
    const { data, error } = await supabase.rpc('match_face_permit', { p_descriptor: descriptor })
    setError(error?.message ?? null)
    if (!error) setMatches(data as Match[])
  }

  return (
    <section className="mx-auto mt-4 max-w-md">
      <FaceCamera facing="environment" action="Scan face" onFace={find} />
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {matches?.length === 0 && (
        <p className="mt-3 text-sm text-slate-600">No active booking matches this face. Try again or scan the QR.</p>
      )}
      {matches?.map((m) => (
        <Link key={m.token} to={`/admin/permit/${m.token}`} className="mt-3 block rounded-xl border border-cream-200 bg-white p-4">
          <p className="font-bold text-navy-900">{m.full_name ?? m.username}</p>
          <p className="text-sm text-slate-500">
            @{m.username} · {m.label} · {new Date(m.start_at).toLocaleTimeString('en-PH', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit' })}
          </p>
        </Link>
      ))}
    </section>
  )
}
