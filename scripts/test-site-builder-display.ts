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

export async function exerciseActionBar(page: Page): Promise<object> {
    const host = page.locator('cb-action-bar[data-cube-parity="action-bar"]')
    const bar = host.getByRole('toolbar')
    await host.evaluate(node => {
        Object.assign(node, { label: 'Project actions', wrap: true })
        const input = document.createElement('input')
        input.slot = 'start'
        input.setAttribute('aria-label', 'Search')
        const button = document.createElement('cb-button')
        button.slot = 'actions'
        button.textContent = 'Save'
        node.replaceChildren(input, button)
    })
    await expect(bar).toHaveAccessibleName('Project actions')
    await expect(host.getByRole('textbox', { name: 'Search' })).toBeVisible()
    await expect(host.getByRole('button', { name: 'Save' })).toHaveCSS('height', '36px')
    await expect(host.locator('[part="actions"]')).toHaveCSS('flex-wrap', 'wrap')
    await host.evaluate(node => Object.assign(node, { accessibleLabel: 'Edit project', actionsOnly: true }))
    await expect(bar).toHaveAccessibleName('Edit project')
    await expect(host.locator('[part="start"]')).toHaveCSS('display', 'none')
    return { actionsOnly: await host.getAttribute('data-actions-only') }
}

export async function exerciseMessage(page: Page, slug: 'banner' | 'status' | 'toast'): Promise<object> {
    const host = page.locator(`cb-${slug}[data-cube-parity="${slug}"]`)
    const title = host.locator('[part~="status-title"]')
    const copy = host.locator('[part~="status-copy"]')
    const slot = host.locator('[part="content"]')
    await expect(slot).toHaveAttribute('hidden', /^.*$/)
    await host.evaluate(node => {
        Object.assign(node, { value: 'Ready', label: '  Title  ', status: 'Second', tone: 'unknown', description: 'Details' })
        node.textContent = 'Shared content'
    })
    await expect(slot).not.toHaveAttribute('hidden')
    await expect(host.getByText('Shared content')).toBeVisible()
    await expect(title).toHaveText(slug === 'status' ? 'Ready' : 'Title')
    await expect(copy).toHaveText(slug === 'status' ? 'Second' : 'Ready · Second')
    await expect(host.locator('[part~="display"]')).toHaveAttribute('data-tone', 'info')
    await host.evaluate(node => {
        Object.assign(node, { status: 'Ready', tone: 'danger' })
        node.replaceChildren()
    })
    await expect(slot).toHaveAttribute('hidden', /^.*$/)
    if (slug === 'status') await expect(copy).toHaveCount(0)
    else await expect(copy).toHaveText('Ready')
    await expect(host.locator('[part~="display"]')).toHaveAttribute('data-tone', 'danger')
    return { title: await title.textContent() }
}

export async function exerciseAlert(page: Page): Promise<object> {
    const host = page.locator('cb-alert[data-cube-parity="alert"]')
    const root = host.locator('[part~="display"]')
    await host.evaluate(node => {
        Object.assign(node, { label: 'Inventory warning', tone: 'warning', dismissible: true, dismissLabel: ' ' })
        node.addEventListener('beforedismiss', event => event.preventDefault(), { once: true })
        node.addEventListener('dismiss', () => {
            node.setAttribute('data-dismiss-count', String(Number(node.getAttribute('data-dismiss-count') ?? '0') + 1))
        })
    })
    await expect(root).toHaveAttribute('role', 'alert')
    await expect(root).toHaveAttribute('aria-live', 'assertive')
    const action = host.getByRole('button', { name: 'Dismiss alert' })
    await action.press('Enter')
    await expect(host).toBeVisible()
    await expect(host).not.toHaveAttribute('data-dismiss-count')
    const direct = await host.evaluate(node => ({
        dismissed: Reflect.get(node, 'dismiss').call(node),
        alreadyHidden: Reflect.get(node, 'dismiss').call(node),
    }))
    expect(direct).toEqual({ dismissed: true, alreadyHidden: false })
    await expect(host).toBeHidden()
    await expect(host).toHaveAttribute('data-dismiss-count', '1')
    return direct
}

