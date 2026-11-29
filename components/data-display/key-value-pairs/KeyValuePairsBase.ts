import { Component, type ComponentProps } from '../../core/Component.js'
import { finite } from '../../core/value.js'
import type { Template } from '../../core/runtime.js'

/** Return a template, DOM node, or primitive as the value content. */
export type KeyValueRenderer = (
    item: Readonly<KeyValuePairItem>
) => Template | Node | string | number | null | undefined

export interface KeyValuePairItem {
    id: string
    label: string
    value?: string | number
    /** Use the plain value when the renderer returns null or undefined. */
    renderValue?: KeyValueRenderer
}

export interface KeyValuePairGroup {
    id: string
    label?: string
    items: readonly KeyValuePairItem[]
}

export interface KeyValuePairsProps extends ComponentProps {
    items?: readonly KeyValuePairItem[]
    groups?: readonly KeyValuePairGroup[]
    direction?: 'stacked' | 'aligned'
    columns?: number
}

/** Read-only labeled values, optionally arranged in named groups. */
export abstract class KeyValuePairsBase extends Component<KeyValuePairsProps> {
    static observedAttributes = [
        ...Component.observedAttributes,
        'items', 'groups', 'direction', 'columns',
    ]

    items: readonly KeyValuePairItem[] = []
    groups: readonly KeyValuePairGroup[] = []
    direction: 'stacked' | 'aligned' = 'stacked'
    columns = 1

    protected columnStyle = (): string =>
        `--cb-key-value-columns:${Math.max(1, Math.min(6, Math.floor(finite(this.columns, 1))))}`
}
