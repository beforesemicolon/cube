const brand = Symbol.for('@beforesemicolon/cube/component-version')
const componentVersion = '1.5.0-next'
export function register(tag: string, ctor: CustomElementConstructor): void {
    const existing = customElements.get(tag)
    if (!existing) {
        Object.defineProperty(ctor, brand, { value: componentVersion })
        customElements.define(tag, ctor)
    } else if (
        existing !== ctor &&
        Reflect.get(existing, brand) !== componentVersion
    ) {
        throw new Error(
            `The custom element ${tag} is already registered by a different implementation`
        )
    }
}
