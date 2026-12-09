import { expect, test } from '@playwright/test'

const FACT = 'The vault door opens with the passphrase blue-heron-42.'
const QUESTION = 'What opens the vault door?'
const UNRELATED = 'Which stocks should I buy this year?'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('upload a document, ask about it and open the citation', async ({ page }) => {
  await page.locator('input[type="file"]').setInputFiles({
    name: 'vault.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(`# Vault\n\n${FACT}\n`),
  })
  const row = page.locator('li').filter({ hasText: 'vault' })
  await expect(row.getByText('Ready')).toBeVisible({ timeout: 60_000 })

  const box = page.getByLabel('Your question')
  await box.fill(QUESTION)
  await box.press('Enter')

  await expect(page.getByText('blue-heron-42').first()).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText('Sources')).toBeVisible()
})

test('refuses a question the documents cannot answer', async ({ page }) => {
  const box = page.getByLabel('Your question')
  await box.fill(UNRELATED)
  await box.press('Enter')
  await expect(page.getByText(/don't know based on these documents/i).first()).toBeVisible({
    timeout: 60_000,
  })
})

test('shows which retrieval mode answered each question', async ({ page }) => {
  const box = page.getByLabel('Your question')
  const mode = page.getByLabel('Retrieval mode')
  const question = 'Which database stores the vectors?'

  await mode.selectOption({ label: 'Keyword' })
  await box.fill(question)
  await box.press('Enter')
  await expect(page.getByText(/Search: Keyword, \d+ passages checked/)).toBeVisible({
    timeout: 60_000,
  })

  await mode.selectOption({ label: 'Vector' })
  await box.fill(question)
  await box.press('Enter')
  await expect(page.getByText(/Search: Vector, \d+ passages checked/)).toBeVisible({
    timeout: 60_000,
  })
})

test('opens and closes the usage dialog and the quick guide', async ({ page }) => {
  await page.getByRole('button', { name: 'Usage' }).click()
  await expect(page.getByText('Token usage')).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).first().click()
  await expect(page.getByText('Token usage')).toBeHidden()

  await page.getByRole('button', { name: 'Quick guide' }).click()
  await expect(page.getByText('Welcome to Document Q&A')).toBeVisible()
})
