import { expect, test } from '@playwright/test'

const storyUrl = (name: string): string =>
    `http://127.0.0.1:6006/iframe.html?id=what-s-new-in-1-4--${name}&viewMode=story`

test('release workspace supports team selection and a collapsible activity panel', async ({ page }) => {
    await page.goto(storyUrl('project-workspace'))
    const team = page.locator('cb-presence')
    const panel = page.locator('cb-resizable-panel')
    await team.getByRole('button', { name: 'Add teammate' }).click()
    await team.getByRole('menuitem', { name: /Noah Williams/ }).click()
    await expect(page.getByText('Added Noah Williams', { exact: true })).toBeVisible()
    await team.getByRole('button', { name: 'Remove Noah Williams' }).click()
    await expect(page.getByText('Removed Noah Williams', { exact: true })).toBeVisible()
    await expect(page.getByText('Review launch copy', { exact: true })).toBeVisible()
    await panel.getByRole('button', { name: /collapse activity/i }).click()
    await expect(panel).toHaveAttribute('data-panel-collapsed', '')
    await panel.getByRole('button', { name: /expand activity/i }).click()
    await panel.getByRole('separator').press('ArrowLeft')
    await expect(panel.getByRole('separator')).toHaveAttribute('aria-valuenow', '306')

    const milestones = page.getByRole('group', { name: 'Project milestones' })
    await milestones.getByRole('textbox', { name: 'Milestone' }).fill('Check mobile layout')
    await milestones.getByRole('button', { name: 'Add milestone' }).click()
    await expect(milestones.getByText('Check mobile layout', { exact: true })).toBeVisible()

    const body = page.getByRole('region', { name: 'Project workspace' })
    const toolbar = page.locator('[slot="action-bar"]')
    const before = await toolbar.boundingBox()
    await body.evaluate(node => { node.scrollTop = node.scrollHeight })
    await expect.poll(() => body.evaluate(node => node.scrollTop)).toBeGreaterThan(0)
    expect((await toolbar.boundingBox())?.y).toBe(before?.y)

    await page.setViewportSize({ width: 390, height: 800 })
    await expect(panel).toHaveAttribute('data-resize-collapsed', '')
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('release files story shows shortcuts and updates the local file queue', async ({ page }) => {
    await page.goto(storyUrl('file-workflow'))
    const dropdown = page.locator('cb-dropdown')
    await dropdown.getByRole('button', { name: 'Actions', exact: true }).click()
    await expect(dropdown.locator('cb-shortcut')).toHaveCount(2)
    await dropdown.getByRole('menuitem', { name: /Preview files/ }).click()
    await expect(page.getByText('Selected: Preview files', { exact: true })).toBeVisible()
    await expect(page.locator('cb-file-browser cb-image')).toHaveCount(1)
    await expect(page.getByText('This file exceeds the upload limit.', { exact: true })).toBeVisible()

    const queue = page.locator('cb-file-queue')
    await queue.getByRole('button', { name: 'Remove Cover artwork.psd' }).click()
    await expect(queue.getByText('Cover artwork.psd', { exact: true })).toHaveCount(0)
    await queue.locator('input[type="file"]').setInputFiles({
        name: 'demo.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('demo'),
    })
    await expect(queue.getByText('demo.txt', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Reset queue' }).click()
    await expect(queue.getByText('Cover artwork.psd', { exact: true })).toBeVisible()
    await expect(queue.getByText('demo.txt', { exact: true })).toHaveCount(0)
})
