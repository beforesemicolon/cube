import { expect } from '@playwright/test'
import type { ResizablePanel } from './index.js'
import { componentContract } from '../../../tests/component-contract.js'

componentContract('cb-resizable-panel', 'layout--resizable-panel', async ({ page, host }) => {
    await host.evaluate(node => { Object.assign(node, { value: 240, defaultValue: 360, variant: 'plain', collapseAt: 700 } satisfies Partial<ResizablePanel>) })
    await expect(host).toHaveCSS("width", "240px")
    await expect(host).toHaveAttribute('data-variant', 'plain')
    await host.locator('[part~=resize-handle]').dblclick()
    await expect(host).toHaveCSS('width', '360px')

    await host.evaluate(node => {
        const parent = node.parentElement
        if (parent) parent.style.width = '600px'
        Object.assign(node, {
            value: 500,
            min: 180,
            max: 640,
            maxRatio: 0.5,
        } satisfies Partial<ResizablePanel>)
    })

    await expect(host).toHaveCSS('width', '300px')
    await expect(host.locator('[part~=resize-handle]')).toHaveAttribute(
        'aria-valuemax',
        '300'
    )
    await expect(host.getByRole('button')).toHaveCount(0)

    await host.evaluate(node => {
        const button = document.createElement('button')
        button.textContent = 'Panel item'
        node.append(button)
        Object.assign(node, {
            collapsible: true,
            expanded: true,
            expandLabel: 'Show properties',
            collapseLabel: 'Hide properties',
            placement: 'start',
        } satisfies Partial<ResizablePanel>)
    })
    const handle = host.getByRole('separator')
    await handle.press('ArrowLeft')
    await expect(host).toHaveCSS('width', '284px')
    const toggle = host.locator('button[part~=control]')
    await expect(toggle).toHaveAccessibleName('Hide properties')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await host.evaluate(node => node.addEventListener(
        'beforetoggle', event => event.preventDefault(), { once: true }
    ))
    await toggle.press('Enter')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await host.getByRole('button', { name: 'Panel item' }).focus()
    await host.evaluate((node: ResizablePanel) => { node.expanded = false })
    await expect(toggle).toBeFocused()
    await expect(toggle).toHaveAccessibleName('Show properties')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(host).toHaveCSS('width', '48px')
    await expect(host.locator('[part~=heading]')).toBeHidden()
    await expect(host.locator('[part~=resize-handle]')).toBeHidden()
    await expect(host.getByText('Panel item')).toBeHidden()

    await toggle.press('Space')
    await expect(toggle).toBeFocused()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(host).toHaveCSS('width', '284px')
    await expect(host.getByText('Panel item')).toBeVisible()
    await expect(handle).toHaveAttribute('aria-valuenow', '284')

    await host.evaluate((node: ResizablePanel) => { node.placement = 'end' })
    await page.setViewportSize({ width: 600, height: 800 })
    await toggle.press('Enter')
    await expect(host).toHaveAttribute('data-resize-collapsed', '')
    const availableWidth = await host.evaluate(node => {
        const parent = node.parentElement
        if (!parent) throw new Error('Missing Storybook preview container')
        const { paddingLeft, paddingRight } = getComputedStyle(parent)
        return parent.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)
    })
    await expect(host).toHaveCSS('width', `${availableWidth}px`)
    await expect(host.locator('[part~=heading]')).toBeVisible()
    await expect(host.getByText('Panel item')).toBeHidden()
    await page.setViewportSize({ width: 1000, height: 800 })
    await expect(host).toHaveCSS('width', '48px')
    await toggle.press('Enter')
    await expect(host).toHaveCSS('width', '284px')
})
