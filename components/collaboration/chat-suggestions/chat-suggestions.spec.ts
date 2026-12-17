import { expect } from '@playwright/test'
import { componentContract } from '../../../tests/component-contract.js'

componentContract('cb-chat-suggestions', 'collaboration--chat-suggestions', async ({ host, page }) => {
    const group = host.getByRole('group', { name: 'Suggested prompts' })
    await expect(group).toBeVisible()
    await expect(host.getByRole('button')).toHaveCount(3)
    const first = host.getByRole('button').first()
    const last = host.getByRole('button').last()
    expect((await first.boundingBox())?.height).toBeLessThanOrEqual(26)
    await host.evaluate(element => {
        element.style.setProperty('--component-chat-suggestions-background', 'rgb(230, 240, 250)')
        element.style.setProperty('--component-chat-suggestions-color', 'rgb(20, 42, 65)')
        element.style.setProperty('--component-chat-suggestions-height', '26px')
    })
    await expect(first).toHaveCSS('background-color', 'rgb(230, 240, 250)')
    await expect(first).toHaveCSS('color', 'rgb(20, 42, 65)')
    await expect(first).toHaveCSS('height', '26px')
    await page.setViewportSize({ width: 220, height: 640 })
    const firstBox = await first.boundingBox()
    const lastBox = await last.boundingBox()
    expect(firstBox && lastBox && lastBox.y > firstBox.y).toBe(true)

    await host.evaluate(element => {
        element.removeAttribute('label')
        element.setAttribute('accessible-label', 'Reply ideas')
        element.addEventListener('action', () => { element.dataset.selected = 'yes' }, { once: true })
    })
    const suggestions = host.getByRole('group', { name: 'Reply ideas' })
    await expect(suggestions.locator('[part=label]')).toHaveCount(0)
    await expect(suggestions).toBeVisible()
    const target = host.getByRole('button', { name: 'Draft a reply' })
    await target.focus()
    await target.press('Enter')
    await expect(host).toHaveAttribute('data-selected', 'yes')
})
