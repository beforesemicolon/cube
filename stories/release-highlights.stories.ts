import type { Meta, StoryObj } from '@storybook/web-components-vite'
import type { PresenceItem, PresenceSelectionDetail } from '../components/collaboration/presence/base.js'
import type { ActionItem } from '../components/core/items.js'
import type { EditableListRenderer } from '../components/form/editable-list/base.js'
import type { FileQueueFileRequestDetail, FileQueueItem, FileQueueRemoveDetail } from '../components/form/file-queue/base.js'
import { html, state } from '../components/core/runtime.js'
import './setup.js'

const meta = {
    title: 'What’s new in 1.4',
    parameters: { layout: 'padded' },
} satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

const members: readonly PresenceItem[] = [
    { id: 'maya', label: 'Maya Chen', initials: 'MC', description: 'maya@example.com', removable: false },
    { id: 'ana', label: 'Ana Martins', initials: 'AM', description: 'ana@example.com' },
    { id: 'noah', label: 'Noah Williams', initials: 'NW', description: 'noah@example.com' },
]

const renderMilestone: EditableListRenderer = ({ label }) => html`
    <cb-row gap="8px" align-items="center">
        <cb-icon name="check-square" aria-hidden="true"></cb-icon>
        <span>${label}</span>
    </cb-row>
`

export const ProjectWorkspace: Story = {
    name: 'Project workspace',
    parameters: { docs: { description: { story: 'Scroll the page body to keep the action bar in place. Add or remove teammates, edit a milestone, and collapse or resize the activity panel. This demo stores changes in memory only.' } } },
    render: () => {
        const [team, setTeam] = state<readonly PresenceItem[]>(members.slice(0, 2))
        const [status, setStatus] = state('No changes yet')
        const onAdd = (event: CustomEvent<PresenceSelectionDetail>): void => {
            setTeam([...team(), event.detail.item])
            setStatus(`Added ${event.detail.item.label}`)
        }
        const onRemove = (event: CustomEvent<PresenceSelectionDetail>): void => {
            setTeam(team().filter(({ id }) => id !== event.detail.value))
            setStatus(`Removed ${event.detail.item.label}`)
        }
        const root = document.createElement('div')
        root.style.cssText = 'max-inline-size:1100px;margin-inline:auto'
        html`
            <cb-page accessible-label="Project workspace" height="400px" style="border:1px solid var(--color-border);border-radius:var(--radius-lg)">
                <cb-row slot="action-bar" padding="12px 16px" gap="12px" justify="space-between" align-items="center" wrap>
                    <cb-heading size="sm" label="Studio launch"></cb-heading>
                    <cb-button variant="inline" size="sm" label="Reset team" onaction=${() => {
                        setTeam(members.slice(0, 2))
                        setStatus('Team reset')
                    }}></cb-button>
                </cb-row>
                <cb-row gap="0" style="min-inline-size:0;flex-wrap:wrap">
                    <cb-col padding="20px" gap="20px" style="flex:1 1 330px;min-inline-size:0">
                        <cb-heading size="sm" label="Overview"></cb-heading>
                        <cb-key-value-pairs accessible-label="Project summary" columns=${2} items=${[
                            { id: 'status', label: 'Status', value: 'In progress' },
                            { id: 'owner', label: 'Owner', value: 'Maya Chen' },
                            { id: 'date', label: 'Target date', value: 'December 8' },
                            { id: 'branch', label: 'Environment', value: 'Preview' },
                        ]}></cb-key-value-pairs>
                        <cb-heading size="sm" label="Team"></cb-heading>
                        <cb-presence accessible-label="Project team" selection="true" max-visible="4"
                            items=${team} choices=${members} add-label="Add teammate" onadd=${onAdd} onremove=${onRemove}></cb-presence>
                        <span role="status">${status}</span>
                        <cb-heading size="sm" label="Milestones"></cb-heading>
                        <cb-editable-list accessible-label="Project milestones" allow-reorder="false" input-label="Milestone" add-label="Add milestone" edit-label="Edit milestone" remove-label="Remove milestone"
                            items=${[
                                { id: 'review', label: 'Review launch copy' },
                                { id: 'assets', label: 'Approve product photography' },
                                { id: 'publish', label: 'Publish the studio site' },
                            ]} render-item=${renderMilestone}></cb-editable-list>
                    </cb-col>
                    <cb-resizable-panel label="Activity" accessible-label="Activity panel" collapsible="true" value="290" min="200" max="400" collapse-at="640" resize-label="Resize activity panel">
                        <cb-activity-feed accessible-label="Recent activity" items=${[
                            { id: '1', actor: 'Ana Martins', initials: 'AM', description: 'Approved the launch assets', timestamp: '2026-11-29T12:00:00Z', timestampLabel: 'Nov 29 at 12:00' },
                            { id: '2', actor: 'Maya Chen', initials: 'MC', description: 'Created the project', timestamp: '2026-11-28T09:00:00Z', timestampLabel: 'Nov 28 at 09:00' },
                        ]}></cb-activity-feed>
                    </cb-resizable-panel>
                </cb-row>
            </cb-page>
        `.render(root)
        return root
    },
}

