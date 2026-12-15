import assert from 'node:assert/strict'
import { expect, type Page } from '@playwright/test'
import type { FileQueue, FileQueueFileRequestDetail, FileQueueRemoveDetail } from '../components/form/file-queue/index.js'

interface EventSummary {
    element: string
    type: string
    value?: string
    reason?: string
    bubbles: boolean
    composed: boolean
}

declare global { interface Window {
    cubeParityEvents: EventSummary[]
} }

export async function exerciseInteractions(page: Page): Promise<object> {
    await page.waitForFunction(() => [
        'cb-button', 'cb-tabs', 'cb-segmented-control', 'cb-verification-code',
        'cb-number-input', 'cb-modal', 'cb-dropdown', 'cb-file-queue',
        'cb-table', 'cb-resizable-panel', 'cb-pagination',
    ].every(tag => customElements.get(tag)))
    await page.evaluate(() => {
        const events: EventSummary[] = []
        ;window.cubeParityEvents = events
        const ids = ['toggle', 'tabs', 'segments', 'otp', 'modal', 'dropdown', 'file-queue', 'table', 'resize', 'pagination']
        for (const id of ids) {
            for (const type of ['action', 'change', 'close', 'cancel', 'selectionchange', 'filesrequest', 'removerequest']) {
                document.getElementById(id)?.addEventListener(type, event => {
                    if (!(event instanceof CustomEvent) || event.target !== event.currentTarget) return
                    const detail: { value?: string | number | boolean; reason?: string } | undefined = event.detail
                    events.push({
                        element: id, type, value: detail?.value === undefined ? undefined : String(detail.value),
                        reason: detail?.reason, bubbles: event.bubbles, composed: event.composed,
                    })
                })
            }
        }
        const queue = document.getElementById('file-queue') as FileQueue
        queue.addEventListener('filesrequest', event => {
            const { files } = (event as CustomEvent<FileQueueFileRequestDetail>).detail
            queue.items = [...queue.items, ...files.map(file => ({ id: file.name, name: file.name, file }))]
        })
        queue.addEventListener('removerequest', event => {
            const { id } = (event as CustomEvent<FileQueueRemoveDetail>).detail
            queue.items = queue.items.filter(item => item.id !== id)
        })
        const items = ['Design', 'Preview', 'Code'].map(label => ({ id: label.toLowerCase(), label }))
        Object.assign(document.getElementById('tabs')!, { items, value: 'design' })
        Object.assign(document.getElementById('segments')!, { items, value: 'design' })
        Object.assign(document.getElementById('dropdown')!, { items: [{ id: 'open', label: 'Open' }, { id: 'delete', label: 'Delete' }] })
        Object.assign(document.getElementById('pagination')!, { page: 2, totalPages: 8, pageLabel: 'Page {page}' })
        Object.assign(document.getElementById('resize')!, { label: 'Properties', value: 320, min: 240, max: 400, step: 20, resizeLabel: 'Resize properties' })
        Object.assign(document.getElementById('table')!, {
            label: 'Pages',
            items: [{ id: 'home', name: 'Home' }, { id: 'pricing', name: 'Pricing' }],
            columns: [{ id: 'name', field: 'name', header: 'Name', sortable: true }],
            itemKey: 'id', sortBy: 'name', sortDirection: 'asc', sortDescendingLabel: 'Sort {column} descending',
        })
    })

    const toggle = page.getByRole('button', { name: 'Pin preview' })
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')

    const tabs = page.locator('#tabs')
    await tabs.getByRole('tab', { name: 'Design' }).press('ArrowRight')
    await expect(tabs.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true')
    await tabs.evaluate(node => { Object.assign(node, { stacked: true }) })
    await expect(tabs.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical')
    await tabs.getByRole('tab', { name: 'Preview' }).press('ArrowDown')
    await expect(tabs.getByRole('tab', { name: 'Code' })).toHaveAttribute('aria-selected', 'true')

    const segments = page.locator('#segments')
    await segments.getByRole('radio', { name: 'Design' }).press('ArrowRight')
    await segments.getByRole('radio', { name: 'Preview' }).press('Space')
    await expect(segments.getByRole('radio', { name: 'Preview' })).toHaveAttribute('aria-checked', 'true')

    const form = page.locator('#profile')
    const otp = form.getByRole('textbox', { name: 'Verification code' })
    await expect(otp).toHaveValue('')
    expect(await form.evaluate(node => (node as HTMLFormElement).checkValidity())).toBe(false)
    await otp.pressSequentially('012345')
    await expect(otp).toHaveValue('012345')
    await expect(form.getByRole('spinbutton', { name: 'Quantity' })).toHaveValue('12')
    await form.getByRole('spinbutton', { name: 'Quantity' }).press('ArrowUp')
    await expect(form.getByRole('spinbutton', { name: 'Quantity' })).toHaveValue('14')
    expect(await form.evaluate(node => (node as HTMLFormElement).checkValidity())).toBe(true)
    const formData = await form.evaluate(node => Array.from(new FormData(node as HTMLFormElement).entries()))
    expect(formData).toEqual([['otp_code', '012345'], ['quantity', '14']])
    await form.evaluate(node => (node as HTMLFormElement).reset())
    await expect(otp).toHaveValue('')

    const modal = page.locator('#modal')
    await modal.evaluate(node => (node as HTMLElement & { show(): boolean }).show())
    const dialog = page.getByRole('dialog', { name: 'Create a page' })
    await expect(dialog).toBeVisible()
    await expect(page.getByRole('button', { name: 'Create page', exact: true })).toBeVisible()
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).toBeHidden()
    await modal.evaluate(node => (node as HTMLElement & { show(): boolean }).show())
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    const dropdown = page.locator('#dropdown')
    const actions = dropdown.getByRole('button', { name: 'Actions' })
    await actions.click()
    await expect(actions).toHaveAttribute('aria-expanded', 'true')
    await dropdown.getByRole('menuitem', { name: 'Open' }).click()
    await expect(actions).toHaveAttribute('aria-expanded', 'false')

    const queue = page.locator('#file-queue')
    await queue.locator('input[type="file"]').setInputFiles({ name: 'demo.txt', mimeType: 'text/plain', buffer: Buffer.from('test') })
    await expect(queue.getByText('demo.txt', { exact: true })).toBeVisible()
    await queue.getByRole('button', { name: 'Remove demo.txt' }).click()
    await expect(queue.getByText('demo.txt', { exact: true })).toHaveCount(0)

    const table = page.locator('#table')
    await expect(table.getByRole('table', { name: 'Pages' })).toBeVisible()
    await table.getByRole('button', { name: 'Sort Name descending' }).click()
    await expect(table.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'descending')
    const rowOrder = (await table.locator('tbody [part~="data-row"]').allTextContents()).map(text => text.replace(/\s+/g, ' ').trim())
    expect(rowOrder.map(row => row.trim())).toEqual(['Pricing', 'Home'])

    const resize = page.locator('#resize')
    await resize.getByRole('separator', { name: 'Resize properties' }).press('ArrowRight')
    await expect(resize).toHaveJSProperty('value', 300)

    const pageThree = page.locator('#pagination').getByRole('button', { name: 'Page 3' })
    await pageThree.click()
    await expect(pageThree).toHaveAttribute('aria-current', 'page')

    const events = await page.evaluate(() => window.cubeParityEvents)
    expect(events).toEqual(expect.arrayContaining([
        expect.objectContaining({ element: 'toggle', type: 'change' }),
        expect.objectContaining({ element: 'tabs', type: 'change' }),
        expect.objectContaining({ element: 'otp', type: 'change', value: '012345' }),
        expect.objectContaining({ element: 'modal', type: 'close', reason: 'cancelled' }),
        expect.objectContaining({ element: 'dropdown', type: 'change', value: 'open' }),
        expect.objectContaining({ element: 'file-queue', type: 'filesrequest' }),
        expect.objectContaining({ element: 'file-queue', type: 'removerequest' }),
    ]))
    return { formData, rowOrder, events }
}

export async function exerciseToolbar(page: Page): Promise<{ size: string | null; label: string | null; slottedClicks: string | null }> {
    const toolbar = page.locator('cb-toolbar[data-cube-parity="toolbar"]')
    await toolbar.evaluate(host => {
        Object.assign(host, { accessibleLabel: 'Review tools', size: 'sm' })
        host.querySelector('button')?.addEventListener('click', () => host.setAttribute('data-parity-slotted-clicks', '1'))
    })
    const controls = toolbar.getByRole('toolbar', { name: 'Review tools' })
    await expect(controls).toBeVisible()
    await page.getByRole('button', { name: 'Move layer' }).click()
    await expect(toolbar).toHaveAttribute('data-parity-slotted-clicks', '1')
    return {
        size: await toolbar.getAttribute('data-size'),
        label: await controls.getAttribute('aria-label'),
        slottedClicks: await toolbar.getAttribute('data-parity-slotted-clicks'),
    }
}

export async function exerciseButton(page: Page): Promise<object> {
    const host = page.locator('cb-button[data-cube-parity="button"]')
    const button = host.locator('button')
    await host.evaluate(node => {
        Object.assign(node, { pressed: false, indicator: true, indicatorLabel: 'New change', icon: 'check' })
        const events: Array<[string, unknown]> = []
        for (const name of ['beforechange', 'change']) {
            node.addEventListener(name, event => {
                if (!(event instanceof CustomEvent)) return
                const { value, pressed, previousValue, originalEvent } = event.detail
                events.push([name, { value, pressed, previousValue, type: originalEvent?.type }])
                node.setAttribute('data-parity-events', JSON.stringify(events))
            })
        }
    })
    await expect(button).toHaveAttribute('aria-pressed', 'false')
    await expect(button).toHaveAttribute('aria-description', 'New change')
    await host.evaluate((node: HTMLElement) => node.focus())
    await expect(button).toBeFocused()
    await host.evaluate((node: HTMLElement) => node.click())
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    const events = JSON.parse(await host.getAttribute('data-parity-events') ?? '[]')
    await host.evaluate(node => node.addEventListener('beforechange', event => event.preventDefault(), { once: true }))
    await host.evaluate(node => Reflect.get(node, 'toggle').call(node))
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await host.evaluate(node => {
        Object.assign(node, { pressed: undefined })
        const embedded = document.createElement('cb-button')
        embedded.id = 'embedded'
        embedded.setAttribute('data-semantic-host', '')
        embedded.setAttribute('role', 'tab')
        embedded.setAttribute('aria-selected', 'true')
        embedded.setAttribute('label', 'Panel')
        embedded.setAttribute('data-count', '0')
        embedded.addEventListener('action', () => {
            embedded.dataset.count = String(Number(embedded.dataset.count) + 1)
        })
        node.after(embedded)
    })
    await expect(button).not.toHaveAttribute('aria-pressed')
    const embedded = page.locator('#embedded')
    await expect(embedded).toHaveAttribute('role', 'tab')
    await expect(embedded).toHaveAttribute('aria-selected', 'true')
    await expect(embedded).toHaveAttribute('aria-label', 'Panel')
    await expect(embedded.locator('button')).toHaveAttribute('tabindex', '-1')
    await embedded.evaluate((node: HTMLElement) => node.focus())
    await expect(embedded).toBeFocused()
    await embedded.press('Enter')
    await embedded.press('Space')
    await embedded.evaluate((node: HTMLElement) => node.click())
    await expect(embedded).toHaveAttribute('data-count', '3')
    await embedded.evaluate(node => Object.assign(node, { disabled: true }))
    await expect(embedded).toHaveAttribute('aria-disabled', 'true')
    await embedded.press('Enter')
    await embedded.evaluate((node: HTMLElement) => node.click())
    await expect(embedded).toHaveAttribute('data-count', '3')
    return { events, embeddedActions: await embedded.getAttribute('data-count') }
}

export async function exerciseLink(page: Page): Promise<object> {
    const host = page.locator('cb-link[data-cube-parity="link"]')
    const anchor = host.locator('a')
    await host.evaluate(node => {
        Object.assign(node, { href: '#details', target: '_blank', download: 'attachment.txt' })
        node.addEventListener('beforenavigate', event => event.preventDefault(), { once: true })
        node.addEventListener('navigate', event => {
            if (!(event instanceof CustomEvent)) return
            node.setAttribute('data-navigation', JSON.stringify({
                href: event.detail.href,
                event: event.detail.originalEvent?.type,
            }))
        })
    })
    await expect(anchor).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(anchor).toHaveAttribute('download', 'attachment.txt')
    await host.evaluate(node => Object.assign(node, { target: '', download: '' }))
    await anchor.click()
    await expect(host).not.toHaveAttribute('data-navigation')
    expect(new URL(page.url()).hash).toBe('')
    await anchor.click()
    await expect(host).toHaveAttribute('data-navigation', '{"href":"#details","event":"click"}')
    await expect.poll(() => new URL(page.url()).hash).toBe('#details')
    await host.evaluate(node => Object.assign(node, { href: 'javascript:void(0)', pressed: false }))
    await expect(anchor).toHaveAttribute('href', '')
    await expect(anchor).not.toHaveAttribute('aria-pressed')
    expect(await host.evaluate(node => (node.constructor as typeof HTMLElement & { observedAttributes: string[] }).observedAttributes.includes('pressed'))).toBe(false)
    await host.evaluate(node => Object.assign(node, { disabled: true }))
    await expect(anchor).toHaveAttribute('aria-disabled', 'true')
    await expect(anchor).not.toHaveAttribute('href')
    return { hash: new URL(page.url()).hash }
}

export async function exerciseDisclosure(page: Page, slug: 'panel-header' | 'docked-panel'): Promise<object> {
    const host = page.locator(`cb-${slug}[data-cube-parity="${slug}"]`)
    await host.evaluate(node => {
        Object.assign(node, { collapsible: true, expanded: true, label: 'Inspector', collapseLabel: 'Collapse panel', expandLabel: 'Expand panel' })
        node.addEventListener('beforetoggle', event => event.preventDefault(), { once: true })
        node.addEventListener('toggle', event => {
            if (event instanceof CustomEvent) node.setAttribute('data-toggle', String(event.detail.expanded))
        })
    })
    const collapse = host.getByRole('button', { name: 'Collapse panel' })
    await expect(collapse, 'Initial or current expanded disclosure').toHaveAttribute('aria-expanded', 'true')
    await collapse.click()
    await expect(collapse, 'Initial or current expanded disclosure').toHaveAttribute('aria-expanded', 'true')
    await expect(host).not.toHaveAttribute('data-toggle')
    await collapse.press('Space')
    const expand = host.getByRole('button', { name: 'Expand panel' })
    await expect(expand).toHaveAttribute('aria-expanded', 'false')
    await expect(host).toHaveAttribute('data-toggle', 'false')
    await expect(host).not.toHaveAttribute('expanded')
    if (slug === 'docked-panel') await expect(host.locator('div[part="content"]')).toBeHidden()
    await expand.press('Enter')
    await expect(host).toHaveAttribute('data-toggle', 'true')
    await expect(collapse, 'Initial or current expanded disclosure').toHaveAttribute('aria-expanded', 'true')
    if (slug === 'docked-panel') await expect(host.locator('div[part="content"]')).toBeVisible()
    return { expanded: await collapse.getAttribute('aria-expanded') }
}

export async function exerciseButtonGroup(page: Page): Promise<object> {
    const host = page.locator('cb-button-group[data-cube-parity="button-group"]')
    await host.evaluate(node => {
        Object.assign(node, {
            label: 'Page actions',
            items: [
                'Save',
                { value: 'retry', label: 'Retry' },
                { id: 'retry', label: 'Duplicate' },
                { id: 'separator', separator: true },
                { id: 'disabled', label: 'Not available', disabled: true },
            ],
        })
        node.addEventListener('beforeaction', event => event.preventDefault(), { once: true })
        node.addEventListener('action', event => {
            if (!(event instanceof CustomEvent)) return
            const { item, value, originalEvent } = event.detail
            node.setAttribute('data-activation', JSON.stringify([value, item?.id, item?.label, originalEvent?.type]))
        })
    })
    await expect(host.getByRole('group', { name: 'Page actions' })).toBeVisible()
    await expect(host.getByRole('button')).toHaveCount(3)
    await expect(host.getByRole('button', { name: 'Not available' })).toBeDisabled()
    const retry = host.getByRole('button', { name: 'Retry' })
    await retry.click()
    await expect(host).not.toHaveAttribute('data-activation')
    await retry.press('Enter')
    await expect(host).toHaveAttribute('data-activation', '["retry","retry","Retry","action"]')
    await host.getByRole('button', { name: 'Save' }).click()
    await expect(host).toHaveAttribute('data-activation', '["Save","Save","Save","action"]')
    return { activation: await host.getAttribute('data-activation') }
}

export async function exercisePagination(page: Page): Promise<object> {
    const host = page.locator('cb-pagination[data-cube-parity="pagination"]')
    await host.evaluate(node => {
        Object.assign(node, { page: 5, totalPages: 12, previousLabel: 'Previous page', nextLabel: 'Next page', pageLabel: 'Page {page}', label: 'Projects' })
        node.addEventListener('beforechange', event => event.preventDefault(), { once: true })
        node.addEventListener('change', event => {
            if (!(event instanceof CustomEvent)) return
            node.setAttribute('data-change', JSON.stringify([event.detail.previousValue, event.detail.page]))
        })
    })
    await expect(host.getByRole('navigation', { name: 'Projects' })).toBeVisible()
    await expect(host.locator('[part="page"]')).toHaveCount(5)
    await expect(host.locator('[part="ellipsis"]')).toHaveCount(2)
    await expect(host.getByRole('button', { name: 'Page 5' })).toHaveAttribute('aria-current', 'page')
    await host.getByRole('button', { name: 'Next page' }).click()
    await expect(host.getByRole('button', { name: 'Page 5' })).toHaveAttribute('aria-current', 'page')
    await expect(host).not.toHaveAttribute('data-change')
    await host.getByRole('button', { name: 'Next page' }).press('Enter')
    await expect(host).toHaveAttribute('data-change', '[5,6]')
    await expect(host.getByRole('button', { name: 'Page 6' })).toHaveAttribute('aria-current', 'page')
    await host.getByRole('button', { name: 'Page 12' }).click()
    await expect(host).toHaveAttribute('data-change', '[6,12]')
    await expect(host.getByRole('button', { name: 'Next page' })).toBeDisabled()
    return { page: await host.evaluate(node => Reflect.get(node, 'page')) }
}

export async function exerciseBreadcrumb(page: Page): Promise<object> {
    const host = page.locator('cb-breadcrumb[data-cube-parity="breadcrumb"]')
    await host.evaluate(node => {
        Object.assign(node, {
            label: 'Project path', maxItems: 3, expandLabel: 'Show all locations',
            items: [
                { id: 'home', label: 'Home', href: '#home' },
                { id: 'projects', label: 'Projects', href: '#projects' },
                { id: 'current-project', label: 'Project', href: '#project' },
                { id: 'pages', label: 'Pages' },
                { id: 'editor', label: 'Editor', icon: 'file' },
            ],
        })
        node.addEventListener('beforenavigate', event => event.preventDefault(), { once: true })
        node.addEventListener('navigate', event => {
            if (event instanceof CustomEvent) node.setAttribute('data-location', String(event.detail.id))
        })
    })
    await expect(host.getByRole('navigation', { name: 'Project path' })).toBeVisible()
    await expect(host.locator('[aria-current="page"]')).toHaveText('Editor')
    await expect(host.locator('li')).toHaveCount(4)
    await host.getByRole('button', { name: 'Show all locations' }).press('Enter')
    await expect(host.locator('li')).toHaveCount(5)
    const projects = host.getByRole('link', { name: 'Projects' })
    await projects.click()
    expect(new URL(page.url()).hash).toBe('')
    await expect(host).not.toHaveAttribute('data-location')
    await projects.click()
    await expect(host).toHaveAttribute('data-location', 'projects')
    await expect.poll(() => new URL(page.url()).hash).toBe('#projects')
    return { location: await host.getAttribute('data-location') }
}

export async function exerciseSidebar(page: Page): Promise<object> {
    const host = page.locator('cb-sidebar[data-cube-parity="sidebar"]')
    await host.evaluate(node => {
        Object.assign(node, { collapsible: true, expanded: false, placement: 'end', label: 'Project', expandLabel: 'Open sidebar', collapseLabel: 'Close sidebar' })
        node.addEventListener('beforetoggle', event => event.preventDefault(), { once: true })
        node.addEventListener('toggle', event => {
            if (event instanceof CustomEvent) node.setAttribute('data-toggle', String(event.detail.expanded))
        })
    })
    await expect(host).toHaveCSS('width', '48px')
    await expect(host).toHaveAttribute('data-placement', 'end')
    const canceled = await host.evaluate(node => Reflect.get(node, 'toggle').call(node))
    expect(canceled).toBe(false)
    await expect(host).not.toHaveAttribute('data-toggle')
    await host.getByRole('button', { name: 'Open sidebar' }).press('Enter')
    await expect(host).toHaveAttribute('data-toggle', 'true')
    await expect(host).toHaveCSS('width', '280px')
    await expect(host.getByText('Project')).toBeVisible()
    const accepted = await host.evaluate(node => Reflect.get(node, 'toggle').call(node))
    expect(accepted).toBe(true)
    await expect(host).toHaveAttribute('data-toggle', 'false')
    await expect(host).toHaveCSS('width', '48px')
    return { canceled, accepted }
}

export async function exerciseDeviceFrame(page: Page): Promise<object> {
    const host = page.locator('cb-device-frame[data-cube-parity="device-frame"]')
    const frame = host.locator('[part~="device"]')
    await host.evaluate(node => {
        Object.assign(node, {
            device: 'tablet', orientation: 'portrait', showChrome: false,
            screenLabel: 'Website canvas', orientationLabel: 'Rotate preview',
        })
        node.addEventListener('beforechange', event => event.preventDefault(), { once: true })
        node.addEventListener('change', event => {
            if (!(event instanceof CustomEvent)) return
            const { value, orientation, previousValue } = event.detail
            node.setAttribute('data-orientation-change', JSON.stringify([value, previousValue, orientation]))
        })
    })
    await expect(frame).toHaveAttribute('data-device', 'tablet')
    await expect(frame).toHaveAttribute('data-chrome', 'false')
    await expect(frame).toHaveCSS('aspect-ratio', '768 / 1024')
    await expect(host.getByRole('region', { name: 'Website canvas' })).toBeVisible()
    const rotate = host.getByRole('button', { name: 'Rotate preview' })
    await rotate.click()
    await expect(host).not.toHaveAttribute('data-orientation-change')
    await rotate.press('Enter')
    await expect(host).toHaveAttribute('data-orientation-change', '["landscape","portrait","landscape"]')
    await expect(frame).toHaveCSS('aspect-ratio', '1024 / 768')
    const changed = await host.evaluate(node => Reflect.get(node, 'toggleOrientation').call(node))
    expect(changed).toBe(true)
    await expect(frame).toHaveCSS('aspect-ratio', '768 / 1024')
    await host.evaluate(node => Object.assign(node, { disabled: true }))
    const disabled = await host.evaluate(node => Reflect.get(node, 'toggleOrientation').call(node))
    expect(disabled).toBe(false)
    return { changed, disabled }
}

export async function exerciseChoice(page: Page, slug: 'checkbox' | 'switch'): Promise<object> {
    await page.locator(`cb-${slug}[data-cube-parity="${slug}"]`).evaluate((existing, name) => {
        const form = document.createElement('form')
        form.id = 'choice-form'
        const fieldset = document.createElement('fieldset')
        const choice = document.createElement('cb-' + name)
        choice.id = 'choice-to-test'
        Object.assign(choice, { checked: true, name: 'published', value: 'yes', label: 'Published', required: true })
        choice.addEventListener('beforechange', event => event.preventDefault(), { once: true })
        form.addEventListener('change', event => {
            if (!(event instanceof CustomEvent)) return
            const { value, checked, previousValue } = event.detail
            choice.setAttribute('data-choice-event', JSON.stringify([value, checked, previousValue]))
        })
        fieldset.append(choice)
        form.append(fieldset)
        existing.after(form)
    }, slug)

    const form = page.locator('#choice-form')
    const control = page.locator('#choice-to-test')
    const input = control.getByRole(slug)
    const submitted = () => form.evaluate((node: HTMLFormElement) => [...new FormData(node)])
    await expect(input).toBeChecked()
    expect(await submitted()).toEqual([['published', 'yes']])
    await input.press('Space')
    await expect(input).toBeChecked()
    await expect(control).not.toHaveAttribute('data-choice-event')
    await input.press('Space')
    await expect(input).not.toBeChecked()
    await expect(control).toHaveAttribute('data-choice-event', '[false,false,true]')
    expect(await submitted()).toEqual([])
    expect(await form.evaluate((node: HTMLFormElement) => node.checkValidity())).toBe(false)
    await form.evaluate((node: HTMLFormElement) => node.reset())
    await expect(input).toBeChecked()
    expect(await submitted()).toEqual([['published', 'yes']])
    await form.locator('fieldset').evaluate((node: HTMLFieldSetElement) => { node.disabled = true })
    await expect(input).toBeDisabled()
    expect(await control.evaluate(node => Reflect.get(node, 'disabled'))).toBe(false)
    expect(await submitted()).toEqual([])
    await form.locator('fieldset').evaluate((node: HTMLFieldSetElement) => { node.disabled = false })
    await expect(input).toBeEnabled()
    expect(await submitted()).toEqual([['published', 'yes']])
    const accepted = await control.evaluate(node => Reflect.get(node, 'setChecked').call(node, false))
    expect(accepted).toBe(true)
    await expect(input).not.toBeChecked()
    await control.evaluate(node => Object.assign(node, { readOnly: true }))
    await input.press('Space')
    await expect(input).not.toBeChecked()
    return { accepted, submitted: await submitted() }
}

export async function exerciseRadio(page: Page): Promise<object> {
    await page.locator('cb-radio[data-cube-parity="radio"]').evaluate(existing => {
        const fixture = document.createElement('div')
        for (let index = 0; index < 2; index += 1) {
            const form = document.createElement('form')
            form.id = 'radio-form-' + index
            for (const [label, value, checked] of [['Low', 'low', true], ['High', 'high', false]] as const) {
                const radio = document.createElement('cb-radio')
                Object.assign(radio, { name: 'priority', label, value, checked })
                form.append(radio)
            }
            fixture.append(form)
        }
        existing.after(fixture)
    })
    const form = page.locator('#radio-form-0')
    const separateForm = page.locator('#radio-form-1')
    const low = form.getByRole('radio', { name: 'Low' })
    const high = form.getByRole('radio', { name: 'High' })
    const serialize = () => form.evaluate((node: HTMLFormElement) => [...new FormData(node)])
    await expect(low).toBeChecked()
    expect(await serialize()).toEqual([['priority', 'low']])
    await high.click()
    await expect(high).toBeChecked()
    await expect(low).not.toBeChecked()
    await expect(separateForm.getByRole('radio', { name: 'Low' })).toBeChecked()
    expect(await serialize()).toEqual([['priority', 'high']])
    await form.evaluate((node: HTMLFormElement) => node.reset())
    await expect(low).toBeChecked()
    await expect(high).not.toBeChecked()
    return { values: await serialize() }
}

export async function exerciseNumberInput(page: Page): Promise<object> {
    await page.locator('cb-number-input[data-cube-parity="number-input"]').evaluate(existing => {
        const form = document.createElement('form')
        form.id = 'numeric-form'
        const fieldset = document.createElement('fieldset')
        const number = document.createElement('cb-number-input')
        number.id = 'numeric-control'
        Object.assign(number, { name: 'quantity', label: 'Quantity', value: 12, min: 10, max: 20, step: 2, required: true })
        number.addEventListener('beforechange', event => event.preventDefault(), { once: true })
        form.addEventListener('change', event => {
            if (!(event instanceof CustomEvent)) return
            number.setAttribute('data-change', JSON.stringify([event.detail.previousValue, event.detail.value]))
        })
        fieldset.append(number)
        form.append(fieldset)
        existing.after(form)
    })
    const form = page.locator('#numeric-form')
    const control = page.locator('#numeric-control')
    const input = control.getByRole('spinbutton', { name: 'Quantity' })
    const values = () => form.evaluate((node: HTMLFormElement) => [...new FormData(node)])
    await expect(input).toHaveValue('12')
    expect(await values()).toEqual([['quantity', '12']])
    await input.fill('14')
    await expect(input).toHaveValue('12')
    await expect(control).not.toHaveAttribute('data-change')
    await input.fill('14')
    await expect(control).toHaveAttribute('data-change', '[12,14]')
    expect(await values()).toEqual([['quantity', '14']])
    await input.fill('13')
    expect(await control.evaluate(node => Reflect.get(node, 'validity').stepMismatch)).toBe(true)
    await form.evaluate((node: HTMLFormElement) => node.reset())
    await expect(input).toHaveValue('12')
    await form.locator('fieldset').evaluate((node: HTMLFieldSetElement) => { node.disabled = true })
    await expect(input).toBeDisabled()
    expect(await values()).toEqual([])
    return { value: await control.evaluate(node => Reflect.get(node, 'value')) }
}

export async function exerciseStepper(page: Page): Promise<object> {
    const host = page.locator('cb-stepper[data-cube-parity="stepper"]')
    await host.evaluate(node => {
        Object.assign(node, { label: 'Seats', value: 12, min: 10, max: 16, step: 2, decrementLabel: 'Remove seats', incrementLabel: 'Add seats' })
        node.addEventListener('beforechange', event => event.preventDefault(), { once: true })
        node.addEventListener('change', event => {
            if (!(event instanceof CustomEvent)) return
            node.setAttribute('data-change', JSON.stringify([event.detail.previousValue, event.detail.value]))
        })
    })
    const input = host.getByRole('spinbutton', { name: 'Seats' })
    const more = host.getByRole('button', { name: 'Add seats' })
    await more.click()
    await expect(input).toHaveValue('12')
    await expect(host).not.toHaveAttribute('data-change')
    await more.press('Enter')
    await expect(input).toHaveValue('14')
    await expect(host).toHaveAttribute('data-change', '[12,14]')
    await more.click()
    await expect(input).toHaveValue('16')
    await expect(more).toBeDisabled()
    await host.getByRole('button', { name: 'Remove seats' }).click()
    await expect(input).toHaveValue('14')
    await host.evaluate(node => Object.assign(node, { readOnly: true }))
    await expect(more).toBeDisabled()
    return { value: await input.inputValue() }
}

export async function exerciseProgressSteps(page: Page): Promise<object> {
    const host = page.locator('cb-progress-steps[data-cube-parity="progress-steps"]')
    await host.evaluate(node => {
        Object.assign(node, { totalSteps: 4, activeIndex: 1, lastReachableIndex: 2, label: 'Progress', stepLabel: 'Page {step}' })
        const clicked: number[] = []
        node.addEventListener('click', event => {
            clicked.push(event instanceof CustomEvent ? event.detail.index : -1)
            node.setAttribute('data-step-clicks', JSON.stringify(clicked))
        })
    })
    await expect(host.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'step')
    await expect(host.getByRole('button', { name: 'Page 4' })).toBeDisabled()
    await host.getByRole('button', { name: 'Page 1' }).click()
    await host.getByRole('button', { name: 'Page 2' }).press('Enter')
    await expect(host).toHaveAttribute('data-step-clicks', '[0,1]')
    await host.evaluate(node => Object.assign(node, { activeIndex: 2, variant: 'lines', stepLabels: ['Business', 'Materials'] }))
    await expect(host.getByRole('button', { name: 'Materials' })).toBeFocused()
    await expect(host.getByRole('button', { name: 'Page 3' })).toHaveAttribute('aria-current', 'step')
    await expect(host.locator('[part="dot"]').first()).toHaveCSS('width', '28px')
    return { clickEvents: await host.getAttribute('data-step-clicks') }
}

export async function exerciseExpandableSection(page: Page): Promise<object> {
    const host = page.locator('cb-expandable-section[data-cube-parity="expandable-section"]')
    const panel = host.locator('div[part="panel"]')
    const extras = host.locator('[part="header-extras"]')
    await host.evaluate(node => {
        Object.assign(node, { label: 'Settings', counter: '2', headingLevel: 3, variant: 'container' })
        node.addEventListener('beforeexpansionchange', event => event.preventDefault(), { once: true })
        const info = document.createElement('span')
        info.slot = 'header-info'
        info.textContent = 'Available'
        node.append(info)
    })
    const trigger = host.getByRole('button', { name: 'Settings 2' })
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(trigger).toHaveAttribute('aria-controls', (await panel.getAttribute('id'))!)
    await expect(panel).toHaveAttribute('aria-labelledby', (await trigger.getAttribute('id'))!)
    await expect(host.getByRole('heading', { name: 'Settings', level: 3 })).toBeVisible()
    await expect(extras).not.toHaveAttribute('hidden')
    await expect(host.getByText('Available')).toBeVisible()
    await expect(panel).toBeHidden()
    await trigger.press('Enter')
    await expect(panel).toBeHidden()
    const opened = await host.evaluate(node => Reflect.get(node, 'expand').call(node))
    expect(opened).toBe(true)
    await expect(panel).toBeVisible()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const unchanged = await host.evaluate(node => Reflect.get(node, 'expand').call(node))
    expect(unchanged).toBe(false)
    await trigger.press('Space')
    await expect(panel).toBeHidden()
    await expect(panel).toHaveAttribute('inert', '')
    return { opened, unchanged }
}

export async function exercisePropertyGroup(page: Page): Promise<object> {
    const host = page.locator('cb-property-group[data-cube-parity="property-group"]')
    await host.evaluate(node => {
        Object.assign(node, { label: 'Layout', mixed: true, mixedLabel: 'Mixed values', dirty: true, resetLabel: 'Reset layout' })
        node.addEventListener('beforereset', event => event.preventDefault(), { once: true })
        node.addEventListener('reset', () => node.setAttribute('data-reset', 'accepted'))
        const child = document.createElement('cb-expandable-section')
        child.setAttribute('label', 'Nested')
        child.textContent = 'Nested content'
        node.append(child)
    })
    await expect(host.getByText('Mixed values')).toBeVisible()
    await expect(host).toHaveAttribute('data-dirty', '')
    const reset = host.getByRole('button', { name: 'Reset layout' })
    await reset.press('Enter')
    await expect(host).not.toHaveAttribute('data-reset')
    const accepted = await host.evaluate(node => Reflect.get(node, 'reset').call(node))
    expect(accepted).toBe(true)
    await expect(host).toHaveAttribute('data-reset', 'accepted')
    await host.getByRole('button', { name: 'Nested', exact: true }).click()
    await expect(host.getByText('Nested content')).toBeVisible()
    await expect(host.locator('cb-expandable-section[part="section"]')).toHaveAttribute('data-expanded', '')
    const toggled = await host.evaluate(node => Reflect.get(node, 'toggle').call(node))
    expect(toggled).toBe(true)
    await expect(host.locator('cb-expandable-section[part="section"]')).not.toHaveAttribute('data-expanded')
    return { accepted, toggled }
}

export async function exerciseField(page: Page): Promise<object> {
    const host = page.locator('cb-field[data-cube-parity="field"]')
    const input = host.locator('input')
    const group = host.locator('[part="field"]')
    const numberInput = host.locator('cb-number-input')
    await host.evaluate(node => Object.assign(node, { label: 'Count', errorText: 'A count is required.', required: true, disabled: true }))
    await expect(numberInput).toHaveJSProperty('accessibleLabel', 'Count')
    await expect(numberInput).toHaveJSProperty('required', true)
    await expect(numberInput).toHaveJSProperty('disabled', true)
    await expect(numberInput).toHaveAttribute('data-field-invalid', '')
    await host.evaluate(node => {
        node.querySelector('cb-number-input')?.replaceWith(document.createElement('input'))
        Object.assign(node, {
            label: 'Phone', accessibleLabel: 'Contact phone', description: 'Include the country code.',
            helpText: 'Use your office number.', optionalLabel: 'Optional',
            detailsLabel: 'Formatting help', details: 'Do not use spaces.',
            errorText: '', required: false, disabled: false,
        })
    })
    await expect(input).toHaveAccessibleName('Contact phone')
    await expect(input).toHaveAttribute('aria-description', 'Include the country code. Use your office number.')
    await expect(host.getByText('Optional', { exact: true })).toBeVisible()
    await expect(group).toHaveAccessibleName('Phone')
    await host.getByText('Phone', { exact: true }).click()
    await expect(input).toBeFocused()
    await host.getByText('Formatting help', { exact: true }).click()
    await expect(host.getByText('Do not use spaces.', { exact: true })).toBeVisible()
    await host.evaluate(node => Object.assign(node, { errorText: 'Phone number required.', disabled: true, required: true }))
    await expect(input).toBeDisabled()
    await expect(input).toHaveJSProperty('required', true)
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toHaveAttribute('aria-description', 'Include the country code. Use your office number. Phone number required.')
    await expect(host.getByText('Optional', { exact: true })).toBeHidden()
    await expect(host.getByText('Phone number required.', { exact: true })).toBeVisible()
    await host.evaluate(node => {
        node.querySelector('input')?.replaceWith(document.createElement('textarea'))
        Object.assign(node, { errorText: '', successText: 'Ready to use.', disabled: false, required: false })
    })
    const replacement = host.locator('textarea')
    await expect(replacement).toBeEnabled()
    await expect(replacement).not.toHaveAttribute('aria-invalid')
    await expect(replacement).toHaveAttribute('aria-description', 'Include the country code. Use your office number. Ready to use.')
    await expect(replacement).toHaveAttribute('data-field-success', '')
    await expect(host.getByText('Ready to use.', { exact: true })).toBeVisible()
    return { validNativeControl: true, slots: true }
}

export async function exerciseCanvasMarker(page: Page, slug: 'remote-cursor' | 'comment-pin'): Promise<object> {
    const host = page.locator(`cb-${slug}[data-cube-parity="${slug}"]`)
    const canvas = host.getByRole('region')
    await host.evaluate(node => {
        Object.assign(node, { label: 'Kim', accessibleLabel: 'Review marker', description: 'A collaborator is here.' })
        node.addEventListener('beforeaction', event => {
            const current = Number(node.dataset.before ?? 0)
            node.dataset.before = String(current + 1)
            if (!current) event.preventDefault()
        })
        node.addEventListener('action', event => {
            if (!(event instanceof CustomEvent)) return
            node.dataset.action = String(event.detail.item === null && event.detail.originalEvent.type === 'click')
        })
        node.addEventListener('nudge', event => {
            if (!(event instanceof CustomEvent)) return
            node.dataset.nudge = event.detail.direction
            node.dataset.prevented = String(event.detail.originalEvent.defaultPrevented)
        })
    })
    await expect(canvas).toHaveAccessibleName('Review marker')
    await expect(host.getByText('A collaborator is here.')).toBeVisible()
    await expect(host.locator('[part="cursor-label"]')).toHaveText(slug === 'comment-pin' ? '1' : 'Kim')
    expect(await host.locator('[part~="canvas-stage"] svg').count()).toBe(1)
    await canvas.click()
    await expect(host).not.toHaveAttribute('data-action')
    await canvas.click()
    await expect(host).toHaveAttribute('data-action', 'true')
    await canvas.press('ArrowRight')
    await expect(host).toHaveAttribute('data-nudge', 'ArrowRight')
    await expect(host).toHaveAttribute('data-prevented', 'true')
    await host.evaluate(node => Object.assign(node, { disabled: true }))
    await expect(canvas).toHaveAttribute('tabindex', '-1')
    await canvas.click()
    await expect(host).toHaveAttribute('data-before', '2')
    return { eventParity: true }
}

export async function exerciseCollection(page: Page, slug: 'tree' | 'comment-thread'): Promise<object> {
    const host = page.locator(`cb-${slug}[data-cube-parity="${slug}"]`)
    const list = host.getByRole(slug === 'tree' ? 'tree' : 'listbox')
    const role = slug === 'tree' ? 'treeitem' : 'option'
    await host.evaluate(node => Object.assign(node, { accessibleLabel: 'Updates', emptyLabel: 'Nothing here' }))
    await expect(list).toHaveAccessibleName('Updates')
    await expect(list.getByRole('status')).toHaveText('Nothing here')
    await host.evaluate(node => {
        Object.assign(node, {
            value: ['id-b'],
            items: [
                { id: 'a', label: 'First', description: 'More details', value: 7 },
                { id: 'b', label: 'Blocked', disabled: true, value: 'id-b' },
                { id: 'c', label: 'Last', selected: true },
            ],
        })
        node.addEventListener('beforeaction', event => {
            if (event.target !== node) return
            const count = Number(node.dataset.requests ?? 0)
            node.dataset.requests = String(count + 1)
            if (!count) event.preventDefault()
        })
        node.addEventListener('action', event => {
            if (event.target !== node || !(event instanceof CustomEvent)) return
            node.dataset.selected = JSON.stringify(event.detail.item)
        })
    })
    const first = list.getByRole(role, { name: 'First More details' })
    const last = list.getByRole(role, { name: 'Last' })
    await expect(first).toBeVisible()
    await expect(list.getByRole(role, { name: 'Blocked' })).toHaveAttribute('aria-selected', 'true')
    await expect(last).toHaveAttribute('aria-selected', 'false')
    await first.press('End')
    await expect(last).toBeFocused()
    await last.press('ArrowUp')
    await expect(first).toBeFocused()
    await first.click()
    await expect(host).toHaveJSProperty('value', ['id-b'])
    await first.click()
    await expect(host).toHaveJSProperty('value', 7)
    await expect(first).toHaveAttribute('aria-selected', 'true')
    await expect(last).toHaveAttribute('aria-selected', 'true')
    await expect(host).toHaveAttribute('data-selected', JSON.stringify({ id: 'a', label: 'First', description: 'More details', value: 7 }))
    await host.evaluate(node => Object.assign(node, { items: [] }))
    await expect(list.getByRole('status')).toHaveText('Nothing here')
    return { selection: true }
}

export async function exerciseTokenInput(page: Page): Promise<object> {
    const host = page.locator('cb-token-input[data-cube-parity="token-input"]')
    const forms = () => host.evaluate(node => {
        const control = node as HTMLElement & { form: HTMLFormElement; validationMessage: string }
        return { values: new FormData(control.form).getAll('colors'), validation: control.validationMessage }
    })
    await host.evaluate(node => {
        const form = document.createElement('form')
        node.before(form)
        form.append(node)
        Object.assign(node, {
            name: 'colors', required: true, emptyLabel: 'No tokens',
            items: [{ id: 'red', label: 'Red' }, { id: 'blue', label: 'Blue', value: 'ocean' }, { id: 'disabled', label: 'Waiting', disabled: true }],
        })
    })
    await expect(host.getByRole('button', { name: 'Waiting' })).toBeDisabled()
    await expect.poll(forms).toEqual({ values: [], validation: 'Please select at least one value.' })
    await host.getByRole('button', { name: 'Red' }).click()
    await host.getByRole('button', { name: 'Blue' }).click()
    await expect.poll(forms).toEqual({ values: ['red', 'ocean'], validation: '' })
    await expect(host).toHaveJSProperty('value', ['red', 'ocean'])
    await host.evaluate(node => node.addEventListener('beforechange', event => {
        if (event.target === node) event.preventDefault()
    }, { once: true }))
    await host.evaluate(node => {
        const control = node as HTMLElement & { setValue(value: string[]): boolean }
        node.dataset.canceled = String(!control.setValue([]))
    })
    await expect(host).toHaveAttribute('data-canceled', 'true')
    await expect.poll(forms).toEqual({ values: ['red', 'ocean'], validation: '' })
    await host.evaluate(node => Object.assign(node, { readOnly: true }))
    await expect(host.getByRole('button', { name: 'Red' })).toBeDisabled()
    await expect.poll(forms).toEqual({ values: ['red', 'ocean'], validation: '' })
    await host.evaluate(node => Object.assign(node, { readOnly: false, disabled: true }))
    await expect.poll(async () => (await forms()).values).toEqual([])
    await host.evaluate(node => {
        Object.assign(node, { disabled: false })
        const control = node as HTMLElement & { form: HTMLFormElement }
        control.form.reset()
    })
    await expect.poll(forms).toEqual({ values: [], validation: 'Please select at least one value.' })
    return { formValuesAndReset: true }
}

export async function exerciseRadioGroup(page: Page): Promise<object> {
    const host = page.locator('cb-radio-group[data-cube-parity="radio-group"]')
    const group = host.getByRole('radiogroup')
    await host.evaluate(node => {
        const form = document.createElement('form')
        node.before(form)
        form.append(node)
        Object.assign(node, {
            label: 'Color', description: 'Choose a color.', name: 'color', required: true, stacked: true,
            options: ['Red', { value: 'blue', label: 'Blue', description: 'Cool color' }, { value: 'blue', label: 'Duplicate' }, { value: 'green', label: 'Green', disabled: true }],
        })
    })
    const first = group.getByRole('radio', { name: 'Red' })
    const second = group.getByRole('radio', { name: 'Blue' })
    await expect(group).toHaveAccessibleName('Color')
    await expect(group).toHaveAccessibleDescription('Choose a color.')
    await expect(group.getByRole('radio')).toHaveCount(3)
    await expect(group.getByRole('radio', { name: 'Green' })).toBeDisabled()
    await expect(second).toHaveAccessibleDescription('Cool color')
    const pollText = async () => host.evaluate(node => {
        const control = node as HTMLElement & { form: HTMLFormElement; checkValidity(): boolean }
        return { data: new FormData(control.form).get('color'), valid: control.checkValidity() }
    })
    await host.evaluate(node => (node as HTMLElement & { setCustomValidity(message: string): void }).setCustomValidity(''))
    await expect.poll(pollText).toEqual({ data: '', valid: false })
    await host.evaluate(node => (node as HTMLElement & { reportValidity(): boolean }).reportValidity())
    await expect(group).toHaveAttribute('aria-invalid', 'true')
    await first.click()
    await expect.poll(pollText).toEqual({ data: 'Red', valid: true })
    await first.press('ArrowRight')
    await expect(second).toBeChecked()
    await expect.poll(pollText).toEqual({ data: 'blue', valid: true })
    await host.evaluate(node => node.addEventListener('beforechange', e => e.preventDefault(), { once: true }))
    await host.evaluate(node => {
        const control = node as HTMLElement & { choose(value: string): boolean }
        node.dataset.prevented = String(!control.choose('Red'))
    })
    await expect(host).toHaveAttribute('data-prevented', 'true')
    await expect(second).toBeChecked()
    await host.evaluate(node => Object.assign(node, { readOnly: true }))
    await expect(first).toBeDisabled()
    await expect.poll(pollText).toEqual({ data: 'blue', valid: true })
    await host.evaluate(node => {
        Object.assign(node, { readOnly: false })
        const control = node as HTMLElement & { form: HTMLFormElement }
        control.form.reset()
    })
    await expect(first).not.toBeChecked()
    await expect(second).not.toBeChecked()
    // Revalidate after the source control has rendered the reset value.
    await host.evaluate(node => (node as HTMLElement & { setCustomValidity(message: string): void }).setCustomValidity(''))
    await expect.poll(pollText).toEqual({ data: '', valid: false })
    return { nativeRadioForm: true }
}

export async function exerciseAvatar(page: Page): Promise<object> {
    const host = page.locator('cb-avatar[data-cube-parity="avatar"]')
    const initials = host.locator('[part~="initials"]')
    const surface = host.locator('[part~="surface"]')
    await host.evaluate(node => Object.assign(node, {
        name: 'Maya Chen', size: 'tiny', variant: 'boxy', status: 'online', statusLabel: 'Online', color: 'rgb(1, 2, 3)',
    }))
    await expect(host.getByRole('img', { name: 'Maya Chen, Online' })).toBeVisible()
    await expect(initials).toHaveAttribute('data-initials', 'MC')
    await expect(surface).toHaveCSS('background-color', 'rgb(1, 2, 3)')
    await expect(host).toHaveCSS('width', '20px')
    await host.evaluate(node => Object.assign(node, { initials: 'abçd', src: 'javascript:alert(0)' }))
    await expect(initials).toHaveAttribute('data-initials', 'ABÇ')
    const image = host.locator('[part="image"]')
    await expect(image).not.toHaveAttribute('src')
    await host.evaluate(node => Object.assign(node, { src: 'data:image/png;base64,broken' }))
    await expect(image).toHaveAttribute('src', 'data:image/png;base64,broken')
    await expect(image).toBeHidden()
    await expect(initials).toBeVisible()
    const availableSrc = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%228%22 height=%228%22%3E%3C/svg%3E'
    await host.evaluate((node, src) => Object.assign(node, { src }), availableSrc)
    await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBe(8)
    await expect(image).toBeVisible()
    await expect(initials).toBeHidden()
    await host.evaluate(node => Object.assign(node, { src: '' }))
    await expect(initials).toBeVisible()
    // Exercise the fallback even on Chromium versions with CSS contrast-color support.
    await host.evaluate(node => {
        const nativeSupports = CSS.supports.bind(CSS)
        CSS.supports = (...args: Parameters<typeof CSS.supports>) =>
            args[0] === 'color' && args[1] === 'contrast-color(red)' ? false : nativeSupports(...args)
        const parent = node.parentElement
        node.remove()
        parent?.append(node)
    })
    const avatar = host.locator('[part~="avatar"]')
    await expect.poll(() => avatar.evaluate(node => (node as HTMLElement).style.getPropertyValue('--cb-avatar-auto-foreground'))).toBe('#ffffff')
    const index = await avatar.getAttribute('data-color-index')
    await host.evaluate(node => {
        Object.assign(node, { decorative: true, removable: true, removeLabel: 'Remove Maya' })
        node.addEventListener('beforeremove', event => event.preventDefault(), { once: true })
        node.addEventListener('remove', event => {
            if (!(event instanceof CustomEvent)) return
            node.dataset.removed = event.detail.name
            if (event.detail.originalEvent instanceof Event) node.dataset.type = event.detail.originalEvent.type
        })
    })
    const remove = host.getByRole('button', { name: 'Remove Maya' })
    await remove.press('Enter')
    await expect(host).not.toHaveAttribute('data-removed')
    await remove.press('Space')
    await expect(host).toHaveAttribute('data-removed', 'Maya Chen')
    await expect(host.getByRole('img')).toHaveCount(0)
    const origin = await host.getAttribute('data-type')
    await host.evaluate(node => Object.assign(node, { disabled: true }))
    await expect(remove).toBeDisabled()
    await host.evaluate(node => Object.assign(node, { removable: false }))
    await expect(host).toHaveAttribute('aria-hidden', '')
    return { colorIndex: index, originalEventType: origin }
}

export async function exerciseActivityFeed(page: Page): Promise<object> {
    const host = page.locator('cb-activity-feed[data-cube-parity="activity-feed"]')
    const list = host.getByRole('list', { name: 'Activity' })
    await host.evaluate(node => Object.assign(node, { accessibleLabel: 'Activity', emptyLabel: 'No activity' }))
    await expect(host.getByText('No activity')).toBeVisible()
    await host.evaluate(node => Object.assign(node, {
        items: [
            { id: '1', actor: 'Maya Chen', timestamp: '2026-11-29T12:00:00Z', timestampLabel: 'Noon', description: 'Updated the project' },
            { id: '2', timestampLabel: 'Just now', description: 'Fallback', renderDescription: [() => {
                const strong = document.createElement('strong')
                strong.textContent = 'Rendered update'
                return strong
            }][0] },
        ],
    }))
    const first = list.getByRole('listitem').first()
    const second = list.getByRole('listitem').last()
    await expect(first.getByText('Maya Chen')).toBeVisible()
    await expect(first.locator('time')).toHaveText('Noon')
    await expect(first.locator('time')).toHaveAttribute('datetime', '2026-11-29T12:00:00Z')
    await expect(first.locator('[part="separator"]')).toHaveAttribute('aria-hidden', 'true')
    await expect(first.locator('cb-avatar').locator('[part="initials"]')).toHaveAttribute('data-initials', 'MC')
    await expect(second.locator('time')).toHaveText('Just now')
    await expect(second.locator('[part="separator"]')).toHaveCount(0)
    await expect(second.locator('strong')).toHaveText('Rendered update')
    await host.evaluate(node => Object.assign(node, { items: [] }))
    await expect(list).toHaveCount(0)
    await expect(host.getByText('No activity')).toBeVisible()
    return { activityRecords: true }
}

export async function exerciseEditableLabel(page: Page): Promise<object> {
    const host = page.locator('cb-editable-label[data-cube-parity="editable-label"]')
    const input = host.locator('input')
    const name = (value: string) => host.getByRole('button', { name: 'Edit ' + value })
    await host.evaluate(node => {
        const form = document.createElement('form')
        form.id = 'inline-edit-test-form'
        const outside = document.createElement('button')
        outside.textContent = 'Outside editor'
        outside.type = 'button'
        node.before(form)
        form.append(node, outside)
        Object.assign(node, {
            value: 'Title', name: 'title', required: true, label: 'Title field',
            editLabel: 'Edit {value}', saveLabel: 'Save title', cancelLabel: 'Cancel title',
        })
        node.addEventListener('editend', event => {
            if (event instanceof CustomEvent) node.dataset.reason = event.detail.reason
        })
    })
    await name('Title').press('F2')
    await expect(input).toBeFocused()
    await expect(input).toHaveValue('Title')
    expect(await input.evaluate(node => (node as HTMLInputElement).selectionEnd)).toBe(5)
    await input.fill('Draft')
    await expect(host).toHaveJSProperty('value', 'Title')
    await host.evaluate(node => node.addEventListener('beforechange', event => event.preventDefault(), { once: true }))
    await input.press('Enter')
    await expect(input).toBeVisible()
    await expect(host).toHaveJSProperty('value', 'Title')
    await host.getByRole('button', { name: 'Save title' }).click()
    await expect(name('Draft')).toBeVisible()
    await expect(host).toHaveAttribute('data-reason', 'commit')
    const readForm = () => page.locator('#inline-edit-test-form').evaluate(node => new FormData(node as HTMLFormElement).get('title'))
    await expect.poll(readForm).toBe('Draft')
    await name('Draft').click()
    await input.fill('Discard me')
    await input.press('Escape')
    await expect(name('Draft')).toBeVisible()
    await expect(host).toHaveAttribute('data-reason', 'cancel')
    await host.evaluate(node => Object.assign(node, { submitOnBlur: true }))
    await name('Draft').click()
    await input.fill('Saved on blur')
    await page.getByRole('button', { name: 'Outside editor' }).click()
    await expect(name('Saved on blur')).toBeVisible()
    await expect.poll(readForm).toBe('Saved on blur')
    await host.evaluate(node => Object.assign(node, { readOnly: true }))
    await expect(name('Saved on blur')).toBeDisabled()
    return { editedAndSubmitted: true }
}

export async function exerciseColorSwatch(page: Page): Promise<object> {
    const host = page.locator('cb-color-swatch[data-cube-parity="color-swatch"]')
    await expect(host.getByRole('button', { name: '#5689e0' })).toBeVisible()
    await host.evaluate(node => {
        node.style.direction = 'rtl'
        Object.assign(node, {
            label: 'Accent color', value: '#fff',
            options: [{ value: '#fff', label: 'White' }, { value: '#abc', label: 'Blocked', disabled: true }, { value: '#f008', label: 'Red' }],
        })
    })
    const palette = host.getByRole('radiogroup', { name: 'Accent color' })
    const white = palette.getByRole('radio', { name: 'White' })
    const red = palette.getByRole('radio', { name: 'Red' })
    await expect(white).toHaveAttribute('aria-checked', 'true')
    await expect(white).toHaveAttribute('tabindex', '0')
    await expect(red).toHaveAttribute('tabindex', '-1')
    await white.press('ArrowLeft')
    await expect(red).toBeFocused()
    await expect(red).toHaveAttribute('aria-checked', 'true')
    await expect(host).toHaveJSProperty('value', '#ff000088')
    await expect(red.locator('[part="color"]')).toHaveCSS('background-color', 'rgba(255, 0, 0, 0.533)')
    await host.evaluate(node => Object.assign(node, { options: [], selected: true }))
    await expect(host.getByRole('button', { name: 'Accent color' })).toHaveAttribute('aria-pressed', 'true')
    return { rtlKeyboard: true }
}

/** Anchored hints are real top-layer surfaces, not only an open attribute. */
export async function exerciseTooltip(page: Page): Promise<object> {
    const host = page.locator('cb-tooltip[data-cube-parity]')
    const button = host.getByRole('button', { name: 'Open settings' })
    const hint = host.locator('[role=tooltip]')
    await host.evaluate([(node: HTMLElement) => {
        node.addEventListener('openchange', (event: Event) => {
            const { open } = (event as CustomEvent<{ open: boolean }>).detail
            const data = (node as HTMLElement).dataset
            data.transitions = (data.transitions || '') + (open ? 'open ' : 'close ')
        })
    }][0])
    await button.focus()
    await page.waitForFunction(() => {
        const hint = document.querySelector('cb-tooltip[data-cube-parity]')?.shadowRoot?.querySelector('[role=tooltip]')
        return hint?.matches(':popover-open')
    })
    const initial = await host.evaluate([(node: HTMLElement) => {
        const bubble = node.shadowRoot!.querySelector('[role=tooltip]')!
        const assigned = node.querySelector('button')!
        const ids = assigned.getAttribute('aria-describedby')!.split(' ')
        return { text: (bubble.querySelector('slot')!.textContent || '').trim(), described: ids.includes(bubble.id) && ids.includes('existing-help') }
    }][0])
    assert.deepEqual(initial, { text: 'More information', described: true })
    await host.evaluate([(node: HTMLElement) => {
        Object.assign(node, { placement: 'right', boundaryRect: { left: 150, top: 160, right: 310, bottom: 280 }, anchorRect: { left: 170, top: 190, right: 182, bottom: 220 } })
    }][0])
    await page.waitForFunction(() => {
        const host = document.querySelector('cb-tooltip[data-cube-parity]') as HTMLElement
        const box = host.shadowRoot!.querySelector('[role=tooltip]')!.getBoundingClientRect()
        return host.dataset.placement === 'right' && box.left >= 187 && box.right <= 302 && box.top >= 168 && box.bottom <= 272
    })
    await host.evaluate([(node: HTMLElement) => {
        Object.assign(node, { content: '', shortcut: 'Ctrl+K' })
        const content = document.createElement('span')
        content.slot = 'content'
        content.textContent = 'A slotted hint'
        node.append(content)
        Object.assign(node, { open: true })
    }][0])
    await hint.locator('cb-shortcut').waitFor({ state: 'attached' })
    assert.equal(await host.locator('span[slot=content]').textContent(), 'A slotted hint')
    await button.blur()
    await hint.waitFor({ state: 'hidden' })
    const transitions = await host.getAttribute('data-transitions')
    const restored = await host.evaluate([(node: HTMLElement) => {
        const button = node.querySelector('button')!
        button.remove()
        return new Promise(resolve => requestAnimationFrame(() => resolve(button.getAttribute('aria-describedby'))))
    }][0])
    assert.equal(restored, 'existing-help')
    assert.equal(transitions, 'open close ')
    return { initial, transitions, restored }
}

export async function exerciseTooltipProvider(page: Page): Promise<object> {
    const host = page.locator('cb-tooltip-provider[data-cube-parity]')
    const button = host.getByRole('button', { name: 'Save changes', exact: true })
    const hint = host.getByRole('tooltip')
    await button.hover()
    await expect(hint).toBeVisible()
    await expect(hint).toContainText('Save changes')
    await expect(hint.locator('cb-shortcut kbd')).toHaveText(['Ctrl', 'S'])
    await expect(button).toHaveAccessibleDescription('Saves the document. Save changes (Ctrl+S)')
    await expect(button).toHaveAttribute('title', '')
    await page.keyboard.press('Escape')
    await expect(hint).toBeHidden()
    await expect(button).toHaveAttribute('title', 'Save changes (Ctrl+S)')
    await expect(button).toHaveAccessibleDescription('Saves the document.')
    await page.mouse.move(0, 0)
    await button.focus()
    await expect(hint).toBeVisible()
    await host.evaluate([(node: HTMLElement) => { Object.assign(node, { enabled: false }) }][0])
    await expect(hint).toBeHidden()
    return { description: await button.getAttribute('aria-description'), title: await button.getAttribute('title') }
}

export async function exerciseSegmentedControl(page: Page): Promise<object> {
    const host = page.locator('cb-segmented-control[data-cube-parity]')
    await host.evaluate([(node: HTMLElement) => {
        Object.assign(node, { accessibleLabel: 'Layers', stacked: true, closeLabel: 'Close {item}', value: 'two', items: [
            { id: 'one', label: 'Canvas' },
            { id: 'two', label: 'Components', closable: true, shortcut: 'Alt+2', icon: 'grid' },
            { id: 'three', label: 'Background', disabled: true },
            { id: 'four', label: 'Preview' },
        ] })
        node.addEventListener('change', (event: Event) => {
            const detail = (event as CustomEvent<{ value: string }>).detail
            node.dataset.changes = (node.dataset.changes || '') + detail.value + ';'
        })
    }][0])
    const group = host.getByRole('radiogroup', { name: 'Layers' })
    const selected = group.getByRole('radio', { name: 'Components' })
    const preview = group.getByRole('radio', { name: 'Preview' })
    await expect(selected).toBeChecked()
    await selected.press('ArrowDown')
    await expect(preview).toBeFocused()
    await preview.press('Space')
    await expect(preview).toBeChecked()
    await preview.press('c')
    await expect(group.getByRole('radio', { name: 'Canvas' })).toBeFocused()
    await host.evaluate([(node: HTMLElement) => {
        node.addEventListener('beforeclose', event => event.preventDefault(), { once: true })
    }][0])
    const close = group.getByRole('button', { name: 'Close Components' })
    await close.click()
    await expect(selected).toBeVisible()
    await close.click()
    await expect(selected).toHaveCount(0)
    await expect(preview).toBeChecked()
    await host.evaluate([(node: HTMLElement) => {
        Object.assign(node, { multiple: true, allowEmpty: true, values: ['one'] })
    }][0])
    await host.getByRole('checkbox', { name: 'Preview' }).click()
    await expect(host).toHaveJSProperty('values', ['one', 'four'])
    return { changes: await host.getAttribute('data-changes'), orientation: await host.getByRole('group', { name: 'Layers' }).getAttribute('aria-orientation') }
}

export async function exerciseTabs(page: Page): Promise<object> {
    const host = page.locator('cb-tabs[data-cube-parity]')
    await host.evaluate([(node: HTMLElement) => {
        node.id = 'project-view'
        Object.assign(node, {
            accessibleLabel: 'Project', activation: 'manual', closeLabel: 'Close {tab}',
            items: [{ id: 'details', label: 'Details' }, { id: 'log', label: 'Log', closable: true, dirty: true }],
        })
        const panel = document.createElement('p')
        panel.slot = 'log'
        panel.textContent = 'Log contents'
        node.append(panel)
    }][0])
    await expect(host).toHaveJSProperty('value', 'details')
    const details = host.getByRole('tab', { name: 'Details' })
    const log = host.getByRole('tab', { name: 'Log' })
    await details.press('ArrowRight')
    await expect(log).toBeFocused()
    await expect(details).toHaveAttribute('aria-selected', 'true')
    await log.press('Enter')
    await expect(log).toHaveAttribute('aria-controls', 'project-view-log-panel')
    const panel = host.getByRole('tabpanel', { name: 'Log' })
    await expect(host.getByText('Log contents')).toBeVisible()
    assert.equal(await panel.locator('slot').evaluate(node => (node as HTMLSlotElement).assignedElements()[0]?.textContent), 'Log contents')
    await expect(host.locator('[part=dirty]')).toBeVisible()
    const close = host.getByRole('button', { name: 'Close Log' })
    await close.click()
    await expect(details).toHaveAttribute('aria-selected', 'true')
    await expect(host.getByText('Log contents')).toBeHidden()
    return { selected: await host.evaluate(node => (node as HTMLElement & { value: string }).value) }
}

export async function exerciseRangeInput(page: Page, tag: 'range-input' | 'range-slider'): Promise<object> {
    const host = page.locator(`cb-${tag}[data-cube-parity]`)
    await host.evaluate([(node: HTMLElement) => {
        Object.assign(node, { accessibleLabel: 'Price', name: 'price', min: 0, max: 9.9, step: 0.5, value: 1, startValue: 2, endValue: 7, variant: 'double' })
        const form = document.createElement('form')
        form.id = 'range-form'
        node.parentElement!.append(form)
        form.append(node)
        node.addEventListener('change', (e: Event) => {
            const {value, previousValue, thumb} = (e as CustomEvent).detail
            node.dataset.change = JSON.stringify({value, previousValue, thumb})
        })
        node.addEventListener('beforechange', (e: Event) => e.preventDefault(), { once: true })
    }][0])
    const form = page.locator('#range-form')
    const from = host.getByRole('slider', { name: 'Price: Minimum' })
    const to = host.getByRole('slider', { name: 'Price: Maximum' })
    await expect(from).toHaveValue('2')
    await expect(to).toHaveValue('7')
    await from.press('ArrowRight')
    await expect(from).toHaveValue('2')
    await from.press('ArrowRight')
    await expect(from).toHaveValue('2.5')
    await expect(host).toHaveAttribute('data-change', JSON.stringify({ value: [2.5,7], previousValue: [2,7], thumb: 'start' }))
    await to.press('End')
    await expect(to).toHaveValue('9.5')
    const values = await form.evaluate(node => new FormData(node as HTMLFormElement).getAll('price'))
    assert.deepEqual(values, ['2.5','9.5'])
    await host.evaluate([(node: HTMLElement) => { Object.assign(node, { variant: 'single' }) }][0])
    await expect(host.getByRole('slider', { name: 'Price', exact: true })).toHaveValue('1')
    return { values, event: await host.getAttribute('data-change') }
}

export async function exerciseLegacySlider(page: Page): Promise<object> {
    const host = page.locator('cb-slider[data-cube-parity]')
    await host.evaluate([(node: HTMLElement) => {
        Object.assign(node, { stacked: true, label: 'Gain', min: 0, max: 1, step: 'any', value: 0.375, valueText: 'Quarter level' })
    }][0])
    const slider = host.getByRole('slider', { name: 'Gain' })
    await expect(slider).toHaveAttribute('aria-orientation', 'vertical')
    await expect(slider).toHaveAttribute('step', 'any')
    await expect(slider).toHaveValue('0.375')
    await expect(slider).toHaveAttribute('aria-valuetext', 'Quarter level')
    const userResult = await host.evaluate([(node: HTMLElement) => {
        const control = node as HTMLElement & { value: number; setValue(value: number): boolean; stepUp(): void; interacting: boolean }
        const field = control.shadowRoot!.querySelector('input')!
        field.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
        const active = control.interacting
        document.dispatchEvent(new PointerEvent('pointercancel'))
        const afterCancel = control.interacting
        control.addEventListener('beforechange', event => event.preventDefault(), { once: true })
        const vetoed = control.setValue(0.625)
        const accepted = control.setValue(0.625)
        Object.assign(control, { stacked: false, step: 0.125 })
        control.stepUp()
        return { active, afterCancel, vetoed, accepted, value: control.value }
    }][0])
    assert.deepEqual(userResult, { active: true, afterCancel: false, vetoed: false, accepted: true, value: 0.75 })
    await expect(slider).toHaveValue('0.75')
    return userResult
}

export async function exerciseVerificationCode(page: Page): Promise<object> {
    const host = page.locator('cb-verification-code[data-cube-parity]')
    await host.evaluate([(node: HTMLElement) => {
        Object.assign(node, { mode: 'mixed', length: 5, value: '', pin: true, required: true, name: 'test-code' })
        const form = document.createElement('form')
        form.id = 'code-parity-form'
        node.parentElement!.append(form)
        form.append(node)
        node.addEventListener('change', (event: Event) => {
            node.dataset.changes = String(Number(node.dataset.changes ?? 0) + 1)
            node.dataset.value = (event as CustomEvent).detail.value
        })
    }][0])
    const field = host.locator('input')
    const cells = host.locator('[part=cell]')
    await field.focus()
    await field.pressSequentially('A!7?5')
    await expect(field).toHaveValue('A!7?5')
    await expect(host).toHaveAttribute('data-changes', '5')
    await expect(cells).toHaveText(['•','•','•','•','5'])
    await field.press('Tab')
    await expect(cells).toHaveText(['•','•','•','•','•'])
    await host.evaluate([(node: HTMLElement) => {
        Object.assign(node, { pin: false, readOnly: true })
    }][0])
    await expect(field).toHaveJSProperty('readOnly', true)
    await expect(cells).toHaveText(['A','!','7','?','5'])
    const value = await page.locator('#code-parity-form').evaluate(node => new FormData(node as HTMLFormElement).get('test-code'))
    assert.equal(value, 'A!7?5')
    return { value, changes: await host.getAttribute('data-changes') }
}

export async function exerciseThemeProvider(page: Page): Promise<object> {
    const host = page.locator('cb-theme-provider[data-cube-parity]')
    const target = host.getByText('Visible example content')
    const inlineTheme = {
        schemaVersion: '1.0', name: 'inline',
        tokens: { color: { surface: { default: '#defabc', dark: '#192847' } }, space: { inset: { DEFAULT: '1rem', 2: '2rem' } } },
    }
    await host.evaluate([(node: HTMLElement, theme: object) => {
        node.addEventListener('themechange', (event: Event) => {
            const detail = (event as CustomEvent).detail
            node.dataset.change = [detail.theme.name, detail.appearance].join(':')
        })
        Object.assign(node, { appearance: 'dark', theme })
    }][0], inlineTheme)
    await expect(host).toHaveAttribute('data-change', 'inline:dark')
    await expect(target).toHaveCSS('color-scheme', 'dark')
    const inline = await target.evaluate(node => {
        const css = getComputedStyle(node)
        return [css.getPropertyValue('--color-surface').trim(), css.getPropertyValue('--space-inset').trim(), css.getPropertyValue('--space-inset-2').trim()]
    })
    assert.deepEqual(inline, ['#192847','1rem','2rem'])
    let requested = 0
    await page.route('**/local-theme.json', route => {
        requested++
        return route.fulfill({ json: { schemaVersion: '1.0', name: 'remote', tokens: { color: { surface: '#abcdef' } } } })
    })
    await host.evaluate([(node: HTMLElement) => {
        Object.assign(node, { src: '/local-theme.json', appearance: 'light' })
    }][0])
    await expect(host).toHaveAttribute('data-change', 'remote:light')
    const remote = await target.evaluate(node => getComputedStyle(node).getPropertyValue('--color-surface').trim())
    assert.equal(remote, '#abcdef')
    assert.equal(requested, 1)

    let didStart!: () => void
    const started = new Promise<void>(resolve => { didStart = resolve })
    let release!: () => void
    const delayed = new Promise<void>(resolve => { release = resolve })
    await page.route('**/slow-theme.json', async route => {
        didStart()
        await delayed
        await route.fulfill({ json: { schemaVersion: '1.0', name: 'slow', tokens: { color: { surface: '#876543' } } } }).catch(() => {})
    })
    await host.evaluate([(node: HTMLElement) => { Object.assign(node, { src: '/slow-theme.json' }) }][0])
    await started
    await host.evaluate([(node: HTMLElement) => { Object.assign(node, { src: '', appearance: 'dark' }) }][0])
    release()
    await expect(host).toHaveAttribute('data-change', 'inline:dark')
    const afterRace = await target.evaluate(node => getComputedStyle(node).getPropertyValue('--color-surface').trim())
    assert.equal(afterRace, '#192847')

    await host.evaluate([(node: HTMLElement) => {
        node.addEventListener('error', (event: Event) => {
            node.dataset.unsafeRejected = String((event as CustomEvent).detail.code === 'COMPONENT_ERROR')
        }, { once: true })
        Object.assign(node, { theme: { schemaVersion: '1.0', name: 'invalid', tokens: { color: { surface: 'url(/not-a-color.svg)' } } } })
    }][0])
    await expect(host).toHaveAttribute('data-unsafe-rejected', 'true')
    await expect(host).toHaveAttribute('data-change', 'inline:dark')

    const restored = await host.evaluate([(node: HTMLElement, theme: object) => {
        const provider = document.createElement(node.localName)
        Object.assign(provider, { appearance: 'light', theme })
        provider.style.setProperty('--color-surface', '#ff00ff', 'important')
        node.after(provider)
        provider.remove()
        return [provider.style.getPropertyValue('--color-surface'), provider.style.getPropertyPriority('--color-surface'), provider.style.colorScheme]
    }][0], inlineTheme)
    assert.deepEqual(restored, ['#ff00ff','important',''])
    return { inline, remote, restored }
}

export async function exerciseAnchoredPanel(page: Page, mode: 'popover' | 'hover-card'): Promise<object> {
    const host = page.locator(`cb-${mode}[data-cube-parity]`)
    const trigger = host.getByRole('button', { name: 'Inspect details' })
    const panel = host.locator('[part~=panel]')
    await host.evaluate([(node: HTMLElement) => {
        Object.assign(node, { delay: 0, popupMaxWidth: 120, popupMaxHeight: 125 })
        node.style.cssText = 'position:fixed;right:4px;bottom:4px;transform:scale(.8)'
        const outside = document.createElement('button')
        outside.id = 'out-of-panel'
        outside.textContent = 'Outside'
        document.body.append(outside)
    }][0])
    if (mode === 'popover') {
        await host.evaluate([(node: HTMLElement) => {
            node.addEventListener('beforeopen', event => event.preventDefault(), { once: true })
        }][0])
        await trigger.click()
        await expect(panel).toBeHidden()
        await trigger.click()
        await expect(trigger).toHaveAttribute('aria-expanded','true')
    } else await trigger.hover()
    await expect(panel).toBeVisible()
    await expect.poll(async () => {
        const box = await panel.boundingBox(), source = await trigger.boundingBox()
        const viewport = page.viewportSize()!
        return Boolean(box && source && box.x >= 7.9 && box.x + box.width <= viewport.width - 7.9 &&
            box.y + box.height <= source.y - 5.9 && box.height <= 125.1 && box.width <= 120.1)
    }).toBe(true)
    if (mode === 'popover') {
        const initial = (await panel.boundingBox())!.x
        await host.evaluate([(node: HTMLElement) => { node.style.right = '200px' }][0])
        await expect.poll(async () => (await panel.boundingBox())?.x ?? Infinity).toBeLessThan(initial - 50)
    }
    await host.getByRole('textbox', { name: 'Details' }).focus()
    await expect(panel).toBeVisible()
    await page.locator('#out-of-panel').click()
    await expect(panel).toBeHidden()
    const open = await host.evaluate(node => (node as HTMLElement & { open: boolean }).open === true)
    assert.equal(open,false)
    return { open, trigger: await trigger.getAttribute('aria-expanded') }
}

export async function exerciseMenu(page: Page): Promise<object> {
    const host = page.locator('cb-menu[data-cube-parity]')
    await host.evaluate([(node: HTMLElement) => {
        Object.assign(node, { accessibleLabel: 'Inspection', active: 'open', gap: '14px', stacked: true, items: [
            { id: 'open', label: 'Open', group: 'File', icon: 'file', shortcut: 'Ctrl+O' },
            { id: 'locked', label: 'Locked', group: 'File', disabled: true },
            { id: 'pin', label: 'Pin', group: 'Tools', type: 'checkbox', checked: true, renderItem() {
                const strong = document.createElement('strong')
                strong.textContent = 'Pinned control'
                return strong
            } },
        ] })
        node.addEventListener('action', (event: Event) => {
            const {id,checked} = (event as CustomEvent).detail
            node.dataset.action = JSON.stringify({id,checked})
        })
    }][0])
    const menu = host.getByRole('menu', { name: 'Inspection' })
    await expect(menu).toHaveCSS('row-gap','14px')
    const open = menu.getByRole('menuitem', { name: 'Open', exact: true })
    const pin = menu.getByRole('menuitemcheckbox', { name: 'Pin', exact: true })
    await expect(open).toHaveAttribute('aria-current','true')
    await expect(open.locator('cb-shortcut kbd')).toHaveText(['Ctrl','O'])
    await expect(menu.getByRole('separator', { name: 'Tools' })).toBeVisible()
    await expect(pin.locator('strong')).toHaveText('Pinned control')
    await open.press('ArrowDown')
    await expect(pin).toBeFocused()
    await pin.press('Enter')
    const action = await host.getAttribute('data-action')
    assert.equal(action, JSON.stringify({id:'pin',checked:false}))
    await pin.press('ArrowUp')
    await expect(open).toBeFocused()
    return { action }
}

export async function exerciseDropdown(page: Page): Promise<object> {
    const host = page.locator('cb-dropdown[data-cube-parity]')
    await host.evaluate(node => {
        Object.assign(node, {
            label: 'Actions',
            caretPosition: 'end',
            items: [
                { id: 'open', label: 'Open' },
                { id: 'disabled', label: 'Disabled', disabled: true },
                { id: 'save', label: 'Save' },
            ],
        })
        node.addEventListener('beforechange', event => event.preventDefault(), { once: true })
        node.addEventListener('change', event => {
            const { value, previousValue, source } = (event as CustomEvent).detail
            ;(node as HTMLElement).dataset.result = JSON.stringify({ value, previousValue, source })
        })
    })
    const trigger = host.getByRole('button', { name: 'Actions' })
    const menu = host.getByRole('menu', { name: 'Actions' })
    const defaultTrigger = host.locator('cb-button[part=default-trigger]')
    assert.notEqual(await defaultTrigger.getAttribute('aria-expanded'), 'true')
    await trigger.click()
    await expect(menu).toBeVisible()
    const open = menu.getByRole('menuitem', { name: 'Open' })
    await open.click()
    await expect(menu).toBeVisible()
    const save = menu.getByRole('menuitem', { name: 'Save' })
    await open.press('ArrowDown')
    await expect(save).toBeFocused()
    await save.press('Enter')
    await expect(menu).toBeHidden()
    const result = await host.getAttribute('data-result')
    assert.equal(result, JSON.stringify({ value: 'save', previousValue: '', source: 'menu' }))
    return { result, expanded: (await defaultTrigger.getAttribute('aria-expanded')) === 'true' }
}

export async function exercisePresence(page: Page): Promise<object> {
    const host = page.locator('cb-presence[data-cube-parity]')
    await host.evaluate(node => {
        Object.assign(node, {
            accessibleLabel: 'Project team',
            overflowLabel: '{count} more participants',
            items: [{ id: 'maya', label: 'Maya Chen' }, { id: 'admin', label: 'Admin', removable: false }],
            choices: [{ id: 'maya', label: 'Maya Chen' }, { id: 'noah', label: 'Noah Williams', description: 'Designer' }],
            maxVisible: 1,
        })
        for (const kind of ['add', 'remove', 'overflow'] as const) {
            node.addEventListener(kind, event => {
                const { value, count } = (event as CustomEvent).detail
                ;(node as HTMLElement).dataset[kind] = value ?? String(count)
            })
        }
        node.addEventListener('beforeremove', event => event.preventDefault(), { once: true })
    })
    await host.getByRole('button', { name: '1 more participants' }).click()
    await expect(host).toHaveAttribute('data-overflow', '1')
    await host.evaluate(node => { Object.assign(node, { selection: true }) })
    await expect(host.getByRole('group', { name: 'Project team' })).toBeVisible()
    await expect(host.locator('[part~=selected-avatar]')).toHaveCount(2)
    await host.getByRole('button', { name: 'Add participant' }).press('Enter')
    const choice = host.getByRole('menuitem', { name: 'Noah Williams, Designer' })
    await expect(choice).toBeFocused()
    await expect(choice.getByText('Designer')).toBeVisible()
    await choice.press('Enter')
    await expect(host).toHaveAttribute('data-add', 'noah')
    const remove = host.getByRole('button', { name: 'Remove Maya Chen' })
    await remove.press('Enter')
    await expect(host).not.toHaveAttribute('data-remove', 'maya')
    await remove.press('Enter')
    await expect(host).toHaveAttribute('data-remove', 'maya')
    return { selections: await host.locator('[part~=selected-avatar]').count() }
}

export async function exerciseSplitButton(page: Page): Promise<object> {
    const host = page.locator('cb-split-button[data-cube-parity]')
    await host.evaluate(node => {
        Object.assign(node, { label: 'Send', value: 'send', items: [{ id: 'save', label: 'Save draft' }] })
        node.addEventListener('change', event => {
            const { value, previousValue, source } = (event as CustomEvent).detail
            ;(node as HTMLElement).dataset[source] = JSON.stringify({ value, previousValue, source })
        })
        node.addEventListener('beforechange', event => event.preventDefault(), { once: true })
    })
    const primary = host.locator('cb-button[part=primary]').getByRole('button', { name: 'Send' })
    const trigger = host.locator('cb-button[part=trigger]').getByRole('button', { name: 'More actions' })
    await primary.click()
    await expect(host).not.toHaveAttribute('data-primary')
    await primary.press('Enter')
    await expect(host).toHaveAttribute('data-primary', JSON.stringify({ value: 'send', previousValue: 'send', source: 'primary' }))
    await trigger.click()
    const alternative = host.getByRole('menuitem', { name: 'Save draft' })
    await expect(alternative).toBeVisible()
    await alternative.click()
    await expect(host.getByRole('menu')).toBeHidden()
    await expect(host).toHaveAttribute('data-menu', JSON.stringify({ value: 'save', previousValue: 'send', source: 'menu' }))
    await host.evaluate(node => Object.assign(node, { loading: true }))
    await expect(primary).toBeDisabled()
    return { primary: await host.getAttribute('data-primary'), menu: await host.getAttribute('data-menu') }
}

export async function exerciseContextMenu(page: Page): Promise<object> {
    const host = page.locator('cb-context-menu[data-cube-parity]')
    const menu = host.getByRole('menu', { name: 'Editing actions' })
    await host.evaluate(node => {
        const context = node as HTMLElement & { showAt(x: number, y: number): void }
        Object.assign(context, {
            accessibleLabel: 'Editing actions',
            items: Array.from({ length: 32 }, (_, i) => ({ id: String(i), label: 'Action ' + i })),
        })
        context.addEventListener('action', event => {
            context.dataset.chosen = (event as CustomEvent).detail.id
        })
        context.showAt(window.innerWidth - 2, window.innerHeight - 2)
    })
    await expect(menu).toBeVisible()
    const viewport = page.viewportSize()!
    await expect.poll(async () => {
        const b = await menu.boundingBox()
        return !!b && b.x >= 7.9 && b.y >= 7.9 && b.x + b.width <= viewport.width - 7.9 &&
            b.y + b.height <= viewport.height - 7.9
    }).toBe(true)
    const last = menu.getByRole('menuitem', { name: 'Action 31', exact: true })
    await last.scrollIntoViewIfNeeded()
    await last.click()
    await expect(menu).toBeHidden()
    await expect(host).toHaveAttribute('data-chosen', '31')
    return { picked: await host.getAttribute('data-chosen') }
}

export async function exerciseGrid(page: Page): Promise<object> {
    const grid = page.locator('cb-grid[data-cube-parity]')
    await grid.evaluate(node => {
        Object.assign(node, { variant: 'cards', width: '550px', gap: '16px', dividers: 'both' })
        for (const label of ['First','Second','Third']) {
            const cell = document.createElement('div')
            cell.textContent = label
            cell.style.height = '40px'
            node.append(cell)
        }
    })
    const lines = (axis: string) => grid.locator(`[part=divider][data-axis=${axis}]`)
    await expect(lines('vertical')).toHaveCount(1)
    await expect(lines('horizontal')).toHaveCount(1)
    await expect.poll(async () => Math.round((await lines('vertical').first().boundingBox())?.height || 0)).toBe(34)
    await grid.evaluate(node => Object.assign(node, { width: '245px' }))
    await expect(lines('vertical')).toHaveCount(0)
    await expect(lines('horizontal')).toHaveCount(2)
    await grid.evaluate(node => Object.assign(node, { empty: true }))
    await expect(grid).toHaveCSS('align-items', 'center')
    await expect(lines('horizontal')).toHaveCount(0)
    await grid.evaluate(node => Object.assign(node, { empty: false, templateColumns: '100px 100px', rowGap: '20px' }))
    await expect(grid).toHaveCSS('row-gap','20px')
    await expect(grid).toHaveCSS('grid-template-columns','100px 100px')
    await expect(lines('horizontal')).toHaveCount(1)
    return { rows: await lines('horizontal').count() }
}

export async function exerciseFilePicker(page: Page): Promise<object> {
    const host = page.locator('cb-file-picker[data-cube-parity]')
    await host.evaluate(node => {
        const form = document.createElement('form')
        node.before(form)
        form.append(node)
        Object.assign(node, { name: 'attachments', presentation: 'button', fileLabel: 'Choose images', multiple: true, accept: 'image/*' })
        node.addEventListener('beforechange', event => event.preventDefault(), { once: true })
    })
    const choose = host.getByRole('button', { name: 'Choose images' })
    const payload = [{ name:'one.png', mimeType:'image/png', buffer:Buffer.from('first') }, { name:'two.png', mimeType:'image/png', buffer:Buffer.from('second') }]
    const open = async () => {
        const chooser = page.waitForEvent('filechooser')
        await choose.click()
        await (await chooser).setFiles(payload)
    }
    const names = () => host.evaluate(node => Array.from(new FormData(node.closest('form')!), ([key,value]) => [key, value instanceof File ? value.name : value]))
    await open()
    assert.deepEqual(await names(), [])
    await open()
    const accepted = await names()
    assert.deepEqual(accepted, [['attachments','one.png'],['attachments','two.png']])
    await host.evaluate(node => { node.closest('form')!.reset() })
    assert.deepEqual(await names(), [])
    await host.evaluate(node => Object.assign(node, { disabled: true }))
    await expect(choose).toBeDisabled()
    return { accepted }
}

export async function exerciseScrollList(page: Page): Promise<object> {
    const host = page.locator('cb-list[data-cube-parity]')
    await host.evaluate(node => {
        const list = node as HTMLElement
        list.style.height = '80px'
        Object.assign(list, {
            offset: 0,
            gap: 4,
            items: new Map([['one','First'],['two','Second'],['three','Third']]),
            renderItem(item: string, key: string) {
                const row = document.createElement('input')
                row.setAttribute('aria-label', key)
                row.style.height = '40px'
                row.value = item
                return row
            }
        })
        list.addEventListener('loadmoreitems', event => {
            list.dataset.currentLength = String((event as CustomEvent).detail.itemCount)
        })
    })
    await expect(host.getByRole('listitem')).toHaveCount(3)
    await expect(host.locator('[part=items]')).toHaveCSS('gap','4px')
    const first = host.getByRole('textbox', { name: 'one' })
    await first.fill('User entry')
    await host.evaluate(node => Object.assign(node, { items: new Map([['one','First'],['two','Second'],['three','Third'],['four','Fourth']]) }))
    await expect(host.getByRole('listitem')).toHaveCount(4)
    await expect(first).toBeFocused()
    await expect(first).toHaveValue('User entry')
    await host.evaluate(node => { node.scrollTop = node.scrollHeight })
    await expect(host).toHaveAttribute('data-current-length','4')
    return { appended: await host.getByRole('listitem').count() }
}

export async function exerciseFileQueue(page: Page): Promise<object> {
    const host = page.locator('cb-file-queue[data-cube-parity]')
    await host.evaluate(node => {
        const queue = node as HTMLElement & { items: Array<{id:string;name:string;file:File;status?:string;progress?:number}> }
        const release = URL.revokeObjectURL.bind(URL)
        URL.revokeObjectURL = url => { queue.dataset.revoked = url; release(url) }
        queue.addEventListener('filesrequest', event => {
            queue.items = (event as CustomEvent<{files:File[]}>).detail.files.map(file => ({id:file.name,name:file.name,file}))
        })
        queue.addEventListener('removerequest', event => {
            queue.items = queue.items.filter(item => item.id !== (event as CustomEvent<{id:string}>).detail.id)
        })
    })
    const promise = page.waitForEvent('filechooser')
    await host.getByRole('button', { name: 'Choose files' }).click()
    const chooser = await promise
    await chooser.setFiles([
        { name: 'logo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8"/></svg>') },
        { name: 'files.zip', mimeType: 'application/zip', buffer: Buffer.from('zip') },
    ])
    const logo = host.getByRole('listitem').filter({ hasText: 'logo.svg' })
    const archive = host.getByRole('listitem').filter({ hasText: 'files.zip' })
    const image = logo.locator('img')
    await expect(image).toHaveAttribute('src', /^blob:/)
    await expect(image).toHaveJSProperty('naturalWidth',8)
    await expect(archive.locator('[part=fallback-icon]')).toHaveAttribute('name','archive')
    const src = await image.getAttribute('src')
    await host.evaluate(node => {
        const host = node as HTMLElement & { items: Array<Record<string, unknown>> }
        host.items = host.items.map(item => item.id === 'logo.svg' ? {...item,status:'uploading',progress:42} : item)
    })
    await expect(logo.getByRole('progressbar', {name:'Uploading logo.svg'})).toHaveAttribute('value','42')
    await logo.getByRole('button', { name: 'Remove logo.svg' }).click()
    await expect(logo).toHaveCount(0)
    await expect(host).toHaveAttribute('data-revoked',src!)
    return { remaining: await host.getByRole('listitem').count() }
}

