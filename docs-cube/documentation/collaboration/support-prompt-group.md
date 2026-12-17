---
name: "Support prompt group"
title: "Support prompt group"
description: "Offer suggested prompts as a wrapping group of accessible actions."
order: 1232
layout: document
---

# Support prompt group

Put Cube buttons in the default slot. The group wraps as space changes. Use `label` to show a group title, or `accessible-label` to name the group without displaying another heading. Each button retains its own accessible name and keyboard behavior.

`<cb-support-prompt-group>` · `@beforesemicolon/cube/collaboration/support-prompt-group`

:::component
<cb-support-prompt-group label="Suggested prompts">
    <cb-button label="Summarize this conversation" variant="secondary" wrap></cb-button>
    <cb-button label="Draft a reply" variant="secondary" wrap></cb-button>
    <cb-button label="List the next steps" variant="secondary" wrap></cb-button>
</cb-support-prompt-group>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/collaboration--support-prompt-group)

Listen for the buttons' `action` events in your application. Cube does not run prompts or submit a message when a suggestion is selected. Style `::part(group)`, `::part(label)`, and `::part(prompts)`, or set `--component-support-prompt-gap` to change spacing.
