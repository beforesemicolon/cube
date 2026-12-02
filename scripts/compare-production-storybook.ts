import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { promisify } from 'node:util'
import { chromium, type Page } from '@playwright/test'

const exec = promisify(execFile)
const production = new URL('https://cube.beforesemicolon.com/playground/')
const local = new URL('https://cube-local-playground.test/')
const localBuild = resolve(process.env.CUBE_STORYBOOK_BUILD ?? 'storybook-static')
const evidence = resolve(process.env.CUBE_STORYBOOK_EVIDENCE ?? 'release-artifacts/storybook-parity')
const cache = resolve(evidence, 'production-assets')
const contentTypes: Record<string, string> = {
    '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.mjs': 'application/javascript',
    '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
    '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webm': 'video/webm', '.vtt': 'text/vtt',
}
type View = 'story' | 'docs'
interface StoryEntry { id: string; type: View }
interface Sample { story: string; view: View; appearance: string; width: number; height: number; pixelsChanged?: number; captures?: number; error?: string }
const productionCache = new Map<string, Promise<Buffer>>()

async function fetchProduction(url: URL): Promise<Buffer> {
    // Capture the real deployed bundle. Replay identical bytes in the browser
    // so the same Chromium process renders both sides and network can't vary it.
    assert.equal(url.origin, production.origin)
    assert(url.pathname.startsWith(production.pathname))
    const cacheKey = createHash('sha256').update(url.href).digest('hex')
    const file = resolve(cache, cacheKey)
    let result = productionCache.get(cacheKey)
    if (!result) {
        result = (async () => {
            try { return await readFile(file) } catch { /* start with a cold cache */ }
            const { stdout } = await exec('curl', ['--fail', '--silent', '--show-error', '--max-time', '35', '--retry', '1', url.href], {
                encoding: 'buffer', maxBuffer: 32 * 1024 * 1024,
            })
            await writeFile(file, stdout)
            return stdout
        })()
        productionCache.set(cacheKey, result)
    }
    return result
}

function indexEntries(source: Buffer): StoryEntry[] {
    const { entries } = JSON.parse(source.toString('utf8')) as { entries: Record<string, StoryEntry> }
    return Object.values(entries).filter(entry => entry.type === 'story' || entry.type === 'docs')
        .map(({ id, type }) => ({ id, type })).sort((a, b) => a.id.localeCompare(b.id))
}

async function imagePixelsChanged(page: Page, left: Buffer, right: Buffer): Promise<number> {
    if (left.equals(right)) return 0
    return page.evaluate(async ([lhs, rhs]) => {
        const [leftImage, rightImage] = await Promise.all([lhs, rhs].map(async uri => {
            const bitmap = new Image()
            bitmap.src = 'data:image/png;base64,' + uri
            await bitmap.decode()
            const canvas = document.createElement('canvas')
            canvas.width = bitmap.width; canvas.height = bitmap.height
            const ctx = canvas.getContext('2d')
            if (!ctx) throw new Error('Unable to compare Storybook screenshots')
            ctx.drawImage(bitmap, 0, 0)
            return { width: canvas.width, height: canvas.height, data: ctx.getImageData(0, 0, canvas.width, canvas.height).data }
        }))
        if (leftImage.width !== rightImage.width || leftImage.height !== rightImage.height)
            return Math.max(leftImage.width * leftImage.height, rightImage.width * rightImage.height)
        let pixelsChanged = 0
        for (let i = 0; i < leftImage.data.length; i += 4)
            if ([0, 1, 2, 3].some(offset => leftImage.data[i + offset] !== rightImage.data[i + offset])) pixelsChanged++
        return pixelsChanged
    }, [left.toString('base64'), right.toString('base64')] as const)
}

