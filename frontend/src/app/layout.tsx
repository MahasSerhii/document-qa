import type { ReactNode } from 'react'

import type { Metadata, Viewport } from 'next'
import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'

import { I18nProvider } from '@contexts/I18nContext'
import { SettingsProvider } from '@contexts/SettingsContext'
import { ToastProvider } from '@contexts/ToastContext'

import './globals.css'

// @std-exception STD-51 — Next.js reads `metadata` by convention, it is never imported
export const metadata: Metadata = {
  title: 'Document Q&A',
  description: 'Ask questions about your documents and get answers with citations.',
}

// @std-exception STD-51 — Next.js reads `viewport` by convention, it is never imported
export const viewport: Viewport = { themeColor: '#04062e' }

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html
    lang="en"
    className={`${GeistSans.variable} ${GeistMono.variable}`}
    suppressHydrationWarning
  >
    <body>
      <I18nProvider>
        <SettingsProvider>
          <ToastProvider>{children}</ToastProvider>
        </SettingsProvider>
      </I18nProvider>
    </body>
  </html>
)

export default RootLayout
