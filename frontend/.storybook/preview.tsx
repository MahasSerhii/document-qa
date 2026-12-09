import type { Preview } from '@storybook/nextjs-vite' // @std-exception STD-46 — Storybook loads this file by the exact name preview.tsx

import { I18nProvider } from '../src/contexts/I18nContext'
import { SettingsProvider } from '../src/contexts/SettingsContext'
import { ToastProvider } from '../src/contexts/ToastContext'
import '../src/app/globals.css'

const preview: Preview = {
  decorators: [
    (Story) => (
      <I18nProvider>
        <SettingsProvider>
          <ToastProvider>
            <Story />
          </ToastProvider>
        </SettingsProvider>
      </I18nProvider>
    ),
  ],
  parameters: { layout: 'padded' },
}

export default preview
