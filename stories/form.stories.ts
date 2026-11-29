import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { componentStory } from './controls.js'
import './setup.js'

const meta: Meta = {
    title: 'Form',
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Form components with headless bases, themed parts, category initialization and browser clients.',
            },
        },
    },
}
export default meta
type Story = StoryObj
const items = [
    { id: 'one', label: 'Primary item' },
    { id: 'two', label: 'Secondary item' },
    { id: 'three', label: 'Disabled item', disabled: true },
]

export const VerificationCode: Story = componentStory('cb-verification-code', {
    label: 'Verification code', accessibleLabel: 'Verification code', name: 'otp_code',
    length: 6, mode: 'numeric', pin: false, autocomplete: 'one-time-code', value: '', required: true,
})

export const TextInput: Story = componentStory('cb-text-input', {
    label: 'Text input',
    value: '12 px',
    placeholder: 'Text input',
})

export const Textarea: Story = componentStory('cb-textarea', {
    label: 'Textarea',
    value: 'Editable content',
})

export const RichTextEditor: Story = componentStory('cb-rich-text-editor', {
    accessibleLabel: 'Rich text',
    label: 'Rich text editor',
    value: 'A <strong>small</strong> rich text editor',
    variant: 'inline',
    placeholder: 'Write something…',
    toolbarLabel: 'Text formatting',
    boldLabel: 'Bold',
    italicLabel: 'Italic',
    underlineLabel: 'Underline',
    strikethroughLabel: 'Strikethrough',
    superscriptLabel: 'Superscript',
    subscriptLabel: 'Subscript',
})

export const RichTextToolbar: Story = componentStory('cb-rich-text-toolbar', {
    accessibleLabel: 'Text formatting',
    activeFormats: ['bold'],
    boldLabel: 'Bold',
    italicLabel: 'Italic',
    underlineLabel: 'Underline',
    strikethroughLabel: 'Strikethrough',
    superscriptLabel: 'Superscript',
    subscriptLabel: 'Subscript',
})

export const NumberInput: Story = componentStory('cb-number-input', {
    label: 'Number input',
    value: 24,
    min: 0,
    max: 100,
    step: 1,
})

export const UnitInput: Story = componentStory('cb-unit-input', {
    label: 'Unit input',
    value: 24,
    min: 0,
    max: 100,
    step: 1,
    unit: 'px',
    units: [
        { value: 'px', label: 'px' },
        { value: '%', label: '%' },
        { value: 'rem', label: 'rem' },
        { value: 'vw', label: 'vw' },
    ],
    unitLabel: 'Unit',
})

export const CssValueInput: Story = componentStory('cb-css-value-input', {
    label: 'Width', accessibleLabel: 'Width', cssProperty: 'width', value: 'min(100%, 720px)',
    units: ['px', '%', 'em', 'rem', 'vw', 'vh'], defaultUnit: 'px', unitLabel: 'Width unit', argumentLabel: 'Width value {index}',
    suggestions: ['auto', 'fit-content', 'min-content', 'max-content', 'stretch', 'min()', 'max()', 'clamp()', 'calc()', 'var()'],
})

export const Combobox: Story = componentStory('cb-combobox', {
    variant: 'secondary',
    caretPosition: 'end',
    label: 'Font family',
    placeholder: 'Choose fonts',
    toggleLabel: 'Toggle options',
    removeLabel: 'Remove {label}',
    multi: true,
    allowCustom: false,
    value: ['inter', 'source-sans'],
    emptyLabel: 'No fonts found',
    open: false,
    autocomplete: 'list',
    options: [
        { value: 'inter', label: 'Inter' },
        { value: 'source-sans', label: 'Source Sans 3' },
        { value: 'georgia', label: 'Georgia' },
        { value: 'arial', label: 'Arial' },
        { value: 'roboto', label: 'Roboto' },
        { value: 'courier', label: 'Courier New' },
    ],
})

export const Checkbox: Story = componentStory('cb-checkbox', {
    label: 'Select all projects',
    description: 'Includes active and archived projects.',
    checked: false,
    indeterminate: true,
})

