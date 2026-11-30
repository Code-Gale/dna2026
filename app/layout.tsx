import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Providers } from '@/components/providers'
import { getSiteUrl } from '@/lib/site'
import './globals.css'

const siteUrl = getSiteUrl()

const title = 'Lagos Province 38 Teenagers | Dinner & Awards Night 2026'
const description =
  'An evening of celebration, appreciation and togetherness. Join Lagos Province 38 Teenagers for Dinner & Awards Night 2026: Divinely Gifted, December 30 in Egbeda, Lagos.'

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title,
  description,
  applicationName: 'LP38AR DNA 2026',
  openGraph: {
    type: 'website',
    locale: 'en_NG',
    url: siteUrl,
    siteName: 'LP38AR Dinner & Awards Night 2026',
    title,
    description,
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    shortcut: '/icon.svg',
    apple: [{ url: '/apple-icon.svg', type: 'image/svg+xml' }],
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: '#350710',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Providers>
          {children}
        </Providers>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}