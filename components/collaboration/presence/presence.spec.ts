import { expect, test } from '@playwright/test'
import type { Presence } from './index.js'
import { componentContract } from '../../../tests/component-contract.js'

componentContract('cb-presence', 'collaboration--presence', async ({ host }) => {
    await host.evaluate(node => { Object.assign(node, {"maxVisible":1} satisfies Partial<Presence>) })
    await expect(host.locator('[part~=overflow-avatar] [part~=initials]')).toHaveAttribute('data-initials', '+4')
    await expect(host.getByRole('button', { name: '4 more participants', exact: true })).toBeVisible()
})

test('presence selection uses a keyboard picker and emits controlled requests', async ({ page }) => {
    await page.goto('/tests/browser/fixture.html')
    await page.evaluate(async () => {
        await customElements.whenDefined('cb-presence')
        const node = document.createElement('cb-presence') as Presence
        Object.assign(node, {
            accessibleLabel: 'Project members',
            addLabel: 'Add member',
            selection: true,
            maxVisible: 1,
            items: [
                { id: 'maya', label: 'Maya Chen' },
                { id: 'admin', label: 'Admin', removable: false },
            ],
            choices: [
                { id: 'maya', label: 'Maya Chen' },
                { id: 'noah', label: 'Noah Williams', description: 'Designer' },
                { id: 'inactive', label: 'Inactive', disabled: true },
            ],
        } satisfies Partial<Presence>)
        node.addEventListener('add', event => {
            if (event instanceof CustomEvent) node.dataset.added = event.detail.value
        })
        node.addEventListener('remove', event => {
            if (event instanceof CustomEvent) node.dataset.removed = event.detail.value
        })
        node.addEventListener('beforeremove', event => event.preventDefault(), { once: true })
        document.querySelector('#fixture')?.append(node)
    })
    const host = page.locator('cb-presence')
    await expect(host.getByRole('group', { name: 'Project members' })).toBeVisible()
    await expect(host.locator('[part~=selected-avatar]')).toHaveCount(2)
    await expect(host.getByRole('button', { name: 'Remove Admin' })).toHaveCount(0)
    const add = host.getByRole('button', { name: 'Add member' })
    await add.focus()
    await add.press('Enter')
    await expect(host.getByRole('menuitem', { name: 'Maya Chen' })).toHaveCount(0)
    const choice = host.getByRole('menuitem', { name: 'Noah Williams, Designer' })
    await expect(choice).toBeFocused()
    await expect(choice.locator('cb-avatar')).toBeVisible()
    await expect(choice.getByText('Designer')).toBeVisible()
    await expect(host.getByRole('menuitem', { name: 'Inactive' })).toHaveAttribute('aria-disabled', 'true')
    await choice.press('Enter')
    await expect(host).toHaveAttribute('data-added', 'noah')
    await expect(host.locator('[part~=selected-avatar]')).toHaveCount(2)
    const remove = host.getByRole('button', { name: 'Remove Maya Chen' })
    await remove.press('Enter')
    await expect(host).not.toHaveAttribute('data-removed', 'maya')
    await remove.press('Enter')
    await expect(host).toHaveAttribute('data-removed', 'maya')
    await expect(host.locator('[part~=selected-avatar]')).toHaveCount(2)
})
