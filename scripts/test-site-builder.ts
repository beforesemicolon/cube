import assert from 'node:assert/strict'
import { access, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { extname, join, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildProject as releasedBuildProject } from '@beforesemicolon/site-builder'
import { chromium, type BrowserContext, type Page } from '@playwright/test'
import {
    componentFixture, cubeCases, interactionFixtures, nativeDocument, readBuiltPage, wrapFixture,
    type Appearance, type CubeCase, type FixtureNode,
} from './test-site-builder-fixtures.js'
import { exerciseDisplay, exerciseDividerAndShortcut, exerciseSkeleton, exerciseIcon, exerciseActionBar, exerciseMessage, exerciseAlert, exerciseBoxFamily, exerciseRowCol, exerciseImage, exerciseKeyValuePairs, exerciseEmptyState } from './test-site-builder-display.js'
import { exerciseInteractions, exerciseToolbar, exerciseButton, exerciseLink, exerciseDisclosure, exerciseButtonGroup, exercisePagination, exerciseBreadcrumb, exerciseSidebar, exerciseDeviceFrame, exerciseChoice, exerciseRadio, exerciseNumberInput, exerciseStepper, exerciseProgressSteps, exerciseExpandableSection, exercisePropertyGroup, exerciseField, exerciseCanvasMarker, exerciseCollection, exerciseTokenInput, exerciseRadioGroup, exerciseAvatar, exerciseActivityFeed, exerciseEditableLabel, exerciseColorSwatch, exerciseTooltip, exerciseTooltipProvider, exerciseSegmentedControl, exerciseTabs, exerciseRangeInput, exerciseLegacySlider, exerciseVerificationCode, exerciseThemeProvider, exerciseAnchoredPanel, exerciseMenu, exerciseDropdown, exercisePresence, exerciseSplitButton, exerciseContextMenu, exerciseGrid, exerciseFilePicker, exerciseScrollList, exerciseFileQueue, exerciseSelectField, exerciseMediaPlayer, exercisePlainField, exerciseCommandPalette, exerciseNativeDialog, exerciseUnitInput, exerciseLinkedValues, exerciseMaskedInput, exerciseMarqueeSelection, exerciseGuideOverlay, exerciseViewport, exerciseRulers, exerciseBezier, exerciseTimeline, exerciseResizablePanel, exerciseWorkspace, exerciseCalendar, exerciseDatePicker, exerciseTimePicker, exerciseCodePreview, exerciseCodeEditor, exerciseJsonEditor, exerciseSelectionOverlay, exerciseArtboard, exerciseFlashbar, exerciseModalRenderer, exerciseCssValueInput, exerciseEditableList, exerciseAccordion, exerciseRichTextToolbar, exerciseRichTextEditor, exerciseLayerTree, exerciseColorPicker, exerciseGradientEditor, exerciseCombobox, exerciseTable, exerciseFileBrowser, exerciseChart } from './test-site-builder-interactions.js'
import { cubeTheme, flattenTheme } from '../components/theme/tokens.js'

const repo = resolve(import.meta.dirname, '..')
const candidate = process.env.CUBE_SITE_BUILDER_ROOT
if (process.argv.includes('--release')) {
    assert(!candidate && !process.env.CUBE_SITE_BUILDER_CASES, 'Site Builder release parity requires the locked compiler and all browser cases')
}
const buildProject: typeof releasedBuildProject = candidate
    ? (await import(pathToFileURL(resolve(candidate, 'dist/esm/index.js')).href)).buildProject
    : releasedBuildProject
const require = createRequire(import.meta.url)
// Test against the pinned, handwritten distribution. Comparing a generated
// next build with itself would hide compiler regressions.
const native = join(repo, 'node_modules/@beforesemicolon/cube-native-oracle/dist')
// These changes intentionally differ from the pinned public release. Compare
// their standalone package controls with the Site Builder-compiled controls;
// retain the independent release oracle for every unchanged component.
const currentPackageCases = new Set([
    'select', 'split-button', 'chat-bubble', 'prompt-input', 'support-prompt-group',
])
const originFor = (mode: Appearance | 'minimum'): string => `https://cube-${mode}-parity.test`
const publicFiles: Readonly<Record<string, string>> = {
    '/__fixtures/studio.webm': join(repo, 'design/fixtures/studio.webm'),
    '/__fixtures/captions.vtt': join(repo, 'design/captions.vtt'),
    '/__native/web-component.js': join(repo, 'node_modules/@beforesemicolon/web-component/dist/client.js'),
    '/__native/echarts.js': require.resolve('echarts/dist/echarts.min.js'),
    '/__native/cube.js': join(native, 'client.js'),
    '/__native/current-cube.js': join(repo, 'dist/client.js'),
    '/__native/theme-light.css': join(native, 'themes/light.css'),
    '/__native/theme-dark.css': join(native, 'themes/dark.css'),
}
const mime: Readonly<Record<string, string>> = {
    '.webm': 'video/webm', '.vtt': 'text/vtt',
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
}

async function json(file: string, value: object): Promise<void> {
    await writeFile(file, JSON.stringify(value), 'utf8')
}

async function compile(root: string, cases: Record<string, FixtureNode>, appearance: Appearance): Promise<string> {
    const namespace = join(root, 'node_modules/@beforesemicolon')
    await Promise.all(['pages', 'router', 'locale'].map(dir => mkdir(join(root, dir), { recursive: true })))
    await mkdir(namespace, { recursive: true })
    await symlink(repo, join(namespace, 'cube'), 'junction')
    await json(join(root, 'site.config.json'), {
        schemaVersion: '1.0',
        mode: 'static',
        defaultTheme: `cube:${appearance}`,
        componentLibraries: { cube: '@beforesemicolon/cube/site-builder' },
    })
    await json(join(root, 'locale/en.json'), {})
    if (cases.inheritance) {
        await mkdir(join(root, 'components'), { recursive: true })
        await Promise.all([
            json(join(root, 'components/pinned-button.json'), {
                schemaVersion: '1.0', name: 'PinnedButton', extends: 'cube:Button',
                config: { webComponent: { tag: 'parity-pinned-button' } },
                props: { pressed: { type: 'boolean', default: false } },
            }),
            json(join(root, 'components/ghost-button.json'), {
                schemaVersion: '1.0', name: 'GhostButton', extends: 'cube:Button',
                config: { webComponent: { tag: 'parity-ghost-button' } },
                props: { variant: { type: 'string', default: 'ghost' } },
            }),
        ])
    }
    if (cases['configured-workspace']) {
        await mkdir(join(root, 'components'), { recursive: true })
        await json(join(root, 'components/configured-workspace.json'), {
            schemaVersion: '1.0', name: 'ConfiguredWorkspace', extends: 'cube:Workspace',
            config: { webComponent: { tag: 'parity-configured-workspace', valueTemplates: { item: {
                item: 'item', content: [{ name: 'p', children: ['{{item.body}}'] }],
            } } } },
            props: {
                variant: { type: 'string', default: 'tabbed' },
                startLabel: { type: 'string', default: 'Navigation' },
                startItems: { type: 'array', items: { type: 'object' }, default: [
                    { id: 'pages', name: 'Pages', body: 'First declarative panel' },
                    { id: 'layers', name: 'Layers', body: 'Second declarative panel' },
                ] },
            },
        })
    }
    await Promise.all(Object.entries(cases).map(async ([id, fixture]) => {
        await Promise.all([
            json(join(root, 'pages', `${id}.json`), {
                schemaVersion: '1.0', id, type: 'page', metadata: { title: `Cube: ${id}` }, content: [fixture],
            }),
            json(join(root, 'router', `${id}.route.json`), {
                schemaVersion: '1.0', id, path: `/cases/${id}`, page: id,
            }),
        ])
    }))
    const build = await buildProject({ srcDir: root })
    assert.equal(build.diagnostics.filter(({ severity }) => severity === 'error').length, 0)
    return build.publicDir
}

/** Serve the actual static build bytes over isolated HTTPS origins in Chromium. */
async function serve(context: BrowserContext, outputs: ReadonlyMap<string, string>, nativeCases: Record<string, FixtureNode>): Promise<void> {
    await context.route(/^https:\/\/cube-(?:light|dark|minimum)-parity\.test\//, async route => {
        const url = new URL(route.request().url())
        const pathname = decodeURIComponent(url.pathname)
        const root = outputs.get(url.origin)
        if (!root) return route.fulfill({ status: 404 })
        const native = /^\/native\/cases\/([^/]+)\/?$/.exec(pathname)
        if (native) {
            const fixture = nativeCases[native[1]]
            return fixture
                ? route.fulfill({
                    contentType: mime['.html'],
                    body: nativeDocument(fixture, url.origin === originFor('dark') ? 'dark' : 'light')
                        .replace('/__native/cube.js', currentPackageCases.has(native[1]) ? '/__native/current-cube.js' : '/__native/cube.js'),
                })
                : route.fulfill({ status: 404 })
        }
        const generated = /^\/cases\/([^/]+)\/?$/.exec(pathname)
        if (generated) {
            try {
                return await route.fulfill({
                    contentType: mime['.html'],
                    body: await readBuiltPage(root, `cases/${generated[1]}`),
                })
            } catch (error) {
                return route.fulfill({ status: 404, body: error instanceof Error ? error.message : String(error) })
            }
        }
        const file = publicFiles[pathname] ?? resolve(root, `.${pathname}`)
        if (!publicFiles[pathname] && !file.startsWith(root + sep)) return route.fulfill({ status: 404 })
        try { await access(file) }
        catch { return route.fulfill({ status: pathname === '/favicon.ico' ? 204 : 404 }) }
        if (pathname === '/__fixtures/studio.webm') {
            const bytes = await readFile(file)
            const range = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range ?? '')
            if (range) {
                const first = Number(range[1]), last = range[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1
                if (first > last) return route.fulfill({ status: 416, headers: { 'content-range': `bytes */${bytes.length}` } })
                return route.fulfill({ status: 206, body: bytes.subarray(first,last+1), contentType: 'video/webm', headers: {
                    'accept-ranges': 'bytes', 'content-range': `bytes ${first}-${last}/${bytes.length}`,
                } })
            }
        }
        await route.fulfill({ path: file, contentType: mime[extname(file)] ?? 'application/octet-stream' })
    })
}