export async function exerciseSelectField(page: Page): Promise<object> {
    const host = page.locator('cb-select[data-cube-parity]')
    await host.evaluate(node => {
        const form = document.createElement('form')
        node.before(form)
        form.append(node)
        Object.assign(node, { name:'device', accessibleLabel:'Device', searchLabel:'Find device', searchable:true, value:'desktop', options:[
            { value:'desktop', label:'Desktop', icon:'layers' },
            { value:'mobile', label:'Mobile' },
            { value:'locked', label:'Locked', disabled:true }
        ] })
    })
    await host.getByRole('button',{name:/Device.*Desktop/}).press('Enter')
    const search = host.getByRole('combobox',{name:'Find device'})
    await expect(search).toBeFocused()
    await search.fill('mobile')
    await expect(host.getByRole('listbox').getByRole('option')).toHaveCount(1)
    await search.press('ArrowDown')
    const option = host.getByRole('option',{name:'Mobile',exact:true})
    await expect(option).toBeFocused()
    await option.press('Enter')
    await expect(host.getByRole('listbox')).toBeHidden()
    await expect(host).toHaveJSProperty('value','mobile')
    const values = () => host.evaluate(node => new FormData(node.closest('form')!).getAll('device'))
    assert.deepEqual(await values(), ['mobile'])
    await host.evaluate(node => {
        Object.assign(node,{native:true,multi:true})
        node.setAttribute('value',JSON.stringify(['desktop','mobile']))
    })
    await expect(host.locator('select')).toHaveValues(['desktop','mobile'])
    const multi = await values()
    assert.deepEqual(multi, ['desktop','mobile'])
    return { multi }
}

