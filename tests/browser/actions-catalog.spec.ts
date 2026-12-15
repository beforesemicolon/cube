import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function start(page: Page): Promise<void> {
    await page.goto('/tests/browser/fixture.html')
    await page.waitForFunction(() => Boolean(customElements.get('cb-command-palette')))
}

test('all action tags register and expose a headless-safe default', async ({ page }) => {
    await start(page)
    const names = ['split-button', 'button-group', 'segmented-control', 'tabs', 'breadcrumb', 'menu', 'context-menu', 'dropdown', 'command-palette', 'pagination', 'tooltip', 'shortcut']
    expect(await page.evaluate(values => values.every(name => Boolean(customElements.get(`cb-${name}`))), names)).toBe(true)
    await page.evaluate(values => { for (const name of values) document.querySelector('#fixture')?.append(document.createElement(`cb-${name}`)) }, names)
    expect(await page.evaluate(() => Array.from(document.querySelectorAll('#fixture > *')).every(node => node.shadowRoot?.querySelector('[part]')))).toBe(true)
})
test('segmented control and tabs support selection and keyboard roving focus', async ({ page }) => {
    await start(page)
    await page.evaluate(() => {
        const segmented = document.createElement('cb-segmented-control') as HTMLElement & { items: Array<{ id: string; label: string }>; value: string; accessibleLabel: string; stacked: boolean }
        segmented.items = [{ id: 'design', label: 'Design' }, { id: 'preview', label: 'Preview' }, { id: 'code', label: 'Code' }]
        segmented.value = 'design'; segmented.accessibleLabel = 'Editor view'
        const tabs = document.createElement('cb-tabs') as HTMLElement & { items: Array<{ id: string; label: string }>; value: string; accessibleLabel: string; stacked: boolean }
        tabs.items = segmented.items; tabs.value = 'design'; tabs.accessibleLabel = 'Inspector sections'
        document.querySelector('#fixture')?.append(segmented, tabs)
    })
    const radio = page.getByRole('radio', { name: 'Design' }); await radio.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Space')
    await expect(page.getByRole('radio', { name: 'Preview' })).toHaveAttribute('aria-checked', 'true')
    const tab = page.getByRole('tab', { name: 'Design' }); await tab.focus(); await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true')
    await page.locator('cb-tabs').evaluate((element: HTMLElement & { stacked: boolean }) => { element.stacked = true })
    await expect(page.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical')
    await page.getByRole('tab', { name: 'Preview' }).focus(); await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('tab', { name: 'Code' })).toHaveAttribute('aria-selected', 'true')
})

