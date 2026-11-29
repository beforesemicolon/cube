import { register } from '../../core/Component.js'
import { html, is, pick, repeat, when, type Template } from '../../core/runtime.js'
import {
    fileThumbnailIcon,
    fileThumbnailUrl,
    supportsLocalImagePreview,
} from '../../data-display/file-browser/file-thumbnail.js'
import '../file-picker/index.js'
import { FileQueueBase, type FileQueueItem } from './FileQueueBase.js'
import stylesheet from './styles.css?inline'

interface PickerChangeDetail {
    readonly files: readonly File[]
    readonly originalEvent?: Event
}

export class FileQueue extends FileQueueBase {
    stylesheet = stylesheet
    private readonly objectUrls = new Map<File, string>()

    render(): Template {
        return html`
            ${when(this.props.pickerEnabled, this.pickerTemplate)}
            ${when(
                pick(this.queueItems, 'length'),
                () => html`<ul part="items" aria-label="${this.accessibleName}">
                    ${repeat(this.queueItems, this.itemTemplate, { key: (item) => item.id })}
                </ul>`,
                () => html`<p part="empty">${this.props.emptyLabel}</p>`
            )}
        `
    }

    protected syncView(): void {
        const files = new Set(this.queueItems().map((item) => item.file))
        for (const [file, url] of this.objectUrls) {
            if (!files.has(file)) {
                URL.revokeObjectURL(url)
                this.objectUrls.delete(file)
            }
        }
    }

    protected unmount(): void {
        for (const url of this.objectUrls.values()) URL.revokeObjectURL(url)
        this.objectUrls.clear()
    }

    private pickerTemplate = (): Template => html`<cb-file-picker
        part="picker"
        file-label="${this.props.fileLabel}"
        file-requirements="${this.props.fileRequirements}"
        accessible-label="${this.props.fileLabel}"
        presentation="${this.props.pickerPresentation}"
        accept="${this.props.accept}"
        multiple="${this.props.multiple}"
        disabled="${() => this.unavailable}"
        icon="upload"
        onchange="${this.handleFiles}"
    ></cb-file-picker>`

    private handleFiles = (event: CustomEvent<PickerChangeDetail>): void => {
        event.stopPropagation()
        this.requestFiles(event.detail.files, event.detail.originalEvent ?? event)
    }

    private itemTemplate = (item: FileQueueItem): Template => {
        const name = item.name || item.file?.name || item.id
        const progress = typeof item.progress === 'number' && Number.isFinite(item.progress)
            ? Math.max(0, Math.min(100, item.progress))
            : null
        const status = item.status ?? 'pending'
        return html`<li part="item" data-status="${status}">
            <cb-image
                part="thumbnail"
                src="${this.preview(item)}"
                fallback-icon="${item.icon || fileThumbnailIcon(name)}"
                alt=""
                loading="lazy"
                variant="thumbnail"
                onerror="${(event: Event) => event.stopPropagation()}"
            ></cb-image>
            <div part="details">
                <span part="name" title="${name}">${name}</span>
                ${when(is(status, 'pending'), html`<span part="status">${this.props.pendingLabel}</span>`)}
                ${when(is(status, 'uploading'), html`<cb-progress
                    part="progress"
                    exportparts="meter:progress-meter"
                    progress="${progress ?? 0}"
                    indeterminate="${progress === null}"
                    accessible-label="${() => this.itemLabel(this.progressLabel, name)}"
                ></cb-progress>`)}
                ${when(is(status, 'complete'), html`<span part="status">${this.props.completeLabel}</span>`)}
                ${when(is(status, 'error'), html`<span part="error">${item.error || this.props.failureLabel}</span>`)}
            </div>
            ${when(item.removable !== false, html`<cb-button
                part="remove"
                icon="close"
                icon-only
                size="sm"
                variant="ghost"
                accessible-label="${() => this.itemLabel(this.removeLabel, name)}"
                disabled="${() => this.unavailable}"
                onaction="${(event: Event) => {
                    event.stopPropagation()
                    this.requestRemove(item.id, event)
                }}"
            ></cb-button>`)}
        </li>`
    }

    private preview(item: FileQueueItem): string {
        const thumbnail = fileThumbnailUrl(item.thumbnail, this.baseURI, item.file?.name || item.name)
        if (thumbnail) return thumbnail
        const file = item.file
        if (
            !(file instanceof File) ||
            !supportsLocalImagePreview(file) ||
            typeof URL.createObjectURL !== 'function'
        ) return ''
        const existing = this.objectUrls.get(file)
        if (existing) return existing
        const url = URL.createObjectURL(file)
        this.objectUrls.set(file, url)
        return url
    }
}

export { FileQueueBase }
export type {
    FileQueueFileRequestDetail,
    FileQueueItem,
    FileQueueProps,
    FileQueueRemoveDetail,
    FileQueueStatus,
} from './FileQueueBase.js'

register('cb-file-queue', FileQueue)