function shortSilentAudio(): string {
    const rate = 8_000, samples = rate * 2, bytes = Buffer.alloc(44 + samples * 2)
    bytes.write('RIFF',0); bytes.writeUInt32LE(bytes.length - 8,4); bytes.write('WAVEfmt ',8)
    bytes.writeUInt32LE(16,16); bytes.writeUInt16LE(1,20); bytes.writeUInt16LE(1,22); bytes.writeUInt32LE(rate,24)
    bytes.writeUInt32LE(rate * 2,28); bytes.writeUInt16LE(2,32); bytes.writeUInt16LE(16,34)
    bytes.write('data',36); bytes.writeUInt32LE(samples * 2,40)
    return 'data:audio/wav;base64,' + bytes.toString('base64')
}

export async function exerciseMediaPlayer(page: Page, kind: 'audio' | 'video'): Promise<object> {
    const host = page.locator(`cb-${kind}-player[data-cube-parity]`)
    const video = kind === 'video'
    await host.evaluate((node, { src, video }) => Object.assign(node, {
        src, mediaTitle:'Study clip', playLabel:'Play', pauseLabel:'Pause', stopLabel:'Stop', backwardLabel:'Seek backward',
        forwardLabel:'Seek forward', seekLabel:'Seek', volumeLabel:'Volume', muteLabel:'Mute', unmuteLabel:'Unmute', rateLabel:'Playback speed',
        captionsLabel:'Captions', captionsOffLabel:'Captions off', fullscreenLabel:'Enter fullscreen',
        ...(video ? {tracks:[{src:'/__fixtures/captions.vtt',language:'en',label:'English'}]} : {}),
    }), {src:video ? '/__fixtures/studio.webm' : shortSilentAudio(), video})
    const media = host.locator(kind)
    await expect.poll(() => media.evaluate((node: HTMLMediaElement) => node.readyState)).toBeGreaterThan(0)
    await expect(host.getByRole('button',{name:'Play',exact:true})).toBeEnabled()
    await host.getByRole('button',{name:'Play',exact:true}).click()
    await expect.poll(() => media.evaluate((node: HTMLMediaElement) => node.paused)).toBe(false)
    await host.getByRole('button',{name:'Stop',exact:true}).click()
    await expect.poll(() => media.evaluate((node: HTMLMediaElement) => node.paused)).toBe(true)
    await host.evaluate(node => {
        const player = node as HTMLElement & { seek(position:number):boolean; setMuted(value:boolean):void; setRate(value:number):void }
        if (!player.seek(0.5)) throw new Error('Expected seek to succeed')
        player.setMuted(true)
        player.setRate(1.5)
    })
    await expect(host.locator('[part=mute]')).toHaveAttribute('title','Unmute')
    await expect.poll(() => media.evaluate((node: HTMLMediaElement) => node.currentTime)).toBeCloseTo(0.5,1)
    await expect.poll(() => media.evaluate((node: HTMLMediaElement) => node.playbackRate)).toBe(1.5)
    if (video) {
        await host.getByRole('button',{name:/Captions/}).click()
        await host.getByRole('option',{name:'English',exact:true}).click()
        await expect.poll(() => media.evaluate((node: HTMLMediaElement) => node.textTracks[0]?.mode)).toBe('showing')
    }
    return media.evaluate((node: HTMLMediaElement) => ({
        duration: node.duration, paused:node.paused, muted:node.muted, rate:node.playbackRate,
    }))
}

