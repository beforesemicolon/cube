import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
if (!/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(pkg.devDependencies['@beforesemicolon/site-builder'])) {
    throw new Error('Before publishing Cube, replace the preview compiler with a pinned Site Builder release from npm.')
}
