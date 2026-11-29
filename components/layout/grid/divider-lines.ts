import type { GridDividers } from './GridBase.js'

type GridCell = Pick<DOMRectReadOnly, 'left' | 'right' | 'top' | 'bottom'>

export interface DividerLine {
    id: string
    x1: number
    y1: number
    x2: number
    y2: number
}

const insetRatio = 0.075

/**
 * Use resolved columns and logical cell order to find neighbors. Using cell
 * positions for the marks keeps the gaps correct for unequal tracks and RTL.
 */
export function dividerLines(
    cells: readonly GridCell[],
    columnCount: number,
    mode: GridDividers
): DividerLine[] {
    if (columnCount < 1 || cells.length < 2 || mode === 'none') return []
    const dividers: DividerLine[] = []
    const vertical = mode === 'vertical' || mode === 'both'
    const horizontal = mode === 'horizontal' || mode === 'both'

    for (let start = 0; start < cells.length; start += columnCount) {
        const row = cells.slice(start, start + columnCount)
        const below = cells.slice(start + columnCount, start + 2 * columnCount)
        const top = Math.min(...row.map((cell) => cell.top))
        const bottom = Math.max(...row.map((cell) => cell.bottom))
        const verticalInset = (bottom - top) * insetRatio

        if (vertical) {
            const sorted = [...row].sort(
                (first, second) => first.left - second.left
            )
            for (let index = 1; index < sorted.length; index++) {
                const previous = sorted[index - 1]
                const current = sorted[index]
                if (current.left < previous.right) continue
                const midpoint = (previous.right + current.left) / 2
                dividers.push({
                    id: `vertical-${start}-${index}`,
                    x1: midpoint,
                    y1: top + verticalInset,
                    x2: midpoint,
                    y2: bottom - verticalInset,
                })
            }
        }

        if (horizontal && below.length) {
            const belowTop = Math.min(...below.map((cell) => cell.top))
            if (belowTop < bottom) continue
            const midpoint = (bottom + belowTop) / 2
            for (const [index, cell] of row.entries()) {
                const neighbor = below[index]
                if (!neighbor) continue
                const left = Math.max(cell.left, neighbor.left)
                const right = Math.min(cell.right, neighbor.right)
                if (right <= left) continue
                const inset = (right - left) * insetRatio
                dividers.push({
                    id: `horizontal-${start}-${index}`,
                    x1: left + inset,
                    y1: midpoint,
                    x2: right - inset,
                    y2: midpoint,
                })
            }
        }
    }
    return dividers
}

/** Resolved Grid tracks are serialized in px even for repeat(auto-fit, …). */
export function resolvedColumnCount(computedTracks: string): number {
    return computedTracks
        .replace(/\[[^\]]*\]/g, '')
        .trim()
        .split(/\s+/)
        .filter((track) => /^\d+(?:\.\d+)?px$/.test(track)).length
}
