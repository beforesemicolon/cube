import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { componentStory } from './controls.js'
import { html, type Template } from '../components/core/runtime.js'
import './setup.js'

const meta: Meta = { title: 'Collaboration', tags: ['autodocs'], parameters: { docs: { description: { component: 'Collaboration components with headless bases, themed parts, category initialization and browser clients.' } } } }
export default meta
type Story = StoryObj
const items = [{ id:'one',label:'Primary item' },{ id:'two',label:'Secondary item' },{ id:'three',label:'Disabled item',disabled:true }]
const collaborators = [
    { id:'elson', label:'Elson Correia', initials:'EC', status:'online', statusLabel:'Online', accessibleLabel:'Elson Correia, online' },
    { id:'maya', label:'Maya Adams', initials:'MA', status:'online', statusLabel:'Online', accessibleLabel:'Maya Adams, online' },
    { id:'ana', label:'Ana Martins', initials:'AM', status:'idle', statusLabel:'Idle', accessibleLabel:'Ana Martins, idle' },
    { id:'noah', label:'Noah Williams', initials:'NW', status:'offline', statusLabel:'Offline', accessibleLabel:'Noah Williams, offline' },
    { id:'sofia', label:'Sofia Chen', initials:'SC', status:'online', statusLabel:'Online', accessibleLabel:'Sofia Chen, online' },
]

export const Presence: Story = componentStory('cb-presence', {
    accessibleLabel: 'Active collaborators', items: collaborators, maxVisible: 2, summary: '5 participants',
    overflowLabel: '{count} more participants', emptyLabel: 'No active collaborators',
})

export const RemoteCursor: Story = componentStory('cb-remote-cursor', { label: 'Remote cursor', accessibleLabel: 'Remote cursor canvas' })

export const CommentPin: Story = componentStory('cb-comment-pin', { label: 'Comment pin', accessibleLabel: 'Comment pin canvas' })

export const CommentThread: Story = componentStory('cb-comment-thread', { label: 'Comment thread', items })

export const ActivityFeed: Story = componentStory('cb-activity-feed', {
    accessibleLabel: 'Project activity',
    emptyLabel: 'No activity',
    items: [
        { id: '1', actor: 'Maya Chen', initials: 'MC', description: 'Updated the project', timestamp: '2026-11-29T12:00:00Z', timestampLabel: 'November 29 at 12:00' },
        { id: '2', actor: 'Noah Williams', initials: 'NW', description: 'Created the project', timestamp: '2026-11-28T09:00:00Z', timestampLabel: 'November 28 at 09:00' },
    ],
})

function chatExample(template: Template): HTMLElement {
    const root = document.createElement('div')
    root.style.cssText = 'padding:12px;background:var(--color-surface,#fff);color:var(--color-foreground,#20262b)'

    template.render(root)
    root.querySelector('form')?.addEventListener('submit', event => event.preventDefault())
    return root
}

export const ChatBubble: Story = {
    render: () => chatExample(html`
        <div style="max-inline-size:38rem; display:grid; gap:16px">
            <cb-chat-bubble data-story-component>
                Could you send the updated delivery date?
                <time slot="meta" datetime="2026-12-16T14:10:00Z">2:10 PM</time>
                <cb-button slot="actions" variant="ghost" icon="copy" icon-only accessible-label="Copy message"></cb-button>
            </cb-chat-bubble>
            <cb-chat-bubble direction="outgoing">
                It will arrive on Friday.
                <time slot="meta" datetime="2026-12-16T14:11:00Z">2:11 PM</time>
            </cb-chat-bubble>
        </div>`),
}

export const ChatInput: Story = {
    render: () => chatExample(html`
        <form style="max-inline-size:38rem; margin-block-start:12rem">
            <cb-chat-input data-story-component accessible-label="Message composer"
                actions='[{"id":"attach","label":"Attach a file","icon":"paperclip"},{"id":"spellcheck","label":"Check spelling"},{"id":"record","label":"Record audio","icon":"file-audio","disabled":true}]'
                attachments='[{"id":"brief","name":"Project brief.pdf","type":"PDF","icon":"file","removeLabel":"Remove Project brief.pdf"}]'
                mentions='[{"id":"ana","name":"Ana Silva","group":"People","description":"Project manager","icon":"person"},{"id":"roadmap","name":"Roadmap","group":"Projects","description":"Q1 planning"}]'>
                <cb-textarea accessible-label="Message" name="message" placeholder="Write a message…" rows="3" max-rows="7"></cb-textarea>
                <cb-button slot="actions" variant="ghost" label="Use template"></cb-button>
                <cb-button slot="submit" type="submit" variant="primary" label="Send" icon="arrow-up" icon-only></cb-button>
            </cb-chat-input>
        </form>`),
}

export const ChatSuggestions: Story = {
    render: () => chatExample(html`
        <cb-chat-suggestions data-story-component label="Suggested prompts" style="max-inline-size:38rem">
            <cb-button label="Summarize this conversation" variant="secondary" wrap></cb-button>
            <cb-button label="Draft a reply" variant="secondary" wrap></cb-button>
            <cb-button label="List the next steps" variant="secondary" wrap></cb-button>
        </cb-chat-suggestions>`),
}
