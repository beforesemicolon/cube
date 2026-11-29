import { register } from '../../core/Component.js'
import componentStylesheet from './styles.css?inline'
import { isNot, is, or, type Template, html, repeat, when } from '../../core/runtime.js'

import { scalarText } from '../../core/value.js'
import type { ActionItem } from '../../core/items.js'
import type { AvatarRemoveDetail } from '../../data-display/avatar/AvatarBase.js'
import { PresenceBase, type PresenceItem } from './PresenceBase.js'

export class Presence extends PresenceBase {
    stylesheet = componentStylesheet

    render(): Template {
        return html`<div part="presence root" role="group" aria-label=${() => this.presenceLabel || null}>
            ${when(this.props.selection, this.selectionList, this.presenceList)}
            <span part="summary" hidden=${isNot(() => this.summaryText)}>${() => this.summaryText}</span>
            <span part="empty" role="status" hidden=${or(is(() => this.presenceItems.length), isNot(() => this.emptyText))}>${() => this.emptyText}</span>
        </div>`
    }

    private presenceList = (): Template =>
        html`<ul part="list participants" hidden=${isNot(() => this.presenceItems.length)}>
                ${repeat(() => this.visibleItems, item => html`<li part="member">
                    <cb-button part="participant" exportparts="control:participant-control,label:participant-label,button-label:participant-label,icon:participant-icon,description:participant-description" disabled=${or(() => this.unavailable, is(item.disabled, true))}
                        value=${item.id} accessible-label=${() => item.accessibleLabel?.trim() || item.label}
                        onaction=${(event: Event) => { event.stopPropagation(); this.activate(item,event); }}>
                        <cb-avatar part="avatar" name=${() => item.label} src=${() => item.src ?? ''}
                            initials=${() => item.initials ?? ''} color=${() => item.color ?? ''}
                            status=${() => item.status ?? 'none'} status-label=${() => item.statusLabel ?? ''} size="sm" decorative></cb-avatar>
                    </cb-button></li>`, {key: item => item.id})}
                ${when(() => this.hiddenItems.length > 0, () => html`<li part="member overflow-member">
                    <cb-button part="participant overflow" exportparts="control:participant-control,label:participant-label,button-label:participant-label,icon:participant-icon,description:participant-description,control:overflow-control,label:overflow-label,button-label:overflow-label,icon:overflow-icon,description:overflow-description" disabled=${() => this.unavailable}
                        accessible-label=${() => this.overflowText(this.hiddenItems.length)}
                        onaction=${(event: Event) => { event.stopPropagation(); this.activateOverflow(event); }}>
                        <cb-avatar part="avatar overflow-avatar" initials=${() => `+${this.hiddenItems.length}`} size="sm" decorative></cb-avatar>
                    </cb-button></li>`)}
            </ul>`

    private selectionList = (): Template =>
        html`<ul part="list selections">
            ${repeat(() => this.presenceItems, item => html`
                <li part="selected-member">
                    <cb-avatar
                        part="avatar selected-avatar"
                        name=${item.label}
                        accessible-label=${item.accessibleLabel}
                        src=${item.src}
                        initials=${item.initials}
                        color=${item.color}
                        status=${item.status}
                        status-label=${item.statusLabel}
                        size="sm"
                        removable=${() => this.canRemove(item)}
                        remove-label=${() => this.itemRemoveLabel(item)}
                        disabled=${or(() => this.unavailable, item.disabled)}
                        onbeforeremove=${(event: Event) => event.stopPropagation()}
                        onremove=${(event: CustomEvent<AvatarRemoveDetail>) => {
                            event.stopPropagation()
                            this.removeSelection(item.id, event.detail.originalEvent)
                        }}
                    ></cb-avatar>
                </li>`, { key: (item) => item.id })}
            <li part="add-member">
                <cb-dropdown
                    part="add-picker"
                    icon="plus"
                    icon-only
                    size="sm"
                    variant="ghost"
                    accessible-label=${this.addPickerLabel}
                    items=${this.pickerItems}
                    disabled=${or(() => this.unavailable, this.noEnabledChoices)}
                    onchange=${(event: CustomEvent<{ value: string; originalEvent: Event }>) => {
                        event.stopPropagation()
                        this.addChoice(event.detail.value, event.detail.originalEvent)
                    }}
                ></cb-dropdown>
            </li>
        </ul>`

    private addPickerLabel = (): string => scalarText(this.addLabel).trim() || 'Add participant'
    private noEnabledChoices = (): boolean =>
        !this.availableChoices().some((item) => !item.disabled)
    private pickerItems = (): ActionItem[] =>
        this.availableChoices().map((item) => ({
            id: item.id,
            label: item.accessibleLabel?.trim() || [item.label, item.description].filter(Boolean).join(', '),
            disabled: item.disabled,
            renderItem: () => this.pickerRow(item),
        }))

    private pickerRow(item: PresenceItem): Template {
        return html`<span part="choice" style="display:flex;align-items:center;min-inline-size:0;gap:var(--spacing-sm,8px);padding:var(--spacing-xs,4px) var(--spacing-sm,8px)">
            <cb-avatar
                part="choice-avatar"
                name=${item.label}
                src=${item.src}
                initials=${item.initials}
                color=${item.color}
                size="xs"
                decorative
            ></cb-avatar>
            <span part="choice-copy" style="display:grid;min-inline-size:0;text-align:start;overflow-wrap:anywhere">
                <span part="choice-label">${item.label}</span>
                ${when(item.description, () => html`<span part="choice-description" style="color:var(--color-muted-foreground);font-size:var(--component-caption-font-size,11px)">${item.description}</span>`)}
            </span>
        </span>`
    }
}
export { PresenceBase };
export type { PresenceItem, PresenceProps, PresenceSelectionDetail } from './PresenceBase.js';

register('cb-presence', Presence)
