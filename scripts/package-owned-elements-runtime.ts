/** Markup owns its nodes. Its ref set is ordered and scoped to each shadow tree. */
function ownedRefs(root: ParentNode): Element[] {
    const tree = root instanceof ShadowRoot ? root : (root as Node).getRootNode()
    if (!(tree instanceof ShadowRoot)) return []
    const host = tree.host as HTMLElement & { refs?: { cubeOwn?: Array<Node> } }
    return (host.refs?.cubeOwn ?? []).filter((node): node is Element => node instanceof Element && node !== root && (root as Node).contains(node))
}
export function ownedElements(root: ParentNode | null | undefined, selector: string): Element[] | undefined {
    if (!root) return undefined
    const known = ownedRefs(root)
    const matches = known.filter(node => node.matches(selector))
    if (matches.length) return matches
    // Native engine and consumer-provided fragments have no local Markup refs.
    const document = root instanceof Document ? root : (root as Node).ownerDocument
    if (!document) return []
    const reader = document.createTreeWalker(root as Node, NodeFilter.SHOW_ELEMENT)
    const external: Element[] = []
    for (let node = reader.nextNode(); node; node = reader.nextNode())
        if (node instanceof Element && node.matches(selector)) external.push(node)
    return external
}
export function ownedElement(root: ParentNode | null | undefined, selector: string): Element | null | undefined {
    if (!root) return undefined
    return ownedElements(root, selector)?.[0] ?? null
}
