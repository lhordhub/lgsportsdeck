import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/useAuth'
import type { Role } from '../context/auth-context'
import LoadingScreen from './LoadingScreen'

interface ProtectedRouteProps {
  allowedRoles: Role[]
  children: ReactNode
}

export default function ProtectedRoute({
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  const { session, profile, loading } = useAuth()

  if (loading) {
    return <LoadingScreen message="Loading..." />
  }

  if (!session || !profile) {
    return <Navigate to="/login" replace />
  }

  if (!allowedRoles.includes(profile.role)) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}