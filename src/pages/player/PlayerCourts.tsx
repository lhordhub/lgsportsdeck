import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Building2, Sun, Users } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import type { Court } from '../../types/court'
import DashboardHeader from '../../components/DashboardHeader'

function formatPeso(value: number) {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export default function PlayerCourts() {
  const [courts, setCourts] = useState<Court[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase
      .from('courts')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: true })
      .then(({ data, error: loadError }) => {
        if (loadError) setError(loadError.message)
        setCourts((data as Court[]) ?? [])
        setLoading(false)
      })
  }, [])

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Link
          to="/player"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-orange-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>

        <div className="mt-4 animate-fade-up">
          <h1 className="text-3xl font-extrabold text-navy-900">
            Pick your <span className="text-brand-gradient">Court</span>
          </h1>
          <p className="mt-1 text-slate-500">
            Rent a court for your group, or join an open play session.
          </p>
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        {loading ? (
          <p className="mt-8 text-slate-500">Loading...</p>
        ) : courts.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-orange-500/40 bg-white p-10 text-center">
            <p className="font-display text-lg font-bold text-navy-900">
              No courts available yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Please check back soon.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courts.map((court) => (
              <div
                key={court.id}
                className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <h2 className="text-lg font-bold text-navy-900">
                  {court.name}
                </h2>
                <div className="mt-1 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-cream-200 px-3 py-1 text-xs font-semibold text-orange-600">
                    {court.court_type === 'indoor' ? (
                      <Building2 className="h-3 w-3" />
                    ) : (
                      <Sun className="h-3 w-3" />
                    )}
                    {court.court_type === 'indoor' ? 'Indoor' : 'Outdoor'}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-navy-900/10 px-3 py-1 text-xs font-semibold text-navy-800">
                    <Users className="h-3 w-3" />
                    Up to 4 players
                  </span>
                </div>

                <p className="mt-3 min-h-10 text-sm text-slate-500">
                  {court.description ?? 'No description'}
                </p>

                <div className="mt-4 rounded-xl bg-cream-100 p-3 text-sm">
                  <p className="flex justify-between text-navy-800">
                    <span>Rental</span>
                    <span className="font-semibold">
                      {formatPeso(court.reserve_rate)} / hr
                    </span>
                  </p>
                </div>

                <Link
                  to={`/player/rent/${court.id}`}
                  className="bg-brand-gradient shadow-glow mt-4 block w-full rounded-xl py-3 text-center font-display font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105"
                >
                  Rent this court
                </Link>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}