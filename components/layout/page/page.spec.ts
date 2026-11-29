import { expect, test } from '@playwright/test'
import { componentContract } from '../../../tests/component-contract.js'

componentContract('cb-page', 'layout--page', async ({ host }) => {
    const body = host.getByRole('region', { name: 'Results page' })
    await expect(body).toHaveCSS('overflow-y', 'auto')
    await expect(host.locator('[part="action-bar"]')).toBeAttached()
})

test('page keeps a wrapping action bar outside one keyboard-scrollable body', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 440 })
    await page.goto('/tests/browser/module.html')
    await page.addScriptTag({
        type: 'module',
        content: `import '/components/layout/page/index.ts'`,
    })
    await page.waitForFunction(() => Boolean(customElements.get('cb-page')))
    await page.evaluate(() => {
        const shell = document.createElement('div')
        Object.assign(shell.style, {
            display: 'flex',
            flexDirection: 'column',
            blockSize: '235px',
        })
        const host = document.createElement('cb-page')
        host.setAttribute('accessible-label', 'Workspace content')
        const toolbar = document.createElement('div')
        toolbar.slot = 'action-bar'
        Object.assign(toolbar.style, { display: 'flex', flexWrap: 'wrap' })
        for (const label of ['Search', 'New item', 'Settings']) {
            const action = document.createElement('button')
            action.style.inlineSize = '150px'
            action.textContent = label
            toolbar.append(action)
        }
        const content = document.createElement('div')
        content.style.minBlockSize = '850px'
        content.textContent = 'Page content'
        host.append(toolbar, content)
        shell.append(host)
        document.body.append(shell)
    })

    const host = page.locator('cb-page')
    const body = host.getByRole('region', { name: 'Workspace content' })
    const toolbar = host.locator('[slot="action-bar"]')
    await expect(host).toHaveCSS('height', '235px')
    expect(await toolbar.evaluate((node) => node.clientHeight)).toBeGreaterThan(23)
    await expect(body).toHaveCSS('overflow-y', 'auto')
    const before = await toolbar.boundingBox()
    await body.focus()
    await body.press('PageDown')
    await expect.poll(() => body.evaluate((node) => node.scrollTop)).toBeGreaterThan(0)
    expect(await toolbar.boundingBox()).toEqual(before)
    expect(await host.evaluate((node) => node.scrollTop)).toBe(0)
    await expect(host).toHaveCSS('height', '235px')
})
