import assert from 'node:assert/strict'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { parse } from '@babel/parser'
import { traverseFast, type Expression, type Node } from '@babel/types'

type Registry = Record<string, { classes: Array<[string, string]>; values: Record<string, [string, string]>; css: boolean }>
type Contract = { modules: Registry; declarations: Record<string, string> }
const posix = path.posix
const relativeImport = (from: string, to: string) => {
    const prefix = posix.relative(posix.dirname(from), to).replace(/\.ts$/, '.js')
    return prefix.startsWith('.') ? prefix : './' + prefix
}
const parseModule = (source: string) => parse(source, { sourceType: 'module', plugins: ['typescript'] }).program.body
const root = '.cube-generated'
const staged = root + '/package-sources'
await rm(staged, { recursive: true, force: true })
const modules: Registry = {}
const declarations: Record<string, string> = {}
for (const file of (await readdir('components/package-api')).filter(file => file.endsWith('.json')).sort()) {
    const contract: Contract = JSON.parse(await readFile('components/package-api/' + file, 'utf8'))
    Object.assign(modules, contract.modules)
    Object.assign(declarations, contract.declarations)
}
const raw = new Map<string, string>()
for (const file of await readdir(root + '/components')) raw.set(file, await readFile(root + '/components/' + file, 'utf8'))
const localAssets = new Map<string, string>()
for (const name of ['rich-text', 'css-values']) {
    const alias = `${name}-runtime.js`
    const asset = `../assets/libraries/cube/dist/site-builder/assets/${alias}`
    const source = await readFile(root + '/components/' + asset, 'utf8')
    raw.set(alias, source.replaceAll('../../../../../../components/web-component-runtime.js', './web-component-runtime.js'))
    localAssets.set(asset, alias)
}
const locations = new Map<string, { file: string; name: string; contract?: string }>()
for (const [file, module] of Object.entries(modules)) {
    for (const [name, emitted] of module.classes) {
        assert(raw.has(emitted), `${file}: the compiler did not emit ${emitted}`)
        assert(!locations.has(emitted), `Two public implementations mapped to ${emitted}`)
        locations.set(emitted, { file: module.classes.length === 1 ? file : '.cube-compiled/published-' + emitted.replace(/\.js$/, '.ts'), name, contract: file })
    }
}
for (const file of raw.keys()) {
    if (!locations.has(file)) locations.set(file, { file: '.cube-compiled/' + file.replace(/\.js$/, '.ts'), name: '' })
}
const files = new Map<string, string>()
const manifest = JSON.parse(await readFile(root + '/manifest.json', 'utf8')) as {
    modules: Array<{ module: string; tag: string }>
}
const publishedTags = new Map(manifest.modules.map(entry => [posix.basename(entry.module), entry.tag]))
const publicFiles = new Set(publishedTags.keys())
const attributeContracts = JSON.parse(
    await readFile('components/package-contracts/observed-attributes.json', 'utf8')
) as Record<string, { observed: readonly string[] }>
const requiredPrivateTags = new Set([...raw.values()].flatMap(source =>
    [...source.matchAll(/<((?:cb-cube)-[a-z0-9-]+)(?=\s|>)/g)].map(match => match[1])))