function collectErrors(page: Page, errors: string[]): void {
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
        if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico')) errors.push(message.text())
    })
    page.on('response', response => {
        if (response.status() >= 400 && new URL(response.url()).hostname.endsWith('-parity.test')) errors.push(`${response.status()} ${response.url()}`)
    })
}

async function open(page: Page, url: string, mode: Appearance | 'minimum'): Promise<void> {
    const result = await page.goto(`${originFor(mode)}${url}`, { waitUntil: 'load' })
    assert.equal(result?.status(), 200, url)
}

interface ComponentSnapshot {
    accessibility: string
    tag: string
    upgraded: boolean
    parts: Array<{
        tag: string
        role: string | null
        part: string | null
        styles: string[]
    }>
    lightText: string
    surface: string
    hostState: Record<string, string | boolean>
}

async function snapshot(page: Page, entry: CubeCase): Promise<ComponentSnapshot> {
    const target = page.locator(`[data-cube-parity="${entry.slug}"]`)
    await page.waitForFunction(tag => Boolean(customElements.get(tag)), entry.tag, { timeout: 4000 })
    const state = await target.evaluate(async node => {
        await new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))
        // Compare public parts and accessible controls, not private wrappers,
        // generated IDs, or the native classes that authored the baseline.
        const publicParts = [node, ...Array.from(node.shadowRoot?.querySelectorAll('[part],button,input,select,textarea,[role]') ?? [])]
        const Constructor = customElements.get(node.localName)
        return {
            tag: node.localName,
            upgraded: Boolean(Constructor && node instanceof Constructor),
            parts: publicParts.map(el => {
                const css = getComputedStyle(el)
                const part = el.getAttribute('part')
                if (node.localName === 'cb-text-input' && part?.split(' ').includes('input-icon-glyph') &&
                    ['svg', 'cb-icon'].includes(el.localName)) {
                    // The native package draws this mark directly. The JSON
                    // library uses its shared Icon. Compare the graphic itself,
                    // not typography inherited by the two decorative wrappers.
                    const mark = el.localName === 'svg' ? el : el.shadowRoot?.querySelector('svg')
                    const rect = el.getBoundingClientRect()
                    if (!mark) throw new Error('Text input icon has no rendered SVG')
                    return {
                        tag: 'svg', role: el.getAttribute('role'), part,
                        styles: [css.color, String(rect.width), String(rect.height),
                            mark.getAttribute('viewBox') ?? '',
                            ...[...mark.querySelectorAll('path')].map(path => path.getAttribute('d') ?? '')],
                    }
                }
                return {
                    tag: el.localName, role: el.getAttribute('role'), part,
                    styles: [
                        css.display, css.color, css.backgroundColor,
                        css.fontFamily, css.fontSize, css.fontWeight, css.lineHeight,
                        css.borderTopColor, css.borderTopWidth, css.borderTopLeftRadius,
                        css.alignItems, css.justifyContent, css.flexDirection, css.gap,
                        css.paddingBlock, css.paddingInline,
                    ],
                }
            }),
            lightText: (node.textContent ?? '').replace(/\s+/g, ' ').trim(),
            hostState: {
                size: node.getAttribute('data-size') ?? '',
                disabled: node.hasAttribute('disabled'),
                dataDisabled: node.hasAttribute('data-disabled'),
            },
            surface: getComputedStyle(document.documentElement).getPropertyValue('--color-surface').trim(),
        }
    })
    return { ...state, accessibility: await target.ariaSnapshot() }
}

