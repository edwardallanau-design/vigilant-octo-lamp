import { expect, test } from '@playwright/test'

test.describe('activity lifecycle (S3)', () => {
  test('create, pause, resume, complete, archive, unarchive — still done', async ({ page }) => {
    const uniqueName = `E2E lifecycle ${Date.now()}`

    await page.goto('/activities')

    await page.getByRole('button', { name: 'New activity' }).click()
    await page.getByLabel('Name').fill(uniqueName)
    await page.getByRole('button', { name: 'Create activity' }).click()

    const card = page.locator('[data-slot="card"]').filter({ hasText: uniqueName })
    await expect(card).toBeVisible()

    await card.getByRole('button', { name: 'Activity actions' }).click()
    await page.getByRole('menuitem', { name: 'Pause' }).click()
    await expect(card.getByText('Paused')).toBeVisible()

    await card.getByRole('button', { name: 'Activity actions' }).click()
    await page.getByRole('menuitem', { name: 'Resume' }).click()
    await expect(card.getByText('Active')).toBeVisible()

    await card.getByRole('button', { name: 'Activity actions' }).click()
    await page.getByRole('menuitem', { name: 'Complete' }).click()
    await expect(card.getByText('Done')).toBeVisible()

    await card.getByRole('button', { name: 'Activity actions' }).click()
    await page.getByRole('menuitem', { name: 'Archive' }).click()
    await expect(page.locator('[data-slot="card"]').filter({ hasText: uniqueName })).toHaveCount(0)

    await page.goto('/archive')
    const archivedCard = page.locator('[data-slot="card"]').filter({ hasText: uniqueName })
    await expect(archivedCard).toBeVisible()
    await expect(archivedCard.getByText('Done')).toBeVisible()

    await archivedCard.getByRole('button', { name: 'Activity actions' }).click()
    await page.getByRole('menuitem', { name: 'Unarchive' }).click()
    await expect(page.locator('[data-slot="card"]').filter({ hasText: uniqueName })).toHaveCount(0)

    await page.goto('/activities')
    const restoredCard = page.locator('[data-slot="card"]').filter({ hasText: uniqueName })
    await expect(restoredCard).toBeVisible()
    await expect(restoredCard.getByText('Done')).toBeVisible()
  })
})
