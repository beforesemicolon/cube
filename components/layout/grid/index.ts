import { register } from '../../core/Component.js'
import componentStylesheet from './styles.css?inline'
import { type Template, html, repeat, state } from '../../core/runtime.js'
import { GridBase } from './GridBase.js'
import { dividerLines, resolvedColumnCount } from './divider-lines.js'

interface PositionedDivider {
    id: string
    axis: 'horizontal' | 'vertical'
    style: string
}

export class Grid extends GridBase {
    stylesheet = componentStylesheet

    private resizeObserver?: ResizeObserver
    private changesObserver?: MutationObserver
    private scheduledFrame?: number
    private readonly paintedDividers = state<readonly PositionedDivider[]>([])
    private lastPaint = ''

    private get contentSlot(): HTMLSlotElement | null {
        const slot = this.refs.content?.[0]
        return slot instanceof HTMLSlotElement ? slot : null
    }

    private get dividerOverlay(): HTMLElement | null {
        const overlay = this.refs.dividers?.[0]
        return overlay instanceof HTMLElement ? overlay : null
    }

    render(): Template {
        return html`
            <div part="items" onslotchange=${this.refreshDividerObservers}>
                <slot name="" part="content" ref="content"></slot>
            </div>
            <div aria-hidden="true" part="dividers" ref="dividers">
                ${repeat(
                    this.paintedDividers[0],
                    (line) => html`<span part="divider" data-axis=${() => line.axis} style=${() => line.style}></span>`,
                    { key: (line) => line.id }
                )}
            </div>
        `
    }

    protected syncLayout(): void {
        super.syncLayout()
        if (this.resizeObserver && this.hasAttribute('data-dividers')) {
            this.scheduleDividers()
        } else {
            this.refreshDividerObservers()
        }
    }

    protected unmount(): void {
        this.stopDividerObservers()
        super.unmount()
    }

    private readonly refreshDividerObservers = (): void => {
        this.stopDividerObservers()
        if (!this.hasAttribute('data-dividers')) {
            this.paintDividers()
            return
        }
        const cells = this.contentSlot?.assignedElements() ?? []
        this.resizeObserver = new ResizeObserver(this.scheduleDividers)
        this.resizeObserver.observe(this)
        this.changesObserver = new MutationObserver(this.scheduleDividers)
        this.changesObserver.observe(this, {
            attributes: true,
            attributeFilter: ['class', 'style', 'dir'],
        })
        for (const cell of cells) {
            this.resizeObserver.observe(cell)
            this.changesObserver.observe(cell, {
                attributes: true,
                attributeFilter: ['class', 'style', 'hidden'],
            })
        }
        this.scheduleDividers()
    }

    private stopDividerObservers(): void {
        this.resizeObserver?.disconnect()
        this.changesObserver?.disconnect()
        this.resizeObserver = undefined
        this.changesObserver = undefined
        if (this.scheduledFrame !== undefined) {
            cancelAnimationFrame(this.scheduledFrame)
            this.scheduledFrame = undefined
        }
    }

    private readonly scheduleDividers = (): void => {
        if (this.scheduledFrame !== undefined) return
        this.scheduledFrame = requestAnimationFrame(() => {
            this.scheduledFrame = undefined
            this.paintDividers()
        })
    }

    private paintDividers(): void {
        const slot = this.contentSlot
        const overlay = this.dividerOverlay
        if (!slot || !overlay) return

        if (!this.hasAttribute('data-dividers')) {
            if (this.paintedDividers[0]().length) this.paintedDividers[1]([])
            this.lastPaint = ''
            return
        }

        const origin = overlay.getBoundingClientRect()
        const cellLayouts = slot
            .assignedElements()
            .map((element) => ({ element, style: getComputedStyle(element) }))
            .filter(
                ({ style }) =>
                    style.display !== 'none' &&
                    style.position !== 'absolute' &&
                    style.position !== 'fixed'
            )
        const hasTextItems = slot
            .assignedNodes()
            .some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())
        const isRegular =
            !hasTextItems &&
            cellLayouts.every(
                ({ style }) =>
                    style.display !== 'contents' &&
                    style.gridColumnStart === 'auto' &&
                    style.gridColumnEnd === 'auto' &&
                    style.gridRowStart === 'auto' &&
                    style.gridRowEnd === 'auto'
            )
        const columns =
            isRegular && cellLayouts.length
                ? resolvedColumnCount(getComputedStyle(this).gridTemplateColumns)
                : 0
        const cells = cellLayouts
            .sort((a, b) => Number(a.style.order) - Number(b.style.order))
            .map(({ element }) => element.getBoundingClientRect())
        const positioned = origin.width && origin.height
            ? dividerLines(cells, columns, this.dividers).map((line): PositionedDivider => {
                  const vertical = line.x1 === line.x2
                  const x = ((line.x1 - origin.left) / origin.width) * 100
                  const y = ((line.y1 - origin.top) / origin.height) * 100
                  const length = vertical
                      ? ((line.y2 - line.y1) / origin.height) * 100
                      : ((line.x2 - line.x1) / origin.width) * 100
                  return {
                      id: line.id,
                      axis: vertical ? 'vertical' : 'horizontal',
                      style: `left:${x}%;top:${y}%;--cb-grid-divider-length:${length}%`,
                  }
              })
            : []
        const paint = JSON.stringify(positioned)
        if (paint === this.lastPaint) return
        this.lastPaint = paint
        this.paintedDividers[1](positioned)
    }
}

export { GridBase }
export type { GridDividers, GridProps } from './GridBase.js'

register('cb-grid', Grid)
