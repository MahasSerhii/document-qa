import { expect, test } from '@playwright/test'

const WELCOME_KEY = process.env.E2E_WELCOME_KEY ?? 'document-qa.welcome-dismissed'
const FACT = 'The vault door opens with the passphrase blue-heron-42.'
const QUESTION = 'What opens the vault door?'
const UNRELATED = 'Which stocks should I buy this year?'

test.beforeEach(async ({ page }) => {
  await page.addInitScript((key) => window.localStorage.setItem(key, 'true'), WELCOME_KEY)
  await page.goto('/')
})

test('upload a document, ask about it and open the citation', async ({ page }) => {
  await page.locator('input[type="file"]').setInputFiles({
    name: 'vault.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(`# Vault\n\n${FACT}\n`),
  })
  const row = page.locator('li').filter({ hasText: 'vault.md' })
  await expect(row.getByText('Ready')).toBeVisible({ timeout: 60_000 })

  const box = page.getByLabel('Your question')
  await box.fill(QUESTION)
  await box.press('Enter')

  await expect(page.getByText('blue-heron-42').first()).toBeVisible({ timeout: 60_000 })
  const citation = page.getByRole('button', { name: /^1$/ }).first()
  await expect(citation).toBeVisible()
})

test('refuses a question the documents cannot answer', async ({ page }) => {
  const box = page.getByLabel('Your question')
  await box.fill(UNRELATED)
  await box.press('Enter')
  await expect(page.getByText(/don't know based on these documents/i).first()).toBeVisible({
    timeout: 60_000,
  })
})
