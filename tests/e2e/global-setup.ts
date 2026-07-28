import path from 'node:path'
import { chromium, type FullConfig } from '@playwright/test'
import { main as resetDb } from '../../scripts/db-reset'

export const STORAGE_STATE_PATH = path.join(__dirname, '.auth', 'owner.json')

async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use?.baseURL ?? 'http://localhost:3000'
  const passphrase = process.env.OWNER_PASSPHRASE
  if (!passphrase) {
    throw new Error('OWNER_PASSPHRASE must be set for Playwright global setup to sign in.')
  }

  // Every e2e run starts from a known, migrated + seeded local DB. db-reset.ts refuses to
  // run against any non-localhost host — that guard is now load-bearing (S2 plan risk note).
  await resetDb()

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
