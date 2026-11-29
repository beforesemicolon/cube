import { register } from '../../core/Component.js'
import { html, repeat, when, type Template } from '../../core/runtime.js'
import { KeyValuePairsBase, type KeyValuePairItem } from './KeyValuePairsBase.js'
import stylesheet from './styles.css?inline'

export class KeyValuePairs extends KeyValuePairsBase {
    stylesheet = stylesheet

    private pairs = (items: () => readonly KeyValuePairItem[]): Template =>
        html`<dl part="pairs">
            ${repeat(
                items,
                (item) => html`<div part="pair"><dt part="label">${item.label}</dt>
                    <dd part="value">${() => item.renderValue?.(item) ?? item.value ?? ''}</dd></div>`,
                { key: (item) => item.id }
            )}
        </dl>`

    private currentItems = (): readonly KeyValuePairItem[] => Array.isArray(this.items) ? this.items : []
    private hasItems = (): boolean => this.currentItems().length > 0

    render(): Template {
        return html`<div part="layout" style="${this.columnStyle}" data-direction="${this.props.direction}"
            aria-label="${this.accessibleName}">
            ${when(this.hasItems, this.pairs(this.currentItems))}
            ${repeat(
                () => Array.isArray(this.groups) ? this.groups : [],
                (group) => html`<div part="group" role="group" aria-label="${group.label}">
                    ${when(group.label, html`<div part="group-label">${group.label}</div>`)}
                    ${this.pairs(() => group.items)}
                </div>`,
                { key: (group) => group.id }
            )}
        </div>`
    }
}

export { KeyValuePairsBase }
export type { KeyValuePairItem, KeyValuePairGroup, KeyValuePairsProps, KeyValueRenderer } from './KeyValuePairsBase.js'
register('cb-key-value-pairs', KeyValuePairs)