export const Radio: Story = componentStory('cb-radio', {
    label: 'Radio',
    description: 'A standalone option in a named radio group.',
    checked: true,
    name: 'radio-story',
    value: 'selected',
})

export const RadioGroup: Story = componentStory('cb-radio-group', {
    label: 'Publishing access',
    value: 'team',
    stacked: true,
    options: [
        {
            value: 'private',
            label: 'Only me',
            description: 'Keep this item visible only to you.',
        },
        {
            value: 'team',
            label: 'Project members',
            description: 'Everyone on the project can open it.',
        },
        {
            value: 'public',
            label: 'Anyone with the link',
            description: 'No sign-in is required.',
        },
    ],
})

export const Switch: Story = componentStory('cb-switch', {
    label: 'Switch',
    checked: true,
})

export const RangeInput: Story = componentStory('cb-range-input', {
    label: 'Range input',
    variant: 'single',
    startLabel: 'Minimum',
    endLabel: 'Maximum',
    startValue: 25,
    endValue: 75,
    value: 64,
    min: 0,
    max: 100,
    step: 1,
})

export const Stepper: Story = componentStory('cb-stepper', {
    label: 'Stepper',
    value: 24,
    min: 0,
    max: 100,
    step: 1,
    decrementLabel: 'Decrease',
    incrementLabel: 'Increase',
})

export const DatePicker: Story = componentStory('cb-date-picker', {
    label: 'Date picker',
    value: '2026-10-18',
    placeholder: 'Choose a date',
    previousLabel: 'Previous month',
    nextLabel: 'Next month',
    native: false,
    open: false,
    min: '',
    max: '',
})

export const TimePicker: Story = componentStory('cb-time-picker', {
    label: 'Time picker',
    value: '09:30',
    placeholder: 'Choose a time',
    step: 1800,
    native: false,
    open: false,
    min: '',
    max: '',
})

export const FilePicker: Story = componentStory('cb-file-picker', {
    label: 'File picker',
    fileLabel: 'Choose a file',
    fileRequirements: 'Select a file from your device',
})

export const TokenInput: Story = componentStory('cb-token-input', {
    label: 'Token input',
    items,
})

export const EditableLabel: Story = componentStory('cb-editable-label', {
    label: 'Layer name',
    accessibleLabel: 'Layer name',
    value: 'Hero section',
    placeholder: 'Untitled layer',
    editing: false,
    selectOnEdit: true,
    submitOnBlur: false,
    editLabel: 'Edit {value}',
    saveLabel: 'Save layer name',
    cancelLabel: 'Cancel editing',
    emptyLabel: 'Untitled layer',
})

export const MaskedInput: Story = componentStory('cb-masked-input', {
    label: 'US phone number',
    accessibleLabel: 'US phone number',
    description:
        'Type digits. The mask formats the display as (617) 555-0142 while the submitted value omits punctuation.',
    value: '',
    mask: '(999) 999-9999',
    placeholder: 'Phone number',
    maskPlaceholder: '•',
    guide: true,
    unmask: true,
    inputMode: 'tel',
    autocomplete: 'tel',
})

export const Select: Story = componentStory('cb-select', {
    variant: 'secondary',
    caretPosition: 'end',
    label: 'Select',
    value: 'desktop',
    placeholder: 'Choose a device',
    native: false,
    open: false,
    multi: false,
    searchable: 'auto',
    searchThreshold: 10,
    searchLabel: 'Filter options',
    searchPlaceholder: 'Search options',
    emptyLabel: 'No matching options',
    options: [
        { value: 'desktop', label: 'Desktop' },
        { value: 'tablet', label: 'Tablet' },
        { value: 'mobile', label: 'Mobile' },
        { value: 'watch', label: 'Watch' },
        { value: 'television', label: 'Television' },
        { value: 'laptop', label: 'Laptop' },
        { value: 'desktop-wide', label: 'Wide desktop' },
        { value: 'tablet-landscape', label: 'Landscape tablet' },
        { value: 'phone-small', label: 'Small phone' },
        { value: 'phone-large', label: 'Large phone' },
        { value: 'kiosk', label: 'Kiosk' },
    ],
})

