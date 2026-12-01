import { expect, type Page } from '@playwright/test'

/** Compare observable behavior of the real generated components, including known compiler gaps. */
export async function exerciseDisplay(page: Page, component: 'badge' | 'progress'): Promise<Record<string, object>> {
    const host = page.locator(`cb-${component}[data-cube-parity="${component}"]`)
    if (component === 'badge') {
        const badge = host.locator('[part~="badge"]')
        const readBadge = () => badge.evaluate(node => ({
            text: (node.querySelector('slot')?.textContent ?? '').trim(),
            slotted: (node.querySelector('slot')?.assignedNodes() ?? []).map(item => item.textContent).join('').trim(),
            tone: node.getAttribute('data-tone'),
            label: node.getAttribute('aria-label'),
            minHeight: getComputedStyle(node).minHeight,
        }))
        await host.evaluate(node => Object.assign(node, { label: 'State', value: 'Live', accessibleLabel: 'Deployment state', size: 'lg', tone: 'success' }))
        await expect(badge).toHaveText('Live')
        const regular = await readBadge()
        await host.evaluate(node => Object.assign(node, { value: '', accessibleLabel: '' }))
        await expect(badge).toHaveText('State')
        const fallback = await readBadge()
        await host.evaluate(node => Object.assign(node, { value: ['One', 'Two'], tone: 'unsupported' }))
        const collection = await readBadge()
        await host.evaluate(node => Object.assign(node, { value: false }))
        const scalar = await readBadge()
        await host.evaluate(node => { node.textContent = 'From slot' })
        const slot = await readBadge()
        return { regular, fallback, collection, scalar, slot }
    }
    const meter = host.getByRole('progressbar')
    const readProgress = () => meter.evaluate((node: HTMLProgressElement) => ({
        value: node.value, max: node.max, position: node.position,
        attrValue: node.getAttribute('value'), attrMax: node.getAttribute('max'),
        name: node.getAttribute('aria-label'),
        tone: node.parentElement?.getAttribute('data-tone'),
        heading: node.parentElement?.querySelector('[part="status-title"]')?.textContent?.replace(/\s+/g, ' ').trim(),
        description: node.parentElement?.querySelector('[part="description"]')?.textContent?.trim(),
    }))
    await host.evaluate(node => Object.assign(node, { label: 'Upload', description: 'Transferring the file', status: 'Running', accessibleLabel: 'File upload', max: 200, progress: 75, tone: 'success' }))
    await expect(meter).toHaveJSProperty('value', 75)
    const regular = await readProgress()
    await meter.evaluate(node => { node.setAttribute('data-parity-meter', 'original') })
    await host.evaluate(node => Object.assign(node, { indeterminate: true, accessibleLabel: '' }))
    await expect(meter).not.toHaveAttribute('value')
    const indeterminate = { ...await readProgress(), preservedNode: await meter.getAttribute('data-parity-meter') === 'original' }
    await host.evaluate(node => Object.assign(node, { indeterminate: false, progress: 120, max: 40, tone: 'unsupported' }))
    await expect(meter).toHaveJSProperty('value', 40)
    const overflow = await readProgress()
    await host.evaluate(node => Object.assign(node, { progress: -15, max: -2 }))
    await expect(meter).toHaveJSProperty('value', 0)
    const underflow = await readProgress()
    return { regular, indeterminate, overflow, underflow }
}

