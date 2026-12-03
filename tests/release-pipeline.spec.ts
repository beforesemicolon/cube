import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

interface PackageManifest { readonly scripts: Readonly<Record<string, string>> }
const manifest: PackageManifest = JSON.parse(readFileSync('package.json', 'utf8'))

test('the release gate builds generated artifacts before checking or consuming them', () => {
    const commands = manifest.scripts['verify:release'].split('&&').map(command => command.trim())
    const requires = (consumer: string, producer: string): void => {
        const producerIndex = commands.indexOf(`npm run ${producer}`)
        const consumerIndex = commands.indexOf(`npm run ${consumer}`)
        assert(producerIndex >= 0, `Missing release step: ${producer}`)
        assert(consumerIndex >= 0, `Missing release step: ${consumer}`)
        assert(producerIndex < consumerIndex, `${producer} must run before ${consumer}, including on a clean checkout`)
    }
    requires('test:exports', 'build:package')
    requires('test:catalog', 'build:storybook')
    requires('build:docs', 'build:package')
    requires('test:browser', 'build:storybook')
    requires('test:pack', 'build:package')
    requires('test:pack', 'test:browser')
    requires('verify:site-builder', 'build:package')
    requires('test:pack', 'verify:site-builder')
})

test('CI and the prepublish hook invoke the same complete release gate', () => {
    assert.equal(manifest.scripts['prepublishOnly'], 'npm run verify:release')
    assert.match(readFileSync('.github/workflows/cube.yml', 'utf8'), /run:\s+npm run verify:release\s*(?:\n|$)/)
})


test('Cube packages cannot use the partial Site Builder prototype as a release', () => {
    assert.equal(manifest.scripts['verify:site-builder'],
        'npm run build:site-builder -- --release && npm run test:site-builder -- --release')
    assert.match(manifest.scripts.prepack, /npm run build:site-builder -- --release(?:\s|$)/)
    assert.doesNotMatch(manifest.scripts['verify:site-builder'] + manifest.scripts.prepack, /--allow-incomplete/)
})
