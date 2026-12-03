import { expect, test } from '@playwright/test'
import type { RadioGroup } from './index.js'
import { componentContract } from '../../../tests/component-contract.js'

componentContract('cb-radio-group', 'form--radio-group', async ({ host }) => {
    await host.evaluate(node => { Object.assign(node, {
        options: [
            { value: 'draft', label: 'Draft option', description: 'Only editors can open it.' },
            { value: 'release', label: 'Release option', description: 'Everyone can open it.' },
        ],
        value: 'release',
    } satisfies Partial<RadioGroup>) })
    const selected = host.getByRole('radio', { name: 'Release option', exact: true })
    await expect(selected).toBeChecked()
    await expect(selected).toHaveAttribute('aria-description', 'Everyone can open it.')
    await expect(host.locator('[part~=option-description]')).toHaveText([
        'Only editors can open it.',
        'Everyone can open it.',
    ])

    await host.getByRole('radio', { name: 'Draft option', exact: true }).click()
    await expect(host).toHaveJSProperty('value', 'draft')
})

test('radio group preserves numeric and boolean-like values from markup', async ({ page }) => {
    await page.goto('/tests/browser/fixture.html')
    await page.evaluate(async () => {
        await customElements.whenDefined('cb-radio-group')
        const form = document.createElement('form')
        const control = document.createElement('cb-radio-group') as RadioGroup
        control.setAttribute('name', 'response')
        control.setAttribute('value', '200')
        control.options = [
            { value: '200', label: 'Success' },
            { value: '500', label: 'Failure' },
            { value: 'false', label: 'False option' },
        ]
        control.addEventListener('change', event => {
            if (event instanceof CustomEvent) control.dataset.previous = event.detail.previousValue
        })
        form.append(control)
        document.querySelector('#fixture')?.append(form)
    })
    const host = page.locator('cb-radio-group')
    const formValue = () => page.locator('form').evaluate(node => new FormData(node as HTMLFormElement).get('response'))
    await expect(host.getByRole('radio', { name: 'Success' })).toBeChecked()
    await expect.poll(formValue).toBe('200')
    await host.getByRole('radio', { name: 'Failure' }).click()
    await expect(host).toHaveAttribute('data-previous', '200')
    await expect.poll(formValue).toBe('500')
    await host.evaluate(node => node.setAttribute('value', 'false'))
    await expect(host.getByRole('radio', { name: 'False option' })).toBeChecked()
    await expect.poll(formValue).toBe('false')
})
