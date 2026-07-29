import { expect, test } from '@playwright/test'

test.describe('checkpoints (S4)', () => {
  test('capture from the card, see it on the card and on the detail page', async ({ page }) => {
    const uniqueName = `E2E checkpoint ${Date.now()}`
    const note = `Where I am: ${uniqueName}`

    await page.goto('/activities')

    await page.getByRole('button', { name: 'New activity' }).click()
    await page.getByLabel('Name').fill(uniqueName)
    await page.getByRole('button', { name: 'Create activity' }).click()

    const card = page.locator('[data-slot="card"]').filter({ hasText: uniqueName })
    await expect(card).toBeVisible()
    await expect(card.getByText('No checkpoint yet')).toBeVisible()

    // The <=2-interaction capture path (AC-1): open the dialog from the
    // card's own affordance, submit. Not the row menu, not the detail page.
    await card.getByRole('button', { name: 'Checkpoint' }).click()
    await page.getByLabel('Where I am').fill(note)
    await page.getByRole('button', { name: 'Save checkpoint' }).click()

    await expect(card.getByText(note)).toBeVisible()

    await card.getByRole('link', { name: uniqueName }).click()
    await page.waitForURL(/\/activities\/.+/)
    await expect(page.getByText(note)).toBeVisible()
  })
})