export async function exerciseBoxFamily(page: Page, slug: 'box' | 'card' | 'page'): Promise<object> {
    const host = page.locator(`cb-${slug}[data-cube-parity="${slug}"]`)
    await host.evaluate(node => Object.assign(node, { width: '180px', inlineSize: '', minHeight: '44px', margin: 'xs 0', padding: 'md sm' }))
    await expect(host).toHaveCSS('inline-size', '180px')
    await expect(host).toHaveCSS('min-block-size', '44px')
    await expect(host).toHaveCSS('padding-top', '14px')
    await expect(host).toHaveCSS('padding-right', '8px')
    await expect(host).toHaveCSS('margin-top', '4px')
    await host.evaluate(node => Object.assign(node, { inlineSize: '200px', padding: '', inline: true }))
    await expect(host).toHaveAttribute('data-inline', '')
    await expect(host).toHaveCSS('inline-size', '200px')
    await expect(host).toHaveCSS('padding-top', slug === 'card' ? '16px' : '0px')
    await host.evaluate(node => Object.assign(node, { inlineSize: '', accessibleLabel: 'Project details' }))
    await expect(host).toHaveCSS('inline-size', '180px')
    if (slug === 'page') {
        await expect(host.getByRole('region', { name: 'Project details' })).toBeVisible()
        await expect(host.getByRole('region', { name: 'Project details' })).toHaveCSS('overflow-y', 'auto')
    }
    return { inlineSize: await host.evaluate(node => getComputedStyle(node).inlineSize) }
}

export async function exerciseRowCol(page: Page, slug: 'row' | 'col'): Promise<object> {
    const host = page.locator(`cb-${slug}[data-cube-parity="${slug}"]`)
    await host.evaluate(node => Object.assign(node, {
        reverse: true, alignItems: 'right, top', alignSelf: 'right, center', gap: 'md',
    }))
    await expect(host).toHaveCSS('flex-direction', slug === 'row' ? 'row-reverse' : 'column-reverse')
    await expect(host).toHaveCSS('align-items', slug === 'row' ? /^(flex|flow)-start$/ : /^(flex|flow)-end$/)
    await expect(host).toHaveCSS('justify-content', slug === 'row' ? /^(flex|flow)-end$/ : /^(flex|flow)-start$/)
    await expect(host).toHaveCSS('gap', '14px')
    await host.evaluate(node => Object.assign(node, { reverse: false, spacing: 'even' }))
    await expect(host).toHaveCSS('justify-content', 'space-evenly')
    if (slug === 'row') {
        await host.evaluate(node => Object.assign(node, { collapseAt: 'sm', width: '440px' }))
        await expect(host).toHaveAttribute('data-collapsed', '')
        await expect(host).toHaveCSS('flex-direction', 'column')
        await host.evaluate(node => Object.assign(node, { width: '520px' }))
        await expect(host).not.toHaveAttribute('data-collapsed')
        await expect(host).toHaveCSS('flex-direction', 'row')
        await host.evaluate(node => Object.assign(node, { width: '440px' }))
        await expect(host).toHaveAttribute('data-collapsed', '')
    }
    return { align: await host.evaluate(node => getComputedStyle(node).alignItems) }
}