async function capture(page: Page, base: URL, id: string, appearance: string, view: View): Promise<Buffer> {
    const url = new URL('iframe.html', base)
    url.search = new URLSearchParams({ id, viewMode: view, globals: `appearance:${appearance}` }).toString()
    const response = await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 90_000 })
    assert(response?.ok(), `Storybook did not return ${id} at ${base.origin}`)
    if (view === 'docs') {
        await page.locator('#storybook-docs').getByRole('heading', { level: 1 }).first().waitFor({ state: 'visible', timeout: 45_000 })
        assert.equal(await page.locator('.sb-errordisplay:visible').count(), 0, 'Storybook displayed an error')
    } else {
        await page.locator(`cube-story-events[data-story-id="${id}"]`).waitFor({ state: 'attached', timeout: 45_000 })
        await page.waitForFunction(() => Boolean(document.querySelector('cube-story-events')?.firstElementChild))
    }
    await page.evaluate(async () => { await document.fonts.ready })
    const plotExpected = view === 'story' && ((id.startsWith('charts--') && !['loading','empty','no-match','error','all-zero','invalid'].some(suffix => id === 'charts--' + suffix)) || id === 'examples--all-eight-chart-types')
    if (plotExpected) {
        await page.waitForFunction(() => {
            const charts = [...document.querySelectorAll('cb-cartesian-chart, cb-pie-chart')]
            return charts.length > 0 && charts.every(chart => {
                const plot = chart.shadowRoot?.querySelector('[part~="plot"]')
                const svg = plot?.querySelector('svg')
                return !!svg && !!plot && plot.getBoundingClientRect().height > 140 &&
                    plot.checkVisibility() && !chart.shadowRoot?.querySelector('[aria-busy="true"]')
            })
        }, { timeout: 20_000 })
    }
    // Give the real chart and nested native controls two painted frames
    // after the final synchronous layout, before collecting exact pixels.
    await page.evaluate(() => new Promise<void>(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    const screenshot = { animations: 'disabled', scale: 'css' } as const
    return view === 'docs' ? page.screenshot(screenshot) : page.locator('#storybook-root').screenshot(screenshot)
}

await mkdir(cache, { recursive: true })
const productionIndex = await fetchProduction(new URL('index.json', production))
const localIndex = await readFile(resolve(localBuild, 'index.json'))
const entries = indexEntries(productionIndex)
assert.deepEqual(indexEntries(localIndex), entries, 'The local and deployed Playground must expose the same stories and Docs pages')
const filter = process.env.CUBE_STORYBOOK_PARITY_FILTER
const viewFilter = process.env.CUBE_STORYBOOK_PARITY_VIEW
const themeFilter = process.env.CUBE_STORYBOOK_PARITY_APPEARANCE
assert(!viewFilter || viewFilter === 'docs' || viewFilter === 'story', 'Unknown Playground view filter')
assert(!themeFilter || themeFilter === 'light' || themeFilter === 'dark', 'Unknown Playground appearance filter')
const selected = entries.filter(({ id, type }) => (!viewFilter || viewFilter === type) &&
    (!filter || filter.split(',').some(value => id.includes(value.trim()))))
assert(selected.length, 'No stories matched')
const browser = await chromium.launch(process.env.CUBE_CHROME_EXECUTABLE ? {
    executablePath: process.env.CUBE_CHROME_EXECUTABLE, args: ['--no-sandbox', '--disable-dev-shm-usage'],
} : { channel: 'chrome' })
const results: Sample[] = []
try {
    for (const appearance of ['light', 'dark'] as const) {
        if (themeFilter && themeFilter !== appearance) continue
        for (const viewport of [{ width: 1100, height: 800 }, { width: 390, height: 844 }]) {
            const page = await browser.newPage({ viewport, reducedMotion: 'reduce', colorScheme: appearance, serviceWorkers: 'block' })
            await page.route('**/*', async route => {
                const url = new URL(route.request().url())
                if (url.origin !== production.origin && url.origin !== local.origin) return route.continue()
                try {
                    const contentType = contentTypes[extname(url.pathname)] ?? 'application/octet-stream'
                    if (url.origin === production.origin) {
                        // Story selection is client-side. Keep real resource query
                        // parameters except the preview HTML's story location.
                        if (url.pathname.endsWith('/iframe.html')) url.search = ''
                        return await route.fulfill({ contentType, body: await fetchProduction(url) })
                    }
                    const file = resolve(localBuild, '.' + url.pathname)
                    assert(file.startsWith(localBuild + sep), 'Invalid local Storybook path')
                    return await route.fulfill({ contentType, body: await readFile(file) })
                } catch (error) {
                    return route.fulfill({ status: 404, body: String(error) })
                }
            })
            // Decode outside the story page. The hosted page may restrict data: images.
            const imagePage = await browser.newPage()
            try {
                for (const { id: story, type: view } of selected) {
                    const sample: Sample = { story, view, appearance, ...viewport }
                    const name = `${story}-${appearance}-${viewport.width}`
                    try {
                        const before = await capture(page, production, story, appearance, view)
                        const after = await capture(page, local, story, appearance, view)
                        sample.pixelsChanged = await imagePixelsChanged(imagePage, before, after)
                        if (sample.pixelsChanged && (view === 'docs' || story.startsWith('charts--'))) {
                            // Chromium also varies a few edge pixels between
                            // repeated captures of the same native chart. Only
                            // accept a truly identical frame; no pixel threshold,
                            // masked region, or color tolerance is used.
                            const originals = [before], candidates = [after]
                            for (let attempt = 0; attempt < 4 && sample.pixelsChanged; attempt++) {
                                const original = await capture(page, production, story, appearance, view)
                                const candidate = await capture(page, local, story, appearance, view)
                                originals.push(original); candidates.push(candidate)
                                sample.captures = originals.length
                                for (const other of candidates) {
                                    if (await imagePixelsChanged(imagePage, original, other) === 0) {
                                        sample.pixelsChanged = 0
                                        break
                                    }
                                }
                                if (!sample.pixelsChanged) break
                                for (const other of originals) {
                                    if (await imagePixelsChanged(imagePage, other, candidate) === 0) {
                                        sample.pixelsChanged = 0
                                        break
                                    }
                                }
                            }
                        }
                        if (sample.pixelsChanged) {
                            await Promise.all([
                                writeFile(resolve(evidence, name + '-production.png'), before),
                                writeFile(resolve(evidence, name + '-local.png'), after),
                            ])
                        }
                    } catch (error) { sample.error = String(error) }
                    results.push(sample)
                    process.stdout.write(`${name} ${sample.error ?? sample.pixelsChanged}
`)
                }
            } finally {
                await imagePage.close(); await page.close()
            }
        }
    }
} finally {
    await browser.close()
    await writeFile(resolve(evidence, 'results.json'), JSON.stringify({
        production: production.href,
        productionIndexSha256: createHash('sha256').update(productionIndex).digest('hex'),
        storiesInCatalog: entries.filter(entry => entry.type === 'story').length,
        docsInCatalog: entries.filter(entry => entry.type === 'docs').length,
        complete: !filter && !viewFilter && !themeFilter && results.length === entries.length * 4,
        samples: results,
    }, null, 2) + '\n')
}
assert(results.every(sample => sample.pixelsChanged === 0 && !sample.error), 'Storybook parity differences remain')