export const Calendar: Story = componentStory('cb-calendar', {
    label: 'Calendar',
    value: '2026-10-18',
    firstDayOfWeek: 0,
    min: '',
    max: '',
    previousLabel: 'Previous month',
    nextLabel: 'Next month',
})

export const Field: Story = componentStory('cb-field', {
    label: 'Project name',
    description: 'Used in the workspace and published URL.',
    helpText: 'Choose a short, recognizable name.',
    detailsLabel: 'Naming guidance',
    details: 'Names can contain letters, numbers, spaces, and hyphens.',
    optionalLabel: 'Optional',
    errorText: '',
    successText: '',
    required: false,
    invalid: false,
    success: false,
})

export const EditableList: Story = componentStory('cb-editable-list', {
    label: 'Redirect paths',
    description: 'Add, rename, remove, or reorder paths.',
    placeholder: '/new-path',
    items: [
        {
            id: 'home',
            label: '/home',
            value: '/home',
            description: 'Homepage alias',
        },
        {
            id: 'pricing',
            label: '/pricing',
            value: '/pricing',
            description: 'Pricing campaign',
        },
    ],
    minItems: 1,
    maxItems: 8,
    allowReorder: true,
    addLabel: 'Add path',
    editLabel: 'Edit {item}',
    saveLabel: 'Save',
    cancelLabel: 'Cancel',
    removeLabel: 'Remove {item}',
    moveUpLabel: 'Move {item} up',
    moveDownLabel: 'Move {item} down',
    emptyLabel: 'No redirect paths',
    inputLabel: 'Redirect path',
    minimumItemsError: 'Keep at least one path.',
    maximumItemsError: 'The path limit has been reached.',
})

export const CodeEditor: Story = componentStory('cb-code-editor', {
    label: 'Validation function',
    description:
        'Edit the source, indent with Tab, and submit with Command or Control + Enter.',
    language: 'typescript',
    lineNumbers: true,
    wrap: false,
    tabSize: 2,
    minLines: 10,
    maxLines: 28,
    positionLabel: 'Line {line}, column {column}',
    submitLabel: 'Run validation',
    placeholder: 'Enter TypeScript',
    value: [
        'type Project = { id: string; pages: readonly string[] }',
        '',
        'export function isPublishable(project: Project): boolean {',
        '  const validId = /^cube-[a-z0-9-]+$/i.test(project.id)',
        '  return validId && project.pages.length > 0',
        '}',
    ].join('\n'),
})

export const JsonEditor: Story = componentStory('cb-json-editor', {
    label: 'Theme overrides',
    description: 'Edit and format a structured configuration.',
    indent: 2,
    lineNumbers: true,
    wrap: false,
    formatLabel: 'Format JSON',
    validLabel: 'Valid JSON',
    invalidLabel: 'Invalid JSON: {error}',
    positionLabel: 'Line {line}, column {column}',
    placeholder: 'Enter JSON',
    value: JSON.stringify(
        {
            appearance: 'dark',
            radius: { sm: '6px', md: '10px' },
            features: ['responsive', 'accessible'],
        },
        null,
        2
    ),
})

export const LinkedValues: Story = componentStory('cb-linked-values', {
    label: 'Dimensions',
    accessibleLabel: 'Linked width and height',
    values: [320, 180],
    names: ['width', 'height'],
    fieldLabels: ['Width', 'Height'],
    linked: true,
    min: 0,
    max: 4096,
    step: 1,
    linkLabel: 'Link dimensions',
    unlinkLabel: 'Unlink dimensions',
})

export const FileQueue: Story = componentStory('cb-file-queue', {
    accessibleLabel: 'Selected files', fileLabel: 'Choose files',
    pickerEnabled: true, pickerPresentation: 'button', multiple: true,
    accept: '*/*', progressLabel: 'Uploading {file}', removeLabel: 'Remove {file}',
    items: [{ id: '1', name: 'report.pdf', status: 'uploading', progress: 45 }],
})
