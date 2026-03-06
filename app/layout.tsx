import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'RentFlow — Property Management',
  description: 'Manage your rental properties and find tenants easily.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
