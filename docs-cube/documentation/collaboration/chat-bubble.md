---
name: "Chat bubble"
title: "Chat bubble"
description: "Show a borderless chat message with optional metadata and message actions."
order: 1230
layout: document
---

# Chat bubble

Use `direction="incoming"` (default) to align the message to the logical start of the conversation, or `direction="outgoing"` to align it to the end. Place message content in the default slot. Put a timestamp or delivery status in `meta`, and use labeled ghost buttons in `actions`. Both slots sit below the bubble and take no space when not used.

`<cb-chat-bubble>` · `@beforesemicolon/cube/collaboration/chat-bubble`

:::component
<cb-chat-bubble direction="incoming">
    <span>Could you send the updated delivery date?</span>
    <time slot="meta" datetime="2026-12-16T14:10:00Z">2:10 PM</time>
    <cb-button slot="actions" variant="ghost" icon="copy" icon-only accessible-label="Copy message"></cb-button>
</cb-chat-bubble>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/collaboration--chat-bubble)

The component does not send, announce, or store messages. The conversation owns sender names, delivery state, and any live region. Render untrusted text as text, not HTML. For plain text that preserves line breaks, set `white-space: pre-wrap` on the slotted text element, not the entire bubble. Use `::part(body)`, `::part(meta)`, and `::part(actions)` to theme the result. CSS hooks include `--component-chat-bubble-background`, `--component-chat-bubble-outgoing-background`, `--component-chat-bubble-max-width`, and `--component-chat-action-height` (24 px desktop default).
