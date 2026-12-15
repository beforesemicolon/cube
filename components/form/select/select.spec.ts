import { expect, test } from '@playwright/test'
import type { Select } from './index.js'
import { componentContract } from '../../../tests/component-contract.js'

test('select variants and logical caret placement do not change option direction or selection', async ({ page }) => {
    await page.goto('/tests/browser/fixture.html')
    await page.waitForFunction(() => Boolean(customElements.get('cb-select')))
    await page.evaluate(() => {
        const select = document.createElement('cb-select') as Select
        Object.assign(select, { accessibleLabel: 'Device', variant: 'ghost', options: [{ value: 'desktop', label: 'Desktop', icon: 'layers' }, { value: 'mobile', label: 'Mobile' }], value: 'desktop' } satisfies Partial<Select>)
        document.getElementById('fixture')!.append(select)
    })
    const host = page.locator('cb-select'), trigger = host.locator('[part~=trigger]')
    for (const variant of ['primary', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const) {
        await host.evaluate((node, variant) => { (node as Select).variant = variant }, variant)
        await expect(trigger).toHaveJSProperty('variant', variant)
    }
    await host.evaluate(node => { (node as Select).variant = 'ghost' })
    await expect(trigger).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    for (const direction of ['ltr', 'rtl']) for (const position of ['start', 'end'] as const) {
        await host.evaluate((node, settings) => { node.setAttribute('dir', settings.direction); (node as Select).caretPosition = settings.position }, { direction, position })
        await expect.poll(async () => {
            const caret = await trigger.locator('cb-icon[part~=indicator]').boundingBox(), value = await trigger.locator('[part~=value-content]').boundingBox()
            return !!caret && !!value && ((direction === 'ltr') === (position === 'start') ? caret.x + caret.width <= value.x + 1 : caret.x >= value.x + value.width - 1)
        }).toBe(true)
        await trigger.click()
        await expect(host.getByRole('listbox')).toHaveCSS('direction', direction)
        await host.getByRole('option', { name: 'Mobile', exact: true }).click()
        await expect(host).toHaveJSProperty('value', 'mobile')
    }
})

componentContract('cb-select', 'form--select', async ({ page, host }) => {
    await host.evaluate(node => { Object.assign(node, { native: true, options: [{ value: 'release', label: 'Release choice' }], value: 'release' } satisfies Partial<Select>) })
    await expect(host.locator('select').first()).toHaveValue('release')
    await host.evaluate(node => { Object.assign(node, { options: [{ value: 'draft', label: 'Draft choice' }], value: 'draft' } satisfies Partial<Select>) })
    await expect(host.locator('select').first()).toHaveValue('draft')
    await expect(host.locator('option[value="draft"]')).toHaveText('Draft choice')
    await host.evaluate(node => { Object.assign(node, { size: 'md' } satisfies Partial<Select>) })
    await expect(host.locator('cb-button[part~="trigger"]')).toHaveAttribute('size', 'md')
    await expect(host.locator('cb-button[part~="trigger"]')).toHaveAttribute('data-size', 'md')
    await host.evaluate(node => { Object.assign(node, { native: false, options: [
        { value: 'element', label: 'Container', icon: 'layers' },
        { value: 'component', label: 'Card', icon: 'component' },
    ], value: 'element' } satisfies Partial<Select>) })
    const trigger = host.getByRole('button', { name: /Container/ })
    await expect(trigger.locator('cb-icon[name="layers"]')).toBeVisible()
    await trigger.click()
    const card = page.getByRole('option', { name: 'Card', exact: true })
    await expect(card.locator('cb-icon[name="component"]')).toBeVisible()
    await card.click()
    await expect(host.getByRole('button', { name: /Card/ }).locator('cb-icon[name="component"]')).toBeVisible()
})

test('native select insets its caret while keeping the real select interactive', async ({ page }) => {
    await page.goto('/tests/browser/fixture.html')
    await page.waitForFunction(() => Boolean(customElements.get('cb-select')))
    await page.evaluate(() => {
        const form = document.createElement('form')
        const select = document.createElement('cb-select') as Select
        Object.assign(select, {
            accessibleLabel: 'History activity', name: 'activity', native: true, value: 'all',
            options: [{ value: 'all', label: 'All activity' }, { value: 'created', label: 'Created' }],
        } satisfies Partial<Select>)
        select.style.setProperty('--component-field-padding-inline', '14px')
        form.append(select)
        document.getElementById('fixture')!.append(form)
    })
    const host = page.locator('cb-select')
    const control = host.getByRole('combobox', { name: 'History activity' })
    const caret = host.locator('[part~=native-indicator]')
    await expect(caret).toHaveAttribute('aria-hidden', 'true')
    await expect(control).toHaveCSS('appearance', 'none')
    await expect(caret).toHaveCSS('pointer-events', 'none')
    for (const direction of ['ltr', 'rtl']) for (const position of ['start', 'end'] as const) {
        await host.evaluate((node, settings) => {
            const select = node as Select
            select.setAttribute('dir', settings.direction)
            select.caretPosition = settings.position
        }, { direction, position })
        const onLeft = (direction === 'ltr') === (position === 'start')
        await expect.poll(async () => {
            const box = await control.boundingBox()
            const icon = await caret.boundingBox()
            if (!box || !icon) return null
            const inset = onLeft ? icon.x - box.x : box.x + box.width - icon.x - icon.width
            return { inset, centerOffset: Math.abs(box.y + box.height / 2 - icon.y - icon.height / 2) }
        }).toEqual({ inset: 15, centerOffset: 0 })
        await expect(control).toHaveCSS(onLeft ? 'padding-left' : 'padding-right', '34px')
    }

    const hitSelect = await caret.evaluate(icon => {
        const { x, y, width, height } = icon.getBoundingClientRect()
        const root = icon.getRootNode() as ShadowRoot
        return root.elementFromPoint(x + width / 2, y + height / 2) instanceof HTMLSelectElement
    })
    expect(hitSelect).toBe(true)
    await control.focus()
    await expect(control).toBeFocused()
    await control.selectOption('created')
    await expect(host).toHaveJSProperty('value', 'created')
    expect(await page.locator('form').evaluate(form => new FormData(form as HTMLFormElement).get('activity'))).toBe('created')

    await page.emulateMedia({ forcedColors: 'active' })
    await expect(caret).toBeHidden()
    await expect(control).toHaveCSS('appearance', 'auto')
    await page.emulateMedia({ forcedColors: 'none' })
    const nativeControl = host.locator('select[part~=native]')
    await host.evaluate(node => { (node as Select).multi = true })
    await expect(caret).toBeHidden()
    await expect(nativeControl).toHaveCSS('appearance', 'auto')
    await host.evaluate(node => { (node as Select).native = false })
    await expect(nativeControl).toBeHidden()
    await expect(caret).toBeHidden()
})
