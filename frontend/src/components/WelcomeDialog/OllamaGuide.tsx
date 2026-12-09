import { STACK_TIGHT } from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import {
  OLLAMA_DOWNLOAD_URL,
  OLLAMA_LIGHT_COMMAND,
  OLLAMA_PLATFORMS,
  OLLAMA_PULL_COMMANDS,
} from '@constants/welcome.constants'
import {
  WELCOME_CODE,
  WELCOME_DETAILS,
  WELCOME_DETAILS_BODY,
  WELCOME_DETAILS_SUMMARY,
  WELCOME_STEP_BODY,
  WELCOME_STEP_TITLE,
} from '@design-system/styles/welcome.styles'

const Commands = ({ lines }: { lines: string[] }) => (
  <pre className={WELCOME_CODE}>
    <code>{lines.join('\n')}</code>
  </pre>
)

export const OllamaGuide = () => {
  const { t } = useI18n()
  return (
    <details className={WELCOME_DETAILS}>
      <summary className={WELCOME_DETAILS_SUMMARY}>{t('welcome.ollama.title')}</summary>
      <div className={WELCOME_DETAILS_BODY}>
        <p className={WELCOME_STEP_BODY}>{t('welcome.ollama.intro')}</p>
        {OLLAMA_PLATFORMS.map((platform) => (
          <div key={platform.title} className={STACK_TIGHT}>
            <h4 className={WELCOME_STEP_TITLE}>{t(platform.title)}</h4>
            <p className={WELCOME_STEP_BODY}>
              {t(platform.body)}{' '}
              <a href={OLLAMA_DOWNLOAD_URL} target="_blank" rel="noreferrer" className="underline">
                ollama.com/download
              </a>
            </p>
            <Commands lines={platform.commands} />
          </div>
        ))}
        <div className={STACK_TIGHT}>
          <h4 className={WELCOME_STEP_TITLE}>{t('welcome.ollama.pull.title')}</h4>
          <p className={WELCOME_STEP_BODY}>{t('welcome.ollama.pull.body')}</p>
          <Commands lines={OLLAMA_PULL_COMMANDS} />
          <p className={WELCOME_STEP_BODY}>{t('welcome.ollama.light')}</p>
          <Commands lines={[OLLAMA_LIGHT_COMMAND]} />
          <p className={WELCOME_STEP_BODY}>{t('welcome.ollama.done')}</p>
        </div>
      </div>
    </details>
  )
}
