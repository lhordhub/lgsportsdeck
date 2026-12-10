import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import FaceCamera from './FaceCamera'

export default function FaceSection() {
  const [saved, setSaved] = useState(false)
  const [open, setOpen] = useState(false)
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase.from('face_profiles').select('user_id').maybeSingle()
      .then(({ data }) => setSaved(!!data))
  }, [])

  async function save(descriptor: number[]) {
    const { error } = await supabase.from('face_profiles')
      .upsert({ descriptor, consented_at: new Date().toISOString() })
    setError(error?.message ?? null)
    if (!error) {
      setSaved(true)
      setOpen(false)
    }
  }

  async function remove() {
    const { data } = await supabase.auth.getUser()
    const { error } = await supabase.from('face_profiles').delete().eq('user_id', data.user?.id ?? '')
    setError(error?.message ?? null)
    if (!error) setSaved(false)
  }

  return (
    <section className="rounded-2xl border border-cream-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-navy-900">Face verification</h2>
      <p className="text-sm text-slate-500">
        {saved ? 'Your face is registered for court entry.' : 'Use your face as your court permit.'}
      </p>
      <label className="mt-3 flex gap-2 text-sm text-slate-600">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        I agree to store my face data (numbers, not a photo) to verify court entry. I can delete it anytime.
      </label>
      {open && consent ? (
        <FaceCamera facing="user" action="Save my face" onFace={save} />
      ) : (
        <button type="button" disabled={!consent} onClick={() => setOpen(true)} className="mt-3 rounded-xl bg-navy-900 px-4 py-2 font-semibold text-gold-400 disabled:opacity-50">
          {saved ? 'Retake face' : 'Add my face'}
        </button>
      )}
      {saved && (
        <button type="button" onClick={remove} className="ml-3 mt-3 text-sm font-semibold text-red-600">Delete face data</button>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </section>
  )
}
