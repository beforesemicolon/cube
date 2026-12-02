import { expect, test } from '@playwright/test'
import type { FileBrowser } from './index.js'
import { componentContract } from '../../../tests/component-contract.js'

componentContract('cb-file-browser', 'data-display--file-browser', async ({ page, host }) => {
    const cardActions = host.locator('[data-id=logo] [part=entry-actions]')
    await expect(cardActions.locator('cb-icon[name=three-dots-vertical] svg')).toBeVisible()
    await cardActions.getByRole('button', { name: 'File actions' }).click()
    await expect(cardActions.getByRole('menuitem', { name: 'Move' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(cardActions.getByRole('menu')).toBeHidden()
    await host.evaluate(node => { Object.assign(node, {"query":"tokens"} satisfies Partial<FileBrowser>) })
    await expect(host.locator('[part~=entry]')).toHaveCount(1)
    await expect(host.getByText('tokens.json', { exact: true })).toBeVisible()
})

test('uses extension-specific icons without fetching unsupported originals and falls back after an image error', async ({ page }) => {
    let originalRequested = false
    await page.route('**/source.psd', (route) => {
        originalRequested = true
        return route.abort()
    })
    await page.route('**/preview-missing', (route) => route.fulfill({ status: 404 }))
    await page.route('**/generated-preview.png', (route) => route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="16"><rect width="32" height="16" fill="red"/></svg>',
    }))
    await page.goto('/tests/browser/module.html')
    await page.evaluate(async () => {
        const modulePath = '/components/index.ts'
        await import(modulePath)
        const host = document.createElement('cb-file-browser') as FileBrowser
        host.entries = [
            { id: 'psd', type: 'file', name: 'Source.PSD', thumbnail: '/source.psd' },
            { id: 'csv', type: 'file', name: 'Budget.csv' },
            { id: 'audio', type: 'file', name: 'Track.mp3' },
            { id: 'preview', type: 'file', name: 'Brand.psd', thumbnail: '/generated-preview.png' },
            { id: 'missing', type: 'file', name: 'Archive.zip', thumbnail: '/preview-missing' },
        ]
        document.body.append(host)
    })
    const fileBrowser = page.locator('cb-file-browser')
    const entry = (id: string) => fileBrowser.locator(`[part="entry-shell"][data-id="${id}"]`)
    await expect(entry('psd').locator('[part~="entry-icon"]')).toHaveAttribute('name', 'palette')
    await expect(entry('csv').locator('[part~="entry-icon"]')).toHaveAttribute('name', 'table')
    await expect(entry('audio').locator('[part~="entry-icon"]')).toHaveAttribute('name', 'file-audio')
    const generated = entry('preview').locator('cb-image img')
    await generated.scrollIntoViewIfNeeded()
    await expect(generated).toHaveAttribute('data-pending', 'false')
    await entry('missing').scrollIntoViewIfNeeded()
    await expect(entry('missing').locator('[part="fallback-icon"]')).toHaveAttribute('name', 'archive')
    expect(originalRequested).toBe(false)

    await fileBrowser.evaluate((node) => {
        const host = node as FileBrowser
        host.entries = host.entries.map((item) => item.id === 'missing'
            ? { ...item, thumbnail: '/generated-preview.png' }
            : item)
    })
    await expect(entry('missing').locator('cb-image img')).toHaveAttribute('data-pending', 'false')

    await fileBrowser.evaluate((node) => { (node as FileBrowser).view = 'table' })
    await expect(fileBrowser.getByRole('row').filter({ hasText: 'Budget.csv' }).locator('cb-icon[name="table"]')).toBeVisible()
})
