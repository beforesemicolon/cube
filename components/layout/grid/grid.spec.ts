import { expect, test } from '@playwright/test'
import type { Grid } from './index.js'
import { componentContract } from '../../../tests/component-contract.js'

componentContract('cb-grid', 'layout--grid', async ({ host }) => {
    await host.evaluate(node => {
        Object.assign(node, { gap: '20px', columns: 'repeat(3,minmax(0,1fr))', minBlockSize: '120px', empty: true } satisfies Partial<Grid>)
        const emptyState = document.createElement('cb-empty-state')
        emptyState.textContent = 'Nothing here'
        node.append(emptyState)
    })
    await expect(host).toHaveCSS("gap", "20px")
    await expect(host).toHaveAttribute('data-empty', '')
    await expect(host).toHaveCSS('align-items', 'center')
    await expect(host).toHaveCSS('justify-items', 'center')
    await expect(host.locator('cb-empty-state')).toHaveCSS('grid-column-start', '1')
    await expect(host.locator('cb-empty-state')).toHaveCSS('grid-column-end', '-1')
    await host.evaluate(node => { (node as Grid).empty = false })
    await expect(host).not.toHaveAttribute('data-empty')
    await expect(host).toHaveCSS('align-items', 'stretch')
})

test('grid variants supply columns until the caller sets an explicit track list', async ({
    page,
}) => {
    await page.goto('/tests/browser/fixture.html')
    await page.waitForFunction(() => Boolean(customElements.get('cb-grid')))
    await page.evaluate(() => {
        const fixture = document.querySelector('#fixture')!
        for (const [id, variant, width] of [
            ['plain', '', '800px'],
            ['cards-wide', 'cards', '800px'],
            ['cards-narrow', 'cards', '220px'],
            ['masonry', 'masonry', '800px'],
            ['sidebar', 'sidebar', '800px'],
            ['holy-grail', 'holy-grail', '800px'],
        ]) {
            const wrapper = document.createElement('div')
            wrapper.style.inlineSize = width
            const grid = document.createElement('cb-grid')
            grid.id = id
            if (variant) grid.setAttribute('variant', variant)
            for (let i = 0; i < 3; i++) {
                const item = document.createElement('div')
                item.textContent = String(i + 1)
                grid.append(item)
            }
            wrapper.append(grid)
            fixture.append(wrapper)
        }
    })

    const occupiedColumns = (id: string) =>
        page.locator(id).evaluate((grid) =>
            new Set(
                Array.from(grid.children, (item) =>
                    Math.round(item.getBoundingClientRect().left)
                )
            ).size
        )
    for (const [id, count] of [
        ['#plain', 1],
        ['#cards-narrow', 1],
        ['#cards-wide', 3],
        ['#masonry', 3],
        ['#sidebar', 2],
        ['#holy-grail', 3],
    ] as const) {
        await expect.poll(() => occupiedColumns(id)).toBe(count)
    }

    const wide = page.locator('#cards-wide')
    await wide.evaluate((node) =>
        node.setAttribute('columns', 'minmax(0, 1fr)')
    )
    await expect.poll(() => occupiedColumns('#cards-wide')).toBe(1)
    await wide.evaluate((node) => {
        node.setAttribute('template-columns', '100px 200px')
    })
    await expect(wide).toHaveCSS('grid-template-columns', '100px 200px')
    await wide.evaluate((node) => {
        node.removeAttribute('template-columns')
        node.removeAttribute('columns')
    })
    await expect.poll(() => occupiedColumns('#cards-wide')).toBe(3)
})

test('grid dividers follow occupied cells and drop vertical edges when cards wrap', async ({
    page,
}) => {
    await page.goto('/tests/browser/module.html')
    await page.addScriptTag({
        type: 'module',
        content: `import '/components/layout/grid/index.ts'`,
    })
    await page.waitForFunction(() => Boolean(customElements.get('cb-grid')))
    await page.evaluate(() => {
        const grid = document.createElement('cb-grid')
        grid.setAttribute('variant', 'cards')
        grid.setAttribute('width', '550px')
        grid.setAttribute('gap', '16px')
        grid.setAttribute('dividers', 'both')
        for (const label of ['First', 'Second', 'Third']) {
            const cell = document.createElement('div')
            cell.textContent = label
            cell.style.height = '40px'
            grid.append(cell)
        }
        document.body.append(grid)
    })

    const grid = page.locator('cb-grid')
    const overlay = grid.locator('[part="dividers"]')
    const lines = overlay.locator('[part="divider"]')
    const directionCounts = () => lines.evaluateAll(nodes => ({
        vertical: nodes.filter(line => line.getAttribute('data-axis') === 'vertical').length,
        horizontal: nodes.filter(line => line.getAttribute('data-axis') === 'horizontal').length,
    }))
    await expect(overlay).toHaveAttribute('aria-hidden', 'true')
    await expect.poll(directionCounts).toEqual({ vertical: 1, horizontal: 1 })
    const insetHeight = await lines.first().evaluate(line =>
        line.getBoundingClientRect().height
    )
    expect(insetHeight).toBeCloseTo(34)
    await grid.evaluate((node) => node.setAttribute('width', '245px'))
    await expect.poll(directionCounts).toEqual({ vertical: 0, horizontal: 2 })
    await grid.evaluate((node) => node.setAttribute('dividers', 'vertical'))
    await expect(lines).toHaveCount(0)
    await grid.evaluate((node) => node.setAttribute('dividers', 'horizontal'))
    await expect.poll(directionCounts).toEqual({ vertical: 0, horizontal: 2 })
    await grid.evaluate((node) => {
        const cell = node.lastElementChild
        if (cell instanceof HTMLElement) cell.hidden = true
    })
    await expect.poll(directionCounts).toEqual({ vertical: 0, horizontal: 1 })
    await grid.evaluate((node) => {
        const cell = node.lastElementChild
        if (cell instanceof HTMLElement) {
            cell.hidden = false
            cell.style.gridColumn = '1 / -1'
        }
    })
    await expect(lines).toHaveCount(0)
    await grid.evaluate((node) => {
        const cell = node.lastElementChild
        if (cell instanceof HTMLElement) cell.style.removeProperty('grid-column')
    })
    await expect.poll(directionCounts).toEqual({ vertical: 0, horizontal: 2 })
    await grid.evaluate((node) => node.removeAttribute('dividers'))
    await expect(lines).toHaveCount(0)
    await expect(overlay).toBeHidden()
})
