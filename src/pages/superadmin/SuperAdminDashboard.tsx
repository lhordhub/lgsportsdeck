import { useCallback, useEffect, useState } from 'react'
import { useRealtimeRefresh } from '../../hooks/useRealtimeRefresh'
import { useSearchParams } from 'react-router-dom'
import { Crown, MedalIcon, Siren, Trash2, TrendingUp, Users, Wallet, CalendarClock, LayoutGrid, ScrollText, Undo2,} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useNow } from '../../lib/useNow'
import { useAuth } from '../../context/useAuth'
import type { Profile } from '../../context/auth-context'
import CreateAdminForm from '../../components/CreateAdminForm'
import DashboardHeader from '../../components/DashboardHeader'
import ActivityCard from '../../components/ActivityCard'
import RevenueSection from '../../components/RevenueSection'
import PaymentSettingsSection from '../../components/PaymentSettingsSection'
import EmergencyContactsManager from '../../components/EmergencyContactsManager'
import { DonutCard, DonutChart } from '../../components/DonutChart'
import { PickleballBall, Shuttlecock } from '../../components/SportIcons'
import LiveClock from '../../components/LiveClock'
import RankingSettingsSection from '../../components/RankingSettingsSection'
import CourtsManager from '../../components/CourtsManager'
import ScheduleSection from '../../components/ScheduleSection'
import CourtRulesSection from '../../components/CourtRulesSection'
import RefundsManager from '../../components/RefundsManager'
import NotificationBadge from '../../components/NotificationBadge'

type TabKey =
  | 'users'
  | 'revenue'
  | 'ranking'
  | 'courts'
  | 'schedule'
  | 'payment'
  | 'refunds'
  | 'rules'
  | 'emergency'

const tabs: { key: TabKey; label: string; icon: LucideIcon }[] = [
  { key: 'users', label: 'Users', icon: Users },
  { key: 'revenue', label: 'Revenue', icon: TrendingUp },
  { key: 'ranking', label: 'Ranking', icon: MedalIcon },
  { key: 'courts', label: 'Courts', icon: LayoutGrid },
  { key: 'schedule', label: 'Schedule & pricing', icon: CalendarClock },
  { key: 'payment', label: 'Payment settings', icon: Wallet },
  { key: 'refunds', label: 'Refunds', icon: Undo2 },
  { key: 'rules', label: 'Court rules', icon: ScrollText },
  { key: 'emergency', label: 'Emergency contacts', icon: Siren },
]

