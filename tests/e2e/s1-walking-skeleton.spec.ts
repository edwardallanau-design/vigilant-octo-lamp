import { expect, test } from '@playwright/test'

test.use({ storageState: { cookies: [], origins: [] } })

test.describe('walking skeleton (S1)', () => {
  test('unauthenticated visit redirects to login', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('health endpoint stays public without a session', async ({ request }) => {
    const response = await request.get('/api/health')
    expect(response.status()).toBe(200)
    await expect(response.json()).resolves.toEqual({ status: 'ok' })
  })

  test('wrong passphrase shows an error and stays on login', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Passphrase').fill('definitely-the-wrong-passphrase')
    await page.getByRole('button', { name: /log in/i }).click()

    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })

  test('correct passphrase logs in, and the session survives a reload', async ({ page }) => {
    const passphrase = process.env.OWNER_PASSPHRASE
    if (!passphrase) throw new Error('OWNER_PASSPHRASE must be set to run this test.')

    await page.goto('/login')
    await page.getByLabel('Passphrase').fill(passphrase)
    await page.getByRole('button', { name: /log in/i }).click()

    await expect(page).toHaveURL('/')

    await page.reload()
    await expect(page).toHaveURL('/')
  })
})
