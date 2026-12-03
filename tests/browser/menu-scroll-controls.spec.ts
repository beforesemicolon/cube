import { expect, test } from '@playwright/test'

for (const orientation of ['vertical', 'horizontal', 'rtl'] as const) {
    test(`overflow scroll controls reveal items without activating ${orientation} menu`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.goto('/tests/browser/fixture.html')
        await page.waitForFunction(() => Boolean(customElements.get('cb-menu')))
        await page.evaluate((orientation) => {
            const menu = document.createElement('cb-menu')
            menu.id = 'test-menu'
            if (orientation === 'rtl') menu.dir = 'rtl'
            Object.assign(menu, {
                stacked: orientation === 'vertical',
                active: '1',
                items: Array.from({ length: 8 }, (_, i) => ({
                    id: String(i + 1),
                    label: `Item number ${i + 1}`,
                })),
            })
            menu.style.width = orientation === 'vertical' ? '220px' : '270px'
            if (orientation === 'vertical') menu.style.height = '150px'
            menu.addEventListener('action', (event) => {
                menu.dataset.action = (event as CustomEvent<{ id: string }>).detail.id
            })
            document.querySelector('#fixture')?.append(menu)
        }, orientation)
        const host = page.locator('#test-menu')
        const menu = host.getByRole('menu')
        const previous = host.getByRole('button', { name: 'Scroll to previous menu items' })
        const next = host.getByRole('button', { name: 'Scroll to next menu items' })
        const item = (index: number) => menu.getByRole('menuitem', { name: `Item number ${index}` })
        const offset = () => menu.evaluate((node) => Math.abs(node.scrollLeft || node.scrollTop))

        await expect(item(1)).toBeVisible()
        await expect(host.locator('[part~="scroll-control"]')).toHaveCount(0)
        await expect(next).toBeHidden()
        await host.evaluate((node) => node.setAttribute('scroll-controls', 'true'))
        await expect(next).toBeVisible()
        await expect(previous).toBeHidden()
        await expect(menu.getByRole('button')).toHaveCount(0)

        await next.focus()
        await next.press('Enter')
        await expect.poll(offset).toBeGreaterThan(0)
        await expect(previous).toBeVisible()
        await expect(host).not.toHaveAttribute('data-action')
        await expect(item(1)).toHaveAttribute('aria-current', 'true')

        await menu.evaluate((node) => node.scrollTo({ left: -10000, top: 10000, behavior: 'instant' }))
        if (orientation === 'horizontal') {
            await menu.evaluate((node) => node.scrollTo({ left: 10000, behavior: 'instant' }))
        }
        await expect(next).toBeHidden()
        await expect(previous).toBeFocused()
        await previous.click()
        await expect(next).toBeVisible()
        await expect(host).not.toHaveAttribute('data-action')

        await item(1).focus()
        await item(1).press(
            orientation === 'vertical' ? 'ArrowDown' : orientation === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
        )
        await expect(item(2)).toBeFocused()
        await item(2).press('Enter')
        await expect(host).toHaveAttribute('data-action', '2')

        await host.evaluate((node) => {
            Object.assign(node, { items: [{ id: '1', label: 'Item number 1' }] })
        })
        await expect(next).toBeHidden()
        await expect(previous).toBeHidden()

        await host.evaluate((node) => {
            Object.assign(node, {
                items: Array.from({ length: 8 }, (_, i) => ({ id: String(i + 1), label: `Item number ${i + 1}` })),
            })
        })
        await expect(next).toBeVisible()
        await host.evaluate((node) => node.removeAttribute('scroll-controls'))
        await expect(next).toBeHidden()
        await expect(previous).toBeHidden()
        await host.evaluate((node) => node.setAttribute('scroll-controls', 'true'))
        await expect(next).toBeVisible()
        await host.evaluate((node) => {
            node.style.width = '1800px'
            node.style.maxInlineSize = 'none'
            node.style.height = '700px'
        })
        await expect(next).toBeHidden()
        await expect(previous).toBeHidden()
    })
}

test('scrolls to the nearest visible edge after keyed menu rows reorder', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/tests/browser/fixture.html')
    await page.waitForFunction(() => Boolean(customElements.get('cb-menu')))
    await page.evaluate(() => {
        const host = document.createElement('cb-menu')
        host.id = 'reordered-menu'
        host.style.cssText = 'display:block;width:240px;height:98px'
        const links = Array.from({ length: 8 }, (_, index) => ({
            id: String(index), label: `Workspace ${index}`, href: '/workspace/' + index,
        }))
        Object.assign(host, { stacked: true, scrollControls: true, items: links })
        document.querySelector('#fixture')?.append(host)
    })
    const host = page.locator('#reordered-menu')
    const items = host.locator('[data-roving-item]')
    await expect(items).toHaveCount(8)
    await host.evaluate((node) => {
        const menu = node as HTMLElement & { items: unknown[] }
        menu.items = [...menu.items.slice(4), ...menu.items.slice(0, 4)]
    })
    await expect(items.first()).toHaveAttribute('aria-label', 'Workspace 4')
    const menu = host.getByRole('menu')
    const next = host.getByRole('button', { name: 'Scroll to next menu items' })
    const previous = host.getByRole('button', { name: 'Scroll to previous menu items' })
    const expectedOffset = await menu.evaluate((node) => {
        const viewportEnd = node.getBoundingClientRect().top + node.clientHeight
        const next = [...node.querySelectorAll('[part~="item"]')].find(
            (row) => row.getBoundingClientRect().bottom > viewportEnd + 1
        )
        return Math.round((next?.getBoundingClientRect().bottom ?? viewportEnd) - viewportEnd)
    })
    expect(expectedOffset).toBeGreaterThan(0)
    await next.click()
    await expect.poll(() => menu.evaluate((node) => node.scrollTop)).toBe(expectedOffset)
    await previous.click()
    await expect.poll(() => menu.evaluate((node) => node.scrollTop)).toBe(0)
})