export async function exercisePlainField(page: Page, kind: 'text-input' | 'textarea'): Promise<object> {
    const host = page.locator(`cb-${kind}[data-cube-parity]`)
    const token = '{{data.version}}'
    await host.evaluate((node, token) => {
        const form = document.createElement('form')
        node.before(form); form.append(node)
        Object.assign(node,{accessibleLabel:'Copy',name:'copy',value:'Version ',
            references:[{value:token,text:'1.3.6'}],
            mentions:{options:[{id:'version',label:'Version',insertText:token}]},
        })
    },token)
    const field = host.getByRole('textbox',{name:'Copy'})
    await expect(field).toHaveValue('Version ')
    await field.focus()
    await field.press('End')
    await field.pressSequentially('@ver')
    await expect(page.getByRole('listbox',{name:'Suggestions'})).toBeVisible()
    await page.getByRole('option',{name:'Version',exact:true}).click()
    await expect(field).toHaveValue('Version 1.3.6')
    await expect(host).toHaveJSProperty('value','Version '+token)
    await field.pressSequentially(' works')
    await field.press('ControlOrMeta+z')
    await expect(field).toHaveValue('Version 1.3.6 work')
    await field.press('ControlOrMeta+Shift+z')
    await expect(field).toHaveValue('Version 1.3.6 works')
    const value = await host.evaluate(node=>new FormData(node.closest('form')!).get('copy'))
    assert.equal(value,'Version '+token+' works')
    return { value }
}

