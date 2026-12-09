import { LlmProviderId } from '@generated/constants/api.enums'
import type { ProviderOption } from '@generated/openapi'
import { fireEvent, render, screen } from '@testing-library/react'

import { I18nProvider } from '@contexts/I18nContext'

import { ModelField, type ModelFieldProps } from '@components/SettingsDialog/ModelField'

const OPTION: ProviderOption = {
  id: LlmProviderId.Anthropic,
  label: 'Claude',
  requiresKey: true,
  usesBaseUrl: false,
  available: true,
  models: [],
  defaultModel: '',
}

const MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5']

const renderField = (value: string, props: Partial<ModelFieldProps> = {}, onChange = vi.fn()) => {
  render(
    <I18nProvider>
      <ModelField
        id="model"
        option={OPTION}
        models={MODELS}
        value={value}
        onChange={onChange}
        {...props}
      />
    </I18nProvider>,
  )
  return onChange
}

describe('ModelField', () => {
  it('always lists every model, even when one is already chosen', () => {
    renderField('claude-haiku-5-5')
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Choose a model',
      'claude-haiku-5-5',
      'claude-sonnet-5-5',
      'Other (type a name)...',
    ])
  })

  it('shows a text box only after choosing "Other"', () => {
    const onChange = renderField('claude-haiku-5-5')
    expect(screen.queryByRole('textbox')).toBeNull()
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '__custom__' } })
    expect(screen.getByRole('textbox')).toBeTruthy()
    expect(onChange).toHaveBeenCalledWith('')
  })
  it('asks for the key before any model can be listed', () => {
    renderField('', { models: [], hasKey: false })
    expect(screen.getByText(/Enter your API key/)).toBeTruthy()
    expect(screen.getByRole('textbox')).toBeTruthy()
  })

  it('shows the loading note and the provider error', () => {
    renderField('', { models: [], loading: true })
    expect(screen.getByText('Loading your models...')).toBeTruthy()
  })

  it('shows why the list could not be loaded', () => {
    renderField('', { models: [], loadError: 'validation.apiKeyRejected' })
    expect(screen.getByText('The provider rejected this API key.')).toBeTruthy()
  })
})
