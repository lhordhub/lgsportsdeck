import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  AtSign,
  Camera,
  Crown,
  Lock,
  ShieldCheck,
  User,
  UserRound,
} from 'lucide-react'
import { useAuth } from '../context/useAuth'
import { supabase } from '../lib/supabase'
import DashboardHeader from '../components/DashboardHeader'
import BackLink from '../components/BackLink'
import Avatar from '../components/Avatar'
import AvatarPicker from '../components/AvatarPicker'
import ChangePasswordForm from '../components/ChangePasswordForm'
import LinkGoogleSection from '../components/LinkGoogleSection'
import PasskeySection from '../components/PasskeySection'
import MyStatsCard from '../components/MyStatsCard'
import FaceSection from '../components/FaceSection'

const roleInfo = {
  superadmin: { label: 'Superuser', icon: Crown },
  admin: { label: 'Admin', icon: ShieldCheck },
  player: { label: 'Player', icon: User },
} as const

export default function AccountSettings() {
  const { profile, session, refreshProfile } = useAuth()
  const [username, setUsername] = useState(profile?.username ?? '')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [fullName, setFullName] = useState(profile?.full_name ?? '')
  const [nameError, setNameError] = useState<string | null>(null)
  const [nameSuccess, setNameSuccess] = useState<string | null>(null)
  const [nameLoading, setNameLoading] = useState(false)

  const canEditFullName =
    profile?.role === 'player' || profile?.role === 'superadmin'

  const backPath =
    profile?.role === 'superadmin'
      ? '/superadmin'
      : profile?.role === 'admin'
        ? '/admin'
        : '/player'

  const role = profile ? roleInfo[profile.role] : null
  const RoleIcon = role?.icon
  const displayName = profile?.full_name ?? profile?.username ?? ''
  const memberSince = session?.user.created_at
    ? new Date(session.user.created_at).toLocaleDateString('en-PH', {
        timeZone: 'Asia/Manila',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : null

  async function handleFullNameSubmit(e: FormEvent) {
    e.preventDefault()
    if (!profile || !canEditFullName) return
    setNameError(null)
    setNameSuccess(null)

    const next = fullName.trim().replace(/\s+/g, ' ')
    if (next.length < 2 || next.length > 60) {
      setNameError('Full name must be 2-60 characters')
      return
    }
    if (!/^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u.test(next)) {
      setNameError(
        'Full name can only have letters, spaces, periods, apostrophes and hyphens',
      )
      return
    }
    if (next === profile.full_name) {
      setNameError('That is already your full name')
      return
    }

    setNameLoading(true)
    // select() returns the saved row, so an update blocked by the
    // database is not reported as a success
    const { data, error: updateError } = await supabase
      .from('profiles')
      .update({ full_name: next })
      .eq('id', profile.id)
      .select('full_name')
      .maybeSingle()
    setNameLoading(false)

    if (updateError || data?.full_name !== next) {
      setNameError(updateError?.message ?? 'Your full name was not saved')
      return
    }

    await refreshProfile()
    setFullName(next)
    setNameSuccess('Full name updated')
  }

  async function handleUsernameSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const next = username.trim().toLowerCase()
    if (!/^[a-z0-9_]{3,20}$/.test(next)) {
      setError('Username must be 3-20 characters: letters, numbers, underscore')
      return
    }
    if (next === profile?.username) {
      setError('That is already your username')
      return
    }

    setLoading(true)
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ username: next })
      .eq('id', profile?.id ?? '')
    setLoading(false)

    if (updateError) {
      setError(
        updateError.code === '23505'
          ? 'Username is already taken'
          : updateError.message,
      )
      return
    }

    await refreshProfile()
    setUsername(next)
    setSuccess('Username updated')
  }

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <BackLink to={backPath} />

        <section className="animate-fade-up relative mt-4 overflow-hidden rounded-3xl border border-cream-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-gold-400/30 blur-2xl" />

          <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
            <div className="relative shrink-0">
              <span className="relative flex h-28 w-28 items-center justify-center">
                <span className="logo-ring animate-ring absolute -inset-1 rounded-full opacity-70 blur-md" />
                <span className="logo-ring animate-ring absolute inset-0 rounded-full" />
                <span className="absolute inset-1 block overflow-hidden rounded-full bg-white">
                  <Avatar
                    value={profile?.avatar}
                    name={displayName}
                    className="h-full w-full"
                    textClassName="text-4xl"
                  />
                </span>
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                aria-label="Change avatar"
                title="Change avatar"
                className="bg-brand-gradient absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-navy-900 shadow-lg transition hover:scale-110"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>

            <div>
              {role && RoleIcon && (
                <span className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-3 py-1 text-xs font-semibold text-gold-400">
                  <RoleIcon className="h-3 w-3" />
                  {role.label}
                </span>
              )}
              <h1 className="mt-2 text-3xl font-extrabold text-navy-900 sm:text-4xl">
                Account <span className="text-brand-gradient">Settings</span>
              </h1>
              <p className="mt-1 text-slate-500">
                @{profile?.username}
                {profile?.full_name ? ` · ${profile.full_name}` : ''}
              </p>
              {memberSince && (
                <p className="text-sm text-slate-400">
                  Member since {memberSince}
                </p>
              )}
            </div>
          </div>
        </section>
        <div className="mt-6">
          <MyStatsCard variant="full" />
        </div>
        <div className="mt-6 grid items-start gap-6 md:grid-cols-2">
          <section className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="bg-brand-gradient flex h-11 w-11 items-center justify-center rounded-xl text-navy-900">
                <UserRound className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-navy-900">Profile</h2>
                <p className="text-sm text-slate-500">Your name and username</p>
              </div>
            </div>

            {canEditFullName ? (
              <form onSubmit={handleFullNameSubmit} className="mt-5">
                <label className="block text-sm font-medium text-navy-800">
                  Full name
                  <div className="relative mt-1">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      maxLength={60}
                      autoComplete="name"
                      placeholder="Enter your full name"
                      className="w-full rounded-xl border border-slate-200 bg-cream-50 py-3 pl-11 pr-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15"
                    />
                  </div>
                </label>

                {nameError && (
                  <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                    {nameError}
                  </p>
                )}
                {nameSuccess && (
                  <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                    {nameSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={nameLoading}
                  className="bg-brand-gradient shadow-glow mt-4 w-full rounded-xl py-3 font-display text-base font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-60"
                >
                  {nameLoading ? 'Saving...' : 'Save full name'}
                </button>
              </form>
            ) : (
              <div className="mt-5">
                <p className="text-sm font-medium text-navy-800">Full name</p>
                <div className="mt-1 flex items-center gap-2 rounded-xl bg-cream-100 px-3 py-3 text-slate-600">
                  <Lock className="h-4 w-4 text-slate-400" />
                  {profile?.full_name ?? '-'}
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Full name can only be set when the account is created.
                </p>
              </div>
            )}

            <form onSubmit={handleUsernameSubmit}>
              <label className="mt-4 block text-sm font-medium text-navy-800">
                Username
                <div className="relative mt-1">
                  <AtSign className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-cream-50 py-3 pl-11 pr-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15"
                  />
                </div>
              </label>

              {error && (
                <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                  {error}
                </p>
              )}
              {success && (
                <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                  {success}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="bg-brand-gradient shadow-glow mt-6 w-full rounded-xl py-3 font-display text-base font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-60"
              >
                {loading ? 'Saving...' : 'Save username'}
              </button>
            </form>
          </section>

          <ChangePasswordForm />
        </div>

        <h2 className="mt-10 text-xl font-bold text-navy-900">
          Sign-in <span className="text-brand-gradient">methods</span>
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Add more ways to log in to your account.
        </p>

        <div className="mt-4 grid items-start gap-6 pb-10 md:grid-cols-2">
          <LinkGoogleSection />
          <PasskeySection />
          <FaceSection />
        </div>
      </main>

      {pickerOpen && <AvatarPicker onClose={() => setPickerOpen(false)} />}
    </div>
  )
}