export async function exerciseCommandPalette(page: Page): Promise<object> {
    const host = page.locator('cb-command-palette[data-cube-parity]')
    await host.evaluate(node => {
        const palette = node as HTMLElement & { show(): void }
        Object.assign(palette, {accessibleLabel:'Editor commands', emptyLabel:'No matching commands', items:[
            {id:'new',label:'New file',description:'Start an empty file'},
            {id:'close',label:'Close tab',shortcut:'Ctrl+W'},
            {id:'locked',label:'Locked',disabled:true},
        ]})
        palette.addEventListener('beforeaction',event=>event.preventDefault(),{once:true})
        palette.addEventListener('action',event=>{palette.dataset.chosen=(event as CustomEvent).detail.id})
        palette.show()
    })
    const dialog = host.locator('dialog')
    await expect(dialog).toBeVisible()
    const input = dialog.getByRole('textbox',{name:'Editor commands'})
    await expect(input).toBeFocused()
    await input.fill('Ctrl+W')
    const result = dialog.getByRole('menuitem',{name:'Close tab',exact:true})
    await expect(dialog.getByRole('menuitem')).toHaveCount(1)
    await result.click()
    await expect(dialog).toBeVisible()
    await result.click()
    await expect(dialog).toBeHidden()
    await expect(host).toHaveAttribute('data-chosen','close')

    await host.evaluate(node => { (node as HTMLElement & {show():void}).show() })
    await input.fill('unmatched')
    await expect(dialog.getByText('No matching commands')).toBeVisible()
    await input.press('Escape')
    await expect(dialog).toBeHidden()
    return { selected: await host.getAttribute('data-chosen') }
}

