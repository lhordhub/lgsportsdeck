import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { RotateCcw, ScrollText } from 'lucide-react'
import { supabase } from '../lib/supabase'

const MAX_LENGTH = 4000

const STARTER_RULES = [
  'Arrive on time. Your booking ends at the scheduled time, even if you arrive late.',
  'Show your QR permit to the court admin before you enter the court.',
  'Wear clean, non-marking court shoes. Bare feet, sandals, and shoes that mark the floor are not allowed.',
  'Only the players on your booking may use the court. Do not go over the maximum number of players for your court.',
  'Bring water only. No food, soft drinks, or alcohol on the court.',
  'No smoking or vaping in the court area.',
  'Take care of the equipment. Rented paddles and rackets must be returned in good condition, and damaged or lost items must be paid for.',
  'Keep the court and the surrounding area clean, and throw away your trash.',
  'Respect other players, staff, and neighbors. Keep noise down.',
  'Follow the instructions of the court staff. Anyone who breaks the rules may be asked to leave.',
]
  .map((rule, index) => `${index + 1}. ${rule}`)
  .join('\n')

export default function CourtRulesSection() {
  const [rules, setRules] = useState('')
  const [saved, setSaved] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('app_settings')
      .select('court_rules')
      .eq('id', 1)
      .single()
    const text = (data as { court_rules: string } | null)?.court_rules ?? ''
    setRules(text)
    setSaved(text)
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const text = rules.trim()
    if (text.length > MAX_LENGTH) {
      setError(`The rules must be ${MAX_LENGTH} characters or fewer`)
      return
    }

    setSaving(true)
    const { error: saveError } = await supabase
      .from('app_settings')
      .update({ court_rules: text, updated_at: new Date().toISOString() })
      .eq('id', 1)
    setSaving(false)

    if (saveError) {
      setError(saveError.message)
      return
    }

    setRules(text)
    setSaved(text)
    setSuccess('Court rules saved')
  }

  const lines = rules.split('\n').filter((line) => line.trim() !== '')
  const dirty = rules.trim() !== saved.trim()

  return (
    <section>
      <h2 className="text-xl font-bold text-navy-900">
        Court rules & <span className="text-brand-gradient">regulations</span>
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        These rules are added at the bottom of every booking email. Write one
        rule per line.
      </p>

      {loading ? (
        <p className="mt-6 text-slate-500">Loading...</p>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSave}
            className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/15 text-orange-600">
                <ScrollText className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-navy-900">Edit rules</h3>
                <p className="text-sm text-slate-500">
                  Changes apply to emails sent after you save
                </p>
              </div>
            </div>

            <textarea
              value={rules}
              onChange={(e) => setRules(e.target.value)}
              rows={16}
              aria-label="Court rules"
              className="mt-5 w-full rounded-xl border border-slate-200 bg-cream-50 px-3 py-3 text-sm leading-relaxed outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15"
            />
            <p
              className={`mt-1 text-right text-xs ${
                rules.length > MAX_LENGTH ? 'text-red-600' : 'text-slate-400'
              }`}
            >
              {rules.length} / {MAX_LENGTH}
            </p>

            {error && (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                {error}
              </p>
            )}
            {success && (
              <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {success}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving || !dirty}
                className="bg-brand-gradient shadow-glow rounded-xl px-6 py-3 font-display font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save rules'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRules(STARTER_RULES)
                  setSuccess(null)
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-50"
              >
                <RotateCcw className="h-4 w-4 text-orange-500" />
                Use starter rules
              </button>
            </div>
          </form>

          <div className="animate-fade-up h-fit rounded-2xl border border-cream-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-navy-900">
              How players see it
            </h3>
            <p className="text-sm text-slate-500">Preview of the email footer</p>

            <div className="mt-4 rounded-xl bg-cream-100 p-5">
              <p className="font-display text-base font-bold text-navy-900">
                Court rules and regulations
              </p>
              {lines.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  No rules yet. The rules section will not appear in the email.
                </p>
              ) : (
                <div className="mt-3 space-y-2 text-sm text-navy-800">
                  {lines.map((line, index) => (
                    <p key={index}>{line}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}