export async function exerciseDividerAndShortcut(
    page: Page,
    component: 'divider' | 'shortcut',
): Promise<object> {
    const host = page.locator(`cb-${component}[data-cube-parity="${component}"]`)
    if (component === 'divider') {
        const divider = host.locator('[part="divider"]')
        await host.evaluate(node => Object.assign(node, { label: '  Details  ', accessibleLabel: '  ', labelPosition: 'center', variant: 'dashed' }))
        await expect(host).toHaveAttribute('aria-label', 'Details')
        await expect(host).toHaveAttribute('aria-orientation', 'horizontal')
        await expect(divider).toHaveAttribute('data-label-position', 'center')
        await expect(divider).toHaveAttribute('data-variant', 'dashed')
        await host.evaluate(node => Object.assign(node, { stacked: true }))
        await expect(host).toHaveAttribute('aria-orientation', 'vertical')
        await host.evaluate(node => Object.assign(node, { decorative: true, labelPosition: 'bad', variant: 'bad' }))
        await expect(host).toHaveAttribute('role', 'presentation')
        await expect(host).not.toHaveAttribute('aria-label')
        await expect(host).not.toHaveAttribute('aria-orientation')
        await expect(divider).toHaveAttribute('data-label-position', 'start')
        await expect(divider).toHaveAttribute('data-variant', 'solid')
        return { role: await host.getAttribute('role') }
    }

    const keys = host.locator('kbd')
    const wrapper = host.locator('[part="shortcut"]')
    await host.evaluate(node => Object.assign(node, { keys: ' Ctrl + Shift + S ', accessibleLabel: '' }))
    await expect(keys).toHaveText(['Ctrl', 'Shift', 'S'])
    await expect(wrapper).toHaveAttribute('aria-label', 'Ctrl + Shift + S')
    await host.evaluate(node => Object.assign(node, { keys: 'Ctrl++', accessibleLabel: 'Zoom in' }))
    await expect(keys).toHaveText(['Ctrl', '+'])
    await expect(wrapper).toHaveAttribute('aria-label', 'Zoom in')
    await host.evaluate(node => Object.assign(node, { keys: '1+2+3+4+5+6+7+8+9', accessibleLabel: '' }))
    await expect(keys).toHaveCount(8)
    return { keys: await keys.allTextContents() }
}

export async function exerciseSkeleton(page: Page): Promise<object> {
    const host = page.locator('cb-skeleton[data-cube-parity="skeleton"]')
    const root = host.locator('[part~="skeleton"]')
    await expect(root).toHaveAttribute('aria-hidden', 'true')
    await host.evaluate(node => Object.assign(node, { variant: 'card', lines: 4.6, accessibleLabel: 'Loading projects' }))
    await expect(root).toHaveAttribute('role', 'status')
    await expect(root).toHaveAttribute('aria-label', 'Loading projects')
    await expect(root).toHaveAttribute('aria-live', 'polite')
    await expect(host.locator('[part~="media"]')).toHaveCount(1)
    await expect(host.locator('[part~="line"]')).toHaveCount(5)
    await host.evaluate(node => Object.assign(node, { variant: 'table', rows: 2, columns: 3.1, animated: false }))
    await expect(host).not.toHaveAttribute('data-animated')
    const row = host.locator('[part="row"]')
    await expect(row).toHaveCount(2)
    await expect(host.locator('[part~="cell"]')).toHaveCount(6)
    const defaultColumns = await row.first().evaluate(node => getComputedStyle(node).gridTemplateColumns)
    await host.evaluate(node => Object.assign(node, { columns: 100, rows: -5 }))
    await expect(row).toHaveCount(1)
    await expect(host.locator('[part~="cell"]')).toHaveCount(12)
    await host.evaluate(node => Object.assign(node, { variant: 'invalid', lines: Number.NaN, accessibleLabel: '' }))
    await expect(root).toHaveAttribute('aria-hidden', 'true')
    await expect(host.locator('[part~="line"]')).toHaveCount(3)
    return { defaultColumns }
}

export async function exerciseIcon(page: Page): Promise<object> {
    const host = page.locator('cb-icon[data-cube-parity="icon"]')
    const glyph = host.locator('svg')
    const path = glyph.locator('path')
    await host.evaluate(node => Object.assign(node, { name: 'sunFill', accessibleLabel: 'Light theme' }))
    await expect(host.getByRole('img', { name: 'Light theme' })).toBeVisible()
    await expect(glyph).toHaveAttribute('viewBox', '0 0 16 16')
    await expect(path).toHaveAttribute('fill', 'currentColor')
    const knownPath = await path.getAttribute('d')
    expect(knownPath).toBeTruthy()
    await host.evaluate(node => Object.assign(node, { src: 'javascript:void(0)' }))
    await expect(host.locator('img')).toHaveCount(0)
    await expect(path).toHaveAttribute('d', knownPath!)
    await host.evaluate(node => Object.assign(node, { src: 'data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2024%2024%22/%3E' }))
    await expect(host.locator('img')).toBeVisible()
    await expect(glyph).toHaveCount(0)
    await host.evaluate(node => Object.assign(node, { src: '', name: 'not-a-cube-icon', accessibleLabel: '' }))
    await expect(host.locator('[part="icon"]')).toHaveAttribute('aria-hidden', 'true')
    await expect(path).toHaveAttribute('d', '')
    return { knownPath }
}