async function compareOne(native: Page, built: Page, entry: CubeCase, mode: Appearance): Promise<void> {
    await Promise.all([
        open(native, `/native/cases/${entry.slug}`, mode),
        open(built, `/cases/${entry.slug}`, mode),
    ])
    if (['code-preview', 'code-editor', 'json-editor'].includes(entry.slug)) {
        await Promise.all([native, built].map(page => page.locator(entry.tag + ' [class^=hljs-]').first().waitFor()))
    }
    const [baseline, actual] = await Promise.all([snapshot(native, entry), snapshot(built, entry)])
    assert.equal(actual.tag, entry.tag, `${entry.tag} actual authored tag`)
    assert.equal(actual.upgraded, true, `${entry.tag} was registered by Site Builder code`)
    assert.equal(actual.surface, flattenTheme(cubeTheme, mode)['--color-surface'], `Cube ${mode} token`)
    const { slug } = entry
    const probes: Readonly<Record<string, (page: Page) => Promise<object>>> = {
        toolbar: exerciseToolbar,
        badge: (page) => exerciseDisplay(page, 'badge'),
        progress: (page) => exerciseDisplay(page, 'progress'),
        divider: (page) => exerciseDividerAndShortcut(page, 'divider'),
        shortcut: (page) => exerciseDividerAndShortcut(page, 'shortcut'),
        skeleton: exerciseSkeleton,
        icon: exerciseIcon,
        image: exerciseImage,
        'key-value-pairs': exerciseKeyValuePairs,
        button: exerciseButton,
        'button-group': exerciseButtonGroup,
        link: exerciseLink,
        pagination: exercisePagination,
        breadcrumb: exerciseBreadcrumb,
        sidebar: exerciseSidebar,
        'device-frame': exerciseDeviceFrame,
        checkbox: (page) => exerciseChoice(page, 'checkbox'),
        switch: (page) => exerciseChoice(page, 'switch'),
        radio: exerciseRadio,
        'number-input': exerciseNumberInput,
        stepper: exerciseStepper,
        'progress-steps': exerciseProgressSteps,
        'expandable-section': exerciseExpandableSection,
        'property-group': exercisePropertyGroup,
        'empty-state': exerciseEmptyState,
        field: exerciseField,
        'remote-cursor': (page) => exerciseCanvasMarker(page, 'remote-cursor'),
        'comment-pin': (page) => exerciseCanvasMarker(page, 'comment-pin'),
        tree: (page) => exerciseCollection(page, 'tree'),
        'comment-thread': (page) => exerciseCollection(page, 'comment-thread'),
        'token-input': exerciseTokenInput,
        'radio-group': exerciseRadioGroup,
        avatar: exerciseAvatar,
        'activity-feed': exerciseActivityFeed,
        'editable-label': exerciseEditableLabel,
        'color-swatch': exerciseColorSwatch,
        tooltip: exerciseTooltip,
        'tooltip-provider': exerciseTooltipProvider,
        'segmented-control': exerciseSegmentedControl,
        tabs: exerciseTabs,
        'range-input': (page) => exerciseRangeInput(page, 'range-input'),
        'range-slider': (page) => exerciseRangeInput(page, 'range-slider'),
        slider: exerciseLegacySlider,
        'verification-code': exerciseVerificationCode,
        'theme-provider': exerciseThemeProvider,
        popover: (page) => exerciseAnchoredPanel(page, 'popover'),
        'hover-card': (page) => exerciseAnchoredPanel(page, 'hover-card'),
        menu: exerciseMenu,
        dropdown: exerciseDropdown,
        'context-menu': exerciseContextMenu,
        'command-palette': exerciseCommandPalette,
        modal: (page) => exerciseNativeDialog(page,'modal'),
        'alert-dialog': (page) => exerciseNativeDialog(page,'alert-dialog'),
        drawer: (page) => exerciseNativeDialog(page,'drawer'),
        'bottom-sheet': (page) => exerciseNativeDialog(page,'bottom-sheet'),
        grid: exerciseGrid,
        list: exerciseScrollList,
        'file-picker': exerciseFilePicker,
        'file-queue': exerciseFileQueue,
        select: exerciseSelectField,
        'unit-input': exerciseUnitInput,
        'linked-values': exerciseLinkedValues,
        'masked-input': exerciseMaskedInput,
        'marquee-selection': exerciseMarqueeSelection,
        'guide-overlay': exerciseGuideOverlay,
        'viewport': exerciseViewport,
        rulers: exerciseRulers,
        "selection-overlay": exerciseSelectionOverlay,
        artboard: exerciseArtboard,
        flashbar: exerciseFlashbar,
        'modal-renderer': exerciseModalRenderer,
        'css-value-input': exerciseCssValueInput,
        'editable-list': exerciseEditableList,
        accordion: exerciseAccordion,
        'rich-text-toolbar': exerciseRichTextToolbar,
        'rich-text-editor': exerciseRichTextEditor,
        'layer-tree': exerciseLayerTree,
        'color-picker': exerciseColorPicker,
        'gradient-editor': exerciseGradientEditor,
        combobox: exerciseCombobox,
        table: exerciseTable,
        'file-browser': exerciseFileBrowser,
        'cartesian-chart': (page) => exerciseChart(page, 'cartesian'),
        'pie-chart': (page) => exerciseChart(page, 'pie'),
        bezier: exerciseBezier,
        timeline: exerciseTimeline,
        "resizable-panel": exerciseResizablePanel,
        workspace: exerciseWorkspace,
        calendar: exerciseCalendar,
        'code-preview': exerciseCodePreview,
        'code-editor': exerciseCodeEditor,
        'json-editor': exerciseJsonEditor,
        "date-picker": exerciseDatePicker,
        "time-picker": exerciseTimePicker,
        'text-input': (page) => exercisePlainField(page, 'text-input'),
        textarea: (page) => exercisePlainField(page, 'textarea'),
        'audio-player': (page) => exerciseMediaPlayer(page, 'audio'),
        'video-player': (page) => exerciseMediaPlayer(page, 'video'),
        'split-button': exerciseSplitButton,
        presence: exercisePresence,
        'action-bar': exerciseActionBar,
        'panel-header': (page) => exerciseDisclosure(page, 'panel-header'),
        'docked-panel': (page) => exerciseDisclosure(page, 'docked-panel'),
        alert: exerciseAlert,
        row: (page) => exerciseRowCol(page, 'row'),
        col: (page) => exerciseRowCol(page, 'col'),
        box: (page) => exerciseBoxFamily(page, 'box'),
        card: (page) => exerciseBoxFamily(page, 'card'),
        page: (page) => exerciseBoxFamily(page, 'page'),
        banner: (page) => exerciseMessage(page, 'banner'),
        status: (page) => exerciseMessage(page, 'status'),
        toast: (page) => exerciseMessage(page, 'toast'),
    }
    const probe = probes[slug]
    const nativeAfter = probe ? await probe(native) : undefined
    const builtAfter = probe ? await probe(built) : undefined
    assert.deepEqual({ initial: actual, live: builtAfter }, { initial: baseline, live: nativeAfter }, `${entry.tag} in ${mode} appearance`)
}