const existingSideEffects: Record<string, string[]> = {
    'form/file-queue/index.ts': ['form/file-picker/index.ts'],
}
const sourceOf = (file: string) => raw.get(file)!
function applyEdits(text: string, edits: Array<[number, number, string]>): string {
    for (const [start, end, value] of edits.sort(([a], [b]) => b - a)) text = text.slice(0, start) + value + text.slice(end)
    return text
}
const textFor = (source: string, node: Node) => source.slice(node.start!, node.end!)
function inheritedCss(file: string, visited = new Set<string>()): string {
    assert(!visited.has(file), `Cycle in generated style inheritance: ${file}`)
    visited.add(file)
    const source = sourceOf(file)
    const statements = parseModule(source)
    const inherited = statements.find(node => node.type === 'ImportDeclaration' && node.specifiers.some(spec => spec.local.name === 'BaseComponent'))
    const parent = inherited?.type === 'ImportDeclaration' ? inherited.source.value.slice(2) : ''
    const component = statements.find(node => node.type === 'ExportNamedDeclaration' && node.declaration?.type === 'ClassDeclaration')
    if (component?.type !== 'ExportNamedDeclaration' || component.declaration?.type !== 'ClassDeclaration') return ''
    const sheet = component.declaration.body.body.find(node => node.type === 'ClassProperty' && node.key.type === 'Identifier' && node.key.name === 'stylesheet')
    if (sheet?.type !== 'ClassProperty') return parent ? inheritedCss(parent, visited) : ''
    function read(expr: Expression | null | undefined): string {
        if (!expr || expr.type === 'NullLiteral') return ''
        if (expr.type === 'StringLiteral') return expr.value
        if (expr.type === 'TemplateLiteral' && !expr.expressions.length) return expr.quasis[0]!.value.cooked!
        if (expr.type === 'MemberExpression' && expr.object.type === 'ThisExpression' && expr.property.type === 'Identifier' && expr.property.name === 'stylesheet')
            return parent ? inheritedCss(parent, visited) : ''
        if (expr.type === 'CallExpression' && expr.callee.type === 'MemberExpression') {
            const object = expr.callee.object
            if (object.type === 'CallExpression' && object.callee.type === 'MemberExpression' && object.callee.object.type === 'ArrayExpression')
                return object.callee.object.elements.map((value) => value && value.type !== 'SpreadElement' ? read(value) : '').filter(Boolean).join('\n')
        }
        throw new Error(`Unsupported compiler stylesheet expression: ${file}: ${textFor(source, expr).slice(0, 200)}`)
    }
    return read(sheet.value)
}
function project(file: string, destination: string, publicName: string, needsCss: boolean, contractPath = destination): string {
    const source = sourceOf(file)
    const statements = parseModule(source)
    const edits: Array<[number, number, string]> = []
    const additions: string[] = []
    const api = relativeImport(destination, '.cube-api/' + contractPath)
    const published = declarations[contractPath.replace(/\.ts$/, '.d.ts')]
    assert(!publicName || published, `Missing original type export for ${destination}`)
    const declaration = published ? parseModule(published).flatMap(node => node.type === 'ExportNamedDeclaration' && node.declaration?.type === 'ClassDeclaration' ? [node.declaration] : [])
        .find(node => node.id?.name === publicName) : undefined
    const declaredParent = declaration?.superClass?.type === 'Identifier' ? declaration.superClass.name : undefined
    let localName = ''
    for (const node of statements) {
        if (node.type === 'ImportDeclaration' && (node.source.value.startsWith('./') || localAssets.has(node.source.value))) {
            const imported = localAssets.get(node.source.value) ?? node.source.value.slice(2)
            const mapped = locations.get(imported)
            if (!mapped) continue
            if (!node.specifiers.length) {
                // Site Builder pages eagerly import compositions; Cube modules
                // preserve their public registration boundaries and let consumers
                // load the categories they already depend on.
                if (!publicFiles.has(imported) || existingSideEffects[destination]?.includes(mapped.file))
                    additions.push(`import ${JSON.stringify(relativeImport(destination, mapped.file))}`)
            } else {
                const bindings = node.specifiers.map(specifier => {
                    if (specifier.type !== 'ImportSpecifier') return textFor(source, specifier)
                    const from = mapped.name || ('name' in specifier.imported ? specifier.imported.name : specifier.imported.value)
                    const local = declaredParent && specifier.local.name === 'BaseComponent' ? declaredParent : specifier.local.name
                    return from === local ? from : `${from} as ${local}`
                })
                additions.push(`import { ${bindings.join(', ')} } from ${JSON.stringify(relativeImport(destination, mapped.file))}`)
            }
            edits.push([node.start!, node.end!, ''])
        }
        if (node.type === 'ExportNamedDeclaration' && node.declaration?.type === 'ClassDeclaration') {
            const classNode = node.declaration
            localName = classNode.id?.name ?? ''
            if (publicName) edits.push([node.start!, classNode.start!, ''])
            const stylesheet = classNode.body.body.find(member => member.type === 'ClassProperty' && member.key.type === 'Identifier' && member.key.name === 'stylesheet')
            if (stylesheet || needsCss) {
                const cssPath = destination.replace(/\.ts$/, '.generated.css')
                const cssImport = './' + posix.basename(cssPath) + '?inline'
                additions.push(`import componentStylesheet from ${JSON.stringify(cssImport)}`)
                files.set(cssPath, inheritedCss(file))
                if (stylesheet) edits.push([stylesheet.start!, stylesheet.end!, 'stylesheet = componentStylesheet'])
                else edits.push([classNode.body.start! + 1, classNode.body.start! + 1, '\n    stylesheet = componentStylesheet\n'])
            }
        }
        if (node.type === 'IfStatement' && /^if \(!customElements\.get\(/.test(textFor(source, node))) {
            const tag = /customElements\.get\('([^']+)'\)/.exec(textFor(source, node))?.[1]
            assert(tag, `Missing tag for ${file}`)
            if (!publicFiles.has(file)) {
                if (!requiredPrivateTags.has(tag)) edits.push([node.start!, node.end!, ''])
                else edits.push([node.start!, node.end!, textFor(source, node).replace('if (!customElements', "if (typeof document !== 'undefined' && !customElements")])
                continue
            }
            assert(publicName, `Missing public name for ${file}`)
            additions.push(`import { register } from ${JSON.stringify(relativeImport(destination, 'core/Component.ts'))}`)
            edits.push([node.start!, node.end!, `register('${tag}', ${publicName})`])
        }
    }
    if (file === 'cube-chart-base.js') additions.push(`import ${JSON.stringify(relativeImport(destination, '.cube-compiled/chart-asset.ts'))}`)
    if (file === 'cube-code-preview-base.js' || file === 'cube-source-editor-base.js') additions.push(`import ${JSON.stringify(relativeImport(destination, '.cube-compiled/highlight-asset.ts'))}`)
    let rewritten = applyEdits(source, edits).trim()
    if (file === 'cube-button.js') {
        const declaration = parseModule(rewritten).find(node => node.type === 'ClassDeclaration')
        assert(declaration?.type === 'ClassDeclaration')
        const render = declaration.body.body.find(node => node.type === 'ClassMethod' && node.key.type === 'Identifier' && node.key.name === 'render')
        assert(render?.type === 'ClassMethod')
        files.set('action/button/view.ts', '// @ts-nocheck\n// Generated by Site Builder.\n' +
            'import { html, repeat, when } from "../../core/runtime.js"\n' +
            'export function renderButton() ' + textFor(rewritten, render.body) + '\n')
        rewritten = rewritten.slice(0, render.start!) + 'render() { return renderButton.call(this) }' + rewritten.slice(render.end!)
        additions.push("import { renderButton } from './view.js'")
    }
    if (file === 'cube-base-component.js') {
        assert(rewritten.includes("this.ownerDocument.createElement('button')"))
        rewritten = rewritten.replace("this.ownerDocument.createElement('button')", 'this._nativeSubmitter()')
            .replace('new CustomEvent(name, {\n            detail,', 'semanticEvent(name, {\n            detail,')
        additions.push(`import { semanticEvent } from ${JSON.stringify(relativeImport(destination, '.cube-compiled/semantic-event.ts'))}`)
    }
    if (file === 'cube-button-base.js') {
        rewritten = rewritten.replace(/class \w+ extends BaseComponent \{/, value =>
            value + "\n    _nativeSubmitter() { return this.ownerDocument.createElement('button') }")
    }
    if (file === 'cube-avatar.js') {
        const start = rewritten.indexOf("            const view = this.ownerDocument.defaultView")
        const end = rewritten.indexOf("            const variable =", start)
        assert(start >= 0 && end > start, 'Unable to find generated native contrast code')
        rewritten = rewritten.slice(0, start) + '            const foreground = resolvedAvatarForeground(surface)\n            if (!foreground) return\n' + rewritten.slice(end)
        additions.push("import { resolvedAvatarForeground } from './contrast.js'")
    }
    if (file === 'cube-text-input.js' || file === 'cube-textarea.js') {
        const start = rewritten.indexOf('        const field=this._controlElement()')
        const last = '            stopPlainText=()=>{events.abort();sync();close()}\n        }'
        const end = rewritten.indexOf(last, start) + last.length
        assert(start >= 0 && end > start, 'Unable to locate native mention portal')
        const adapter = destination.replace(/index\.ts$/, 'native-editor.ts')
        const body = rewritten.slice(start, end)
        files.set(adapter, '// @ts-nocheck\n// Generated by Site Builder.\n' +
            'import { effect } from "../../core/runtime.js"\n' + 'export function mountNativeEditor() {\n' + body + '\n    return stopPlainText\n}\n')
        rewritten = rewritten.slice(0, start) + '        const stopPlainText = mountNativeEditor.call(this)' + rewritten.slice(end)
        additions.push("import { mountNativeEditor } from './native-editor.js'")
    }
    if (publicName) {
        assert(localName, `Missing emitted class in ${file}`)
        const register = new RegExp(`\nregister\\([^\n]+\\)$`).exec(rewritten)
        if (register) rewritten = rewritten.slice(0, register.index)
        const params = declaration?.typeParameters?.type === 'TSTypeParameterDeclaration' ? declaration.typeParameters.params : []
        const names = params.map(node => typeof node.name === 'string' ? node.name : (node.name as { name: string }).name)
        const parameters = names.length ? '<' + names.map(name => name + ' = any').join(', ') + '>' : ''
        const argumentsText = names.length ? '<' + names.join(', ') + '>' : ''
        const classNode = parseModule(rewritten).find(node => node.type === 'ClassDeclaration')
        assert(classNode?.type === 'ClassDeclaration', `Missing public class declaration: ${file}`)
        if (needsCss) {
            const render = classNode.body.body.find(node => node.type === 'ClassMethod' && node.key.type === 'Identifier' && node.key.name === 'render')
            additions.push(`import type { Template } from ${JSON.stringify(relativeImport(destination, 'core/runtime.ts'))}`)
            if (render) {
                rewritten = rewritten.slice(0, render.body.start!).trimEnd() + ': Template ' + rewritten.slice(render.body.start!)
            } else {
                rewritten = rewritten.slice(0, classNode.body.end! - 1) + '    render(): Template { return super.render() }\n' +
                    rewritten.slice(classNode.body.end! - 1)
            }
        }
        rewritten = rewritten.replace(new RegExp('\\b' + localName + '\\b', 'g'), publicName)
        if (declaredParent) rewritten = rewritten.replace(/\bBaseComponent\b/g, declaredParent)
        rewritten = 'const implementation = (() => {\n' + rewritten + `\nreturn ${publicName}\n})()\n`
        rewritten += `export const ${publicName} = implementation as typeof import(${JSON.stringify(api)}).${publicName}\n`
        rewritten += `export type ${publicName}${parameters} = import(${JSON.stringify(api)}).${publicName}${argumentsText}\n`
        if (register) {
            const attributes = attributeContracts[publishedTags.get(file) ?? '']?.observed
            if (attributes) {
                rewritten += `Object.defineProperty(${publicName}, 'observedAttributes', { value: ${JSON.stringify(attributes)}, writable: true, enumerable: true, configurable: true })\n`
            }
            rewritten += register[0]
        }
    }
    return additions.join('\n') + '\n' + rewritten + '\n'
}
for (const [file, module] of Object.entries(modules)) {
    const contracts = relativeImport(file, '.cube-api/' + file)
    let projected = '// @ts-nocheck\n// Generated by Site Builder. Edit site-builder.json instead.\n'
    for (const [name, emitted] of module.classes) {
        const at = locations.get(emitted)!
        const source = project(emitted, at.file, name, module.css, file)
        if (at.file === file) projected += source
        else {
            files.set(at.file, '// @ts-nocheck\n// Generated by Site Builder.\n' + source)
            projected += `export { ${name} } from ${JSON.stringify(relativeImport(file, at.file))}\n`
        }
    }
    if (file === 'core/Component.ts') projected += await readFile('scripts/package-register-runtime.ts', 'utf8')
    if (file === 'layout/box/BoxBase.ts') projected += "export { layoutSpacing } from './spacing.js'\n"
    for (const [name,[from,original]] of Object.entries(module.values)) {
        if (file !== from) projected += `export { ${original}${original === name ? '' : ' as ' + name} } from ${JSON.stringify(relativeImport(file, from))}\n`
    }
    projected += `export type * from ${JSON.stringify(contracts)}\n`
    files.set(file, projected)
}
for (const [file, location] of locations) if (!location.name) {
    files.set(location.file, '// @ts-nocheck\n// Generated by Site Builder.\n' + project(file, location.file, '', false))
}
for (const name of ['chart', 'highlight']) {
    const adapter = await readFile(`scripts/site-builder-assets/${name}.ts`, 'utf8')
    files.set(`.cube-compiled/${name}-asset.ts`, adapter.replaceAll('../../components/', '../'))
}
for (const [file, declaration] of Object.entries(declarations)) files.set('.cube-api/' + file, declaration)
const eventNames = new Set<string>()
for (const file of (await readdir('components', { recursive: true })).filter(name => name.endsWith('site-builder.json'))) {
    const component = JSON.parse(await readFile('components/' + file, 'utf8'))
    for (const name of Object.keys(component.events ?? {})) eventNames.add(name)
}
files.set('.cube-compiled/semantic-event.ts', 'export function semanticEvent(name: string, options: CustomEventInit): CustomEvent {\n' +
    '    switch (name) {\n' + [...eventNames].sort().map(name =>
         `        case ${JSON.stringify(name)}: return new CustomEvent(${JSON.stringify(name)}, options)`).join('\n') +
    '\n        default: return new CustomEvent(name, options)\n    }\n}\n')
files.set('.cube-compiled/owned-elements.ts', await readFile('scripts/package-owned-elements-runtime.ts', 'utf8'))
for (const [file, source] of files) {
    if (!file.endsWith('.ts') || file.endsWith('.d.ts') || !source.includes('Generated by Site Builder.')) continue
    // Add ref markers only inside Markup's actual template output, never to hand-written CSS or JSON strings.
    const ast = parse(source, { sourceType: 'module', plugins: ['typescript'] })
    let generated = source
    const edits: Array<[number, number, string]> = []
    let needsLookup = false
    traverseFast(ast, node => {
        if (node.type === 'TaggedTemplateExpression' && node.tag.type === 'Identifier' && node.tag.name === 'html') {
            for (const part of node.quasi.quasis) {
                const text = textFor(source, part)
                let next = text.replace(/<([a-z][a-z0-9-]*)(?=\s|>)/g, '<$1 ref="cubeOwn"')
                next = next.replace(/ ref="cubeOwn"((?:(?!>).)*?) ref=/g, '$1 ref=')
                if (next !== text) edits.push([part.start!, part.end!, next])
            }
        }
        if (node.type !== 'CallExpression' && node.type !== 'OptionalCallExpression') return
        const member = node.callee
        if (member.type !== 'MemberExpression' && member.type !== 'OptionalMemberExpression') return
        if (member.property.type !== 'Identifier' || !['querySelector','querySelectorAll'].includes(member.property.name)) return
        const helper = member.property.name === 'querySelector' ? 'ownedElement' : 'ownedElements'
        edits.push([node.start!, node.arguments[0]!.start!, `${helper}(${textFor(source, member.object)}, `])
        needsLookup = true
    })
    generated = applyEdits(generated, edits)
    if (needsLookup) generated += `\nimport { ownedElement, ownedElements } from ${JSON.stringify(relativeImport(file, '.cube-compiled/owned-elements.ts'))}\n`
    files.set(file, generated)
}
for (const [file, source] of files) {
    const destination = posix.join(staged, file)
    await mkdir(posix.dirname(destination), { recursive: true })
    await writeFile(destination, source)
}
console.log(`Projected 114 registered components into ${files.size} generated package files`)
