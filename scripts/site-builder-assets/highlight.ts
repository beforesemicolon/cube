import { highlightCode } from '../../components/core/highlight.js'

// A dependency asset, not a Cube component implementation. All consumers in
// this document reuse the registered grammars and one highlighter.
const token = Symbol.for('beforesemicolon.cube.highlight')
Object.defineProperty(globalThis, token, { configurable: true, value: highlightCode })
globalThis.dispatchEvent(new Event('bfs:cube:highlight-ready'))
