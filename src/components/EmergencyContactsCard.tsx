import { useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../hooks/useRealtimeRefresh'
import { Phone, Siren } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { toTelHref } from '../lib/phone'

interface Contact {
  id: string
  label: string
  name: string | null
  phone: string
}

export default function EmergencyContactsCard() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [liveTick, setLiveTick] = useState(0)

  useRealtimeRefresh(['emergency_contacts'], () => setLiveTick((t) => t + 1))

  useEffect(() => {
    let cancelled = false

    supabase
      .from('emergency_contacts')
      .select('id, label, name, phone')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (!cancelled) setContacts((data as Contact[]) ?? [])
      })

    return () => {
      cancelled = true
    }
  }, [liveTick])

  if (contacts.length === 0) return null

  return (
    <section className="animate-fade-up mt-6 overflow-hidden rounded-3xl border border-red-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 bg-red-50 px-6 py-4">
        <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-red-500 text-white">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-xl bg-red-500 opacity-30" />
          <Siren className="relative h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-navy-900">
            Emergency <span className="text-red-600">contacts</span>
          </h2>
          <p className="text-sm text-slate-500">
            In an emergency, tap Call to ring the number right away.
          </p>
        </div>
      </div>

      <ul className="grid gap-3 p-6 sm:grid-cols-2 lg:grid-cols-3">
        {contacts.map((contact) => (
          <li
            key={contact.id}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-cream-200 bg-cream-50 p-4"
          >
            <div className="min-w-0">
              <p className="font-bold text-navy-900">{contact.label}</p>
              {contact.name && (
                <p className="text-sm text-slate-500">{contact.name}</p>
              )}
              <p className="mt-1 font-display text-lg font-bold tabular-nums text-navy-800">
                {contact.phone}
              </p>
            </div>

            <a
              href={toTelHref(contact.phone)}
              aria-label={`Call ${contact.label} at ${contact.phone}`}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 font-display text-base font-bold text-white shadow-lg shadow-red-500/30 transition hover:-translate-y-0.5 hover:bg-red-600"
            >
              <Phone className="h-5 w-5" />
              Call
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}