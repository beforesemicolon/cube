import { readFile, readdir } from 'node:fs/promises'
import { posix, sep } from 'node:path'
import type { ComponentDefinitionV1 } from '@beforesemicolon/site-builder'

const packageMetadataDirectories = new Set(['package-api', 'package-contracts'])

export async function readComponentDefinitions(root = 'components') {
    const paths = (await readdir(root, { recursive: true }))
        .map(file => file.split(sep).join('/'))
        .filter(file => file.endsWith('.json') && !file.startsWith('.') &&
            !packageMetadataDirectories.has(file.split('/', 1)[0]!))
        .sort()
    return Promise.all(paths.map(async file => {
        const definition: ComponentDefinitionV1 = JSON.parse(await readFile(posix.join(root, file), 'utf8'))
        return { file, definition }
    }))
}
