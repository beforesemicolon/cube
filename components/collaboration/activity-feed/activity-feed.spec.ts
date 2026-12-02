import { expect } from '@playwright/test'
import { componentContract } from '../../../tests/component-contract.js'
import type { ActivityFeed } from './index.js'

componentContract('cb-activity-feed', 'collaboration--activity-feed', async ({ host }) => {
    const list = host.getByRole('list', { name: 'Project activity' })
    await expect(list.getByRole('listitem')).toHaveCount(2)
    await expect(list.locator('time').first()).toHaveAttribute('datetime', '2026-11-29T12:00:00Z')
    const first = list.getByRole('listitem').first()
    await expect(first.locator('[part=separator]')).toHaveAttribute('aria-hidden', 'true')
    await expect(first.locator('[part=actor]')).toHaveCSS('font-weight', '600')
    await expect(first.locator('[part=timestamp]')).toHaveCSS('font-size', '12px')
    await expect(first.locator('[part=description]')).toHaveCSS('font-size', '12px')
    const actor = await first.locator('[part=actor]').boundingBox()
    const time = await first.locator('time').boundingBox()
    const description = await first.locator('[part=description]').boundingBox()
    expect(actor && time && description && time.x > actor.x &&
        time.y < actor.y + actor.height &&
        description.y >= Math.max(actor.y + actor.height, time.y + time.height)).toBe(true)
    await host.evaluate(node => {
        (node as ActivityFeed).items = [{ id: 'system', description: 'Automated check completed', timestampLabel: 'Just now' }]
    })
    await expect(list.locator('[part=separator]')).toHaveCount(0)
    await expect(list.locator('time')).toHaveText('Just now')
    await host.evaluate(node => { Object.assign(node, { items: [] } satisfies Partial<ActivityFeed>) })
    await expect(host.getByText('No activity')).toBeVisible()
})
