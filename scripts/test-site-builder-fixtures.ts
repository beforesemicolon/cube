import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { TemplateNodeV1 } from '@beforesemicolon/site-builder'
import { compatibilityEntries, componentDocsEntries } from './component-entries.js'

export interface CubeCase {
    slug: string
    tag: string
    className: string
}

export const cubeCases: readonly CubeCase[] = [
    ...componentDocsEntries,
    ...compatibilityEntries,
].map(entry => ({
    slug: entry.name,
    tag: `cb-${entry.name}`,
    className: 'className' in entry
        ? entry.className
        : entry.name.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join(''),
}))

export interface FixtureNode extends Omit<TemplateNodeV1, 'children' | 'attributes'> {
    name: string
    attributes?: Record<string, string>
    children?: Array<FixtureNode | string>
}

const chartAttributes = {
    heading: 'Sales', 'empty-text': 'No data available.', 'loading-text': 'Loading chart',
    'error-text': 'Unable to load chart.', 'no-match-text': 'No visible data',
    'legend-label': 'Legend', 'table-label': 'View data table', 'series-label': 'Series',
    'category-label': 'Category', 'value-label': 'Value', 'navigate-label': 'Explore chart',
    'instructions-text': 'Use arrow keys to explore data points.', 'pinned-text': 'Pinned', 'unpin-label': 'Unpin',
} as const

