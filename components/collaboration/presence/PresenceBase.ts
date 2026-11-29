import { Component, type ComponentProps } from '../../core/Component.js'
import { bool, finite, scalarText } from '../../core/value.js'
import type { AvatarStatus } from '../../data-display/avatar/AvatarBase.js'

export interface PresenceItem {
    id: string
    label: string
    accessibleLabel?: string
    description?: string
    src?: string
    initials?: string
    color?: string
    status?: AvatarStatus
    statusLabel?: string
    disabled?: boolean
    removable?: boolean
    removeLabel?: string
}

export interface PresenceSelectionDetail {
    readonly item: PresenceItem
    readonly value: string
    readonly originalEvent?: Event
}

export interface PresenceProps extends ComponentProps {
    items?: readonly PresenceItem[]
    maxVisible?: number
    summary?: string
    overflowLabel?: string
    emptyLabel?: string
    selection?: boolean
    choices?: readonly PresenceItem[]
    addLabel?: string
    removeLabel?: string
}

/** Headless collaborator-list behavior shared by Presence renderers. */
export abstract class PresenceBase extends Component<PresenceProps> {
    static observedAttributes = [
        ...Component.observedAttributes,
        'items', 'max-visible', 'summary', 'overflow-label', 'empty-label',
        'selection', 'choices', 'add-label', 'remove-label',
    ]

    items: readonly PresenceItem[] = []
    maxVisible = 2
    summary = ''
    overflowLabel = ''
    emptyLabel = ''
    selection = false
    choices: readonly PresenceItem[] = []
    addLabel = ''
    removeLabel = ''

    get presenceItems(): readonly PresenceItem[] { return Array.isArray(this.items) ? this.items : [] }
    get visibleItems(): readonly PresenceItem[] { return this.presenceItems.slice(0, Math.max(1, Math.floor(finite(this.maxVisible, 2)))) }
    get hiddenItems(): readonly PresenceItem[] { return this.presenceItems.slice(this.visibleItems.length) }
    get summaryText(): string { return scalarText(this.summary) }
    get emptyText(): string { return scalarText(this.emptyLabel) }
    get presenceLabel(): string { return this.accessibleName() }
    overflowText(count = this.hiddenItems.length): string {
        return scalarText(this.overflowLabel).replaceAll('{count}', String(count)) || `+${count}`
    }

    protected availableChoices = (): readonly PresenceItem[] => {
        if (!Array.isArray(this.choices)) return []
        const seen = new Set(this.presenceItems.map(({ id }) => id))
        return this.choices.filter(({ id }) => {
            if (!id || seen.has(id)) return false
            seen.add(id)
            return true
        })
    }

    protected canRemove(item: PresenceItem): boolean {
        return bool(this.selection) && item.removable !== false
    }

    protected itemRemoveLabel(item: PresenceItem): string {
        const name = item.accessibleLabel?.trim() || item.label
        const template = scalarText(this.removeLabel).trim() || 'Remove {item}'
        return scalarText(item.removeLabel).trim() || template.replaceAll('{item}', name)
    }

    addChoice(id: string, originalEvent?: Event): boolean {
        const item = this.availableChoices().find((choice) => choice.id === id)
        if (!bool(this.selection) || this.unavailable || !item || item.disabled) return false
        const detail: PresenceSelectionDetail = { item, value: id, originalEvent }
        if (!this.request('beforeadd', detail)) return false
        this.emit('add', detail)
        return true
    }

    removeSelection(id: string, originalEvent?: Event): boolean {
        const item = this.presenceItems.find((candidate) => candidate.id === id)
        if (this.unavailable || !item || !this.canRemove(item) || item.disabled) return false
        const detail: PresenceSelectionDetail = { item, value: id, originalEvent }
        if (!this.request('beforeremove', detail)) return false
        this.emit('remove', detail)
        return true
    }

    activate(item: PresenceItem, originalEvent?: Event): boolean {
        if (this.unavailable || item.disabled) return false
        const detail = { item, value: item.id, originalEvent }
        if (!this.request('beforeaction', detail)) return false
        this.emit('action', detail)
        return true
    }

    activateOverflow(originalEvent?: Event): boolean {
        if (this.unavailable || !this.hiddenItems.length) return false
        const detail = { items: this.hiddenItems, count: this.hiddenItems.length, originalEvent }
        if (!this.request('beforeoverflow', detail)) return false
        this.emit('overflow', detail)
        return true
    }
}
