'use client'

import { PAGE_CONTAINER, TWO_COLUMN_GRID } from '@design-system'

import { FeedbackPrompt } from '@components/FeedbackPrompt/FeedbackPrompt'
import { SettingsDialog } from '@components/SettingsDialog/SettingsDialog'
import { SiteFooter } from '@components/SiteFooter/SiteFooter'
import { WelcomeDialog } from '@components/WelcomeDialog/WelcomeDialog'
import { DocumentPreviewProvider } from '@contexts/DocumentPreviewContext'
import { useChat } from '@hooks/useChat'
import { useDocuments } from '@hooks/useDocuments'
import { useModelOptions } from '@hooks/useModelOptions'
import { useSettingsPanel } from '@hooks/useSettingsPanel'
import { useWelcome } from '@hooks/useWelcome'

import { ChatCard } from './ChatCard'
import { DocumentsCard } from './DocumentsCard'
import { HomeHeader } from './HomeHeader'

export const HomeScreen = () => {
  const docs = useDocuments()
  const chat = useChat()
  const { options, error: optionsError } = useModelOptions()
  const settings = useSettingsPanel()
  const welcome = useWelcome()

  return (
    <DocumentPreviewProvider documents={docs.documents}>
      <main className={PAGE_CONTAINER}>
        <HomeHeader onOpenGuide={welcome.open} />
        <div className={TWO_COLUMN_GRID}>
          <DocumentsCard docs={docs} />
          <ChatCard chat={chat} options={options} onConfigure={settings.open} />
        </div>
        <SettingsDialog
          open={settings.isOpen}
          onClose={settings.close}
          options={options}
          loadFailed={Boolean(optionsError)}
          preset={settings.preset}
        />
        <WelcomeDialog
          open={welcome.isOpen}
          onClose={welcome.close}
          onConfigure={() => settings.open()}
        />
        <FeedbackPrompt isBusy={chat.isStreaming} />
        <SiteFooter />
      </main>
    </DocumentPreviewProvider>
  )
}