async function assertSharedBase(built: Page): Promise<void> {
    await open(built, '/cases/inheritance', 'light')
    await built.waitForFunction(() => ['cb-button', 'parity-pinned-button', 'parity-ghost-button'].every(tag => customElements.get(tag)))
    const sharesParent = await built.evaluate(() => {
        const base = customElements.get('cb-button')
        if (!base) return false
        return ['parity-pinned-button', 'parity-ghost-button'].every(tag => {
            const variant = customElements.get(tag)
            return variant && Object.getPrototypeOf(variant.prototype) === base.prototype
        })
    })
    assert.equal(sharesParent, true, 'both generated variants directly inherit one generated Button')
    const pinned = built.getByRole('button', { name: 'Pinned variant' })
    await pinned.click()
    assert.equal(await pinned.getAttribute('aria-pressed'), 'true', 'derived button retains toggle behavior')
}

async function assertSharedCubeFoundation(built: Page): Promise<void> {
    await open(built, '/cases/shared-cube-foundation', 'light')
    await built.waitForFunction(() => ['cb-toolbar', 'cb-badge'].every(tag => customElements.get(tag)))
    const shared = await built.evaluate(() => {
        const foundation = customElements.get('cb-cube-component-base')
        const toolbar = customElements.get('cb-toolbar')
        const toolbarBase = customElements.get('cb-cube-toolbar-base')
        const badge = customElements.get('cb-badge')
        const badgeBase = customElements.get('cb-cube-badge-base')
        return Boolean(foundation && toolbar && toolbarBase && badge && badgeBase
            && Object.getPrototypeOf(toolbar.prototype) === toolbarBase.prototype
            && Object.getPrototypeOf(badge.prototype) === badgeBase.prototype
            && Object.getPrototypeOf(toolbarBase.prototype) === foundation.prototype
            && Object.getPrototypeOf(badgeBase.prototype) === foundation.prototype)
    })
    assert.equal(shared, true, 'Toolbar and Badge must share the same generated Cube base')
}