const sampleAttributes: Readonly<Record<string, Record<string, string>>> = {
    button: { label: 'Save changes', variant: 'primary' },
    'chat-bubble': { direction: 'outgoing' },
    'chat-input': {
        'accessible-label': 'Message composer',
        actions: '[{"id":"attach","label":"Attach","icon":"paperclip"}]',
        attachments: '[{"id":"brief","name":"Brief.pdf","type":"PDF"}]',
        mentions: '[{"id":"ana","name":"Ana Silva","group":"People"}]',
    },
    'chat-suggestions': { label: 'Suggested prompts' },
    link: { href: '#example', label: 'Read more' },
    heading: { label: 'Settings', description: 'Manage this workspace' },
    flashbar: { 'accessible-label': 'Notifications' },
    toolbar: { 'accessible-label': 'Editor toolbar' },
    bezier: { 'curve-label': 'Curve control points', 'play-label': 'Play preview', 'pause-label': 'Pause preview', 'reset-label': 'Reset curve', 'x1-label': 'Point 1 X', 'y1-label': 'Point 1 Y', 'x2-label': 'Point 2 X', 'y2-label': 'Point 2 Y', 'preview-label': 'Motion preview' },
    timeline: { 'play-label': 'Play timeline', 'pause-label': 'Pause timeline', 'rewind-label': 'Return to start', 'add-keyframe-label': 'Add keyframe', 'playhead-label': 'Animation playhead', 'keyframe-label': '{track} keyframe at {time}', 'time-label': '{current} / {duration}' },
    artboard: { name: 'Home page', width: '420', height: '240', 'name-label': 'Artboard name', 'save-label': 'Save name', 'cancel-label': 'Cancel rename', 'dimensions-label': '{width} × {height}', 'resize-label': 'Resize {handle}' },
    'selection-overlay': { 'move-label': 'Move selection', 'resize-label': 'Resize {handle}', 'rotate-label': 'Rotate selection', 'size-label': '{width} × {height}', 'actions-label': 'Selection actions' },
    calendar: { value: '2026-10-21', name: 'appointment', 'previous-label': 'Previous month', 'next-label': 'Next month', 'accessible-label': 'Appointment calendar' },
    'code-preview': { code: 'const release = true', 'code-language': 'javascript', 'copy-label': 'Copy code', 'copied-label': 'Code copied', 'accessible-label': 'Source code sample' },
    'rich-text-editor': { value: 'Hello world', variant: 'box', 'accessible-label': 'Content', 'toolbar-label': 'Formatting', 'bold-label': 'Bold', 'italic-label': 'Italic', 'underline-label': 'Underline', 'strikethrough-label': 'Strikethrough', 'superscript-label': 'Superscript', 'subscript-label': 'Subscript' },
    'rich-text-toolbar': { 'accessible-label': 'Formatting', 'bold-label': 'Bold', 'italic-label': 'Italic', 'underline-label': 'Underline', 'strikethrough-label': 'Strikethrough', 'superscript-label': 'Superscript', 'subscript-label': 'Subscript' },
    'file-browser': { 'accessible-label': 'Project files', 'search-label': 'Search files', 'upload-enabled': 'true', 'upload-label': 'Upload files', 'root-label': 'Files', 'empty-label': 'No files', 'grid-view-label': 'Grid', 'table-view-label': 'Table', 'select-entry-label': 'Select {entry}', 'deselect-entry-label': 'Deselect {entry}', 'name-label': 'Name', 'type-label': 'Type', 'size-label': 'Size', 'modified-label': 'Updated' },
    'cartesian-chart': chartAttributes,
    'pie-chart': chartAttributes,
    table: { label: 'Project items', 'empty-label': 'Nothing to show', 'resize-column-label': 'Resize {column}', 'sort-ascending-label': 'Sort {column} ascending', 'sort-descending-label': 'Sort {column} descending', 'select-row-label': 'Select {row}', 'deselect-row-label': 'Deselect {row}', 'select-all-label': 'Select all' },
    combobox: { 'accessible-label': 'Choose channels', 'toggle-label': 'Show options', 'remove-label': 'Remove {label}', 'empty-label': 'No matches', multi: 'true', 'allow-custom': 'true' },
    'gradient-editor': { 'accessible-label': 'Edit background gradient', 'type-label': 'Type', 'linear-label': 'Linear', 'radial-label': 'Radial', 'angle-label': 'Angle', 'shape-label': 'Shape', 'extent-label': 'Size', 'position-label': 'Origin', 'stops-label': 'Color stops', 'stop-label': 'Color stop {index} at {position}', 'add-stop-label': 'Add stop', 'remove-stop-label': 'Remove stop', 'hex-label': 'HEX', 'plane-label': 'Color plane', 'close-label': 'Close color' },
    'color-picker': { 'accessible-label': 'Select a color', value: '#00000000', 'hue-label': 'Hue', 'red-label': 'Red', 'alpha-label': 'Alpha', 'plane-label': 'Color plane', 'close-label': 'Close color picker', 'swatches-label': 'Saved colors', 'add-swatch-label': 'Save color', 'update-swatch-label': 'Update color', 'transparent-label': 'Transparent' },
    'layer-tree': { 'accessible-label': 'Document layers', 'expand-label': 'Expand {item}', 'collapse-label': 'Collapse {item}', 'hide-label': 'Hide {item}', 'show-label': 'Show {item}', 'lock-label': 'Lock {item}', 'unlock-label': 'Unlock {item}', 'rename-label': 'Rename {item}', 'save-label': 'Save', 'cancel-label': 'Cancel' },
    accordion: { 'accessible-label': 'Settings sections', 'empty-label': 'No sections' },
    'editable-list': {
        'accessible-label': 'Redirect paths', 'input-label': 'New path',
        'add-label': 'Add path', 'edit-label': 'Edit {item}',
        'move-up-label': 'Move {item} up', 'move-down-label': 'Move {item} down',
        'save-label': 'Save', 'cancel-label': 'Cancel', 'remove-label': 'Remove {item}',
    },
    'css-value-input': {
        value: 'min(100%, 720px)',
        'accessible-label': 'Width',
        'unit-label': 'Width unit',
        'argument-label': 'Width value {index}',
        'css-property': 'width',
    },
    'code-editor': { value: 'const result = true', language: 'javascript', name: 'code', 'accessible-label': 'Source editor', 'position-label': 'Line {line}, column {column}' },
    'json-editor': { value: '{"release":true}', name: 'json', 'accessible-label': 'JSON configuration', 'format-label': 'Format JSON', 'invalid-label': 'Invalid JSON: {error}', 'valid-label': 'Valid JSON', 'position-label': 'Line {line}, column {column}' },
    'date-picker': { value: '2026-10-18', name: 'date', 'previous-label': 'Previous month', 'next-label': 'Next month', 'accessible-label': 'Publish date' },
    'time-picker': { value: '09:30', name: 'time', min: '09:00', max: '10:30', 'accessible-label': 'Publish time' },
    'resizable-panel': { 'accessible-label': 'Inspector', 'resize-label': 'Resize inspector' },
    shortcut: { keys: 'Ctrl+K', 'accessible-label': 'Control K' },
    icon: { name: 'check', 'accessible-label': 'Check' },
    'text-input': { value: 'Example text', 'accessible-label': 'Name' },
    'number-input': { value: '12', 'accessible-label': 'Amount' },
    'verification-code': { value: '0123', 'accessible-label': 'Security code' },
    card: { heading: 'Project overview' },
    badge: { value: 'Published' },
    image: {
        src: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22/%3E',
        alt: 'Example image',
    },
    progress: { progress: '45' },
    'color-swatch': { value: '#5689e0' },
    tooltip: { content: 'More information', delay: '0' },
    'tooltip-provider': { delay: '0' },
}

function libraryName(entry: CubeCase): string {
    return entry.slug === 'modal-renderer' ? 'CubeModalRenderer' : entry.className
}

function cubeNode(slug: string, attributes: Record<string, string> = {}, children?: FixtureNode['children']): FixtureNode {
    const entry = cubeCases.find(candidate => candidate.slug === slug)
    if (!entry) throw new Error(`Fixture references unknown Cube component "${slug}".`)
    return { name: `cube:${libraryName(entry)}`, attributes, children }
}

