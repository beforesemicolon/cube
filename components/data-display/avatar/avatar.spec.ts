import { expect, test } from '@playwright/test'
import type { Avatar } from './index.js'
import { componentContract } from '../../../tests/component-contract.js'

componentContract('cb-avatar', 'data-display--avatar', async ({ host }) => {
    const surface = host.locator('[part~=surface]')
    await expect(surface).toHaveCSS('border-radius', '50%')
    await host.evaluate(node => { Object.assign(node, { name: 'Release User', src: '', initials: '', size: 'tiny' } satisfies Partial<Avatar>) })
    await expect(host.locator('[part~=initials]')).toHaveAttribute('data-initials', 'RU')
    await expect(host.locator('[part~=initials]')).toBeVisible()
    await expect(host).toHaveCSS('width', '20px')
    await host.evaluate(node => node.setAttribute('variant', 'boxy'))
    await expect(host.locator('[part~=avatar]')).toHaveAttribute('data-variant', 'boxy')
    await expect.poll(() => surface.evaluate(element => {
        const radius = Number.parseFloat(getComputedStyle(element).borderTopLeftRadius)
        return radius > 0 && radius < element.getBoundingClientRect().width / 2
    })).toBe(true)
    await host.evaluate(node => node.style.setProperty('--component-avatar-radius', '4px'))
    await expect(surface).toHaveCSS('border-radius', '4px')
    await host.evaluate(node => { Object.assign(node, { variant: 'round' } satisfies Partial<Avatar>) })
    await expect(surface).toHaveCSS('border-radius', '50%')
    const firstIndex = await host.locator('[part~=avatar]').getAttribute('data-color-index')
    await host.evaluate(node => { (node as Avatar).name = 'Release User' })
    await expect(host.locator('[part~=avatar]')).toHaveAttribute('data-color-index', firstIndex ?? '')
    await host.evaluate(node => { (node as Avatar).color = 'rgb(1, 2, 3)' })
    await expect(host.locator('[part~=surface]')).toHaveCSS('background-color', 'rgb(1, 2, 3)')
    await host.evaluate(node => { (node as Avatar).size = 'xl' })
    await expect(host).toHaveCSS('width', '64px')
})

test('avatar requests optional removal by keyboard with a cancelable event', async ({ page }) => {
    await page.goto('/tests/browser/fixture.html')
    const host = page.locator('cb-avatar')
    await page.evaluate(async () => {
        await customElements.whenDefined('cb-avatar')
        document.querySelector('#fixture')?.append(document.createElement('cb-avatar'))
    })
    await host.evaluate(node => {
        const avatar = node as Avatar
        avatar.name = 'Maya Chen'
        avatar.decorative = true
        avatar.removable = true
        avatar.removeLabel = 'Remove Maya Chen'
        avatar.addEventListener('remove', (event: Event) => {
            if (event instanceof CustomEvent) node.dataset.removed = event.detail.name
        })
        avatar.addEventListener('beforeremove', event => event.preventDefault(), { once: true })
    })
    const remove = host.getByRole('button', { name: 'Remove Maya Chen' })
    await remove.focus()
    await expect(remove).toBeFocused()
    await expect(remove).toHaveCSS('width', '24px')
    await remove.press('Enter')
    await expect(host).not.toHaveAttribute('data-removed', 'Maya Chen')
    await remove.press('Space')
    await expect(host).toHaveAttribute('data-removed', 'Maya Chen')
    await expect(host.getByRole('img')).toHaveCount(0)
    await host.evaluate(node => { (node as Avatar).disabled = true })
    await expect(remove).toBeDisabled()
    await host.evaluate(node => { (node as Avatar).removable = false })
    await expect(remove).toHaveCount(0)
})
