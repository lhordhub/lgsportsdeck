import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from '../context/useAuth'

export function useGoogleStatus() {
  const { profile } = useAuth()
  const [hasGoogle, setHasGoogle] = useState<boolean | null>(null)

  useEffect(() => {
    let cancelled = false

    supabase.auth.getUserIdentities().then(({ data }) => {
      if (cancelled) return
      setHasGoogle(
        data?.identities.some((identity) => identity.provider === 'google') ??
          false,
      )
    })

    return () => {
      cancelled = true
    }
  }, [])

  const exempt = profile !== null && profile.role !== 'player'

  return {
    checking: hasGoogle === null && !exempt,
    linked: hasGoogle === true || exempt,
  }
}