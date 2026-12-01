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
