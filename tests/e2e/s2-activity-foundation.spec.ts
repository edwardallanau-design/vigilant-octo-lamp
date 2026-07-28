import { expect, test } from '@playwright/test'

test.describe('activity foundation (S2)', () => {
  test('create an activity, then edit it, and see the update reflected', async ({ page }) => {
    const uniqueName = `E2E activity ${Date.now()}`
    const updatedName = `${uniqueName} (edited)`

    await page.goto('/activities')

    await page.getByRole('button', { name: 'New activity' }).click()
    await page.getByLabel('Name').fill(uniqueName)
    await page.getByRole('button', { name: 'Create activity' }).click()

    await expect(page.getByText(uniqueName, { exact: true })).toBeVisible()

    const card = page.locator('[data-slot="card"]').filter({ hasText: uniqueName })
    await card.getByRole('button', { name: 'Activity actions' }).click()
    await page.getByRole('menuitem', { name: 'Edit' }).click()

    await page.getByLabel('Name').fill(updatedName)
    await page.getByRole('button', { name: 'Save changes' }).click()

    await expect(page.getByText(updatedName, { exact: true })).toBeVisible()
    await expect(page.getByText(uniqueName, { exact: true })).not.toBeVisible()
  })
})
