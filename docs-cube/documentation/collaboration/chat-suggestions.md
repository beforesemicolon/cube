---
name: "Chat suggestions"
title: "Chat suggestions"
description: "Offer suggested prompts as a wrapping group of accessible actions."
order: 1232
layout: document
---

# Chat suggestions

Put Cube buttons in the default slot. The group wraps as space changes. Use `label` to show a group title, or `accessible-label` to name the group without displaying another heading. Each button retains its own accessible name and keyboard behavior.

`<cb-chat-suggestions>` · `@beforesemicolon/cube/collaboration/chat-suggestions`

:::component
<cb-chat-suggestions label="Suggested prompts">
    <cb-button label="Summarize this conversation" variant="secondary" wrap></cb-button>
    <cb-button label="Draft a reply" variant="secondary" wrap></cb-button>
    <cb-button label="List the next steps" variant="secondary" wrap></cb-button>
</cb-chat-suggestions>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/collaboration--chat-suggestions)

Listen for the buttons' `action` events in your application. Cube does not run prompts or submit a message when a suggestion is selected. Style `::part(group)`, `::part(label)`, and `::part(prompts)`, or set `--component-support-prompt-gap` to change spacing.

Suggested buttons use a compact tinted style. Set `--component-chat-suggestions-height`, `--component-chat-suggestions-font-size`, `--component-chat-suggestions-gap`, or `--component-chat-suggestions-radius` for size and spacing. Set `--component-chat-suggestions-background`, `--component-chat-suggestions-color`, `--component-chat-suggestions-border-color`, `--component-chat-suggestions-hover-background`, and `--component-chat-suggestions-hover-border-color` to change the tint without changing other Cube buttons.