export async function exerciseNativeDialog(page:Page, kind:'modal'|'alert-dialog'|'drawer'|'bottom-sheet'):Promise<object> {
    const host = page.locator(`cb-${kind}[data-cube-parity]`)
    const dialog = host.locator('dialog')
    await host.evaluate(node=>{
        const trigger=document.createElement('button');trigger.id='return-dialog';trigger.textContent='Open dialog'
        node.before(trigger)
        const source=node as HTMLElement & {show():boolean}
        Object.assign(source,{heading:'Review changes',description:'Check the details.',closeLabel:'Close',cancelLabel:'Cancel',confirmLabel:'Confirm',placement:'start'})
        trigger.addEventListener('click',()=>source.show())
        source.addEventListener('cancel',event=>{source.dataset.reason=(event as CustomEvent).detail.reason})
        source.addEventListener('close',event=>{source.dataset.closed=(event as CustomEvent).detail.reason})
    })
    const trigger = page.getByRole('button',{name:'Open dialog'})
    await trigger.click()
    await expect(dialog).toBeVisible()
    assert.equal(await dialog.evaluate(node=>node.matches(':modal')),true)
    if(kind==='modal'){
        await host.evaluate(node=>node.setAttribute('modal-size','lg'))
        await expect(dialog).toHaveCSS('width','600px')
    }
    if(kind==='drawer') await expect.poll(async()=>Math.round((await dialog.boundingBox())!.x)).toBe(0)
    if(kind==='bottom-sheet') {
        const viewport=page.viewportSize()!
        await expect.poll(async()=>{const box=(await dialog.boundingBox())!; return Math.round(box.y+box.height)}).toBe(viewport.height)
    }
    if(kind==='alert-dialog'){
        await host.evaluate(node=>node.addEventListener('beforeconfirm',event=>event.preventDefault(),{once:true}))
        const confirm=dialog.getByRole('button',{name:'Confirm',exact:true})
        await confirm.click()
        await expect(dialog).toBeVisible()
        await confirm.click()
        await expect(host).toHaveAttribute('data-closed','confirmed')
    } else {
        await host.evaluate(node=>Object.assign(node,{dismissible:false}))
        await page.keyboard.press('Escape')
        await expect(dialog).toBeVisible()
        await host.evaluate(node=>Object.assign(node,{dismissible:true}))
        await page.keyboard.press('Escape')
        await expect(host).toHaveAttribute('data-reason','escape')
    }
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    await host.evaluate(node=>Object.assign(node,{layer:'document',open:true}))
    await expect(dialog).toBeVisible()
    assert.equal(await dialog.evaluate(node=>node.matches(':modal')),false)
    await host.evaluate(node=>{(node as HTMLElement & {close():boolean}).close()})
    await expect(dialog).toBeHidden()
    return { closed: await host.getAttribute('data-closed') }
}

export async function exerciseUnitInput(page:Page):Promise<object> {
    const host=page.locator('cb-unit-input[data-cube-parity]')
    await host.evaluate(node=>Object.assign(node,{accessibleLabel:'Length',unitLabel:'Length unit',units:['px','rem'],unit:'px',value:42}))
    const field=host.getByRole('spinbutton',{name:'Length'})
    await expect(field).toHaveValue('42')
    await expect(field).toHaveAttribute('aria-valuetext','42 px')
    await host.getByRole('button',{name:'Length unit: px',exact:true}).click()
    await host.getByRole('option',{name:'rem',exact:true}).click()
    await expect(field).toHaveAttribute('aria-valuetext','42 rem')
    await expect(field).toHaveValue('42')
    await host.evaluate(node=>Object.assign(node,{units:[]}))
    await expect(host.locator('[part~=unit-static]')).toHaveText('rem')
    await expect(host.locator('[part~=unit-static]')).toBeVisible()
    return { unit: await host.getAttribute('unit'), value:await field.inputValue() }
}

export async function exerciseLinkedValues(page:Page):Promise<object> {
    const host=page.locator('cb-linked-values[data-cube-parity]')
    await host.evaluate(node=>{
        const form=document.createElement('form')
        node.before(form)
        Object.assign(node,{values:[40,20],names:['width','height'],fieldLabels:['Width','Height'],linkLabel:'Link dimensions',unlinkLabel:'Unlink dimensions',linked:true})
        form.append(node)
    })
    const width=host.getByRole('spinbutton',{name:'Width',exact:true})
    const height=host.getByRole('spinbutton',{name:'Height',exact:true})
    await expect(width).toHaveValue('40')
    await width.fill('80')
    await expect(height).toHaveValue('40')
    await host.getByRole('button',{name:'Unlink dimensions'}).click()
    await width.fill('100')
    await expect(height).toHaveValue('40')
    const data = await host.evaluate(node=>Object.fromEntries(new FormData(node.closest('form')!)))
    assert.deepEqual(data,{width:'100',height:'40'})
    return { data }
}

export async function exerciseMaskedInput(page: Page): Promise<object> {
    const host = page.locator('cb-masked-input[data-cube-parity]')
    await host.evaluate(node => {
        const form = document.createElement('form')
        const fieldset = document.createElement('fieldset')
        form.append(fieldset)
        const field = document.createElement('cb-masked-input')
        Object.assign(field, {name:'code',value:'AB12',mask:'AA-99',accessibleLabel:'Code',unmask:true})
        fieldset.append(field)
        node.after(form)
    })
    const second = page.locator('form cb-masked-input')
    const field = second.getByRole('textbox', { name: 'Code' })
    await expect(field).toHaveValue('AB-12')
    await expect(field).toHaveAttribute('placeholder', '__-__')
    await second.evaluate(node => node.addEventListener('beforechange', e => e.preventDefault(), { once:true }))
    await field.fill('CD34')
    await expect(field).toHaveValue('AB-12')
    await field.fill('EF78')
    await expect(field).toHaveValue('EF-78')
    const data = await second.evaluate(node => Object.fromEntries(new FormData(node.closest('form')!)))
    assert.deepEqual(data, {code:'EF78'})
    await second.evaluate(node => node.closest('form')!.reset())
    await expect(field).toHaveValue('AB-12')
    await second.evaluate(node => { node.closest('fieldset')!.disabled = true })
    await expect(field).toBeDisabled()
    assert.deepEqual(await second.evaluate(node => Object.fromEntries(new FormData(node.closest('form')!))), {})
    return {data, restored:await field.inputValue()}
}

export async function exerciseMarqueeSelection(page: Page): Promise<object> {
    const host = page.locator('cb-marquee-selection[data-cube-parity]')
    await host.evaluate(node => {
        const stage = document.createElement('div')
        stage.style.position = 'relative'
        stage.style.width = '240px'
        stage.style.height = '160px'
        node.before(stage)
        stage.append(node)
        ;(node as HTMLElement).tabIndex = 0
        Object.assign(node, { targets: [
            { id:'inside',rect:{x:24,y:25,width:20,height:21} },
            { id:'disabled',rect:{x:25,y:25,width:8,height:9},disabled:true },
            { id:'outside',rect:{x:180,y:125,width:10,height:10} },
        ]})
        node.addEventListener('marqueeend', e => {
            const { selectedIds, additive } = (e as CustomEvent<{selectedIds:string[];additive:boolean}>).detail
            ;(node as HTMLElement).dataset.selection = JSON.stringify({ selectedIds, additive })
        })
    })
    const rect = host.locator('[part~=marquee]')
    await expect(rect).toBeHidden()
    const box = (await host.boundingBox())!
    await host.evaluate(node => node.addEventListener('beforemarqueestart', event => event.preventDefault(), {once:true}))
    await page.mouse.click(box.x+30,box.y+30)
    await expect(host).not.toHaveAttribute('data-selection', /./)
    await page.keyboard.down('Control')
    await page.mouse.move(box.x+65,box.y+60)
    await page.mouse.down()
    await page.mouse.move(box.x+10,box.y+11)
    await expect(rect).toBeVisible()
    await expect(rect).toHaveCSS('width','55px')
    await expect(rect).toHaveCSS('top','11px')
    await page.mouse.up()
    await page.keyboard.up('Control')
    await expect(rect).toBeHidden()
    await expect(host).toHaveAttribute('data-selection', '{"selectedIds":["inside"],"additive":true}')
    await host.focus()
    await page.mouse.move(box.x+30,box.y+30)
    await page.mouse.down()
    await page.mouse.move(box.x+50,box.y+50)
    await page.keyboard.press('Escape')
    await expect(rect).toBeHidden()
    await page.mouse.up()
    return { selected:await host.getAttribute('data-selection') }
}

export async function exerciseGuideOverlay(page: Page): Promise<object> {
    const host = page.locator('cb-guide-overlay[data-cube-parity]')
    await host.evaluate(node => {
        const stage = document.createElement('div')
        stage.style.position = 'relative'
        stage.style.width = '220px'
        stage.style.height = '100px'
        stage.style.overflow = 'hidden'
        node.before(stage)
        stage.append(node)
        Object.assign(node,{guides:[
            {id:'left',axis:'x',position:38,start:0,end:2,label:'Width 38px',type:'measurement'},
            {id:'right',axis:'y',position:200,start:0,end:60,label:'Custom label'},
            {id:'outside',axis:'y',position:300,start:0,end:60,label:'Out of view'},
        ]})
    })
    const left = host.locator('[data-guide-label-id=left]')
    await expect(left).toHaveText('38')
    await expect(left).toBeVisible()
    const right = host.locator('[data-guide-label-id=right]')
    await expect(right).toHaveText('Custom label')
    await expect(right).toBeVisible()
    await expect(host.locator('[data-guide-label-id=outside]')).not.toBeVisible()
    await expect(host.locator('[data-id=left]')).toHaveCSS('width','2px')
    await host.evaluate(node=>Object.assign(node,{zoom:.5}))
    await expect(host.locator('[data-id=left]')).toHaveCSS('width','1px')
    await expect(host.locator('[data-guide-label-id=outside]')).toBeVisible()
    return {labels:await host.locator('[part=label]').allTextContents()}
}

export async function exerciseViewport(page: Page): Promise<object> {
    const host = page.locator('cb-viewport[data-cube-parity]')
    await host.evaluate(node => {
        Object.assign(node,{accessibleLabel:'Canvas', zoom:100,zoomStep:25,
            zoomInLabel:'Zoom in',zoomOutLabel:'Zoom out',resetLabel:'Reset',
            positionLabel:'X {x}, Y {y}',actions:[{id:'grid',position:'top-left',icon:'grid',label:'Grid',pressed:false}]})
        node.addEventListener('action',e=>{
            const d=(e as CustomEvent<{action:{id:string},pressed:boolean}>).detail
            ;(node as HTMLElement).dataset.action = d.action.id+':'+String(d.pressed)
        })
    })
    const surface=host.getByRole('region',{name:'Canvas'})
    await expect(surface).toBeVisible()
    await host.getByRole('button',{name:'Zoom in',exact:true}).click()
    await expect(host.locator('[part=status]')).toHaveText('125%')
    await host.getByRole('button',{name:'Grid',exact:true}).click()
    await expect(host).toHaveAttribute('data-action','grid:true')
    await surface.focus()
    await page.keyboard.press('ArrowRight')
    await expect(host.locator('[part=position]')).toHaveText('X 5, Y 0')
    await host.getByRole('button',{name:'Reset',exact:true}).click()
    await expect(host.locator('[part=status]')).toHaveText('100%')
    await expect(host.locator('[part=position]')).toHaveText('X 0, Y 0')
    return {zoom:await host.locator('[part=status]').innerText(),action:await host.getAttribute('data-action')}
}

export async function exerciseRulers(page: Page): Promise<unknown> {
    const host = page.locator('cb-rulers[data-cube-parity]')
    const surface = host.locator('[part~=surface]')
    await host.evaluate(node => Object.assign(node, {
        unit: 'rem', coordinateLabel: '{x}, {y} {unit}', zoom: 50, originX: -20, originY: 10, accessibleLabel: 'Measured surface',
    }))
    await expect(host.locator('[part~=tick-label]').first()).toHaveText(/rem$/)
    await expect(surface).toHaveAttribute('aria-label','Measured surface')
    const command = await host.evaluate(node => {
        const ruler = node as HTMLElement & {setCursor(x:number,y:number,event?:Event,commit?:boolean):boolean}
        const events: Array<{type:string,value:unknown,previousValue:unknown}> = []
        for(const type of ['beforeinput','input','beforechange','change']) ruler.addEventListener(type, event => {
            const {value,previousValue}=(event as CustomEvent).detail
            events.push({type,value,previousValue})
        })
        ruler.addEventListener('beforechange',event=>event.preventDefault(),{once:true})
        const rejected=ruler.setCursor(93,94,undefined,true)
        const accepted=ruler.setCursor(31,37)
        const surface=ruler.shadowRoot!.querySelector('[part~=surface]')!
        surface.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',shiftKey:true,bubbles:true}))
        return {rejected,accepted,events}
    })
    expect(command.rejected).toBe(false)
    expect(command.accepted).toBe(true)
    expect(command.events.map(e=>e.type)).toEqual(['beforechange','beforeinput','input','beforechange','change'])
    await expect(host.locator('[part=cursor]')).toHaveText('21, 37 rem')
    await expect.poll(()=>surface.evaluate(node=>(node as HTMLElement).style.getPropertyValue('--cb-cursor-x'))).toBe('20.5px')
    await host.evaluate(node=>{(node as HTMLElement & {showCursor:boolean}).showCursor=false})
    await expect(host.locator('[part=guide-x]')).toBeHidden()
    return command
}

export async function exerciseBezier(page: Page): Promise<unknown> {
    const host = page.locator('cb-bezier[data-cube-parity]')
    const point = host.getByRole('slider', { name:'Point 1 X, Point 1 Y' })
    const preview = host.getByRole('img', { name:'Motion preview' })
    await expect.poll(()=>point.evaluate(node=>node.namespaceURI)).toBe('http://www.w3.org/2000/svg')
    await host.evaluate(node=>Object.assign(node,{value:'cubic-bezier(0.4, 0.2, 0.7, 0.9)'}))
    await expect(point).toHaveAttribute('aria-valuetext','0.4, 0.2')
    await point.focus()
    await point.press('ArrowRight')
    await expect(host.locator('[part=value]')).toHaveText('cubic-bezier(0.41, 0.2, 0.7, 0.9)')
    const rejected=await host.evaluate(node=>{
        node.addEventListener('beforechange',event=>event.preventDefault(),{once:true})
        return (node as HTMLElement & {setPoint(point:number,x:number,y:number):boolean}).setPoint(1,.75,.8)
    })
    expect(rejected).toBe(false)
    await expect(point).toHaveAttribute('aria-valuetext','0.41, 0.2')
    const geometry = await point.boundingBox()
    assert(geometry, 'the SVG handle is available for pointer capture')
    const x = geometry.x + geometry.width / 2
    const y = geometry.y + geometry.height / 2
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x+22,y-12,{steps:3})
    await page.mouse.up()
    await expect.poll(async()=>Number((await point.getAttribute('aria-valuetext'))?.split(',')[0])).toBeGreaterThan(.41)
    await host.getByRole('button',{name:'Play preview'}).click()
    await expect(preview).toHaveAttribute('data-playing','')
    await host.getByRole('button',{name:'Pause preview'}).click()
    await expect(preview).not.toHaveAttribute('data-playing','')
    await host.getByRole('button',{name:'Reset curve'}).click()
    await expect(host.locator('[part=value]')).toHaveText('cubic-bezier(0.25, 0.1, 0.25, 1)')
    return {rejected,path:await host.locator('path[part=curve]').getAttribute('d')}
}

