import { expect, test } from '@playwright/test'
import type { FileQueue, FileQueueFileRequestDetail, FileQueueRemoveDetail } from './index.js'
import { componentContract } from '../../../tests/component-contract.js'

componentContract('cb-file-queue', 'form--file-queue', async ({ host }) => {
    await expect(host.getByRole('button', { name: 'Choose files' })).toBeVisible()
    await expect(host.locator('[part=name]').first()).toHaveCSS('font-size', '12px')
    await expect(host.locator('[part=name]').first()).toHaveCSS('font-family', /Inter.*sans-serif/)
    await expect(host.locator('cb-progress')).toBeVisible()
    await expect(host.locator('cb-progress [part=progress-heading]')).toHaveCount(0)
    const progress = host.getByRole('progressbar', { name: 'Uploading report.pdf' })
    await expect(progress).toHaveAttribute('value', '45')
    await host.evaluate(node => {
        const queue = node as FileQueue
        queue.items = queue.items.map((item) => ({ ...item, progress: undefined }))
        queue.pickerEnabled = false
    })
    await expect(progress).not.toHaveAttribute('value', /.+/)
    await expect(host.getByRole('button', { name: 'Choose files' })).toHaveCount(0)
})

test('queue reports selected files, then presents controlled progress, errors, and removal', async ({ page }) => {
    await page.goto('/tests/browser/module.html')
    await page.evaluate(async () => {
        const modulePath = '/components/index.ts'
        const queueModule = '/components/form/file-queue/index.ts'
        await import(modulePath)
        await import(queueModule)
        const queue = document.createElement('cb-file-queue') as FileQueue
        queue.accessibleLabel = 'Project uploads'
        queue.addEventListener('filesrequest', (event) => {
            const detail = (event as CustomEvent<FileQueueFileRequestDetail>).detail
            queue.items = detail.files.map((file, index) => ({
                id: String(index), name: file.name, file,
                ...(index === 1 ? { removable: false } : {}),
            }))
        })
        queue.addEventListener('removerequest', (event) => {
            const { id } = (event as CustomEvent<FileQueueRemoveDetail>).detail
            queue.items = queue.items.filter((item) => item.id !== id)
        })
        document.body.append(queue)
    })
    const host = page.locator('cb-file-queue')
    const picker = host.getByRole('button', { name: 'Choose files' })
    await expect(host.getByText('No files in the queue')).toBeVisible()
    const chooser = page.waitForEvent('filechooser')
    await picker.click()
    await (await chooser).setFiles([
        { name: 'cover.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>') },
        { name: 'archive.zip', mimeType: 'application/zip', buffer: Buffer.from('archive') },
    ])
    const local = host.getByRole('listitem').filter({ hasText: 'cover.svg' })
    const archive = host.getByRole('listitem').filter({ hasText: 'archive.zip' })
    await expect(local.getByText('Pending')).toBeVisible()
    await expect(local.locator('img')).toHaveAttribute('src', /^blob:/)
    await expect(local.locator('img')).toHaveAttribute('data-pending', 'false')
    await expect(archive.locator('[part="fallback-icon"]')).toHaveAttribute('name', 'archive')
    await expect(archive.getByRole('button', { name: 'Remove archive.zip' })).toHaveCount(0)

    await host.evaluate((node) => {
        const queue = node as FileQueue
        queue.items = queue.items.map((item) => item.id === '0'
            ? { ...item, status: 'uploading', progress: 42 }
            : { ...item, status: 'error', error: 'The archive is too large' })
    })
    await expect(local.getByRole('progressbar', { name: 'Uploading cover.svg' })).toHaveAttribute('value', '42')
    await expect(archive.getByText('The archive is too large')).toBeVisible()
    await host.evaluate((node) => {
        const queue = node as FileQueue
        queue.items = queue.items.map((item) => item.id === '0'
            ? { ...item, status: 'complete' }
            : item)
    })
    await expect(local.getByText('Complete')).toBeVisible()
    const localThumbnail = await local.locator('img').getAttribute('src')
    await local.getByRole('button', { name: 'Remove cover.svg' }).click()
    await expect(local).toHaveCount(0)
    if (!localThumbnail) throw new Error('Expected the local preview to have an object URL')
    expect(await page.evaluate(async (url) => {
        try { await fetch(url); return false } catch { return true }
    }, localThumbnail)).toBe(true)
    await host.evaluate((node) => { (node as FileQueue).disabled = true })
    await expect(picker).toBeDisabled()
})