export function componentFixture(entry: CubeCase): FixtureNode {
    const children = ['popover','hover-card'].includes(entry.slug)
        ? [{ name: 'button', attributes: { slot: 'trigger' }, children: ['Inspect details'] }, { name: 'input', attributes: { 'aria-label': 'Details' } }]
        : entry.slug === 'modal-renderer'
        ? [cubeNode('modal', { heading: 'Mounted dialog', 'cancel-label': 'Close dialog' }, [
            { name: 'p', children: ['Rendered in the application mount'] },
        ])]
        : entry.slug === 'tooltip'
        ? [{ name: 'button', attributes: { 'aria-describedby': 'existing-help' }, children: ['Open settings'] }]
        : entry.slug === 'tooltip-provider'
        ? [{ name: 'button', attributes: { title: 'Save changes (Ctrl+S)', 'aria-label': 'Save changes', 'data-shortcut': 'Ctrl+S', 'aria-description': 'Saves the document.' }, children: ['Save'] }]
        : entry.slug === 'toolbar'
        ? [{ name: 'button', children: ['Move layer'] }]
        : entry.slug === 'field'
            ? [cubeNode('number-input', { 'data-parity-field-number': '' })]
        : entry.slug === 'chat-bubble'
            ? [{ name: 'span', children: ['See you on Friday.'] },
                { name: 'time', attributes: { slot: 'meta', datetime: '2026-12-16T14:10:00Z' }, children: ['2:10 PM'] },
                cubeNode('button', { slot: 'actions', label: 'Copy', variant: 'ghost' })]
        : entry.slug === 'chat-input'
            ? [cubeNode('textarea', { 'accessible-label': 'Message', name: 'message', rows: '2' }),
                cubeNode('button', { slot: 'actions', label: 'Attach', variant: 'ghost' }),
                cubeNode('button', { slot: 'submit', label: 'Send', variant: 'primary' })]
        : entry.slug === 'chat-suggestions'
            ? [cubeNode('button', { label: 'Draft a reply' }), cubeNode('button', { label: 'List the next steps' })]
        : entry.slug === 'action-bar'
            ? [cubeNode('button', { slot: 'actions', label: 'Save' })]
            : new Set(['card', 'box', 'row', 'col', 'page', 'link', 'theme-provider']).has(entry.slug)
            ? [{ name: 'p', children: ['Visible example content'] }]
            : undefined
    return cubeNode(entry.slug, { 'data-cube-parity': entry.slug, ...sampleAttributes[entry.slug] }, children)
}

export const interactionFixtures: FixtureNode[] = [
    cubeNode('button', { id: 'toggle', label: 'Pin preview', pressed: 'false', variant: 'primary' }),
    cubeNode('tabs', { id: 'tabs', 'accessible-label': 'Inspector sections' }),
    cubeNode('segmented-control', { id: 'segments', 'accessible-label': 'Editor view' }),
    {
        name: 'form',
        attributes: { id: 'profile' },
        children: [
            cubeNode('verification-code', { id: 'otp', name: 'otp_code', required: 'true', 'accessible-label': 'Verification code' }),
            cubeNode('number-input', { id: 'amount', name: 'quantity', value: '12', min: '10', max: '20', step: '2', 'accessible-label': 'Quantity' }),
        ],
    },
    cubeNode('modal', {
        id: 'modal',
        heading: 'Create a page',
        description: 'Add a page to this project.',
        'cancel-label': 'Cancel',
    }, [
        { name: 'span', children: ['Page settings'] },
        { name: 'div', attributes: { slot: 'footer' }, children: [
            cubeNode('button', { label: 'Create page', variant: 'primary' }),
        ] },
    ]),
    cubeNode('dropdown', { id: 'dropdown', label: 'Actions' }),
    cubeNode('file-queue', { id: 'file-queue' }),
    cubeNode('table', { id: 'table' }),
    cubeNode('resizable-panel', { id: 'resize', 'accessible-label': 'Inspector' }, [
        { name: 'p', children: ['Inspector content'] },
    ]),
    cubeNode('pagination', { id: 'pagination' }),
]

export const wrapFixture = (children: FixtureNode[]): FixtureNode =>
    ({ name: 'main', attributes: { id: 'parity-fixture' }, children })

const htmlEscaped = (value: string): string => value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character] ?? character))

function nativeMarkup(node: FixtureNode | string): string {
    if (typeof node === 'string') return htmlEscaped(node)
    const native = cubeCases.find(entry => `cube:${libraryName(entry)}` === node.name)
    const tag = native?.tag ?? node.name
    const attrs = Object.entries(node.attributes ?? {}).map(([key, val]) => ` ${key}="${htmlEscaped(val)}"`).join('')
    return `<${tag}${attrs}>${(node.children ?? []).map(nativeMarkup).join('')}</${tag}>`
}

export function nativeDocument(tree: FixtureNode, appearance: Appearance): string {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Native Cube</title><link rel="stylesheet" href="/__native/theme-${appearance}.css">
<script defer src="/__native/web-component.js"></script><script defer src="/__native/echarts.js"></script><script defer src="/__native/cube.js"></script></head><body>${nativeMarkup(tree)}</body></html>`
}

export type Appearance = 'light' | 'dark'

export async function readBuiltPage(output: string, route: string): Promise<Buffer> {
    for (const file of [join(output, route, 'index.html'), join(output, `${route}.html`)]) {
        try { return await readFile(file) }
        catch (error) { if (!(error instanceof Error) || !('code' in error) || error.code !== 'ENOENT') throw error }
    }
    throw new Error(`Site Builder produced no HTML for "${route}".`)
}
