import { scalarText } from '../../core/value.js'

const spacingScale: Readonly<Record<string, string>> = {
    none: '0',
    xs: 'var(--spacing-xs,4px)',
    s: 'var(--spacing-sm,8px)',
    sm: 'var(--spacing-sm,8px)',
    m: 'var(--spacing-md,14px)',
    md: 'var(--spacing-md,14px)',
    l: 'var(--spacing-lg,16px)',
    lg: 'var(--spacing-lg,16px)',
    xl: 'var(--spacing-xl,24px)',
    '2xl': 'var(--spacing-2xl,32px)',
    '3xl': 'var(--spacing-3xl,48px)',
}

export function layoutSpacing(value: string): string {
    const normalized = scalarText(value)
    const shorthand = normalized.trim().split(/\s+/)
    if (
        shorthand.length <= 4 &&
        shorthand.every((token) => token === '0' || token in spacingScale)
    ) {
        return shorthand.map((token) => spacingScale[token] ?? token).join(' ')
    }
    return spacingScale[normalized] ?? normalized
}
