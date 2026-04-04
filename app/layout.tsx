import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'NAT Global — Signal Intelligence Platform',
  description: 'Institutional-grade CRE demand intelligence. Know who needs space before they sign.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
