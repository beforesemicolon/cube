import { Component, type ComponentProps } from '../../core/Component.js'
import type { Template } from '../../core/runtime.js'

export interface ActivityFeedItem {
    id: string
    actor?: string
    avatarSrc?: string
    initials?: string
    timestamp?: string
    timestampLabel?: string
    description?: string
    renderDescription?: () => Template | Node | string
}

export interface ActivityFeedProps extends ComponentProps {
    items?: readonly ActivityFeedItem[]
    emptyLabel?: string
}

/** An ordered, read-only stream of activity supplied by the application. */
export abstract class ActivityFeedBase extends Component<ActivityFeedProps> {
    static observedAttributes = [...Component.observedAttributes, 'items', 'empty-label']
    items: readonly ActivityFeedItem[] = []
    emptyLabel = ''

    protected activityItems = (): readonly ActivityFeedItem[] =>
        Array.isArray(this.items) ? this.items : []

    protected hasItems = (): boolean => this.activityItems().length > 0
}
