import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildProject as released, type ComponentDefinitionV1 } from '@beforesemicolon/site-builder'
import { chromium, type Browser } from '@playwright/test'

const candidate = process.env.CUBE_SITE_BUILDER_ROOT
const buildProject: typeof released = candidate
    ? (await import(pathToFileURL(resolve(candidate, 'dist/esm/index.js')).href)).buildProject
    : released
const project = await mkdtemp(join(tmpdir(), 'cube-button-form-'))
const exported = process.env.CUBE_BUTTON_USE_LIBRARY === '1'
const origin = 'https://cube-button-form.test'
const save = (file: string, value: object): Promise<void> =>
    writeFile(join(project, file), JSON.stringify(value), 'utf8')
// Isolate browser form behavior from the Button's visuals and icon dependency.
const definition: ComponentDefinitionV1 = {
    schemaVersion: '1.0',
    name: 'Button',
    runtime: 'web-component',
    config: { webComponent: { tag: 'cb-button', formAssociated: true }, formControl: { submitterOnly: true } },
    props: {
        type: { type: 'string', default: 'button' },
        name: { type: 'string', default: '' },
        value: { type: 'string', default: '' },
        formNoValidate: { type: 'boolean', default: false },
    },
    events: { beforeaction: { type: 'CustomEvent', bubbles: true, composed: true, cancelable: true } },
    handlers: {
        activate: [
            { use: 'emit', with: { name: 'beforeaction', stopOnCancel: true } },
            { use: 'component.form.submit', when: { eq: [{ get: 'props.type' }, 'submit'] }, with: {
                name: '{{props.name}}', value: '{{props.value}}', formNoValidate: '{{props.formNoValidate}}',
            } },
            { use: 'component.form.reset', when: { eq: [{ get: 'props.type' }, 'reset'] } },
        ],
    },
    content: [{ name: 'button', attributes: { type: 'button' }, events: { click: 'activate' }, children: ['Action'] }],
}
let browser: Browser | undefined
try {
    await Promise.all(['components', 'pages', 'router', 'locale'].map(dir => mkdir(join(project, dir))))
    if (exported) {
        const namespace = join(project, 'node_modules/@beforesemicolon')
        await mkdir(namespace, { recursive: true })
        await symlink(resolve('.'), join(namespace, 'cube'), 'junction')
    }
    await Promise.all([
        save('site.config.json', { schemaVersion: '1.0', mode: 'static',
            ...(exported ? { componentLibraries: { cube: '@beforesemicolon/cube/site-builder' } } : {}),
        }),
        save('locale/en.json', {}),
        exported ? Promise.resolve() : save('components/button.json', definition),
        save('pages/home.json', {
            schemaVersion: '1.0', type: 'page', id: 'home',
            metadata: { title: 'Button cancellation probe' }, content: [{ name: 'form', children: [
                { name: 'input', attributes: { name: 'title', value: 'Original', required: true } },
                { name: exported ? 'cube:Button' : 'Button', attributes: { id: 'submit', type: 'submit', name: 'intent', value: 'save' } },
                { name: exported ? 'cube:Button' : 'Button', attributes: { id: 'reset-action', type: 'reset', name: 'intent', value: 'discard' } },
            ] }],
        }),
        save('router/home.route.json', { schemaVersion: '1.0', id: 'home', path: '/', page: 'home' }),
    ])
    const site = await buildProject({ srcDir: project })
    assert.equal(site.diagnostics.filter(({ severity }) => severity === 'error').length, 0)
    browser = await chromium.launch({
        executablePath: process.env.CUBE_CHROME_EXECUTABLE,
        channel: process.env.CUBE_CHROME_CHANNEL,
        headless: true,
    })
    const page = await browser.newPage()
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route(origin + '/**', async route => {
        const file = new URL(route.request().url()).pathname
        if (file === '/native') {
            await route.fulfill({
                contentType: 'text/html',
                body: '<script src="/native-runtime.js"></script><script src="/native-cube.js"></script><form><input name="title" value="Original" required><cb-button id="submit" type="submit" name="intent" value="save" label="Action"></cb-button><cb-button id="reset-action" type="reset" name="intent" value="discard" label="Action"></cb-button></form>',
            })
            return
        }
        const path = file === '/native-runtime.js'
            ? resolve('node_modules/@beforesemicolon/web-component/dist/client.js')
            : file === '/native-cube.js'
              ? resolve('dist/client.js')
              : file === '/'
                ? join(site.publicDir, 'index.html')
                : join(site.publicDir, 'components', basename(file))
        const body = await readFile(path).catch(() => null)
        if (!body) {
            await route.fulfill({ status: 404 })
            return
        }
        await route.fulfill({
            contentType: file.endsWith('.js') ? 'application/javascript' : 'text/html',
            body,
        })
    })

    const run = async (path: string) => {
        await page.goto(origin + path)
        const submit = page.locator('#submit')
        const reset = page.locator('#reset-action')
        const input = page.locator('[name="title"]')
        await submit.locator('button').waitFor()
        await page.locator('form').evaluate((form: HTMLFormElement) => {
            form.dataset.submissions = '[]'
            form.addEventListener('submit', event => {
                event.preventDefault()
                const button = (event as SubmitEvent).submitter as HTMLButtonElement
                const items = [...new FormData(form, button)]
                form.dataset.submissions = JSON.stringify([...JSON.parse(form.dataset.submissions ?? '[]'), items])
            })
        })
        const beforeClick = await page.locator('form').evaluate((form: HTMLFormElement) => [...new FormData(form)])
        if (exported) {
            await submit.evaluate(node => {
                const fieldset = document.createElement('fieldset')
                fieldset.disabled = true
                node.before(fieldset)
                fieldset.append(node)
            })
            assert.equal(await submit.locator('button').isDisabled(), true)
            assert.equal(await submit.evaluate(node => Reflect.get(node, 'disabled')), false)
            await submit.evaluate(node => { (node.parentElement as HTMLFieldSetElement).disabled = false })
            assert.equal(await submit.locator('button').isDisabled(), false)
        }
        await submit.locator('button').click()
        await input.fill('')
        await submit.locator('button').click()
        await submit.evaluate(node => Reflect.set(node, 'formNoValidate', true))
        await submit.locator('button').click()
        await submit.evaluate(node => node.addEventListener('beforeaction', event => event.preventDefault(), { once: true }))
        await submit.locator('button').click()
        const submits = JSON.parse(await page.locator('form').getAttribute('data-submissions') ?? '[]')
        await reset.locator('button').click()
        return { beforeClick, submits, resetValue: await input.inputValue() }
    }
    const native = await run('/native')
    const generated = await run('/')
    assert.deepEqual(errors, [])
    assert.deepEqual(native, {
        beforeClick: [['title', 'Original']],
        submits: [[['title', 'Original'], ['intent', 'save']], [['title', ''], ['intent', 'save']]],
        resetValue: 'Original',
    })
    assert.deepEqual(generated, native, 'A generated action must use native form reset, validation, confirmation and submitter behavior')
    console.log('PASS: generated Button form actions preserve submitter, validity, cancellation and reset.')
} finally {
    await browser?.close()
    await rm(project, { recursive: true, force: true })
}
