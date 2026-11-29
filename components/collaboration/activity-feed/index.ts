import { register } from '../../core/Component.js'
import { html, repeat, when, type Template } from '../../core/runtime.js'
import { ActivityFeedBase } from './ActivityFeedBase.js'
import stylesheet from './styles.css?inline'

export class ActivityFeed extends ActivityFeedBase {
    stylesheet = stylesheet

    render(): Template {
        return html`${when(this.hasItems, html`<ol part="list" role="list" aria-label="${this.accessibleName}">
            ${repeat(
                this.activityItems,
                (item) => html`<li part="item">
                    <span part="avatar" aria-hidden="true">
                        <cb-avatar size="xs" name="${item.actor ?? ''}" src="${item.avatarSrc ?? ''}"
                            initials="${item.initials ?? ''}"></cb-avatar>
                    </span>
                    <div part="body">
                        ${when(item.actor || item.timestamp || item.timestampLabel, html`<div part="metadata">
                            ${when(item.actor, html`<span part="actor">${item.actor}</span>`)}
                            ${when(item.timestamp || item.timestampLabel, html`<span part="time-group">
                                ${when(item.actor, html`<span part="separator" aria-hidden="true">·</span>`)}
                                <time part="timestamp" datetime="${item.timestamp || null}">${item.timestampLabel || item.timestamp}</time>
                            </span>`)}
                        </div>`)}
                        ${when(item.description || item.renderDescription, () => html`<div part="description">
                            ${item.renderDescription ? item.renderDescription() : item.description}
                        </div>`)}
                    </div>
                </li>`,
                { key: (item) => item.id }
            )}
        </ol>`, html`<div part="empty">${this.props.emptyLabel}</div>`)}`
    }
}

export { ActivityFeedBase }
export type { ActivityFeedItem, ActivityFeedProps } from './ActivityFeedBase.js'
register('cb-activity-feed', ActivityFeed)
