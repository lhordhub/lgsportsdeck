import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import LoadingScreen from '../components/LoadingScreen'

export default function AuthCallback() {
  const { session, profile, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (loading) return

    if (!session || !profile) {
      navigate('/login', { replace: true })
      return
    }

    if (profile.role === 'superadmin') navigate('/superadmin', { replace: true })
    else if (profile.role === 'admin') navigate('/admin', { replace: true })
    else navigate('/player', { replace: true })
  }, [session, profile, loading, navigate])

  return <LoadingScreen message="Signing you in..." />
}