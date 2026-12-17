---
name: "Chat input"
title: "Chat input"
description: "Compose a message with attachments, accessory actions, and mention suggestions."
order: 1231
layout: document
---

# Chat input

The composer uses one border around the attachment previews, draft field, and footer. Put a named, labeled `cb-textarea` in the default slot, and a Send or Stop control in `submit`. The footer places accessory actions at the start and the submit control at the end.

`<cb-chat-input>` · `@beforesemicolon/cube/collaboration/chat-input`

:::component
<cb-chat-input accessible-label="Message composer"
    actions='[{"id":"attach","label":"Attach a file","icon":"paperclip"}]'
    attachments='[{"id":"brief","name":"Project brief.pdf","type":"PDF","icon":"document","removeLabel":"Remove Project brief.pdf"}]'
    mentions='[{"id":"ana","name":"Ana Silva","group":"People","description":"Project manager","icon":"user"}]'>
    <cb-textarea accessible-label="Message" name="message" placeholder="Write a message…" rows="3" max-rows="7"></cb-textarea>
    <cb-button slot="submit" variant="primary" label="Send" icon="arrow-up" icon-only></cb-button>
</cb-chat-input>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/collaboration--chat-input)

Set each list as a JavaScript property or a JSON attribute. Use stable, unique IDs within each list:

- **Actions:** `id`, `label`, optional `icon`, `disabled`, and `iconOnly`. An icon makes the ghost button icon-only unless `iconOnly` is false. The label names both the accessible control and the tooltip. The composer emits `action` with `{ id, value, item, originalEvent }`. Listen on the host and check `event.target === chatInput` to exclude events from slotted controls.
- **Attachments:** `id`, `name`, `type`, optional `description`, `icon`, and `removeLabel`. When supplied, `removeLabel` enables the removal control. The composer emits `attachmentremove` with `{ id, item, originalEvent }`. The application handles file selection, removal, upload, and replaces the list.
- **Mentions:** `id`, `name`, optional `group`, `description`, `icon`, `image`, and `insertText`. With a slotted Cube Textarea, typing `@` opens suggestions above the field where space permits. Use Arrow Up/Down and Enter, or click a result. Escape closes the list. The default insertion is `@name` plus a space. The composer emits `mentionselect` with `{ id, item, range, originalEvent }`; use the ID, not the display string, for identity. Set `mention-label` and `attachments-label` to localize the group names. Existing textarea mention settings are used when no composer list is supplied.

The optional `attachments` and `actions` slots support custom controls, after configured items. With individual imports, load Cube Textarea, Button, Tooltip, and Icon when used.

The composer does not send or clear the draft. Submit with a real form and a Cube button with `type="submit"`. Enter inserts a new line unless it selects a mention. Slotted controls keep their own events and disabled state.

Style `::part(composer)`, `::part(field)`, `::part(attachments)`, `::part(attachment)`, `::part(footer)`, `::part(actions)`, `::part(action)`, or `::part(submit)`. Use `--component-chat-input-gap` to adjust vertical spacing.

Theme hooks use `--component-chat-input-` followed by `background`, `border-color`, `border-width`, `focus-color`, `radius`, `padding`, `field-padding`, `footer-gap`, `action-size`, `action-hover-background`, `submit-size`, `submit-radius`, or `attachment-background`, `attachment-color`, `attachment-radius`, `attachment-padding`, and `attachment-font-size`. The mention list also accepts the `--component-chat-input-mentions-` prefix with `background`, `color`, `border-color`, `radius`, `font`, `padding`, and `max-height`. The defaults follow the active Cube theme.
