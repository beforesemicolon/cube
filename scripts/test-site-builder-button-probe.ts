import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildProject as released, type ComponentDefinitionV1, type EventDefinition } from '@beforesemicolon/site-builder'
import { chromium, type Browser } from '@playwright/test'

const candidate = process.env.CUBE_SITE_BUILDER_ROOT
const buildProject: typeof released = candidate
    ? (await import(pathToFileURL(resolve(candidate, 'dist/esm/index.js')).href)).buildProject
    : released
const project = await mkdtemp(join(tmpdir(), 'cube-button-parity-'))
const origin = 'https://cube-button-parity.test'
const save = (file: string, value: object): Promise<void> =>
    writeFile(join(project, file), JSON.stringify(value), 'utf8')
const event: EventDefinition = { type: 'CustomEvent', bubbles: true, composed: true, cancelable: true }

// This fixture isolates cancelable action semantics. It is not the complete
// Button and is deliberately not part of the exported component catalog.
const definition: ComponentDefinitionV1 = {
    schemaVersion: '1.0',
    name: 'Button',
    runtime: 'web-component',
    config: { webComponent: { tag: 'cb-button' } },
    props: { pressed: { type: 'boolean', default: false } },
    events: { beforechange: event, change: { ...event, cancelable: false } },
    handlers: {
        toggle: [
            { use: 'emit', with: { name: 'beforechange', stopOnCancel: true } },
            { use: 'component.props.toggle', path: 'pressed' },
            { use: 'emit', with: { name: 'change', detail: { value: '{{props.pressed}}' } } },
        ],
    },
    content: [{
        name: 'button',
        attributes: { type: 'button', 'aria-pressed': '{{props.pressed}}' },
        events: { click: 'toggle' },
        children: ['Pin'],
    }],
}

let browser: Browser | undefined
try {
    await Promise.all(['components', 'pages', 'router', 'locale'].map(dir => mkdir(join(project, dir))))
    await Promise.all([
        save('site.config.json', { schemaVersion: '1.0', mode: 'static' }),
        save('locale/en.json', {}),
        save('components/button.json', definition),
        save('pages/home.json', {
            schemaVersion: '1.0', type: 'page', id: 'home',
            metadata: { title: 'Button cancellation probe' }, content: [{ name: 'Button' }],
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
                body: '<script src="/native-runtime.js"></script><script src="/native-cube.js"></script><cb-button label="Pin" pressed="false"></cb-button>',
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

    const run = async (path: string, cancel: boolean) => {
        await page.goto(origin + path)
        const host = page.locator('cb-button')
        await host.locator('button').waitFor()
        await host.evaluate((element: HTMLElement, cancelEvent) => {
            element.dataset.before = '0'
            element.dataset.change = '0'
            element.addEventListener('beforechange', event => {
                if (cancelEvent) event.preventDefault()
                element.dataset.before = '1'
            })
            element.addEventListener('change', () => { element.dataset.change = '1' })
        }, cancel)
        await host.locator('button').click()
        return host.evaluate((element: HTMLElement) => ({
            before: element.dataset.before,
            change: element.dataset.change,
            pressed: element.shadowRoot?.querySelector('button')?.getAttribute('aria-pressed'),
            publicPressed: Reflect.get(element, 'pressed'),
        }))
    }

    const native = { permitted: await run('/native', false), cancelled: await run('/native', true) }
    const generated = { permitted: await run('/', false), cancelled: await run('/', true) }
    assert.deepEqual(errors, [])
    assert.deepEqual(native, {
        permitted: { before: '1', change: '1', pressed: 'true', publicPressed: true },
        cancelled: { before: '1', change: '0', pressed: 'false', publicPressed: false },
    })
    assert.deepEqual(generated, native, 'A cancelled beforechange must stop the toggle and suppress change')
    console.log('PASS: generated toggle preserves permitted and cancelled Cube Button behavior.')
} finally {
    await browser?.close()
    await rm(project, { recursive: true, force: true })
}
