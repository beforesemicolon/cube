import { expect, test } from '@playwright/test'
import { componentContract } from '../../../tests/component-contract.js'
import type { ChatInput, ChatInputActionDetail } from './index.js'

componentContract('cb-chat-input', 'collaboration--chat-input', async ({ host }) => {
    const field = host.getByRole('textbox', { name: 'Message' })
    const attach = host.getByRole('button', { name: 'Attach a file' })
    const send = host.getByRole('button', { name: 'Send' })
    await expect(host.getByRole('group', { name: 'Message composer' })).toBeVisible()
    await expect(host.getByRole('button', { name: 'Check spelling' })).toBeEnabled()
    await expect(host.getByRole('button', { name: 'Record audio' })).toBeDisabled()
    await expect(host.getByRole('button', { name: 'Use template' })).toBeVisible()

    await host.evaluate(element => {
        const form = element.closest('form')
        form?.addEventListener('submit', event => {
            event.preventDefault()
            element.setAttribute('data-submitted', String(new FormData(form).get('message')))
        })
        element.addEventListener('action', event => {
            if (event.target !== element) {
                if (event.target instanceof HTMLElement) {
                    element.setAttribute('data-slotted-action', event.target.slot)
                }
                return
            }
            const detail = (event as CustomEvent<ChatInputActionDetail>).detail
            const previous = element.getAttribute('data-activated') ?? ''
            element.setAttribute('data-activated', previous + detail.id + ':')
        })
    })
    await field.fill('First line')
    await field.press('End')
    await field.press('Enter')
    await field.press('X')
    await expect(field).toHaveValue('First line\nX')
    await field.press('Tab')
    await expect(attach).toBeFocused()
    await attach.press('Enter')
    await expect(host).toHaveAttribute('data-activated', 'attach:')
    await expect(host).not.toHaveAttribute('data-submitted', /.*/)

    const left = await attach.boundingBox()
    const right = await send.boundingBox()
    expect(left && right && left.x + left.width < right.x).toBe(true)
    await send.focus()
    await send.press('Enter')
    await expect(host).toHaveAttribute('data-submitted', 'First line\nX')
    await expect(host).toHaveAttribute('data-slotted-action', 'submit')
    await expect(host).toHaveAttribute('data-activated', 'attach:')
    await expect(field).toHaveValue('First line\nX')

    await host.evaluate((element: ChatInput) => {
        element.querySelector('[slot=actions]')?.remove()
        element.querySelector('[slot=submit]')?.remove()
        element.actions = [{ id: 'templates', label: 'Templates', icon: 'document', iconOnly: false }]
    })
    await expect(host.getByRole('button', { name: 'Attach a file' })).toHaveCount(0)
    const templates = host.getByRole('button', { name: 'Templates' })
    await expect(templates).toBeVisible()
    await expect(host.locator('[part=action]')).toHaveAttribute('variant', 'ghost')
    await templates.click()
    await expect(host).toHaveAttribute('data-activated', 'attach:templates:')

    await host.evaluate((element: ChatInput) => { element.disabled = true })
    await expect(templates).toBeDisabled()
    await host.evaluate((element: ChatInput) => { element.actions = [] })
    await expect(host.locator('[part=footer]')).toBeHidden()
})

test.describe('Composer frame, attachments and mentions', () => {
    componentContract('cb-chat-input', 'collaboration--chat-input', async ({ host, page }) => {
        const field = host.getByRole('textbox', { name: 'Message' })
        const composer = host.locator('[part=composer]')
        const attachment = host.locator('[part=attachment]')
        const attach = host.getByRole('button', { name: 'Attach a file' })
        const send = host.getByRole('button', { name: 'Send' })
        await expect(attachment).toContainText('Project brief.pdf')
        await expect(attachment).toContainText('PDF')
        for (const child of [attachment, field, attach, send]) {
            const outer = await composer.boundingBox()
            const inner = await child.boundingBox()
            expect(outer && inner && inner.x >= outer.x && inner.y >= outer.y &&
                inner.x + inner.width <= outer.x + outer.width &&
                inner.y + inner.height <= outer.y + outer.height).toBe(true)
        }
        expect((await composer.evaluate(element => getComputedStyle(element).borderTopWidth))).toBe('1px')
        expect((await field.evaluate(element => getComputedStyle(element).borderTopWidth))).toBe('0px')
        expect((await attachment.boundingBox())!.y).toBeLessThan((await field.boundingBox())!.y)
        await host.evaluate((element: ChatInput) => {
            element.addEventListener('attachmentremove', event => {
                const { id } = (event as CustomEvent<{ id: string }>).detail
                element.setAttribute('data-removed', id)
            })
            element.addEventListener('mentionselect', event => {
                const { id } = (event as CustomEvent<{ id: string }>).detail
                element.setAttribute('data-mentioned', id)
            })
        })
        await host.getByRole('button', { name: 'Remove Project brief.pdf' }).click()
        await expect(host).toHaveAttribute('data-removed', 'brief')
        await expect(attachment).toHaveCount(1)
        await host.evaluate((element: ChatInput) => { element.attachments = [] })
        await expect(attachment).toHaveCount(0)
        await attach.hover()
        await expect(page.getByRole('tooltip')).toHaveText('Attach a file')
        await field.fill('Ask @ana')
        const suggestions = page.getByRole('listbox', { name: 'Mentions' })
        await expect(suggestions.getByRole('option')).toHaveCount(1)
        await expect(suggestions.getByRole('option')).toContainText('People')
        await expect(suggestions.getByRole('option')).toContainText('Project manager')
        const list = (await suggestions.boundingBox())!
        expect(list.y + list.height).toBeLessThan((await field.boundingBox())!.y)
        await field.press('Enter')
        await expect(field).toHaveValue('Ask @Ana Silva ')
        await expect(host).toHaveAttribute('data-mentioned', 'ana')
        await field.fill('user@ana')
        await expect(suggestions).toHaveCount(0)
        await field.fill('@road')
        await expect(suggestions).toBeVisible()
        await field.press('Escape')
        await expect(suggestions).toHaveCount(0)
        await field.fill('@roadm')
        await expect(suggestions).toBeVisible()
        await field.press('Tab')
        await expect(suggestions).toHaveCount(0)
        await expect(attach).toBeFocused()
    })
})
