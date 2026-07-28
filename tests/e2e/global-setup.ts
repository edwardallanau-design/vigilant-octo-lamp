import path from 'node:path'
import { chromium, type FullConfig } from '@playwright/test'

export const STORAGE_STATE_PATH = path.join(__dirname, '.auth', 'owner.json')

async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use?.baseURL ?? 'http://localhost:3000'
  const passphrase = process.env.OWNER_PASSPHRASE
  if (!passphrase) {
    throw new Error('OWNER_PASSPHRASE must be set for Playwright global setup to sign in.')
  }

  const browser = await chromium.launch()
  const page = await browser.newPage({ baseURL })

  await page.goto('/login')
  await page.getByLabel('Passphrase').fill(passphrase)
  await page.getByRole('button', { name: /log in/i }).click()
  await page.waitForURL('/')

  await page.context().storageState({ path: STORAGE_STATE_PATH })
  await browser.close()
}

export default globalSetup
