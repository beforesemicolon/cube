import { expect } from '@playwright/test'
import { componentContract } from '../../../tests/component-contract.js'
import type { KeyValuePairs } from './index.js'

componentContract('cb-key-value-pairs', 'data-display--key-value-pairs', async ({ page, host }) => {
    await expect(host.locator('dt').first()).toHaveText('Owner')
    await expect(host.getByRole('group', { name: 'Hosting' }).locator('dd')).toHaveText('United States')
    await host.evaluate(node => {
        Object.assign(node, { groups: [], items: [{ id: 'owner', label: 'Owner', value: 'Noah Williams' }] } satisfies Partial<KeyValuePairs>)
    })
    await expect(host.locator('dd')).toHaveText('Noah Williams')

    await host.evaluate(node => {
        node.style.inlineSize = '640px'
        Object.assign(node, {
            columns: 2,
            direction: 'stacked',
            items: [
                {
                    id: 'owner', label: 'Owner', value: 'Noah',
                    renderValue: ({ value }) => {
                        const link = document.createElement('a')
                        link.href = '#profile'
                        link.textContent = `Open ${value}'s profile`
                        return link
                    },
                },
                { id: 'retries', label: 'Retries', value: 0, renderValue: () => null },
            ],
            groups: [],
        } satisfies Partial<KeyValuePairs>)
    })
    const first = host.locator('[part=pair]').first()
    const second = host.locator('[part=pair]').nth(1)
    await expect(first.getByRole('link', { name: "Open Noah's profile" })).toBeVisible()
    await expect(second.locator('dd')).toHaveText('0')
    await expect(first.locator('dt')).toHaveCSS('font-size', '12px')
    await expect(first.locator('dd')).toHaveCSS('font-size', '12px')
    const label = await first.locator('dt').boundingBox()
    const value = await first.locator('dd').boundingBox()
    expect(label && value && value.y >= label.y + label.height && value.x === label.x).toBe(true)
    const firstBox = await first.boundingBox()
    const secondBox = await second.boundingBox()
    expect(firstBox && secondBox && secondBox.x > firstBox.x).toBe(true)

    await page.setViewportSize({ width: 375, height: 720 })
    await host.evaluate(node => { node.style.inlineSize = '100%' })
    await expect.poll(async () => {
        const firstBox = await first.boundingBox()
        const secondBox = await second.boundingBox()
        return firstBox && secondBox && firstBox.x === secondBox.x && secondBox.y > firstBox.y
    }).toBe(true)
})