export async function exerciseTimeline(page: Page): Promise<unknown> {
    const host=page.locator('cb-timeline[data-cube-parity]')
    await host.evaluate(node=>Object.assign(node,{currentTime:1,tracks:[
        {id:'opacity',label:'Opacity',keyframes:[{id:'start',time:0},{id:'middle',time:1},{id:'end',time:4}]},
        {id:'scale',label:'Scale',keyframes:[{id:'scale-initial',time:.25}]},
    ]}))
    const keyframe=host.getByRole('button',{name:'Opacity keyframe at 1s',exact:true})
    await expect(keyframe).toBeVisible()
    await keyframe.click()
    await expect(keyframe).toHaveAttribute('aria-pressed','true')
    await keyframe.press('ArrowRight')
    await expect(host.locator('[part=ruler]')).toHaveAttribute('aria-valuenow','1.1')
    const canceled = await host.evaluate(node=>{
        node.addEventListener('beforekeyframechange',event=>event.preventDefault(),{once:true})
        return (node as HTMLElement & {moveKeyframe(track:string,keyframe:string,time:number):boolean}).moveKeyframe('opacity','middle',2)
    })
    expect(canceled).toBe(false)
    await host.getByRole('button',{name:'Add keyframe'}).click()
    await expect(host.getByRole('button',{name:'Opacity keyframe at 1.1s',exact:true})).toHaveCount(2)
    await host.getByRole('button',{name:'Play timeline'}).click()
    await expect(host.getByRole('button',{name:'Pause timeline'})).toBeVisible()
    await expect.poll(async()=>Number(await host.locator('[part=ruler]').getAttribute('aria-valuenow'))).toBeGreaterThan(1.1)
    await host.getByRole('button',{name:'Pause timeline'}).click()
    await host.getByRole('button',{name:'Return to start'}).click()
    await expect(host.locator('[part=ruler]')).toHaveAttribute('aria-valuenow','0')
    return {canceled,label:await host.locator('[part=time]').textContent()}
}

export async function exerciseResizablePanel(page: Page): Promise<unknown> {
    const host=page.locator('cb-resizable-panel[data-cube-parity]')
    await host.evaluate(node=>Object.assign(node,{value:'260px',defaultValue:300,min:150,max:420,collapsible:true,placement:'start'}))
    const handle=host.getByRole('separator',{name:'Resize inspector'})
    await expect(host).toHaveCSS('width','260px')
    await handle.press('ArrowRight')
    await expect(host).toHaveCSS('width','276px')
    const grip=await handle.boundingBox()
    assert(grip,'resize separator is available')
    await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2)
    await page.mouse.down()
    await page.mouse.move(grip.x+grip.width/2+20,grip.y+grip.height/2,{steps:3})
    await page.mouse.up()
    await expect(host).toHaveCSS('width','296px')
    const toggle=host.getByRole('button',{name:'Collapse Inspector'})
    await toggle.click()
    await expect(host).toHaveCSS('width','48px')
    await expect(handle).toBeHidden()
    await host.getByRole('button',{name:'Expand Inspector'}).click()
    await handle.press('Home')
    await expect(host).toHaveCSS('width','300px')
    return {size:await handle.getAttribute('aria-valuenow')}
}

export async function exerciseWorkspace(page: Page): Promise<unknown> {
    const host=page.locator('cb-workspace[data-cube-parity]')
    await host.evaluate(node=>{
        Object.assign(node,{variant:'tabbed',startLabel:'Navigation',endLabel:'Inspector',persistKey:'parity-workspace',mobileBreakpoint:640,
            startItems:[
                {id:'pages',name:'Pages',renderContent(){const element=document.createElement('p');element.textContent='Browse pages';return element}},
                {id:'layers',name:'Layers',renderContent(){const element=document.createElement('p');element.textContent='Browse layers';return element}},
            ],
            endItems:[{id:'details',name:'Details',renderContent(){const element=document.createElement('input');element.setAttribute('aria-label','Details value');return element}}],
        })
        ;(node as HTMLElement).style.width='1000px'
    })
    const inspector=host.getByRole('textbox',{name:'Details value'})
    await inspector.fill('Keep this value')
    await host.getByRole('tab',{name:'Layers',exact:true}).click()
    await expect(host.getByText('Browse layers')).toBeVisible()
    await expect(host.getByText('Browse pages')).toHaveCount(0)
    await expect(inspector).toHaveValue('Keep this value')
    await host.getByRole('separator',{name:'Navigation'}).press('ArrowRight')
    await expect(host.getByRole('separator',{name:'Navigation'})).toHaveAttribute('aria-valuenow','296')
    await host.getByRole('tab',{name:'Layers',exact:true}).click()
    await expect(host.getByText('Browse layers')).toHaveCount(0)
    await host.evaluate(node=>{(node as HTMLElement).style.width='500px'})
    await expect(host).toHaveAttribute('data-mobile','')
    await expect(inspector).toHaveCount(0)
    await host.getByRole('tab',{name:'Pages',exact:true}).click()
    await expect(host.getByText('Browse pages')).toBeVisible()
    return {
        state:await host.evaluate(node=>({
            mobilePanel:node.getAttribute('mobile-panel'),stored:localStorage.getItem('parity-workspace'),
        })),
    }
}

export async function exerciseCalendar(page: Page): Promise<unknown> {
    const host=page.locator('cb-calendar[data-cube-parity]')
    await expect(host.locator('[part=month]')).toHaveText('October 2026')
    await host.evaluate(node=>{
        const form=document.createElement('form');form.id='calendar-form'
        node.before(form);form.append(node)
        Object.assign(node,{firstDayOfWeek:1,min:'2026-10-22',max:'2026-11-25',required:true})
    })
    await expect(host.locator('[part=weekday]').first()).toHaveText('Mon')
    const first=host.getByRole('button',{name:'Thursday, October 22, 2026'})
    await expect(host.getByRole('button',{name:'Wednesday, October 21, 2026'})).toHaveAttribute('aria-disabled','true')
    await host.evaluate(node=>node.addEventListener('beforechange',event=>event.preventDefault(),{once:true}))
    await first.click()
    await expect(host).toHaveJSProperty('value','2026-10-21')
    await first.focus()
    await first.press('ArrowRight')
    const next=host.getByRole('button',{name:'Friday, October 23, 2026'})
    await expect(next).toBeFocused()
    await next.press('Enter')
    await expect(host).toHaveJSProperty('value','2026-10-23')
    const submitted=await page.locator('#calendar-form').evaluate(form=>new FormData(form as HTMLFormElement).get('appointment'))
    expect(submitted).toBe('2026-10-23')
    await host.getByRole('button',{name:'Next month'}).click()
    await expect(host.locator('[part=month]')).toHaveText('November 2026')
    await page.locator('#calendar-form').evaluate(form=>(form as HTMLFormElement).reset())
    await expect(host).toHaveJSProperty('value','2026-10-21')
    await expect(host.locator('[part=month]')).toHaveText('October 2026')
    return {submitted, value:await host.evaluate(node=>(node as HTMLElement & {value:string}).value)}
}

export async function exerciseDatePicker(page: Page): Promise<unknown> {
    const host=page.locator('cb-date-picker[data-cube-parity]')
    const trigger=host.getByRole('button',{name:/Publish date/})
    const popup=host.getByRole('dialog',{name:'Publish date'})
    await host.evaluate(node=>{
        const form=document.createElement('form');form.id='date-form'
        node.before(form);form.append(node)
        node.addEventListener('change',event=>{
            const {date,value,previousValue}=(event as CustomEvent).detail
            node.setAttribute('data-result',JSON.stringify({
                value,previousValue,date:date instanceof Date?[date.getFullYear(),date.getMonth()+1,date.getDate(),date.getHours()]:date,
            }))
        })
    })
    await trigger.click()
    await expect(popup).toBeVisible()
    await expect(trigger).toHaveAttribute('aria-expanded','true')
    const anchor=(await trigger.boundingBox())!,panel=(await popup.boundingBox())!
    expect(Math.abs(panel.y-anchor.y-anchor.height-6)).toBeLessThan(1)
    await host.evaluate(node=>{(node as HTMLElement).style.transform='translate(140px, 70px)'})
    await expect.poll(async()=>{
        const a=await trigger.boundingBox(),b=await popup.boundingBox()
        return !a||!b?Infinity:Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y-a.height-6))
    }).toBeLessThan(1)
    await popup.getByRole('button',{name:'Monday, October 19, 2026'}).click()
    await expect(trigger).toHaveAttribute('aria-expanded','false')
    await expect(host).toHaveJSProperty('value','2026-10-19')
    const result=await host.getAttribute('data-result')
    expect(result).toBe(JSON.stringify({value:'2026-10-19',previousValue:'2026-10-18',date:[2026,10,19,12]}))
    await host.evaluate(node=>{(node as HTMLElement & {native:boolean}).native=true})
    await host.locator('input[type=date]').fill('2026-10-22')
    const value=await page.locator('#date-form').evaluate(form=>new FormData(form as HTMLFormElement).get('date'))
    expect(value).toBe('2026-10-22')
    return {value,result}
}

export async function exerciseTimePicker(page: Page): Promise<unknown> {
    const host=page.locator('cb-time-picker[data-cube-parity]')
    const trigger=host.getByRole('button',{name:/Publish time/})
    const selected=host.getByRole('option',{name:'9:30 AM',exact:true})
    await trigger.focus()
    await trigger.press('ArrowDown')
    await expect(selected).toBeFocused()
    await selected.press('ArrowDown')
    const next=host.getByRole('option',{name:'10:00 AM',exact:true})
    await expect(next).toBeFocused()
    await next.press('Enter')
    await expect(trigger).toHaveAttribute('aria-expanded','false')
    await expect(host).toHaveJSProperty('value','10:00')
    await trigger.click()
    await expect(host.getByRole('listbox')).toBeVisible()
    await trigger.press('Escape')
    await expect(host.getByRole('listbox')).toBeHidden()
    await expect(trigger).toBeFocused()
    await host.evaluate(node=>{(node as HTMLElement & {native:boolean}).native=true})
    const field=host.locator('input[type=time]')
    await expect(field).toBeVisible()
    await field.fill('09:00')
    await expect(host).toHaveJSProperty('value','09:00')
    return {value:await field.inputValue()}
}

export async function exerciseCodePreview(page: Page): Promise<unknown> {
    const host=page.locator('cb-code-preview[data-cube-parity]')
    const code=host.locator('[part=code]')
    await expect(code.locator('.hljs-keyword')).toHaveText('const')
    const sample='const sample = "<b>just text</b>"'
    await host.evaluate((node,source)=>{
        ;(node as HTMLElement & {code:string}).code=source
        Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
            async writeText(value:string):Promise<void>{node.setAttribute('data-copied-to-clipboard',value)},
        }})
    },sample)
    await expect(code).toHaveText(sample)
    await expect(code.locator('b')).toHaveCount(0)
    await host.getByRole('button',{name:'Copy code',exact:true}).click()
    await expect(host.locator('[part~=status]')).toHaveText('Code copied')
    await expect(host).toHaveAttribute('data-copied-to-clipboard',sample)
    await host.evaluate(node=>Object.assign(node,{code:'',value:['a','b'],codeLanguage:'unknown-language'}))
    await expect(code).toHaveText('a, b')
    await expect(code).toHaveClass('language-plaintext')
    return {value:await code.textContent()}
}

export async function exerciseCodeEditor(page: Page): Promise<unknown> {
    const host=page.locator('cb-code-editor[data-cube-parity]')
    const input=host.getByRole('textbox',{name:'Source editor'})
    await expect(host.locator('.hljs-keyword')).toHaveText('const')
    await host.evaluate(node=>{
        const form=document.createElement('form');form.id='code-form';node.before(form);form.append(node)
        node.addEventListener('submit',event=>{
            node.setAttribute('data-submit-source',(event as CustomEvent<{value:string}>).detail.value)
        })
    })
    await input.fill('const result = true;')
    await input.press('End')
    await input.press('Tab')
    await expect(input).toHaveValue('const result = true;  ')
    await input.press('Control+Enter')
    await expect(host).toHaveAttribute('data-submit-source','const result = true;  ')
    const value=await page.locator('#code-form').evaluate(form=>new FormData(form as HTMLFormElement).get('code'))
    expect(value).toBe('const result = true;  ')
    await page.locator('#code-form').evaluate(form=>(form as HTMLFormElement).reset())
    await expect(input).toHaveValue('const result = true')
    return {value}
}

export async function exerciseJsonEditor(page: Page): Promise<unknown> {
    const host=page.locator('cb-json-editor[data-cube-parity]')
    const input=host.getByRole('textbox',{name:'JSON configuration'})
    const status=host.getByRole('status')
    await expect(status).toHaveText('Valid JSON')
    await input.fill('{"name":"cube"}')
    await host.getByRole('button',{name:'Format JSON',exact:true}).click()
    const formatted='{\n  "name": "cube"\n}'
    await expect(input).toHaveValue(formatted)
    await host.evaluate(node=>node.addEventListener('beforechange',event=>event.preventDefault(),{once:true}))
    await input.fill('{"blocked":true}')
    await expect(input).toHaveValue(formatted)
    await input.fill('{"name":}')
    await expect(status).toContainText('Invalid JSON:')
    await host.evaluate(node=>Object.assign(node,{value:{name:'cube'},validationIssues:[{path:'/name',message:'Name is reserved.'}]}))
    await expect(status).toContainText('Name is reserved.')
    await host.evaluate(node=>Object.assign(node,{validationIssues:[]}))
    await expect(status).toHaveText('Valid JSON')
    await expect(input).toHaveValue(formatted)
    return {value:await input.inputValue()}
}

export async function exerciseSelectionOverlay(page: Page): Promise<unknown> {
    const host=page.locator('cb-selection-overlay[data-cube-parity]')
    const outline=host.getByRole('group',{name:'Move selection'})
    await host.evaluate(node=>Object.assign(node,{rect:{x:160,y:140,width:180,height:100},rotatable:true,
        handleLabels:{e:'right'},actions:[{id:'duplicate',label:'Duplicate',icon:'copy'}]}))
    await expect(host.locator('[part=size]')).toHaveText('180 × 100')
    await outline.press('Shift+ArrowRight')
    await host.getByRole('button',{name:'Resize right'}).press('ArrowRight')
    await host.getByRole('button',{name:'Rotate selection'}).press('Shift+ArrowLeft')
    await expect(host).toHaveJSProperty('rect',{x:170,y:140,width:181,height:100})
    await expect(host).toHaveJSProperty('rotation',350)
    const canceled=await host.evaluate(node=>{
        node.addEventListener('beforerectchange',event=>event.preventDefault(),{once:true})
        return (node as HTMLElement & {moveBy(x:number,y:number):boolean}).moveBy(200,200)
    })
    expect(canceled).toBe(false)
    const toolbar=host.getByRole('toolbar',{name:'Selection actions'})
    await expect(toolbar).toBeVisible()
    await expect.poll(()=>host.locator('cb-toolbar[part=controls]').evaluate(node=>node.matches(':popover-open'))).toBe(true)
    await host.evaluate(node=>node.addEventListener('action',event=>{
        const detail=(event as CustomEvent<{action:{id:string}}>).detail
        node.setAttribute('data-received-action',detail.action.id)
    }))
    await host.getByRole('button',{name:'Duplicate'}).click()
    await expect(host).toHaveAttribute('data-received-action','duplicate')
    await host.evaluate(node=>Object.assign(node,{rotation:0,actions:[]}))
    await expect(toolbar).toBeHidden()
    const box=await outline.boundingBox()
    assert(box,'selection outline has a pointer location')
    const x=box.x+box.width/2,y=box.y+box.height/2
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+16,y+8,{steps:3});await page.mouse.up()
    await expect(host).toHaveJSProperty('rect',{x:186,y:148,width:181,height:100})
    return {canceled,rect:await host.evaluate(node=>(node as HTMLElement & {rect:object}).rect)}
}

export async function exerciseArtboard(page: Page): Promise<unknown> {
    const host=page.locator('cb-artboard[data-cube-parity]')
    const canvas=host.getByRole('region',{name:'Home page'})
    await expect(host.locator('[part=dimensions]')).toHaveText('420 × 240')
    await canvas.press('Enter')
    await expect(host).toHaveJSProperty('selected',true)
    await host.getByRole('button',{name:'Resize e'}).press('Shift+ArrowRight')
    await expect(host.locator('[part=dimensions]')).toHaveText('430 × 240')
    await host.getByRole('button',{name:/Artboard name/}).dblclick()
    await host.getByRole('textbox',{name:'Artboard name',exact:true}).fill('New page')
    await host.getByRole('button',{name:'Save name',exact:true}).click()
    await expect(host).toHaveJSProperty('name','New page')
    await host.evaluate(node=>Object.assign(node,{guidesEnabled:true,guideLabel:'Guide {id}',guideDistanceLabel:'{start} / {end}',
        guides:[{id:'edge',axis:'y',position:80}]}))
    const handle=host.getByRole('slider',{name:'Guide edge'})
    await handle.press('ArrowRight')
    await expect(handle).toHaveAttribute('aria-valuenow','81')
    await host.evaluate(node=>{
        ;(node as HTMLElement).style.marginTop='150px'
        Object.assign(node,{showPreviewControls:true,previewPresets:[{id:'phone',category:'mobile',label:'Phone',width:390,height:720}],
            previewLabels:{controls:'Preview',presets:'Preset',size:'Device',mobile:'Mobile',default:'Artboard'}})
    })
    await host.getByRole('radio',{name:'Mobile',exact:true}).click()
    await expect(host).toHaveJSProperty('previewMode','device')
    await expect(host.locator('[part=dimensions]')).toHaveText('390 × 720')
    await host.locator('cb-select').getByRole('button').click()
    await host.getByRole('option',{name:'Artboard',exact:true}).click()
    await expect(host.locator('[part=dimensions]')).toHaveText('430 × 240')
    return await host.evaluate(node=>({name:(node as HTMLElement & {name:string}).name,mode:node.getAttribute('preview-mode')}))
}

export async function exerciseFlashbar(page: Page): Promise<unknown> {
    const host=page.locator('cb-flashbar[data-cube-parity]')
    await host.evaluate(node=>{
        const flash=node as HTMLElement & {show(message:object):string;updateMessage(id:string,message:object):boolean}
        const dismissed: Array<{id:string,reason:string}>=[]
        node.addEventListener('flashbardismiss',event=>{
            const {id,reason}=(event as CustomEvent).detail
            dismissed.push({id,reason});node.setAttribute('data-dismissed',JSON.stringify(dismissed))
        })
        flash.show({id:'save',type:'loading',heading:'Saving',message:'Wait for the request.'})
        flash.updateMessage('save',{type:'error',heading:'Could not save',actionLabel:'Retry',dismissOnAction:true,
            async actionCallback(){node.setAttribute('data-retried','true')}})
    })
    await expect(host.getByRole('alert')).toContainText('Could not save')
    await host.getByRole('button',{name:'Retry',exact:true}).click()
    await expect(host).toHaveAttribute('data-retried','true')
    await expect(host.getByRole('alert')).toHaveCount(0)
    await host.evaluate(node=>{
        const flash=node as HTMLElement & {show(message:object):string;pause(id:string):void;resume(id:string):void}
        flash.show({id:'timed',type:'success',heading:'Saved',duration:350})
        flash.pause('timed')
        node.addEventListener('blur',()=>flash.resume('timed'),{once:true})
    })
    await page.waitForTimeout(400)
    await expect(host.getByRole('status')).toContainText('Saved')
    await host.evaluate(node=>{(node as HTMLElement & {resume(id:string):void}).resume('timed')})
    await expect(host.getByRole('status')).toHaveCount(0)
    return {dismissed:JSON.parse((await host.getAttribute('data-dismissed'))!)}
}

