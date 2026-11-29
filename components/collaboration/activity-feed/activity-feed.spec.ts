import { expect } from '@playwright/test'
import { componentContract } from '../../../tests/component-contract.js'
import type { ActivityFeed } from './index.js'

componentContract('cb-activity-feed', 'collaboration--activity-feed', async ({ host }) => {
    const list = host.getByRole('list', { name: 'Project activity' })
    await expect(list.getByRole('listitem')).toHaveCount(2)
    await expect(list.locator('time').first()).toHaveAttribute('datetime', '2026-11-29T12:00:00Z')
    await host.evaluate(node => { Object.assign(node, { items: [] } satisfies Partial<ActivityFeed>) })
    await expect(host.getByText('No activity')).toBeVisible()
})
