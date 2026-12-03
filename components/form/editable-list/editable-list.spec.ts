import { expect, test } from '@playwright/test'
import type { EditableList } from './index.js'
import { componentContract } from '../../../tests/component-contract.js'

componentContract('cb-editable-list', 'form--editable-list', async ({ host }) => {
    await host.evaluate(node => {
        const wrapper = document.createElement('div')
        wrapper.style.inlineSize = '610px'
        node.before(wrapper)
        wrapper.append(node)
    })
    await expect(host).toHaveCSS('display', 'block')
    await expect(host).toHaveCSS('width', '610px')
    await host.evaluate(node => { node.parentElement!.style.inlineSize = '180px' })
    await expect(host).toHaveCSS('width', '180px')
    await host.evaluate(node => { Object.assign(node, {"items":[{"id":"release","label":"Release item","value":"release"}]} satisfies Partial<EditableList>) })
    await expect(host.locator("[part=item-label]")).toHaveText("Release item")
    await host.evaluate(node => {
        Object.assign(node, {
            controlled: true,
            draftValue: 'Next item',
            variant: 'chips',
            minItems: 0,
            adding: false,
            loading: false,
            items: [
                {
                    id: 'release',
                    label: 'Release item',
                    value: 'release',
                    removeLabel: 'Remove release item',
                },
            ],
        } satisfies Partial<EditableList>)
        node.addEventListener('input', event => {
            if (event instanceof CustomEvent)
                node.dataset.inputValue = event.detail.value
        })
        node.addEventListener('add', event => {
            if (event instanceof CustomEvent)
                node.dataset.addValue = event.detail.value
        })
        node.addEventListener('remove', event => {
            if (event instanceof CustomEvent)
                node.dataset.removeId = event.detail.id
        })
        const action = document.createElement('button')
        action.slot = 'item-actions-release'
        action.textContent = 'Inspect'
        node.append(action)
    })
    await expect(host).toHaveAttribute('data-variant', 'chips')
    expect(
        await host.evaluate((node) => {
            const list = node as EditableList
            return {
                disabled: list.disabled,
                readOnly: list.readOnly,
                adding: list.adding,
                loading: list.loading,
                controlled: list.controlled,
                draftValue: list.draftValue,
            }
        })
    ).toEqual({
        disabled: false,
        readOnly: false,
        adding: false,
        loading: false,
        controlled: true,
        draftValue: 'Next item',
    })
    await expect(host.getByRole('button', { name: 'Inspect' })).toBeVisible()
    await host.getByRole('textbox').fill('Updated draft')
    await expect(host).toHaveAttribute('data-input-value', 'Updated draft')
    await host.evaluate(node => {
        ;(node as EditableList).draftValue = 'Updated draft'
    })
    await host.getByRole('button', { name: 'Add path' }).click()
    await expect(host).toHaveAttribute('data-add-value', 'Updated draft')
    await host.getByRole('button', { name: 'Remove release item' }).click()
    await expect(host).toHaveAttribute('data-remove-id', 'release')
    await expect(host.locator('[part=item]')).toHaveCount(1)
})

test('editable list can replace row bodies while retaining keyed controls', async ({ page }) => {
    await page.goto('/tests/browser/fixture.html')
    const host = page.locator('cb-editable-list')
    await page.evaluate(async () => {
        await customElements.whenDefined('cb-editable-list')
        const list = document.createElement('cb-editable-list') as EditableList
        Object.assign(list, {
            items: [
                { id: 'first', label: 'First', icon: 'pencil' },
                { id: 'second', label: 'Second', icon: 'pencil' },
            ],
            allowReorder: false,
            removeLabel: 'Remove {item}',
            moveUpLabel: 'Move {item} up',
            moveDownLabel: 'Move {item} down',
            inputLabel: 'New item',
        } satisfies Partial<EditableList>)
        list.renderItem = (item) => {
            const input = document.createElement('input')
            input.setAttribute('aria-label', `Edit value for ${item.label}`)
            input.value = item.label
            return input
        }
        document.querySelector('#fixture')?.append(list)
    })
    const value = host.getByRole('textbox', { name: 'Edit value for First' })
    await value.fill('Unsaved')
    await expect(host.locator('[part=item-icon]')).toHaveCount(0)
    await expect(host.locator('[part=move-up]')).toHaveCount(0)
    await expect(host.locator('[part=move-down]')).toHaveCount(0)
    expect(await host.evaluate(node => (node as EditableList).moveItem('first', 1))).toBe(false)
    await host.evaluate(node => { (node as EditableList).allowReorder = true })
    await expect(host.getByRole('button', { name: 'Move First down' })).toBeEnabled()
    await host.getByRole('button', { name: 'Move First down' }).click()
    await expect(host.locator('[part=item]').first()).toHaveAttribute('data-id', 'second')
    await expect(value).toHaveValue('Unsaved')
    await host.getByRole('button', { name: 'Remove Second' }).click()
    await expect(host.locator('[part=item]')).toHaveCount(1)
    await expect(value).toHaveValue('Unsaved')
    await host.evaluate(node => { (node as EditableList).renderItem = null })
    await expect(host.locator('[part=item-label]')).toHaveText('First')
    await expect(host.locator('[part=item-icon]')).toHaveCount(1)
})

test('editable list keeps built-in and slotted row actions at the trailing edge', async ({ page }) => {
    await page.goto('/tests/browser/fixture.html')
    await page.evaluate(async () => {
        await customElements.whenDefined('cb-editable-list')
        const list = document.createElement('cb-editable-list') as EditableList
        Object.assign(list, {
            items: [
                { id: 'home', label: '/home', description: 'Homepage alias' },
                { id: 'pricing', label: '/pricing', icon: 'file', description: 'Pricing campaign' },
            ],
            editLabel: 'Edit',
            moveUpLabel: 'Move up',
            moveDownLabel: 'Move down',
            saveLabel: 'Save',
            cancelLabel: 'Cancel',
        } satisfies Partial<EditableList>)
        const inspect = document.createElement('button')
        inspect.slot = 'item-actions-home'
        inspect.textContent = 'Inspect'
        list.append(inspect)
        document.querySelector('#fixture')?.append(list)
    })
    const host = page.locator('cb-editable-list')
    for (const dir of ['ltr', 'rtl']) {
        await host.evaluate((node, direction) => node.setAttribute('dir', direction), dir)
        for (const id of ['home', 'pricing']) {
            const row = host.locator(`[data-id=${id}]`)
            const actions = row.locator('[part=item-actions]')
            const inset = await actions.evaluate((node, direction) => {
                const row = node.parentElement?.getBoundingClientRect()
                const rect = node.getBoundingClientRect()
                if (!row) return -1
                return direction === 'ltr' ? row.right - rect.right : rect.left - row.left
            }, dir)
            expect(inset).toBeCloseTo(9, 0)
        }
    }
    const home = host.locator('[data-id=home]')
    await expect(host.getByRole('button', { name: 'Inspect' })).toBeVisible()
    await home.getByRole('button', { name: 'Edit', exact: true }).click()
    await expect(home.locator('[part=edit-input]')).toBeVisible()
    await home.getByRole('button', { name: 'Cancel' }).click()
    await expect(home.locator('[part=item-actions]')).toBeVisible()
})
