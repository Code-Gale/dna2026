'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'

const links = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/registrations', label: 'Registrations' },
  { href: '/admin/payments', label: 'Payments' },
  { href: '/admin/check-in', label: 'Check-in' },
  { href: '/admin/settings', label: 'Settings' },
  { href: '/admin/admins', label: 'Admins' },
]

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <p className="admin-brand">LP38AR Admin</p>
        <nav className="admin-nav" aria-label="Admin navigation">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={pathname === link.href ? 'active' : ''}>
              {link.label}
            </Link>
          ))}
          <button type="button" onClick={() => signOut({ callbackUrl: '/admin/login' })}>Sign out</button>
        </nav>
      </aside>
      <main className="admin-main">{children}</main>
    </div>
  )
}