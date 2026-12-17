import { expect } from '@playwright/test'
import { componentContract } from '../../../tests/component-contract.js'
import type { ChatBubble } from './index.js'

componentContract('cb-chat-bubble', 'collaboration--chat-bubble', async ({ host, page }) => {
    const body = host.locator('[part=body]')
    const actions = host.locator('[part=actions]')
    const button = host.getByRole('button', { name: 'Copy message' })
    const meta = host.locator('time')
    await expect(body).toHaveCSS('border-top-width', '0px')
    await expect(body).toHaveCSS('white-space', 'normal')

    await expect(button).toBeVisible()
    await expect(meta).toHaveText('2:10 PM')
    const bodyBox = await body.boundingBox()
    const buttonBox = await button.boundingBox()
    expect(bodyBox && buttonBox && buttonBox.y >= bodyBox.y + bodyBox.height).toBe(true)

    await host.evaluate((element: ChatBubble) => { element.direction = 'outgoing' })
    await expect(host.locator('[part=message]')).toHaveAttribute('data-direction', 'outgoing')
    const outgoingBox = await body.boundingBox()
    expect(outgoingBox && bodyBox && outgoingBox.x > bodyBox.x).toBe(true)

    await host.evaluate(element => element.setAttribute('dir', 'rtl'))
    const rtlBox = await body.boundingBox()
    expect(rtlBox && outgoingBox && rtlBox.x < outgoingBox.x).toBe(true)
    await host.evaluate(element => element.querySelector('[slot=actions]')?.remove())
    await expect(actions).toBeHidden()

    await page.setViewportSize({ width: 320, height: 640 })
    await host.evaluate(element => element.append('LongUnbrokenMessage'.repeat(15)))
    expect(await body.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
})
