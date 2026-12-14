import { expect } from '@playwright/test'
import type { SplitButton } from './index.js'
import { componentContract } from '../../../tests/component-contract.js'

componentContract('cb-split-button', 'action--split-button', async ({ host }) => {
    const primary = host.locator('cb-button[part=primary]')
    const trigger = host.locator('cb-button[part=trigger]')
    const mainControl = primary.getByRole('button')
    const menuControl = trigger.getByRole('button')
    for (const variant of ['primary', 'secondary', 'ghost'] as const) {
        await host.evaluate((node, next) => node.setAttribute('variant', next), variant)
        await expect(primary).toHaveAttribute('variant', variant)
        await expect(trigger).toHaveAttribute('variant', variant)
        await expect.poll(async () => {
            const [main, menu] = await Promise.all(
                [mainControl, menuControl].map(control => control.evaluate(node => getComputedStyle(node).backgroundColor))
            )
            return main === menu
        }).toBe(true)
        if (variant === 'ghost')
            await expect(menuControl).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    }
    await host.evaluate(node => {
        Object.assign(node, { size: 'xs', iconOnly: true, iconOnlyAt: 'sm', wrap: true } satisfies Partial<SplitButton>)
    })
    for (const half of [primary, trigger]) await expect(half).toHaveAttribute('size', 'xs')
    await expect(primary).toHaveAttribute('icon-only', /.*/)
    await expect(primary).toHaveAttribute('icon-only-at', 'sm')
    await expect(primary).toHaveAttribute('wrap', /.*/)
    await host.evaluate(node => { Object.assign(node, {label: 'Release action', loading: true} satisfies Partial<SplitButton>) })
    await expect(mainControl).toBeDisabled()
})
