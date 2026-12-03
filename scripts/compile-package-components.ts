import assert from 'node:assert/strict'
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildProject as releasedBuild } from '@beforesemicolon/site-builder'
import { compatibilityEntries, componentDocsEntries } from './component-entries.js'

const root = resolve(import.meta.dirname, '..')
const output = resolve(root, '.cube-generated')
const probe = process.argv.find(argument => argument.startsWith('--probe='))?.slice(8)
const candidate = process.env.CUBE_SITE_BUILDER_ROOT
const buildProject: typeof releasedBuild = candidate
    ? (await import(pathToFileURL(resolve(candidate, 'dist/esm/index.js')).href)).buildProject
    : releasedBuild

interface LibraryComponent {
    name: string
    config: { webComponent: { tag: string } }
}
const library = JSON.parse(await readFile(join(root, 'dist/site-builder/manifest.json'), 'utf8')) as { components: string[] }
const definitions = await Promise.all(library.components.map(async file =>
    JSON.parse(await readFile(resolve(root, file), 'utf8')) as LibraryComponent))
const byTag = new Map(definitions.map(definition => [definition.config.webComponent.tag, definition]))
const all = [...componentDocsEntries, ...compatibilityEntries]
const selected = probe ? all.filter(entry => probe.split(',').includes(entry.name)) : all
assert(selected.length, 'No component matches --probe')
if (probe) assert.equal(selected.length, new Set(probe.split(',')).size, 'A probe name is not in the component catalog')
for (const entry of selected) assert(byTag.has('cb-' + entry.name), `Missing component definition for cb-${entry.name}`)
const normalizedName = (name: string): string => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[\s_.:]+/g, '-').toLowerCase()
const exportName = (name: string): string => ('cube-' + normalizedName(name)).split('-').map(word => word[0].toUpperCase() + word.slice(1)).join('')
const modules = selected.map(entry => {
    const definition = byTag.get('cb-' + entry.name)!
    return {
        tag: definition.config.webComponent.tag,
        packagePath: entry.path,
        publicClass: 'className' in entry ? entry.className : entry.name.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(''),
        definition: definition.name,
        module: './components/cube-' + normalizedName(definition.name) + '.js',
        className: exportName(definition.name),
    }
})
const writeJson = (file: string, value: object) => writeFile(file, JSON.stringify(value, null, 2) + '\n')
const project = await mkdtemp(join(tmpdir(), 'cube-package-components-'))
const stage = await mkdtemp(join(tmpdir(), 'cube-package-generated-'))
try {
    await Promise.all(['pages', 'router', 'locale', 'node_modules/@beforesemicolon'].map(path =>
        mkdir(join(project, path), { recursive: true })))
    await symlink(root, join(project, 'node_modules/@beforesemicolon/cube'), 'junction')
    await writeJson(join(project, 'site.config.json'), {
        schemaVersion: '1.0', mode: 'static', componentLibraries: { cube: '@beforesemicolon/cube/site-builder' },
    })
    await writeJson(join(project, 'locale/en.json'), {})
    await writeJson(join(project, 'pages/components.json'), {
        schemaVersion: '1.0', id: 'components', type: 'page', metadata: { title: 'Cube package component registration' },
        content: [{ name: 'main', children: modules.map(entry => ({ name: 'cube:' + entry.definition })) }],
    })
    await writeJson(join(project, 'router/components.route.json'), {
        schemaVersion: '1.0', id: 'components', page: 'components', path: '/',
    })
    const result = await buildProject({ srcDir: project, prod: false })
    assert.deepEqual(result.diagnostics.filter(diagnostic => diagnostic.severity === 'error'), [], 'Site Builder could not compile the Cube package')
    await cp(join(result.publicDir, 'components'), join(stage, 'components'), { recursive: true })
    try {
        await cp(join(result.publicDir, 'assets'), join(stage, 'assets'), { recursive: true })
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    // npm packages and IIFE clients share the caller's Web Component runtime.
    // A Site Builder website still emits its independent browser runtime.
    await writeFile(join(stage, 'components/web-component-runtime.js'),
        "export { WebComponent, html, repeat, when, effect, state } from '@beforesemicolon/web-component'\n")
    for (const entry of modules) {
        const source = await readFile(resolve(stage, entry.module), 'utf8')
        assert.match(source, new RegExp(`export\\s*\\{[^}]*\\bas\\s+${entry.className}\\b|export\\s+class\\s+${entry.className}\\b`),
            `Missing generated export ${entry.className} on ${entry.tag}`)
    }
    await writeJson(join(stage, 'manifest.json'), { complete: !probe, modules })
    await writeFile(join(stage, 'index.js'), modules.map(entry =>
        `export { ${entry.className} as ${entry.publicClass} } from '${entry.module}'`).join('\n') + '\n')
    await rm(output, { recursive: true, force: true })
    await cp(stage, output, { recursive: true })
    console.log(`Compiled ${modules.length}/${all.length} Cube registrations into generated package sources`)
} finally {
    await Promise.all([rm(project, { recursive: true, force: true }), rm(stage, { recursive: true, force: true })])
}
