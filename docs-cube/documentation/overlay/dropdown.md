---
name: "Dropdown"
title: "Dropdown"
description: "Open a menu anchored to its trigger. Supply commands through `items` and use `searchable` for longer lists."
order: 526
layout: document
---

# Dropdown

Open a menu anchored to its trigger. Supply commands through `items` and use `searchable` for longer lists.

`<cb-dropdown>` · `@beforesemicolon/cube/overlay/dropdown`

:::component
<cb-dropdown label="Add element" icon="plus"
    items='[{"id":"text","label":"Text"},{"id":"image","label":"Image"}]'>
</cb-dropdown>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/overlay--dropdown)

## Trigger caret

`cb-dropdown` accepts `caret-position="start|end"` on its default trigger,
independently of `variant` and text direction. Leave it unset for the existing
caret-free trigger. Custom slotted triggers retain their own content.

## Popup sizing

{{t.cube.popupConstraintsBody}}

Dropdown menu items accept an optional `shortcut` string to display the same keycaps as Menu. The hint does not register the command.

Text-only menus do not reserve an icon column. If an item supplies `icon` or
`iconSrc`, the menu aligns all labels beside the shared icon column.
