---
name: "Chat input"
title: "Chat input"
description: "Arrange a chat field with configurable accessory actions, attachments, and submit controls."
order: 1231
layout: document
---

# Chat input

Use a named `cb-textarea` with an accessible label in the default slot. Put selected attachments in `attachments` and the send or stop control in `submit`. Set the `actions` property to a list of accessory commands, or supply the same list as a JSON attribute. Add a bespoke leading control in the `actions` slot if a command needs a custom UI. Configured actions appear before slotted actions. Right-to-left conversations keep the same logical order.

`<cb-chat-input>` · `@beforesemicolon/cube/collaboration/chat-input`

:::component
<cb-chat-input accessible-label="Message composer"
    actions='[{"id":"attach","label":"Attach a file","icon":"paperclip"},{"id":"record","label":"Record audio","disabled":true}]'>
    <cb-textarea accessible-label="Message" name="message" placeholder="Write a message…" rows="3" max-rows="7"></cb-textarea>
    <cb-button slot="submit" variant="primary" label="Send"></cb-button>
</cb-chat-input>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/collaboration--chat-input)

Each configured action has a stable, unique `id`, a `label`, and optional `icon`, `iconOnly`, and `disabled`. An icon makes the control icon-only unless `iconOnly` is explicitly false. All configured actions use Cube ghost buttons. With individual imports, load the Cube button entry point and load the icon entry point if you use icons. Handle each selected action once on the Chat Input's `action` event; `event.detail.id` and `event.detail.value` both identify it, and `event.detail.item` provides the action. A configured action does not submit the form. Custom controls in slots keep their own events and disabled state. In a listener on Chat Input, test `event.target === chatInput` to handle only events from the configured list.

The layout does not own or clear the draft. Its slotted field retains its value, validation, native form behavior, and keyboard behavior. Use a real form and a Cube button with `type="submit"` to submit. Enter in the multiline field inserts a new line. Handle any explicit keyboard shortcuts, sending, loading, and errors in the application, and set disabled states on the actual controls.

Style `::part(composer)`, `::part(field)`, `::part(attachments)`, `::part(footer)`, `::part(actions)`, `::part(action)`, or `::part(submit)`. `--component-chat-input-gap` controls the vertical spacing.