export async function exerciseImage(page: Page): Promise<object> {
    const host = page.locator('cb-image[data-cube-parity="image"]')
    const image = host.locator('img')
    await page.route('**/__cube-image-broken.png', route => route.fulfill({
        contentType: 'image/png', body: 'Invalid fixture image',
    }))
    await page.route('**/__cube-image-fallback.svg', route => route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="blue"/></svg>',
    }))
    await host.evaluate(node => {
        const events: Array<[string, string, boolean?]> = []
        for (const type of ['load', 'error']) {
            node.addEventListener(type, event => {
                if (!(event instanceof CustomEvent)) return
                events.push([type, event.detail.src, event.detail.willFallback])
                node.setAttribute('data-image-events', JSON.stringify(events))
            })
        }
        Object.assign(node, {
            src: '/__cube-image-broken.png', fallbackSrc: '/__cube-image-fallback.svg',
            alt: 'Project preview', fit: 'contain', variant: 'thumbnail',
        })
    })
    await expect(image).toHaveAttribute('src', '/__cube-image-fallback.svg')
    await expect(image).toHaveAttribute('alt', 'Project preview')
    await expect(image).not.toHaveAttribute('aria-hidden', 'true')
    await expect(image).toHaveCSS('opacity', '1')
    await expect(image).toHaveCSS('object-fit', 'contain')
    await expect(host).toHaveCSS('width', '40px')
    const events = JSON.parse(await host.getAttribute('data-image-events') ?? '[]')
    expect(events).toEqual([['error', '/__cube-image-broken.png', true], ['load', '/__cube-image-fallback.svg', null]])
    await host.evaluate(node => Object.assign(node, { src: '', fallbackSrc: '' }))
    await expect(image).toHaveCount(0)
    await expect(host.getByRole('img', { name: 'Project preview' })).toBeVisible()
    return { events }
}

export async function exerciseKeyValuePairs(page: Page): Promise<object> {
    const host = page.locator('cb-key-value-pairs[data-cube-parity="key-value-pairs"]')
    await host.evaluate(node => {
        node.style.inlineSize = '640px'
        const entries = [
            { id: 'owner', label: 'Owner', value: 'Noah' },
            { id: 'retries', label: 'Retries', value: 0 },
            { id: 'empty', label: 'Empty' },
        ]
        Reflect.set(entries[0], 'renderValue', ({ value }: { value: string }) => {
            const link = document.createElement('a')
            link.href = '#profile'
            link.textContent = 'Open ' + value
            return link
        })
        Reflect.set(entries[1], 'renderValue', () => null)
        Object.assign(node, { columns: 2, items: entries })
    })
    const items = host.locator('[part="pair"]')
    await expect(items.first().getByRole('link', { name: 'Open Noah' })).toBeVisible()
    await expect(items.nth(1).locator('dd')).toHaveText('0')
    await expect(items.nth(2).locator('dd')).toBeEmpty()
    await items.first().evaluate(node => node.setAttribute('data-preserved', 'owner'))
    await host.evaluate(node => {
        const entries = Reflect.get(node, 'items')
        Reflect.set(node, 'items', [entries[1], entries[0], entries[2]])
    })
    await expect(items.nth(1)).toHaveAttribute('data-preserved', 'owner')
    await expect(items.nth(1).getByRole('link', { name: 'Open Noah' })).toBeVisible()
    return { renderers: await host.locator('dd').allTextContents() }
}

export async function exerciseEmptyState(page: Page): Promise<object> {
    const host = page.locator('cb-empty-state[data-cube-parity="empty-state"]')
    const iconBox = host.locator('[part="icon-box"]')
    const heading = host.getByRole('heading', { name: 'No orders' })
    const copy = host.getByText('Orders appear here after checkout.')
    await host.evaluate(node => {
        const action = document.createElement('button')
        action.textContent = 'View inventory'
        node.append(action)
        Object.assign(node, { heading: 'No orders', description: 'Orders appear here after checkout.', icon: 'check' })
    })
    await expect(heading).toBeVisible()
    await expect(copy).toBeVisible()
    await expect(iconBox).toBeVisible()
    await expect(host.getByRole('button', { name: 'View inventory' })).toBeVisible()
    await host.evaluate(node => Object.assign(node, { heading: '', icon: '', iconSrc: '' }))
    await expect(heading).toHaveCount(0)
    await expect(iconBox).toBeHidden()
    await expect(host.getByRole('button', { name: 'View inventory' })).toBeVisible()
    return { keepsSlottedActionWhenHeadingIsCleared: true }
}
