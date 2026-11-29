import { expect } from '@playwright/test'
import { componentContract } from '../../../tests/component-contract.js'
import type { KeyValuePairs } from './index.js'

componentContract('cb-key-value-pairs', 'data-display--key-value-pairs', async ({ host }) => {
    await expect(host.locator('dt').first()).toHaveText('Owner')
    await expect(host.getByRole('group', { name: 'Hosting' }).locator('dd')).toHaveText('United States')
    await host.evaluate(node => {
        Object.assign(node, { groups: [], items: [{ id: 'owner', label: 'Owner', value: 'Noah Williams' }] } satisfies Partial<KeyValuePairs>)
    })
    await expect(host.locator('dd')).toHaveText('Noah Williams')
})
