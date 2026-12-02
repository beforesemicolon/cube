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
interface StoryEntry { id: string; type: string }
interface Sample { story: string; appearance: string; width: number; height: number; pixelsChanged?: number; error?: string }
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

function storyIds(source: Buffer): string[] {
    const { entries } = JSON.parse(source.toString('utf8')) as { entries: Record<string, StoryEntry> }
    return Object.values(entries).filter(entry => entry.type === 'story').map(entry => entry.id).sort()
}

async function imagePixelsChanged(page: Page, left: Buffer, right: Buffer): Promise<number> {
    if (left.equals(right)) return 0
    return page.evaluate(async ([lhs, rhs]) => {
        async function decode(uri: string): Promise<{ width: number; height: number; data: Uint8ClampedArray }> {
            const bitmap = new Image()
            bitmap.src = 'data:image/png;base64,' + uri
            await bitmap.decode()
            const canvas = document.createElement('canvas')
            canvas.width = bitmap.width; canvas.height = bitmap.height
            const ctx = canvas.getContext('2d')
            if (!ctx) throw new Error('Unable to compare Storybook screenshots')
            ctx.drawImage(bitmap, 0, 0)
            return { width: canvas.width, height: canvas.height, data: ctx.getImageData(0, 0, canvas.width, canvas.height).data }
        }
        const [leftImage, rightImage] = await Promise.all([decode(lhs), decode(rhs)])
        if (leftImage.width !== rightImage.width || leftImage.height !== rightImage.height)
            return Math.max(leftImage.width * leftImage.height, rightImage.width * rightImage.height)
        let pixelsChanged = 0
        for (let i = 0; i < leftImage.data.length; i += 4)
            if ([0, 1, 2, 3].some(offset => leftImage.data[i + offset] !== rightImage.data[i + offset])) pixelsChanged++
        return pixelsChanged
    }, [left.toString('base64'), right.toString('base64')] as const)
}

async function capture(page: Page, base: URL, id: string, appearance: string): Promise<Buffer> {
    const url = new URL('iframe.html', base)
    url.search = new URLSearchParams({ id, viewMode: 'story', globals: `appearance:${appearance}` }).toString()
    const response = await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 90_000 })
    assert(response?.ok(), `Storybook did not return ${id} at ${base.origin}`)
    await page.locator(`cube-story-events[data-story-id="${id}"]`).waitFor({ state: 'attached', timeout: 45_000 })
    await page.waitForFunction(() => Boolean(document.querySelector('cube-story-events')?.firstElementChild))
    await page.evaluate(async () => { await document.fonts.ready })
    return page.locator('#storybook-root').screenshot({ animations: 'disabled', scale: 'css' })
}

await mkdir(cache, { recursive: true })
const productionIndex = await fetchProduction(new URL('index.json', production))
const localIndex = await readFile(resolve(localBuild, 'index.json'))
const ids = storyIds(productionIndex)
assert.deepEqual(storyIds(localIndex), ids, 'The local Storybook and production must expose the same stories')
const filter = process.env.CUBE_STORYBOOK_PARITY_FILTER
const selected = filter ? ids.filter(id => id.includes(filter)) : ids
assert(selected.length, 'No stories matched')
const browser = await chromium.launch(process.env.CUBE_CHROME_EXECUTABLE ? {
    executablePath: process.env.CUBE_CHROME_EXECUTABLE, args: ['--no-sandbox', '--disable-dev-shm-usage'],
} : { channel: 'chrome' })
const results: Sample[] = []
try {
    for (const appearance of ['light', 'dark'] as const) {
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
                for (const story of selected) {
                    const sample: Sample = { story, appearance, ...viewport }
                    const name = `${story}-${appearance}-${viewport.width}`
                    try {
                        const before = await capture(page, production, story, appearance)
                        const after = await capture(page, local, story, appearance)
                        sample.pixelsChanged = await imagePixelsChanged(imagePage, before, after)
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
        storiesInCatalog: ids.length,
        complete: !filter && results.length === ids.length * 4,
        samples: results,
    }, null, 2) + '\n')
}
assert(results.every(sample => sample.pixelsChanged === 0 && !sample.error), 'Storybook parity differences remain')
