import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { posix, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import type { ThemeDefinitionV1 } from '@beforesemicolon/site-builder'
import { validateComponents as releasedValidator } from '@beforesemicolon/site-builder/validate-components'
import { cubeTheme } from '../components/theme/tokens.js'
import { compatibilityEntries, componentDocsEntries } from './component-entries.js'
import { readComponentDefinitions } from './read-component-definitions.js'

const candidate = process.env.CUBE_SITE_BUILDER_ROOT
const allowIncomplete = process.argv.includes('--allow-incomplete')
if (process.argv.includes('--release')) {
    assert(!candidate && !allowIncomplete, 'Site Builder release builds require the locked compiler and the complete catalog')
}
const validateComponents: typeof releasedValidator = candidate
    ? (await import(pathToFileURL(resolve(candidate, 'dist/esm/component-validator.js')).href)).validateComponents
    : releasedValidator
const destination = 'dist/site-builder'
const catalog = new Set([...componentDocsEntries, ...compatibilityEntries].map(({ name }) => `cb-${name}`))
const sources = await readComponentDefinitions()
assert(sources.length, 'No Cube Site Builder definitions found')
const definitions = sources.map(({ definition }) => definition)
const { valid, diagnostics } = validateComponents(definitions)
assert(valid, diagnostics.map(({ path, message }) => `${path.join('.')}: ${message}`).join('\n'))

const baseTags = new Set([
    'cb-cube-chat-bubble-base',
    'cb-cube-prompt-input-base',
    'cb-cube-support-prompt-group-base',
    'cb-cube-component-base', 'cb-cube-toolbar-base',
    'cb-cube-badge-base', 'cb-cube-progress-base', 'cb-cube-progress-indicator-base', 'cb-cube-spinner-base', 'cb-cube-heading-base',
    'cb-cube-divider-base', 'cb-cube-shortcut-base', 'cb-cube-skeleton-base', 'cb-cube-icon-base', 'cb-cube-form-control-base', 'cb-cube-button-base', 'cb-cube-link-base', 'cb-cube-action-bar-base',
    'cb-cube-message-base', 'cb-cube-status-base', 'cb-cube-banner-base', 'cb-cube-toast-base', 'cb-cube-alert-base',
    'cb-cube-box-base', 'cb-cube-flashbar-base', 'cb-cube-grid-base', 'cb-cube-card-base', 'cb-cube-page-base', 'cb-cube-row-base', 'cb-cube-col-base', 'cb-cube-panel-header-base', 'cb-cube-docked-panel-base', 'cb-cube-image-base', 'cb-cube-media-base', 'cb-cube-audio-player-base', 'cb-cube-video-player-base',
    'cb-cube-key-value-pairs-base', 'cb-cube-button-group-base', 'cb-cube-pagination-base', 'cb-cube-breadcrumb-base', 'cb-cube-sidebar-base', 'cb-cube-device-frame-base',
    'cb-cube-field-control-base', 'cb-cube-plain-text-field-base', 'cb-cube-text-input-base', 'cb-cube-textarea-base', 'cb-cube-select-base', 'cb-cube-combobox-base', 'cb-cube-file-picker-base', 'cb-cube-file-queue-base', 'cb-cube-choice-control-base', 'cb-cube-checkbox-base', 'cb-cube-switch-base', 'cb-cube-radio-base',
    'cb-cube-numeric-input-base', 'cb-cube-number-input-base', 'cb-cube-unit-input-base', 'cb-cube-css-value-input-base', 'cb-cube-editable-list-base', 'cb-cube-linked-values-base', 'cb-cube-masked-input-base', 'cb-cube-marquee-selection-base', 'cb-cube-guide-overlay-base', 'cb-cube-editor-surface-base', 'cb-cube-artboard-base', 'cb-cube-selection-overlay-base', 'cb-cube-viewport-base', 'cb-cube-rulers-base', 'cb-cube-bezier-base', 'cb-cube-timeline-base', 'cb-cube-resizable-panel-base', 'cb-cube-workspace-base', 'cb-cube-code-preview-base', 'cb-cube-source-editor-base', 'cb-cube-rich-text-toolbar-base', 'cb-cube-rich-text-editor-base', 'cb-cube-code-editor-base', 'cb-cube-json-editor-base', 'cb-cube-calendar-base', 'cb-cube-temporal-picker-base', 'cb-cube-date-picker-base', 'cb-cube-time-picker-base', 'cb-cube-stepper-base', 'cb-cube-progress-steps-base',
    'cb-cube-expandable-section-base', 'cb-cube-accordion-base', 'cb-cube-property-group-base', 'cb-cube-empty-state-base', 'cb-cube-field-base', 'cb-cube-studio-canvas-base', 'cb-cube-remote-cursor-base', 'cb-cube-comment-pin-base', 'cb-cube-collection-base', 'cb-cube-scroll-list-base', 'cb-cube-tree-base', 'cb-cube-table-base', 'cb-cube-file-browser-base', 'cb-cube-chart-base', 'cb-cube-cartesian-chart-base', 'cb-cube-pie-chart-base', 'cb-cube-layer-tree-base', 'cb-cube-comment-thread-base', 'cb-cube-studio-view-base', 'cb-cube-token-input-base', 'cb-cube-radio-group-base', 'cb-cube-avatar-base', 'cb-cube-activity-feed-base', 'cb-cube-editable-label-base', 'cb-cube-color-swatch-base', 'cb-cube-color-picker-base', 'cb-cube-gradient-editor-base', 'cb-cube-tooltip-base', 'cb-cube-tooltip-provider-base', 'cb-cube-choice-group-base', 'cb-cube-segmented-control-base', 'cb-cube-tabs-base', 'cb-cube-range-input-base', 'cb-cube-slider-base', 'cb-cube-verification-code-base', 'cb-cube-theme-provider-base', 'cb-cube-popover-base', 'cb-cube-hover-card-base', 'cb-cube-menu-base', 'cb-cube-menu-view', 'cb-cube-dropdown-base', 'cb-cube-context-menu-base', 'cb-cube-command-palette-base', 'cb-cube-modal-base', 'cb-cube-standard-dialog-view', 'cb-cube-alert-dialog-base', 'cb-cube-panel-dialog-view', 'cb-cube-drawer-base', 'cb-cube-bottom-sheet-base', 'cb-cube-split-button-base', 'cb-cube-presence-base', 'cb-cube-presence-choice-view',
])
const tags = new Set<string>()
const components: string[] = []
for (const { file, definition } of sources) {
    const config = definition.config?.webComponent
    assert(config && typeof config === 'object' && !Array.isArray(config), `Missing Web Component config: ${definition.name}`)
    const tag = config.tag
    assert(typeof tag === 'string' && (catalog.has(tag) || baseTags.has(tag)), `Unknown Cube tag in Site Builder definition: ${definition.name}`)
    if (catalog.has(tag)) {
        assert.equal(posix.basename(file), posix.basename(posix.dirname(file)) + '.json',
            `${tag} must use its folder name as its JSON filename`)
    }
    assert(!(definition.styles ?? []).some(style => typeof style.content === 'string'),
        `${file} must define its styles as JSON rules, not CSS text`)
    assert(!tags.has(tag), `Duplicate Site Builder definition: ${tag}`)
    tags.add(tag)
    assert(definition.content !== undefined || definition.extends !== undefined, `${tag} must implement the component in JSON`)
    assert(definition.runtime === 'web-component' || definition.extends, `${tag} must generate a Web Component`)
    assert(!('implementation' in config), `${tag} must not import an existing Cube implementation`)
    components.push(`${destination}/components/${tag}.json`)
}
const missing = [...catalog].filter(tag => !tags.has(tag)).sort()
assert(allowIncomplete || !missing.length, `Missing ${missing.length} declarative Cube definitions:\n${missing.join('\n')}`)

function fixedThemeTokens(node: unknown, mode: 'light' | 'dark'): unknown {
    if (!node || typeof node !== 'object' || Array.isArray(node)) return node
    const object = node as Record<string, unknown>
    const keys = Object.keys(object)
    if (keys.includes('default') && (keys.includes('light') || keys.includes('dark')) &&
        keys.every(key => ['default', 'light', 'dark'].includes(key))) return object[mode] ?? object.default
    return Object.fromEntries(Object.entries(object).map(([key, value]) => [key, fixedThemeTokens(value, mode)]))
}
const themes: string[] = []
await mkdir(resolve(destination, 'components'), { recursive: true })
await mkdir(resolve(destination, 'themes'), { recursive: true })
for (const [index, definition] of definitions.entries()) {
    await writeFile(components[index]!, JSON.stringify(definition, null, 4) + '\n')
}
for (const mode of ['light', 'dark', 'system'] as const) {
    const base = cubeTheme
    const tokens = (mode === 'system' ? base.tokens : fixedThemeTokens(base.tokens, mode)) as ThemeDefinitionV1['tokens']
    // A named fixed theme is selected by site.config, so its variables must
    // apply at the root without requiring an unrelated data-theme attribute.
    const theme: ThemeDefinitionV1 = { schemaVersion: base.schemaVersion, name: mode, tokens }
    const file = `${destination}/themes/${mode}.json`
    await writeFile(file, JSON.stringify(theme, null, 4) + '\n')
    themes.push(file)
}
const assets: string[] = []
if (tags.has('cb-code-preview') || tags.has('cb-code-editor')) {
    const path = `${destination}/assets/highlight.js`
    await build({
        entryPoints: ['scripts/site-builder-assets/highlight.ts'], outfile: path,
        bundle: true, platform: 'browser', target: 'es2022', format: 'esm', minify: true,
    })
    assets.push(path)
}
if (tags.has('cb-cartesian-chart') || tags.has('cb-pie-chart')) {
    const path = `${destination}/assets/chart.js`
    await build({
        entryPoints: ['scripts/site-builder-assets/chart.ts'], outfile: path,
        bundle: true, platform: 'browser', target: 'es2022', format: 'esm', minify: true,
    })
    assets.push(path)
}
for (const [name, entry] of [
    ['rich-text', 'editable-text'],
    ['css-values', 'css-values'],
] as const) {
    const asset = `${destination}/assets/${name}-runtime.js`
    const built = await build({
        entryPoints: [`scripts/site-builder-assets/${entry}/index.ts`],
        bundle: true, format: 'esm', platform: 'browser', target: 'es2020', minify: true,
        write: false,
        plugins: [{
            name: 'shared-component-runtime',
            setup(plugin) {
                plugin.onResolve({ filter: /^@beforesemicolon\/web-component$/ }, () => ({
                    path: '../../../../../../components/web-component-runtime.js',
                    external: true,
                }))
            },
        }],
    })
    await writeFile(asset, built.outputFiles[0]!.text)
    assets.push(asset)
}
await writeFile(resolve(destination, 'manifest.json'), JSON.stringify({ schemaVersion: '1.0', components, themes, assets }, null, 4) + '\n')
console.log(`Validated ${catalog.size - missing.length}/${catalog.size} declarative Cube components and ${[...tags].filter(tag => baseTags.has(tag)).length} shared bases.${missing.length ? ' Incomplete catalog; release is blocked.' : ''}`)
