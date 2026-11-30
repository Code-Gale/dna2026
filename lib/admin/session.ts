import { auth } from '@/auth'
import type { AdminRole } from '@/lib/constants'

export async function getAdminSession() {
  const session = await auth()
  if (!session?.user?.id) return null
  return {
    id: session.user.id,
    email: session.user.email || '',
    name: session.user.name || '',
    role: session.user.role as AdminRole,
  }
}