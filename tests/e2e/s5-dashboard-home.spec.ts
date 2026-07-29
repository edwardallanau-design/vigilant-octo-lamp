import { expect, test } from '@playwright/test'

test.describe('dashboard home (S5)', () => {
  test('seeded activities render on home; quick checkpoint updates the card', async ({ page }) => {
    const uniqueName = `E2E home ${Date.now()}`
    const note = `Where I am: ${uniqueName}`

    // Created active by default, so it must appear on Home without a manual
    // refresh (D9's revalidatePath('/') addition to createActivity).
    await page.goto('/activities')
    await page.getByRole('button', { name: 'New activity' }).click()
    await page.getByLabel('Name').fill(uniqueName)
    await page.getByRole('button', { name: 'Create activity' }).click()
    await expect(page.locator('[data-slot="card"]').filter({ hasText: uniqueName })).toBeVisible()

    await page.goto('/')

    const card = page.locator('[data-slot="card"]').filter({ hasText: uniqueName })
    await expect(card).toBeVisible()
    await expect(card.getByText('No checkpoint yet')).toBeVisible()

    // AC-2: quick-checkpoint from the Home card, one dialog, no navigation away.
    await card.getByRole('button', { name: 'Checkpoint' }).click()
    await page.getByLabel('Where I am').fill(note)
    await page.getByRole('button', { name: 'Save checkpoint' }).click()

    await expect(card.getByText(note)).toBeVisible()
  })
})
