import { Component, type ComponentProps } from '../../core/Component.js'
import { bool, clamp, finite, scalarText } from '../../core/value.js'

export type ResizablePanelValue = number | string

export interface ResizablePanelProps extends ComponentProps {
    value?: ResizablePanelValue
    defaultValue?: ResizablePanelValue
    min?: number
    max?: number
    maxRatio?: number
    step?: number
    placement?: 'start' | 'end'
    resizeLabel?: string
    collapseAt?: number
    collapsible?: boolean
    expanded?: boolean
    expandLabel?: string
    collapseLabel?: string
    variant?: 'panel' | 'plain'
}

/** Pointer and keyboard resizing behavior without prescribing panel content. */
export abstract class ResizablePanelBase<
    P extends ResizablePanelProps = ResizablePanelProps,
> extends Component<P> {
    static observedAttributes = [
        ...Component.observedAttributes,
        'value',
        'default-value',
        'min',
        'max',
        'max-ratio',
        'step',
        'placement',
        'resize-label',
        'collapse-at',
        'collapsible',
        'expanded',
        'expand-label',
        'collapse-label',
        'variant',
    ]
    value: ResizablePanelValue = 320
    defaultValue: ResizablePanelValue = 320
    min = 180
    max = 640
    maxRatio = 0
    step = 16
    placement: 'start' | 'end' = 'end'
    resizeLabel = ''
    collapseAt = 0
    collapsible = false
    expanded = true
    expandLabel = ''
    collapseLabel = ''
    variant: 'panel' | 'plain' = 'panel'

    protected isCollapsible = (): boolean => bool(this.collapsible)
    protected isExpanded = (): boolean =>
        !this.isCollapsible() || bool(this.expanded)
    protected toggleText = (): string => {
        const expanded = this.isExpanded()
        const label = scalarText(expanded ? this.collapseLabel : this.expandLabel)
        if (label) return label
        return `${expanded ? 'Collapse' : 'Expand'} ${this.accessibleName() || 'panel'}`
    }

    toggle(originalEvent?: Event): boolean {
        if (!this.isCollapsible() || this.unavailable) return false
        const expanded = !this.isExpanded()
        const detail = { expanded, originalEvent }
        if (!this.request('beforetoggle', detail)) return false
        this.expanded = expanded
        this.syncView()
        this.emit('toggle', detail)
        return true
    }

    protected maximumSize = (): number => {
        const configuredMaximum = finite(this.max, 640)
        const ratio = finite(this.maxRatio, 0)
        const availableSize =
            this.parentElement?.getBoundingClientRect().width ?? 0
        if (ratio <= 0 || availableSize <= 0) return configuredMaximum
        return Math.max(
            finite(this.min, 180),
            Math.min(configuredMaximum, availableSize * ratio)
        )
    }
    protected currentSize = (): number => {
        if (
            typeof this.value === 'number' ||
            /^\d+(?:\.\d+)?(?:px)?$/.test(this.value.trim())
        )
            return clamp(
                typeof this.value === 'number'
                    ? finite(this.value, 320)
                    : Number.parseFloat(this.value),
                finite(this.min, 180),
                this.maximumSize()
            )
        const rendered = this.getBoundingClientRect().width
        return clamp(rendered || 320, finite(this.min, 180), this.maximumSize())
    }
    protected cssSize = (): string => {
        if (
            typeof this.value === 'number' ||
            /^\d+(?:\.\d+)?(?:px)?$/.test(this.value.trim())
        )
            return `${this.currentSize()}px`
        const value = this.value.trim()
        if (/^\d+(?:\.\d+)?(?:%|rem|em|vw|vh)$/.test(value)) return value
        return '320px'
    }
    protected resize(value: number, originalEvent?: Event): boolean {
        const next = clamp(value, finite(this.min, 180), this.maximumSize())
        if (
            this.unavailable ||
            !this.isExpanded() ||
            next === this.currentSize()
        )
            return false
        const detail = { value: next, originalEvent }
        if (!this.request('beforeresize', detail)) return false
        this.value = next
        this.syncView()
        this.emit('resize', detail)
        return true
    }
    protected finishResize(originalEvent?: Event): void {
        this.emit('resizeend', {
            value: this.currentSize(),
            originalEvent,
        })
    }
    reset = (originalEvent?: Event): boolean => {
        const next = this.defaultValue
        const detail = {
            value: next,
            previousValue: this.value,
            originalEvent,
        }
        if (!this.request('beforereset', detail)) return false
        this.value = next
        this.syncView()
        this.emit('reset', detail)
        return true
    }
}
