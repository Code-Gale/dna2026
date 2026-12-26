'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'

const links = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/registrations', label: 'Registrations' },
  { href: '/admin/tables', label: 'Tables' },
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
        <p className="admin-brand">
          <span className="admin-brand-mark">38</span>
          <span>LP38AR Admin</span>
        </p>
        <nav className="admin-nav" aria-label="Admin navigation">
          {links.map((link) => {
            const active =
              link.href === '/admin' ? pathname === '/admin' : pathname === link.href || pathname.startsWith(`${link.href}/`)
            return (
              <Link key={link.href} href={link.href} className={active ? 'active' : ''}>
                {link.label}
              </Link>
            )
          })}
          <button type="button" onClick={() => signOut({ callbackUrl: '/admin/login' })}>Sign out</button>
        </nav>
      </aside>
      <main className="admin-main">{children}</main>
    </div>
  )
}