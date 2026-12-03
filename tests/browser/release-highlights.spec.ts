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

test('release typography story demonstrates the default text and choice sizes', async ({ page }) => {
    await page.goto(storyUrl('typography-and-choices'))
    await expect(page.getByText('Your preferences apply to all projects in this workspace.')).toHaveCSS('font-size', '14px')
    const tab = page.getByRole('tab', { name: 'Notifications' })
    await expect(tab.locator('[part=tab-label]')).toHaveCSS('font-size', '14px')
    await expect(tab.locator('[part=tab-description]')).toHaveCSS('font-size', '10.2px')
    await expect(page.getByRole('textbox')).toHaveCSS('font-size', '14px')
    await expect(page.getByRole('spinbutton', { name: 'Width in a 50px column' })).toHaveValue('48')
    await expect(page.getByRole('checkbox', { name: 'Default' })).toHaveCSS('width', '28px')
    await expect(page.getByRole('checkbox', { name: 'Large' })).toHaveCSS('width', '36px')
    await page.getByRole('tab', { name: 'Security' }).click()
    await expect(page.getByText('Manage who can access the workspace.')).toBeVisible()
})

test('custom key-value content can be interactive beside plain values', async ({ page }) => {
    await page.goto('http://127.0.0.1:6006/iframe.html?id=data-display--key-value-pairs-custom-values&viewMode=story')
    await expect(page.getByText('Healthy', { exact: true })).toBeVisible()
    await expect(page.getByText('4', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Show schedule' }).click()
    await expect(page.getByText('Sunday, 02:00–04:00 UTC')).toBeVisible()
    await page.getByRole('button', { name: 'Hide schedule' }).click()
    await expect(page.getByText('Sunday, 02:00–04:00 UTC')).toBeHidden()
})

test('dropdown Storybook example shows trigger and menu icons with shortcuts', async ({ page }) => {
    await page.goto('http://127.0.0.1:6006/iframe.html?id=overlay--dropdown&viewMode=story')
    const dropdown = page.locator('cb-dropdown[data-story-component]')
    const trigger = dropdown.getByRole('button', { name: 'Project actions' })
    await expect(dropdown.locator('cb-icon[name=three-dots-vertical] svg')).toBeVisible()
    await trigger.click()
    const menu = dropdown.getByRole('menu')
    await expect(menu.getByRole('menuitem', { name: 'Edit project' }).locator('cb-icon[name=pencil] svg')).toBeVisible()
    await expect(menu.locator('cb-shortcut')).toHaveCount(2)
    await expect(menu.getByRole('menuitem', { name: 'Archive project' })).toBeDisabled()
})
