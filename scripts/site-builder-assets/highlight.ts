import { highlightCode } from '../../components/core/highlight.js'

function paint(target: HTMLElement, source: string, language: string, tail = ''): string {
    const result = highlightCode(source, language)
    if (result.language === 'plaintext') {
        target.textContent = source + tail
        return result.language
    }
    // Only text and generated token spans reach the live document.
    const parsed = new DOMParser().parseFromString(result.html, 'text/html')
    const document = target.ownerDocument
    const fragment = document.createDocumentFragment()
    const append = (source: Node, parent: ParentNode): void => {
        if (source.nodeType === Node.TEXT_NODE) {
            parent.append(document.createTextNode(source.textContent ?? ''))
            return
        }
        if (!(source instanceof Element) || source.localName !== 'span') return
        const span = document.createElement('span')
        span.className = [...source.classList].filter(token => /^[A-Za-z][A-Za-z0-9_-]*$/.test(token)).join(' ')
        source.childNodes.forEach(child => append(child, span))
        parent.append(span)
    }
    parsed.body.childNodes.forEach(child => append(child, fragment))
    if (tail) fragment.append(document.createTextNode(tail))
    target.replaceChildren(fragment)
    return result.language
}

// This dependency asset contains no Cube component implementations.
const token = Symbol.for('beforesemicolon.cube.highlight')
Object.defineProperty(globalThis, token, { configurable: true, value: { paint } })
globalThis.dispatchEvent?.(new Event('bfs:cube:highlight-ready'))
