import { expect } from '@playwright/test'
import { componentContract } from '../../../tests/component-contract.js'

componentContract('cb-prompt-input', 'collaboration--prompt-input', async ({ host }) => {
    const field = host.getByRole('textbox', { name: 'Message' })
    const attach = host.getByRole('button', { name: 'Attach a file' })
    const send = host.getByRole('button', { name: 'Send' })
    await expect(host.getByRole('group', { name: 'Message composer' })).toBeVisible()

    await host.evaluate(element => {
        const form = element.closest('form')
        form?.addEventListener('submit', event => {
            event.preventDefault()
            element.setAttribute('data-submitted', String(new FormData(form).get('message')))
        })
    })
    await field.fill('First line')
    await field.press('End')
    await field.press('Enter')
    await field.press('X')
    await expect(field).toHaveValue('First line\nX')
    const left = await attach.boundingBox()
    const right = await send.boundingBox()
    expect(left && right && left.x + left.width < right.x).toBe(true)
    await send.focus()
    await send.press('Enter')
    await expect(host).toHaveAttribute('data-submitted', 'First line\nX')
    await expect(field).toHaveValue('First line\nX')
})