test('button only becomes a toggle when pressed is defined and preserves every variant', async ({ page }) => {
    await start(page)
    await page.evaluate(() => {
        interface TestButton extends HTMLElement { label: string; pressed?: boolean; variant: string }
        const action = document.createElement('cb-button') as TestButton
        action.id = 'action-button'
        action.label = 'Run action'
        action.addEventListener('action', () => { action.dataset.actionCount = String(Number(action.dataset.actionCount ?? 0) + 1) })
        const primary = document.createElement('cb-button') as TestButton
        primary.id = 'primary-toggle'
        Object.assign(primary, { label: 'Pin preview', pressed: false, variant: 'primary' })
        primary.addEventListener('change', () => { primary.dataset.changeCount = String(Number(primary.dataset.changeCount ?? 0) + 1) })
        const destructive = document.createElement('cb-button') as TestButton
        Object.assign(destructive, { label: 'Block publishing', pressed: false, variant: 'destructive' })
        destructive.addEventListener('change', () => { destructive.dataset.changeCount = String(Number(destructive.dataset.changeCount ?? 0) + 1) })
        document.querySelector('#fixture')?.append(action, primary, destructive)
    })

    const action = page.getByRole('button', { name: 'Run action' })
    await expect(action).not.toHaveAttribute('aria-pressed')
    await action.click()
    await expect(page.locator('#action-button')).toHaveAttribute('data-action-count', '1')

    for (const [label, expectedBackground] of [['Pin preview', 'rgb(29, 80, 179)'], ['Block publishing', 'rgb(180, 35, 60)']] as const) {
        const control = page.getByRole('button', { name: label })
        await expect(control).toHaveAttribute('aria-pressed', 'false')
        await control.click()
        await expect(control).toHaveAttribute('aria-pressed', 'true')
        await expect.poll(() => control.evaluate(node => getComputedStyle(node).backgroundColor)).toBe(expectedBackground)
        await expect.poll(() => control.evaluate(node => getComputedStyle(node).boxShadow)).toContain('inset')
    }
    await expect(page.locator('cb-button[pressed=true]')).toHaveCount(2)
    await expect(page.locator('cb-button[pressed=true]').first()).toHaveAttribute('data-change-count', '1')
    await page.locator('#primary-toggle').evaluate(element => element.addEventListener('beforechange', event => event.preventDefault(), { once: true }))
    await page.getByRole('button', { name: 'Pin preview' }).click()
    await expect(page.getByRole('button', { name: 'Pin preview' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#primary-toggle')).toHaveAttribute('data-change-count', '1')
    const audit = await new AxeBuilder({ page }).include('#fixture').analyze()
    expect(audit.violations).toEqual([])
})

test('button icon-only flag composes with its visual variant', async ({ page }) => {
    await start(page)
    await page.evaluate(() => {
        const button = document.createElement('cb-button') as HTMLElement & { label: string; icon: string; iconOnly: boolean; variant: string }
        Object.assign(button, { label: 'Settings', icon: 'settings', iconOnly: true, variant: 'destructive' })
        document.querySelector('#fixture')?.append(button)
    })
    const button = page.getByRole('button', { name: 'Settings' })
    await expect(button).toBeVisible()
    await expect(page.locator('cb-button')).toHaveAttribute('data-variant', 'destructive')
    await expect(page.locator('cb-button')).toHaveAttribute('data-icon-only', '')
    await expect(page.locator('cb-icon-button')).toHaveCount(0)
})

test('button group owns its buttons and renders one continuous control', async ({ page }) => {
    await start(page)
    await page.evaluate(() => {
        const group = document.createElement('cb-button-group') as HTMLElement & {
            items: Array<{ id: string; label: string; disabled?: boolean }>
            accessibleLabel: string
        }
        group.accessibleLabel = 'Clipboard actions'
        group.items = [{ id: 'copy', label: 'Copy' }, { id: 'paste', label: 'Paste' }, { id: 'duplicate', label: 'Duplicate', disabled: true }]
        group.addEventListener('action', () => { group.dataset.actionCount = String(Number(group.dataset.actionCount ?? 0) + 1) })
        document.querySelector('#fixture')?.append(group)
    })
    const group = page.getByRole('group', { name: 'Clipboard actions' })
    await expect(group.getByRole('button')).toHaveCount(3)
    await expect(group.getByRole('button', { name: 'Duplicate' })).toBeDisabled()
    await group.getByRole('button', { name: 'Copy' }).click()
    await expect(page.locator('cb-button-group')).toHaveAttribute('data-action-count', '1')
    expect(await page.locator('cb-button-group').evaluate(element => element.childElementCount)).toBe(0)
    const geometry = await group.getByRole('button').evaluateAll(buttons => buttons.map(button => {
        const style = getComputedStyle(button)
        const box = button.getBoundingClientRect()
        return { left: box.left, right: box.right, startStart: style.borderStartStartRadius, startEnd: style.borderStartEndRadius }
    }))
    expect(geometry[1]?.left).toBeLessThanOrEqual((geometry[0]?.right ?? 0) + 0.1)
    expect(geometry[0]?.startEnd).toBe('0px')
    expect(geometry[1]?.startStart).toBe('0px')
    await page.locator('cb-button-group').evaluate(element => { element.dir = 'rtl' })
    const rtlGeometry = await group.getByRole('button').evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().left))
    expect(rtlGeometry[0]).toBeGreaterThan(rtlGeometry[1] ?? 0)
    const audit = await new AxeBuilder({ page }).include('cb-button-group').analyze()
    expect(audit.violations).toEqual([])
})

test('split button joins its primary and menu trigger into one control', async ({ page }) => {
    await start(page)
    await page.evaluate(() => {
        const split = document.createElement('cb-split-button') as HTMLElement & { label: string; value: string; items: Array<{ id: string; label: string }> }
        split.label = 'Create'; split.value = 'create'; split.items = [{ id: 'page', label: 'Page' }]
        split.addEventListener('change', () => { split.dataset.changeCount = String(Number(split.dataset.changeCount ?? 0) + 1) })
        document.querySelector('#fixture')?.append(split)
    })
    const buttons = page.locator('cb-split-button').getByRole('button')
    await expect(buttons).toHaveCount(2)
    const trigger = page.locator('cb-split-button cb-button[part=trigger]')
    await expect(trigger).toHaveAttribute('data-icon-only', '')
    await expect(trigger).toHaveAttribute('data-variant', 'primary')
    const geometry = await buttons.evaluateAll(controls => controls.map(control => {
        const style = getComputedStyle(control)
        const box = control.getBoundingClientRect()
        return { left: box.left, right: box.right, startStart: style.borderStartStartRadius, startEnd: style.borderStartEndRadius }
    }))
    expect(geometry[1]?.left).toBeLessThanOrEqual((geometry[0]?.right ?? 0) + 0.1)
    expect(geometry[0]?.startEnd).toBe('0px')
    expect(geometry[1]?.startStart).toBe('0px')
    await buttons.first().click()
    await expect(page.locator('cb-split-button')).toHaveAttribute('data-change-count', '1')
    const audit = await new AxeBuilder({ page }).include('cb-split-button').analyze()
    expect(audit.violations).toEqual([])
})

test('dropdown, menu, pagination and tooltip expose canonical accessible interactions', async ({ page }) => {
    await start(page)
    await page.evaluate(() => {
        const dropdown = document.createElement('cb-dropdown') as HTMLElement & { label: string; value: string; items: Array<{ id: string; label: string }> }
        dropdown.label = 'Add element'; dropdown.items = [{ id: 'text', label: 'Text' }, { id: 'image', label: 'Image' }]
        dropdown.addEventListener('change', event => { dropdown.dataset.changedValue = String((event as CustomEvent<{ value: string }>).detail.value) })
        const pagination = document.createElement('cb-pagination') as HTMLElement & { page: number; totalPages: number; accessibleLabel: string; previousLabel: string; nextLabel: string; pageLabel: string }
        pagination.page = 2; pagination.totalPages = 12; pagination.accessibleLabel = 'Results pages'; pagination.previousLabel = 'Previous page'; pagination.nextLabel = 'Next page'; pagination.pageLabel = 'Page {page}'
        const tooltip = document.createElement('cb-tooltip') as HTMLElement & { content: string }
        tooltip.content = 'Duplicate selection'; const trigger = document.createElement('button'); trigger.textContent = 'Duplicate'; tooltip.append(trigger)
        document.querySelector('#fixture')?.append(dropdown, pagination, tooltip)
    })
    const trigger = page.getByRole('button', { name: 'Add element' }); await trigger.click(); await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('menuitem', { name: 'Text' }).click(); await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('cb-dropdown')).toHaveAttribute('data-changed-value', 'text')
    await page.getByRole('button', { name: 'Page 3' }).click(); await expect(page.getByRole('button', { name: 'Page 3' })).toHaveAttribute('aria-current', 'page')
    await page.getByRole('button', { name: 'Duplicate' }).hover(); await expect(page.getByRole('tooltip')).toBeVisible()
    const audit = await new AxeBuilder({ page }).include('#fixture').analyze(); expect(audit.violations).toEqual([])
})