async function main(): Promise<void> {
    const requested = process.env.CUBE_SITE_BUILDER_CASES?.split(',').map(name => name.trim()).filter(Boolean)
    const cases = requested ? cubeCases.filter(entry => requested.includes(entry.slug)) : cubeCases
    if (requested) assert.equal(cases.length, requested.length, 'Select unique component slugs from the Cube catalog')
    assert(cases.length, 'No Cube component cases selected')
    const entryPoints: Record<string, FixtureNode> = Object.fromEntries(cases.map(entry => [entry.slug, wrapFixture([componentFixture(entry)])]))
    const usesCubeFoundation = Boolean(candidate && cases.some(entry => entry.slug === 'toolbar'))
    if (usesCubeFoundation) {
        const pair = cubeCases.filter(entry => entry.slug === 'toolbar' || entry.slug === 'badge')
        assert.equal(pair.length, 2, 'The shared foundation test needs both controls')
        entryPoints['shared-cube-foundation'] = wrapFixture(pair.map(componentFixture))
    }
    const usesWorkspace = cases.some(entry => entry.slug === 'workspace')
    if (usesWorkspace) {
        entryPoints['configured-workspace'] = wrapFixture([{ name: 'ConfiguredWorkspace' }])
    }
    if (!requested) {
        entryPoints.interactions = wrapFixture(interactionFixtures)
        entryPoints.inheritance = wrapFixture([
            { name: 'PinnedButton', attributes: { id: 'pinned-variant', label: 'Pinned variant' } },
            { name: 'GhostButton', attributes: { id: 'ghost-variant', label: 'Ghost variant' } },
        ])
    }
    const root = await mkdtemp(join(tmpdir(), 'cube-sb-parity-'))
    try {
        await access(publicFiles['/__native/cube.js'])
        const [light, dark] = await Promise.all([
            compile(join(root, 'light'), entryPoints, 'light'),
            compile(join(root, 'dark'), entryPoints, 'dark'),
        ])
        const outputs = new Map([[originFor('light'), light], [originFor('dark'), dark]])
        if (!requested) {
            const button = cubeCases.find(entry => entry.slug === 'button')
            assert(button)
            const output = await compile(join(root, 'single'), { button: wrapFixture([componentFixture(button)]) }, 'dark')
            outputs.set(originFor('minimum'), output)
            await access(join(output, 'components/cube-button.js'))
            await assert.rejects(access(join(output, 'components/cube-file-browser.js')), { code: 'ENOENT' })
        }

        const browser = await chromium.launch({
            channel: process.env.CUBE_CHROME_CHANNEL,
            executablePath: process.env.CUBE_CHROME_EXECUTABLE,
            headless: true,
        })
        try {
            const context = await browser.newContext({ viewport: { width: 1024, height: 900 }, reducedMotion: 'reduce' })
            await serve(context, outputs, entryPoints)
            const [native, built] = await Promise.all([context.newPage(), context.newPage()])
            const nativeErrors: string[] = [], builtErrors: string[] = []
            collectErrors(native, nativeErrors)
            collectErrors(built, builtErrors)
            const failures: string[] = []
            if (usesCubeFoundation) {
                await assertSharedCubeFoundation(built)
                const artifacts = await readdir(join(light, 'components'))
                assert.equal(artifacts.filter(file => file === 'cube-base-component.js').length, 1)
                assert.deepEqual(builtErrors, [], 'shared Cube base browser errors')
                console.log('PASS: Toolbar and Badge share one generated Cube BaseComponent module and class.')
            }
            for (const entry of cases) {
                for (const mode of ['light', 'dark'] as const) {
                    nativeErrors.length = 0
                    builtErrors.length = 0
                    try {
                        await compareOne(native, built, entry, mode)
                        assert.deepEqual(nativeErrors, [], 'native browser errors')
                        assert.deepEqual(builtErrors, [], 'built browser errors')
                        console.log(`PASS ${entry.tag}: ${mode}`)
                    } catch (error) {
                        const message = error instanceof Error ? error.message : String(error)
                        failures.push(`${entry.tag} ${mode}: ${message}\nNative errors: ${nativeErrors.join(' | ')}\nBuilt errors: ${builtErrors.join(' | ')}`)
                    }
                }
            }
            if (usesWorkspace) {
                builtErrors.length = 0
                await open(built, '/cases/configured-workspace', 'light')
                await built.waitForFunction(() => Boolean(customElements.get('parity-configured-workspace')))
                const workspace = built.locator('parity-configured-workspace')
                await workspace.getByText('First declarative panel').waitFor()
                await workspace.getByRole('tab', { name: 'Layers', exact: true }).click()
                await workspace.getByText('Second declarative panel').waitFor()
                assert.equal(await workspace.getByText('First declarative panel').count(), 0)
                await workspace.evaluate(node => {
                    const parent = node.parentElement!
                    node.remove()
                    parent.append(node)
                })
                const firstVisible = await workspace.getByText('First declarative panel').isVisible()
                await workspace.getByRole('tab', { name: firstVisible ? 'Layers' : 'Pages', exact: true }).click()
                await workspace.getByText(firstVisible ? 'Second declarative panel' : 'First declarative panel').waitFor()
                assert.deepEqual(builtErrors, [], 'declarative Workspace consumer browser errors, including reconnection')
                console.log('PASS: a generated workspace descendant mounts its project-defined panel templates.')
            }
            if (!requested) {
                nativeErrors.length = 0
                builtErrors.length = 0
                await Promise.all([open(native, '/native/cases/interactions', 'light'), open(built, '/cases/interactions', 'light')])
                const expected = await exerciseInteractions(native)
                const actual = await exerciseInteractions(built)
                assert.deepEqual(actual, expected, 'representative keyboard, pointer, form, and event behavior')
                assert.deepEqual(nativeErrors, [], 'native interaction browser errors')
                assert.deepEqual(builtErrors, [], 'Site Builder interaction browser errors')
                await assertSharedBase(built)
                await open(built, '/cases/button', 'minimum')
                await built.waitForFunction(() => Boolean(customElements.get('cb-button')))
                assert.equal(await built.evaluate(() => Boolean(customElements.get('cb-file-browser'))), false, 'unused component was registered')
                assert.equal(await built.getByRole('button', { name: 'Save changes' }).count(), 1, 'minimal build has a working button')
            }
            assert.equal(failures.length, 0, failures.join('\n\n'))
            console.log(`PASS: ${cases.length} ${requested ? 'selected' : 'catalog'} component registrations and ${cases.length * 2} theme comparisons on Chrome/Chromium ${browser.version()}.`)
            if (!requested) console.log('PASS: representative interactions, shared generated Button, and unused-component omission.')
        } finally {
            await browser.close()
        }
    } finally {
        await rm(root, { recursive: true, force: true })
    }
}

await main()
