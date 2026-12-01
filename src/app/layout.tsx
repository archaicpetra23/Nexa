import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Nexa - Sistem Informasi Casemix',
    template: '%s | Nexa',
  },
  description:
    'Sistem informasi rekam medis dan pengelolaan klaim casemix BPJS Kesehatan untuk RSUD.',
  applicationName: 'Nexa',
  icons: {
    icon: '/nexa-logo.svg',
  },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  )
}
