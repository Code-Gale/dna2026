import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { getEnv } from '@/config/env'
import { getDbReady } from '@/lib/db'
import { Admin } from '@/models/Admin'
import type { AdminRole } from '@/lib/constants'

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET,
  session: { strategy: 'jwt', maxAge: 60 * 60 * 12 },
  pages: { signIn: '/admin/login' },
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) return null
          await getDbReady()
          const admin = await Admin.findOne({
            email: String(credentials.email).toLowerCase().trim(),
            active: true,
          })
          if (!admin) return null
          const valid = await bcrypt.compare(String(credentials.password), admin.passwordHash)
          if (!valid) return null
          await Admin.updateOne({ _id: admin._id }, { lastLoginAt: new Date() })
          return {
            id: admin._id.toString(),
            email: admin.email,
            name: admin.name,
            role: admin.role as AdminRole,
          }
        } catch (error) {
          console.error('[auth] authorize failed', error)
          return null
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: AdminRole }).role
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub || ''
        session.user.role = token.role as AdminRole
      }
      return session
    },
  },
})

export async function requireAdminSession() {
  const session = await auth()
  if (!session?.user?.id) return null
  return session
}

export function getAuthSecret() {
  return getEnv().AUTH_SECRET
}