const commands: readonly ActionItem[] = [
    { id: 'preview', label: 'Preview files', icon: 'eye', shortcut: 'Shift+P' },
    { id: 'refresh', label: 'Refresh list', icon: 'arrow-clockwise', shortcut: 'Shift+R' },
]

const exampleQueue: readonly FileQueueItem[] = [
    { id: 'complete', name: 'Brand guide.pdf', status: 'complete' },
    { id: 'uploading', name: 'Cover artwork.psd', status: 'uploading', progress: 62 },
    { id: 'error', name: 'Product archive.zip', status: 'error', error: 'This file exceeds the upload limit.' },
]

export const FileWorkflow: Story = {
    name: 'Files and command shortcuts',
    parameters: { docs: { description: { story: 'Open Actions to see Cube shortcut indicators, compare image previews with type icons, and pick or remove files in the controlled queue. Selected files stay in the browser and are not uploaded. Shortcut labels are examples; this story does not register global key bindings.' } } },
    render: () => {
        const [queue, setQueue] = state<readonly FileQueueItem[]>(exampleQueue)
        const [lastAction, setLastAction] = state('Choose an action to see its result.')
        let nextId = 0
        const onFiles = (event: CustomEvent<FileQueueFileRequestDetail>): void => {
            setQueue([...queue(), ...event.detail.files.map((file): FileQueueItem => ({
                id: `local-${++nextId}`, name: file.name, status: 'pending',
            }))])
        }
        const onRemove = (event: CustomEvent<FileQueueRemoveDetail>): void => {
            setQueue(queue().filter(({ id }) => id !== event.detail.id))
        }
        const onAction = (event: CustomEvent<{ value: string }>): void => {
            const command = commands.find(({ id }) => id === event.detail.value)
            if (command?.label) setLastAction(`Selected: ${command.label}`)
        }
        const root = document.createElement('div')
        root.style.cssText = 'max-inline-size:1100px;margin-inline:auto'
        html`
            <cb-col gap="20px">
                <cb-row gap="16px" align-items="center" wrap>
                    <cb-dropdown label="Actions" items=${commands} onchange=${onAction}></cb-dropdown>
                    <span role="status">${lastAction}</span>
                </cb-row>
                <cb-grid columns="repeat(auto-fit,minmax(min(100%,340px),1fr))" gap="24px" dividers="both">
                    <cb-col gap="12px" padding="12px">
                        <cb-heading label="File previews" size="sm"></cb-heading>
                        <cb-file-browser accessible-label="Example files" view="grid" search-label="Find a file" search-placeholder="Find a file" grid-view-label="Grid view" table-view-label="Table view" entries=${[
                            { id: 'cover', name: 'Cover.svg', type: 'file', thumbnail: new URL('./poster.svg', document.baseURI).href },
                            { id: 'source', name: 'Artwork.psd', type: 'file' },
                            { id: 'pdf', name: 'Brand guide.pdf', type: 'file' },
                            { id: 'archive', name: 'Archive.zip', type: 'file' },
                        ]}></cb-file-browser>
                    </cb-col>
                    <cb-col gap="12px" padding="12px">
                        <cb-heading label="Upload queue" size="sm"></cb-heading>
                        <span>Try selecting a file. Nothing is sent.</span>
                        <cb-file-queue accessible-label="Example upload queue" items=${queue} multiple="true"
                            onfilesrequest=${onFiles} onremoverequest=${onRemove}></cb-file-queue>
                        <cb-button variant="inline" size="sm" label="Reset queue" onaction=${() => setQueue(exampleQueue)}></cb-button>
                    </cb-col>
                </cb-grid>
            </cb-col>
        `.render(root)
        return root
    },
}
