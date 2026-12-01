import type { Role } from '../context/auth-context'

export function homePathFor(role: Role) {
  if (role === 'superadmin') return '/superadmin'
  if (role === 'admin') return '/admin'
  return '/player'
}