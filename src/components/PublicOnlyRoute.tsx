import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/useAuth'
import { homePathFor } from '../lib/roles'
import LoadingScreen from './LoadingScreen'

interface PublicOnlyRouteProps {
  children: ReactNode
}

export default function PublicOnlyRoute({ children }: PublicOnlyRouteProps) {
  const { session, profile, loading } = useAuth()

  if (loading) {
    return <LoadingScreen message="Loading..." />
  }

  if (session && profile) {
    return <Navigate to={homePathFor(profile.role)} replace />
  }

  return <>{children}</>
}