function greetingFor(now: number) {
  if (now === 0) return 'Welcome'
  const hour =
    Number(
      new Date(now).toLocaleString('en-US', {
        timeZone: 'Asia/Manila',
        hour: 'numeric',
        hour12: false,
      }),
    ) % 24
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export default function SuperAdminDashboard() {
  const { profile } = useAuth()
  const now = useNow()
  const [searchParams, setSearchParams] = useSearchParams()
  const [accounts, setAccounts] = useState<Profile[]>([])
  const [playerCount, setPlayerCount] = useState(0)
  const [loadingList, setLoadingList] = useState(true)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [pendingRefunds, setPendingRefunds] = useState(0)
  const [liveTick, setLiveTick] = useState(0)

  useRealtimeRefresh(['refunds'], () => setLiveTick((t) => t + 1))

  const requested = searchParams.get('tab')
  const tab: TabKey = tabs.some((t) => t.key === requested)
    ? (requested as TabKey)
    : 'users'

  function selectTab(next: TabKey) {
    setSearchParams({ tab: next }, { replace: true })
  }

  const loadAccounts = useCallback(async () => {
    const [accountsResult, playersResult] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, username, full_name, role')
        .in('role', ['admin', 'superadmin'])
        .order('created_at', { ascending: true }),
      supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'player'),
    ])
    setAccounts((accountsResult.data as Profile[]) ?? [])
    setPlayerCount(playersResult.count ?? 0)
    setLoadingList(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAccounts()
  }, [loadAccounts])
  useRealtimeRefresh(['profiles'], loadAccounts)
  
  useEffect(() => {
    let cancelled = false

    function loadPending() {
      supabase
        .from('refunds')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending')
        .then(({ count }) => {
          if (!cancelled) setPendingRefunds(count ?? 0)
        })
    }

    loadPending()

      return () => {
        cancelled = true
      }
    }, [liveTick])

  async function handleDelete(account: Profile) {
    setDeleteError(null)
    if (
      !window.confirm(
        `Delete admin "${account.username}"? This cannot be undone.`,
      )
    ) {
      return
    }

    const { error } = await supabase.functions.invoke('delete-admin', {
      body: { user_id: account.id },
    })

    if (error) {
      let message = error.message
      const response = (error as { context?: Response }).context
      if (response) {
        try {
          const body = await response.json()
          if (body?.error) message = body.error
        } catch {
          message = error.message
        }
      }
      setDeleteError(message)
      return
    }

    await loadAccounts()
  }

  const adminCount = accounts.filter((a) => a.role === 'admin').length
  const superAdminCount = accounts.filter((a) => a.role === 'superadmin').length
  const totalUsers = accounts.length + playerCount

  const todayLabel =
    now > 0
      ? new Date(now).toLocaleDateString('en-PH', {
          timeZone: 'Asia/Manila',
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
      : ''

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <section className="animate-fade-up relative rounded-3xl border border-cream-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
            <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-gold-400/30 blur-2xl" />
          </div>

          <div className="pointer-events-none absolute -right-3 -top-5 z-10 flex items-start sm:-right-6 sm:-top-8">
            <Shuttlecock className="animate-float -mr-3 mt-4 h-16 w-16 rotate-25 drop-shadow-xl sm:-mr-5 sm:mt-6 sm:h-28 sm:w-28" />
            <PickleballBall className="animate-bounce-ball h-14 w-14 drop-shadow-xl sm:h-24 sm:w-24" />
          </div>

          <div className="relative pr-24 sm:pr-56">
            <span className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-3 py-1 text-xs font-semibold text-gold-400">
              <Crown className="h-3 w-3" />
              Superuser
            </span>
            <h1 className="mt-3 text-3xl font-extrabold text-navy-900 sm:text-4xl">
              {greetingFor(now)},{' '}
              <span className="text-brand-gradient">{profile?.username}</span>
            </h1>
            <p className="mt-1 text-slate-500">
              {todayLabel || 'Manage accounts and track revenue.'}
            </p>
            <div className="mt-3">
              <LiveClock />
            </div>
          </div>
        </section>

        <div
          role="tablist"
          aria-label="Super admin sections"
          className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3"
        >
          {tabs.map(({ key, label, icon: Icon }) => {
            const active = tab === key
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectTab(key)}
                className={`relative flex items-center justify-center gap-2 rounded-2xl border px-4 py-4 font-display text-sm font-bold transition sm:text-base ${
                  active
                    ? 'bg-brand-gradient shadow-glow border-transparent text-navy-900'
                    : 'border-cream-200 bg-white text-navy-800 shadow-sm hover:-translate-y-0.5 hover:border-orange-500/40 hover:shadow-lg'
                }`}
              >
                {key === 'refunds' && pendingRefunds > 0 && (
                  <NotificationBadge count={pendingRefunds} urgent />
                )}
                <Icon className="h-5 w-5 shrink-0" />
                {label}
              </button>
            )
          })}
        </div>

        <div key={tab} className="mt-6 animate-fade-up">
          {tab === 'users' && (
            <>
              <div className="grid gap-6 lg:grid-cols-2">
                <DonutCard
                  title="Users"
                  subtitle="Everyone on LG Sports Deck"
                  icon={Users}
                  tone="bg-gold-400/20 text-gold-600"
                >
                  <DonutChart
                    segments={[
                      { label: 'Players', value: playerCount, color: '#F5B301' },
                      { label: 'Admins', value: adminCount, color: '#FF6B1A' },
                      {
                        label: 'Superusers',
                        value: superAdminCount,
                        color: '#1A2A4A',
                      },
                    ]}
                    centerValue={String(totalUsers)}
                    centerLabel="Total users"
                  />
                </DonutCard>

                <CreateAdminForm onCreated={loadAccounts} />
              </div>

              <section className="mt-8">
                <h2 className="text-xl font-bold text-navy-900">
                  Admin accounts
                </h2>
                {deleteError && (
                  <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                    {deleteError}
                  </p>
                )}
                {loadingList ? (
                  <p className="mt-4 text-slate-500">Loading...</p>
                ) : (
                  <div className="mt-4 overflow-hidden rounded-2xl border border-cream-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-navy-900 text-slate-200">
                          <tr>
                            <th className="px-4 py-3 font-medium">Username</th>
                            <th className="px-4 py-3 font-medium">Name</th>
                            <th className="px-4 py-3 font-medium">Role</th>
                            <th className="px-4 py-3 font-medium"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {accounts.map((account) => (
                            <tr
                              key={account.id}
                              className="border-t border-cream-200 transition hover:bg-cream-50"
                            >
                              <td className="px-4 py-3 font-medium text-navy-900">
                                {account.username}
                              </td>
                              <td className="px-4 py-3 text-slate-600">
                                {account.full_name ?? '-'}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={
                                    account.role === 'superadmin'
                                      ? 'rounded-full bg-gold-400/25 px-3 py-1 text-xs font-semibold text-gold-600'
                                      : 'rounded-full bg-orange-500/15 px-3 py-1 text-xs font-semibold text-orange-600'
                                  }
                                >
                                  {account.role === 'superadmin'
                                    ? 'Super admin'
                                    : 'Admin'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                {account.role === 'admin' && (
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(account)}
                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-red-600 transition hover:bg-red-50"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Delete
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}

          {tab === 'revenue' && (
            <>
              <div className="grid gap-6 lg:grid-cols-2">
                <ActivityCard />
              </div>
              <RevenueSection />
            </>
          )}

          {tab === 'ranking' && <RankingSettingsSection />}

          {tab === 'courts' && <CourtsManager />}

          {tab === 'schedule' && <ScheduleSection />}

          {tab === 'rules' && <CourtRulesSection />}

          {tab === 'payment' && <PaymentSettingsSection />}

          {tab === 'refunds' && (
            <RefundsManager onPendingCount={setPendingRefunds} />
          )}

          {tab === 'emergency' && <EmergencyContactsManager />}
        </div>
      </main>
    </div>
  )
}