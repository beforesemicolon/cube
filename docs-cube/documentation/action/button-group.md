---
name: "Button Group"
title: "Button Group"
description: "Group related actions. Supply each entry as an item with an ID and label, and set `stacked` for a vertical group."
order: 22
layout: document
---

# Button Group

Each item can specify `loading`, `iconOnly`, and `accessibleLabel`. Use a distinct accessible label for icon-only items. These settings apply to that item only.

Group related actions. Supply each entry as an item with an ID and label, and set `stacked` for a vertical group.

`<cb-button-group>` · `@beforesemicolon/cube/action/button-group`

:::component
<cb-button-group label="Clipboard"
    items='[{"id":"copy","label":"Copy"},{"id":"paste","label":"Paste"}]'>
</cb-button-group>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/action--button-group)
