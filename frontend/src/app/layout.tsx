import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { site } from '../config/site'

export const metadata: Metadata = {
  title: site.name,
  description: site.tagline,
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="es-SV">
      <body>{children}</body>
    </html>
  )
}