export async function exerciseModalRenderer(page: Page): Promise<unknown> {
    const renderer=page.locator('cb-modal-renderer[data-cube-parity]')
    const editor=renderer.locator('cb-modal')
    await expect(renderer).toHaveCSS('position','fixed')
    await expect(renderer).toHaveCSS('pointer-events','none')
    await expect(editor.locator('dialog')).toBeHidden()
    await editor.evaluate(node=>{
        const modal=node as HTMLElement & {open:boolean}
        // The application service enables pointer events on mounted dialogs.
        modal.style.pointerEvents='auto'
        modal.open=true
    })
    const dialog=renderer.getByRole('dialog',{name:'Mounted dialog'})
    await expect(dialog).toBeVisible()
    await expect(renderer.getByText('Rendered in the application mount')).toBeVisible()
    const notice = await editor.evaluate(node => {
        const modal = node as HTMLElement & {
            emit(name: string, detail: object): void
        }
        let observed: unknown
        modal.parentElement?.addEventListener('modalaction', event => {
            observed = {
                detail: (event as CustomEvent).detail,
                bubbles: event.bubbles,
                composed: event.composed,
            }
        }, { once: true })
        modal.emit('modalaction', { actionId: 'publish' })
        return observed
    })
    assert.deepEqual(notice, {
        detail: { actionId: 'publish' },
        bubbles: true,
        composed: true,
    })
    await editor.getByRole('button',{name:'Close dialog',exact:true}).click()
    await expect(dialog).toBeHidden()
    await expect(renderer.locator('cb-modal')).toHaveCount(1)
    await editor.evaluate(node=>{
        const replacement=document.createElement('cb-modal') as HTMLElement & {heading:string;open:boolean}
        replacement.heading='Replacement dialog'
        replacement.style.pointerEvents='auto'
        node.replaceWith(replacement)
        replacement.open=true
    })
    await expect(renderer.getByRole('dialog',{name:'Replacement dialog'})).toBeVisible()
    return {children:await renderer.locator('cb-modal').count()}
}

export async function exerciseCssValueInput(page: Page): Promise<unknown> {
    const host = page.locator('cb-css-value-input[data-cube-parity]')
    const field = host.getByRole('combobox', { name: 'Width', exact: true })
    const second = host.getByRole('combobox', { name: 'Width value 2', exact: true })
    await expect(field).toHaveValue('min')
    await expect(second).toHaveValue('720')
    await second.press('ArrowUp')
    await expect(host).toHaveJSProperty('value', 'min(100%, 721px)')
    await expect(second).toBeFocused()
    await field.fill('320px')
    await expect(field).toHaveValue('320')
    await field.press('Shift+ArrowUp')
    await expect(host).toHaveJSProperty('value', '330px')
    await host.evaluate(node => {
        node.addEventListener('beforechange', event => event.preventDefault(), { once: true })
    })
    await field.press('ArrowDown')
    await expect(host).toHaveJSProperty('value', '330px')
    await field.fill('auto')
    await expect(host).toHaveJSProperty('value', 'auto')
    return { value: await host.evaluate(node => (node as HTMLElement & { value: string }).value) }
}

export async function exerciseEditableList(page: Page): Promise<unknown> {
    const host = page.locator('cb-editable-list[data-cube-parity]')
    await host.evaluate(node => {
        const list = node as HTMLElement & { items: object[]; renderItem: ((item: { label: string }) => Node) | null }
        list.items = [{ id: 'first', label: 'One' }, { id: 'second', label: 'Two' }]
        list.renderItem = item => {
            const input = document.createElement('input')
            input.setAttribute('aria-label', 'Content for ' + item.label)
            input.value = item.label
            return input
        }
    })
    const embedded = host.getByRole('textbox', { name: 'Content for One' })
    await embedded.fill('Unsaved draft')
    await host.getByRole('button', { name: 'Move One down' }).click()
    await expect(host.locator('[part=item]').first()).toHaveAttribute('data-id', 'second')
    await expect(embedded).toHaveValue('Unsaved draft')
    await host.getByRole('button', { name: 'Remove Two' }).click()
    await expect(embedded).toHaveValue('Unsaved draft')
    await host.evaluate(node => { (node as HTMLElement & { renderItem: null }).renderItem = null })
    const draft = host.getByRole('textbox', { name: 'New path' })
    await draft.fill('Added')
    await draft.press('Enter')
    await expect(host.locator('[part=item-label]')).toHaveText(['One','Added'])
    await host.getByRole('button', { name: 'Edit One' }).click()
    const edit = host.locator('[part=edit-input]').getByRole('textbox')
    await edit.fill('Updated')
    await edit.press('Enter')
    await expect(host.locator('[part=item-label]')).toHaveText(['Updated','Added'])
    return { labels: await host.locator('[part=item-label]').allTextContents() }
}

export async function exerciseAccordion(page: Page): Promise<unknown> {
    const host = page.locator('cb-accordion[data-cube-parity]')
    await host.evaluate(node => {
        const accordion = node as HTMLElement & { items: object[]; multiple: boolean }
        accordion.dataset.calls = '0'
        accordion.multiple = true
        accordion.items = [
            { id: 'layout', label: 'Layout', renderItem() {
                accordion.dataset.calls = String(Number(accordion.dataset.calls) + 1)
                const input = document.createElement('input')
                input.setAttribute('aria-label','Layout draft')
                return input
            } },
            { id: 'motion', label: 'Motion', actions: [{ id: 'reset', label: 'Reset motion', icon: 'reset' }], content: 'Motion controls' },
        ]
        accordion.addEventListener('itemaction', event => {
            accordion.dataset.action = (event as CustomEvent).detail.actionId
        })
    })
    const layout = host.getByRole('button', { name: 'Layout', exact: true })
    const motion = host.getByRole('button', { name: 'Motion', exact: true })
    await expect(host).toHaveAttribute('data-calls','0')
    await layout.click()
    const draft = host.getByRole('textbox', { name:'Layout draft' })
    await draft.fill('Preserve this')
    await layout.press('ArrowDown')
    await expect(motion).toBeFocused()
    await motion.press('Enter')
    await expect(host.getByText('Motion controls')).toBeVisible()
    await host.getByRole('button', { name:'Reset motion' }).click()
    await expect(host).toHaveAttribute('data-action','reset')
    await layout.click()
    await expect(draft).toBeHidden()
    await layout.click()
    await expect(draft).toHaveValue('Preserve this')
    await expect(host).toHaveAttribute('data-calls','1')
    return { calls: await host.getAttribute('data-calls'), expanded: await host.evaluate(node => (node as HTMLElement & { expandedIds: string[] }).expandedIds) }
}

export async function exerciseRichTextToolbar(page: Page): Promise<unknown> {
    const toolbar = page.locator('cb-rich-text-toolbar[data-cube-parity]')
    await toolbar.evaluate(node => {
        const host = node as HTMLElement & { activeFormats: string[] }
        host.activeFormats = ['bold']
        const field = document.createElement('div')
        field.role = 'textbox'
        field.setAttribute('aria-label', 'Editable text')
        field.contentEditable = 'true'
        field.textContent = 'Preserve this selection'
        host.before(field)
        field.focus()
        const range = document.createRange()
        range.selectNodeContents(field)
        document.getSelection()?.removeAllRanges()
        document.getSelection()?.addRange(range)
        host.addEventListener('format', event => {
            const detail = (event as CustomEvent).detail
            host.dataset.received = detail.format
            host.dataset.selection = document.getSelection()?.toString()
            host.dataset.origin = String(detail.originalEvent instanceof Event)
        })
    })
    const bold = toolbar.getByRole('button', { name:'Bold', exact:true })
    const italic = toolbar.getByRole('button', { name:'Italic', exact:true })
    await expect(bold).toHaveAttribute('aria-pressed','true')
    await expect(italic).toHaveAttribute('aria-pressed','false')
    await italic.click()
    await expect(toolbar).toHaveAttribute('data-received','italic')
    await expect(toolbar).toHaveAttribute('data-selection','Preserve this selection')
    await expect(toolbar).toHaveAttribute('data-origin','true')
    await expect(page.getByRole('textbox', { name:'Editable text' })).toBeFocused()
    await toolbar.evaluate(node => { (node as HTMLElement & { disabled: boolean }).disabled = true })
    await expect(bold).toBeDisabled()
    return { selected: await toolbar.getAttribute('data-selection') }
}

export async function exerciseRichTextEditor(page: Page): Promise<unknown> {
    const host = page.locator('cb-rich-text-editor[data-cube-parity]')
    const editor = host.getByRole('textbox', { name:'Content',exact:true })
    await expect(editor).toHaveText('Hello world')
    await editor.press('ControlOrMeta+a')
    await host.getByRole('button', { name:'Bold',exact:true }).click()
    await expect(host).toHaveJSProperty('value','<strong>Hello world</strong>')
    await editor.press('ControlOrMeta+z')
    await expect(host).toHaveJSProperty('value','Hello world')
    await host.evaluate(node => {
        const editable = node as HTMLElement & { value: string }
        editable.value = '<u>Safe</u><img src="/unsafe"><svg><text>Disallowed</text></svg>'
    })
    await expect(host).toHaveJSProperty('value','<u>Safe</u>')
    await expect(editor.locator('img,svg')).toHaveCount(0)
    await expect(editor.locator('u')).toHaveText('Safe')
    return { value:await host.evaluate(node=>(node as HTMLElement & { value:string }).value) }
}

export async function exerciseLayerTree(page: Page): Promise<unknown> {
    const host = page.locator('cb-layer-tree[data-cube-parity]')
    await host.evaluate(node => { Object.assign(node, {
        items: [
            { id:'hero',label:'Hero',children:[{id:'title',label:'Title'}] },
            { id:'footer',label:'Footer' },
        ],
    }) })
    const hero = host.locator('[role=treeitem][data-id=hero]')
    await hero.click()
    await expect(host).toHaveJSProperty('selectedIds',['hero'])
    await hero.getByRole('button',{name:'Expand Hero',exact:true}).click()
    await expect(hero).toHaveAttribute('aria-expanded','true')
    await hero.press('ArrowDown')
    const title=host.locator('[role=treeitem][data-id=title]')
    await expect(title).toBeFocused()
    await title.press('Enter')
    await expect(host).toHaveJSProperty('selectedIds',['title'])
    await title.getByRole('button',{name:'Rename Title',exact:true}).click()
    const edit=title.getByRole('textbox',{name:'Rename Title',exact:true})
    await edit.fill('Heading')
    await edit.press('Enter')
    await expect(title.getByText('Heading',{exact:true})).toBeVisible()
    await title.getByRole('button',{name:'Hide Heading',exact:true}).click()
    await expect(title).toHaveAttribute('data-hidden','')
    await title.getByRole('button',{name:'Lock Heading',exact:true}).click()
    await expect(title).toHaveAttribute('data-locked','')
    const moved=await host.evaluate(node=>(node as HTMLElement & {move(id:string,targetId:string,position:string):boolean}).move('footer','hero','inside'))
    assert.equal(moved,true)
    await expect(host.locator('[role=group] [role=treeitem][data-id=footer]')).toBeVisible()
    return {rows:await host.getByRole('treeitem').count(),selected:await host.evaluate(node=>(node as HTMLElement & {selectedIds:string[]}).selectedIds)}
}

export async function exerciseColorPicker(page: Page): Promise<unknown> {
    const picker=page.locator('cb-color-picker[data-cube-parity]')
    const trigger=picker.getByRole('button',{name:'Select a color',exact:true})
    const dialog=picker.getByRole('dialog',{name:'Select a color',exact:true})
    await expect(dialog).toBeHidden()
    await trigger.click()
    await expect(dialog).toBeVisible()
    const alpha=picker.getByRole('spinbutton',{name:'Alpha',exact:true}).first()
    const hex=picker.getByRole('textbox',{name:'HEX',exact:true})
    await expect(alpha).toHaveValue('0')
    await picker.getByRole('button',{name:'Color plane',exact:true}).click({position:{x:100,y:40}})
    await expect(alpha).toHaveValue('100')
    await hex.fill('#12457880')
    await expect(picker).toHaveJSProperty('value','#12457880')
    await expect(alpha).toHaveValue('50')
    await picker.getByRole('button',{name:'Save color',exact:true}).click()
    await expect(picker).toHaveJSProperty('swatches',['#12457880'])
    await picker.getByRole('button',{name:'Saved colors: #12457880',exact:true}).press('Delete')
    await expect(picker).toHaveJSProperty('swatches',[])
    await picker.getByRole('button',{name:'Close color picker',exact:true}).click()
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    return {value:await picker.evaluate(node=>(node as HTMLElement & {value:string}).value)}
}

export async function exerciseGradientEditor(page: Page): Promise<unknown> {
    const editor=page.locator('cb-gradient-editor[data-cube-parity]')
    await editor.getByRole('spinbutton',{name:'Angle',exact:true}).fill('45')
    await expect(editor).toHaveJSProperty('value','linear-gradient(45deg, #2563eb 0%, #8b5cf6 100%)')
    await editor.getByRole('button',{name:'Add stop',exact:true}).click()
    const handles=editor.locator('[part=stop]')
    await expect(handles).toHaveCount(3)
    const middle=handles.nth(1)
    await middle.press('ArrowRight')
    await expect(middle).toHaveAttribute('aria-valuenow','51')
    await middle.press('Enter')
    const hex=editor.getByRole('textbox',{name:'HEX',exact:true})
    await expect(hex).toBeFocused()
    await hex.fill('#aabbcc80')
    await expect.poll(()=>editor.evaluate(node=>(node as HTMLElement & {value:string}).value)).toContain('#aabbcc80 51%')
    await page.keyboard.press('Escape')
    await expect(middle).toBeFocused()
    await editor.getByRole('radio',{name:'Radial',exact:true}).click()
    await expect(editor.getByRole('button',{name:/^Shape:/})).toBeVisible()
    return { value:await editor.evaluate(node=>(node as HTMLElement & {value:string}).value) }
}

export async function exerciseCombobox(page: Page): Promise<unknown> {
    const host=page.locator('cb-combobox[data-cube-parity]')
    await host.evaluate(node=>Object.assign(node, { options: [
        { value:'email',label:'Email',selectedLabel:'Work email' },
        { value:'sms',label:'SMS' },
        { value:'disabled',label:'Disabled',disabled:true },
    ] }))
    const input=host.getByRole('combobox',{name:'Choose channels'})
    await input.fill('ema')
    await expect(host.getByRole('option',{name:'Email',exact:true})).toBeVisible()
    await input.press('Enter')
    await expect(host).toHaveJSProperty('value',['email'])
    await expect(host.getByText('Work email',{exact:true})).toBeVisible()
    await input.fill('custom')
    await input.press('Enter')
    await expect(host).toHaveJSProperty('value',['email','custom'])
    await host.getByRole('button',{name:'Remove Work email'}).click()
    await expect(host).toHaveJSProperty('value',['custom'])
    await expect(input).toBeFocused()
    await input.press('Escape')
    await expect(host.getByRole('listbox')).toBeHidden()
    return { value:await host.evaluate(node=>(node as HTMLElement & {value:string[]}).value) }
}

export async function exerciseTable(page: Page): Promise<Record<string, string | null>> {
    const host=page.locator('cb-table[data-cube-parity]')
    await expect(host.getByRole('status')).toHaveText('Nothing to show')
    await host.evaluate(node=>Object.assign(node, {
        items:[{id:'one',name:'Alpha',status:'Ready'},{id:'two',name:'Zebra',status:'Draft'}],
        columns:[{id:'name',header:'Name',sortable:true,width:160}, {id:'status',header:'Status',width:120,cell(context: {value:string}) {
            const output=document.createElement('strong');output.textContent=context.value;return output
        }}],
        selectionMode:'multiple',sortBy:'name',sortDirection:'asc',
    }))
    const table=host.getByRole('table',{name:'Project items'})
    await expect(table).toBeVisible()
    await expect(table.locator('tbody strong')).toHaveText(['Ready','Draft'])
    await host.getByRole('button',{name:'Sort Name descending'}).click()
    await expect(table.locator('tbody [part~=data-row]').first()).toContainText('Zebra')
    await host.getByRole('checkbox',{name:'Select Zebra',exact:true}).check()
    await expect(host).toHaveJSProperty('selectedKeys',['two'])
    const resizer=host.getByRole('separator',{name:'Resize Name'})
    const before=Number(await resizer.getAttribute('aria-valuenow'))
    await resizer.press('ArrowRight')
    await expect.poll(async()=>Number(await resizer.getAttribute('aria-valuenow'))).toBeGreaterThan(before)
    return {first:await table.locator('tbody [part~=data-row]').first().getAttribute('data-row-key')}
}

export async function exerciseFileBrowser(page: Page): Promise<{selected: string; upload: boolean}> {
    const host = page.locator('cb-file-browser[data-cube-parity]')
    await expect(host.getByText('No files')).toBeVisible()
    await host.evaluate(node => Object.assign(node, {
        entries: [{ id: 'folder', type: 'folder', name: 'Projects' },
            { id: 'sheet', type: 'file', name: 'Budget.csv', metadata: ['Finance'], size: 45 }],
    }))
    await expect(host.locator('[data-id=sheet] cb-icon[name=table]')).toBeVisible()
    await expect(host.getByText('file · Finance')).toBeVisible()
    await host.getByRole('option', { name: 'Select Budget.csv' }).click()
    await expect(host).toHaveJSProperty('selectedIds', ['sheet'])
    await expect(host.getByRole('button', { name: '1 selected' })).toBeVisible()
    await host.evaluate(node => node.addEventListener('uploadrequest', () => { document.body.dataset.resourceUpload = 'true' }))
    await host.getByRole('button', { name: 'Upload files' }).click()
    await host.evaluate(node => { Reflect.set(node, 'view', 'table') })
    await expect(host.getByRole('row').filter({ hasText: 'Budget.csv' }).locator('cb-icon[name=table]')).toBeVisible()
    return { selected: await host.getByRole('button', { name: '1 selected' }).getAttribute('label') ?? '', upload: await page.locator('body').getAttribute('data-resource-upload') === 'true' }
}

export async function exerciseChart(page: Page, kind: 'cartesian' | 'pie'): Promise<{ rows: number; details: boolean }> {
    const host = page.locator(`cb-${kind}-chart[data-cube-parity]`)
    await expect(host.locator('[part=status]')).toHaveText('No data available.')
    await host.evaluate((node, pie) => {
        Reflect.set(node, 'series', pie
            ? { id: 'sales', name: 'Sales', data: [{ id: 'red', name: 'Red', value: 4 }, { id: 'blue', name: 'Blue', value: 6 }] }
            : [{ id: 'amount', name: 'Amount', type: 'line', data: [4, 6, 11] }])
    }, kind === 'pie')
    await expect(host.locator('[part=plot] svg')).toBeVisible()
    const toggle = host.locator('cb-button[part=legend-item]').first().getByRole('button')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    const navigator = host.locator('[part=navigator]').getByRole('button')
    await navigator.focus()
    await navigator.press('ArrowRight')
    await expect(host.locator('[part=details]')).toContainText('6')
    await host.getByRole('button', { name: /View data table/ }).click()
    const rows = await host.getByRole('table', { name: 'View data table' }).getByRole('row').count()
    return { rows, details: true }
}