test('split button exposes distinct accessible controls and matches the full width', async ({page}) => {
    await start(page)
    await page.locator('#fixture').evaluate(fixture => {
        fixture.innerHTML = '<cb-split-button label="Upload documents" description="Choose a local document" menu-label="More upload options" match-trigger-width items="Template"></cb-split-button>'
    })
    const split = page.locator('cb-split-button')
    await expect(split.getByRole('button', {name:'Upload documents',exact:true})).toHaveAccessibleDescription('Choose a local document')
    const trigger = split.getByRole('button', {name:'More upload options'})
    await trigger.click()
    await expect(trigger).toHaveAttribute('aria-expanded','true')
    const popup = split.locator('[part=popup]')
    await expect(popup).toBeVisible()
    expect((await popup.boundingBox())?.width).toBeGreaterThanOrEqual((await split.locator('[part=group]').boundingBox())!.width - 1)
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
    await expect(trigger).toBeFocused()
})

test('button group exposes individual icon, accessible name and loading state', async ({page}) => {
    await start(page)
    await page.locator('#fixture').evaluate(fixture => {
        const group = document.createElement('cb-button-group')
        Object.assign(group,{items:[{id:'upload',label:'Upload',loading:true},{id:'delete',label:'Delete',icon:'trash',iconOnly:true,accessibleLabel:'Delete draft'}]})
        fixture.append(group)
    })
    const group = page.locator('cb-button-group')
    await expect(group.getByRole('button',{name:'Upload'})).toHaveAttribute('aria-busy','true')
    await expect(group.getByRole('button',{name:'Delete draft'})).toBeVisible()
    await expect(group.locator('cb-button').last()).toHaveAttribute('data-icon-only','')
})
