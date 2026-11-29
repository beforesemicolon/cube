import { register } from '../../core/Component.js'
import { html, type Template } from '../../core/runtime.js'
import { PageBase } from './PageBase.js'
import componentStylesheet from './styles.css?inline'

export class Page extends PageBase {
    stylesheet = componentStylesheet

    private readonly scrollRole = (): 'region' | null =>
        this.accessibleName() ? 'region' : null

    render(): Template {
        return html`
            <slot name="action-bar" part="action-bar"></slot>
            <div
                part="body"
                role=${this.scrollRole}
                aria-label=${this.accessibleName}
                tabindex="0"
            >
                <slot part="content"></slot>
            </div>
        `
    }
}

export { PageBase }
export type { PageProps } from './PageBase.js'

register('cb-page', Page)
