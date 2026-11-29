import { safeHref } from '../../core/url.js'

const imageExtensions = new Set([
    'apng', 'avif', 'bmp', 'gif', 'ico', 'jfif', 'jpeg', 'jpg', 'png', 'svg',
    'webp',
])
const imageMimeTypes = new Set([
    'image/apng', 'image/avif', 'image/bmp', 'image/gif', 'image/jpeg',
    'image/png', 'image/svg+xml', 'image/vnd.microsoft.icon', 'image/webp',
    'image/x-icon',
])
const fileIcons: ReadonlyArray<readonly [string, ReadonlySet<string>]> = [
    ['file-earmark-pdf', new Set(['pdf'])],
    ['file-earmark-text', new Set(['doc', 'docx', 'odt', 'pages', 'rtf', 'txt', 'log'])],
    ['table', new Set(['csv', 'numbers', 'ods', 'tsv', 'xls', 'xlsx', 'xlsm'])],
    ['palette', new Set(['ai', 'eps', 'fig', 'indd', 'psb', 'psd', 'sketch', 'xd'])],
    ['archive', new Set(['7z', 'bz2', 'gz', 'rar', 'tar', 'tgz', 'xz', 'zip'])],
    ['file-audio', new Set(['aac', 'aiff', 'flac', 'm4a', 'mp3', 'ogg', 'opus', 'wav'])],
    ['file-video', new Set(['avi', 'm4v', 'mkv', 'mov', 'mp4', 'mpeg', 'mpg', 'ogv', 'webm'])],
    ['file-earmark-code', new Set([
        'c', 'cpp', 'css', 'go', 'h', 'htm', 'html', 'java', 'js', 'json',
        'jsx', 'md', 'mjs', 'php', 'py', 'rb', 'rs', 'sh', 'sql', 'ts',
        'tsx', 'xml', 'yaml', 'yml',
    ])],
    ['file-presentation', new Set(['key', 'odp', 'ppt', 'pptx'])],
    ['image', new Set([...imageExtensions, 'dng', 'heic', 'heif', 'raw', 'tif', 'tiff'])],
]

function extensionOf(name: string): string {
    return /\.([a-z0-9]+)$/i.exec(name.trim())?.[1]?.toLowerCase() ?? ''
}

function iconForExtension(extension: string): string | undefined {
    return fileIcons.find(([, extensions]) => extensions.has(extension))?.[0]
}

export function fileThumbnailIcon(name: string, type: 'file' | 'folder' = 'file'): string {
    return type === 'folder' ? 'folder' : iconForExtension(extensionOf(name)) ?? 'file'
}

export function supportsLocalImagePreview(file: File): boolean {
    const extension = extensionOf(file.name)
    if (extension && iconForExtension(extension)) return imageExtensions.has(extension)
    return imageMimeTypes.has(file.type.toLowerCase())
}

/** Accept an explicit image URL, including extensionless generated previews. */
export function fileThumbnailUrl(
    value: string | undefined,
    base: string,
    filename = ''
): string {
    const safe = safeHref(value, base)
    if (!safe) return ''
    const url = new URL(safe, base)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
    const suffix = extensionOf(url.pathname)
    const unsupportedOriginal =
        suffix && (iconForExtension(suffix) || suffix === extensionOf(filename))
    return unsupportedOriginal && !imageExtensions.has(suffix) ? '' : safe
}
