---
name: "Prompt input"
title: "Prompt input"
description: "Arrange a multiline chat field with attachments and submit controls."
order: 1231
layout: document
---

# Prompt input

Use a named `cb-textarea` with an accessible label in the default slot. Put selected attachments in `attachments`, labeled leading controls such as an attachment picker in `actions`, and the send or stop control in `submit`. These areas appear only when used. Right-to-left conversations keep the same logical order.

`<cb-prompt-input>` · `@beforesemicolon/cube/collaboration/prompt-input`

:::component
<cb-prompt-input accessible-label="Message composer">
    <cb-textarea accessible-label="Message" name="message" placeholder="Write a message…" rows="3" max-rows="7"></cb-textarea>
    <cb-button slot="actions" variant="ghost" icon="paperclip" icon-only accessible-label="Attach a file"></cb-button>
    <cb-button slot="submit" variant="primary" label="Send"></cb-button>
</cb-prompt-input>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/collaboration--prompt-input)

The layout does not own or clear the draft. Its slotted field retains its value, validation, native form behavior, and keyboard behavior. Use a real form and a Cube button with `type="submit"` to submit. Enter in the multiline field inserts a new line. Handle any explicit keyboard shortcuts, sending, loading, and errors in the application, and set disabled states on the actual controls.

Style `::part(composer)`, `::part(field)`, `::part(attachments)`, `::part(footer)`, `::part(actions)`, or `::part(submit)`. `--component-prompt-input-gap` controls the vertical spacing.
