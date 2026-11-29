import { Component, type ComponentProps } from '../../core/Component.js'
import { scalarText } from '../../core/value.js'
import type { FilePickerPresentation } from '../file-picker/FilePickerBase.js'

export type FileQueueStatus = 'pending' | 'uploading' | 'complete' | 'error'

export interface FileQueueItem {
    readonly id: string
    readonly name: string
    readonly file?: File
    readonly thumbnail?: string
    readonly icon?: string
    readonly status?: FileQueueStatus
    /** A value from 0 to 100. Omit while the upload size is unknown. */
    readonly progress?: number
    readonly error?: string
    readonly removable?: boolean
}

export interface FileQueueProps extends ComponentProps {
    items?: readonly FileQueueItem[]
    accept?: string
    multiple?: boolean
    pickerEnabled?: boolean
    pickerPresentation?: FilePickerPresentation
    fileLabel?: string
    fileRequirements?: string
    emptyLabel?: string
    removeLabel?: string
    progressLabel?: string
    pendingLabel?: string
    completeLabel?: string
    failureLabel?: string
}

export interface FileQueueFileRequestDetail {
    readonly files: readonly File[]
    readonly originalEvent?: Event
}

export interface FileQueueRemoveDetail {
    readonly item: FileQueueItem
    readonly id: string
    readonly originalEvent?: Event
}

/** Controlled file queue. The consumer owns validation, uploads, and state changes. */
export abstract class FileQueueBase extends Component<FileQueueProps> {
    static observedAttributes = [
        ...Component.observedAttributes,
        'items',
        'accept',
        'multiple',
        'picker-enabled',
        'picker-presentation',
        'file-label',
        'file-requirements',
        'empty-label',
        'remove-label',
        'progress-label',
        'pending-label',
        'complete-label',
        'failure-label',
    ]

    items: readonly FileQueueItem[] = []
    accept = '*/*'
    multiple = true
    pickerEnabled = true
    pickerPresentation: FilePickerPresentation = 'button'
    fileLabel = 'Choose files'
    fileRequirements = ''
    emptyLabel = 'No files in the queue'
    removeLabel = 'Remove {file}'
    progressLabel = 'Uploading {file}'
    pendingLabel = 'Pending'
    completeLabel = 'Complete'
    failureLabel = 'Upload failed'

    protected queueItems = (): readonly FileQueueItem[] => {
        const ids = new Set<string>()
        if (!Array.isArray(this.items)) return []
        return this.items.filter((item) => {
            if (!item || typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id)) return false
            ids.add(item.id)
            return true
        })
    }

    protected itemLabel(template: string, name: string): string {
        return scalarText(template).replaceAll('{file}', name)
    }

    protected requestFiles = (files: readonly File[], originalEvent?: Event): boolean => {
        if (this.unavailable || !this.pickerEnabled || !files.length) return false
        const detail: FileQueueFileRequestDetail = {
            files: this.multiple ? [...files] : files.slice(0, 1),
            originalEvent,
        }
        this.emit('filesrequest', detail)
        return true
    }

    protected requestRemove = (id: string, originalEvent?: Event): boolean => {
        const item = this.queueItems().find((entry) => entry.id === id)
        if (this.unavailable || !item || item.removable === false) return false
        const detail: FileQueueRemoveDetail = { item, id, originalEvent }
        this.emit('removerequest', detail)
        return true
    }
}
