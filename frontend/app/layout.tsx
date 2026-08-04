import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { AppNavigation } from '@/components/app-navigation'
import './globals.css'

export const metadata: Metadata = {
  title: 'Minha Agenda | Gestão Acadêmica & Tarefas',
  description: 'Gerencie semestres, disciplinas, horários da UnB e priorização de tarefas com Score de Urgência',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#09090b',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" className="dark bg-background">
      <body className="antialiased">
        <AppNavigation>{children}</AppNavigation>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
