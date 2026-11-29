---
name: "Key-value pairs"
title: "Key-value pairs"
description: "Display a read-only list of labels and values, with optional groups and columns."
order: 1118
layout: document
---

# Key-value pairs

Use `items` for individual pairs or `groups` for named sets. Give each pair and group a stable ID. Use `direction="aligned"` to place labels beside their values. Columns stack on narrow containers. Use the JavaScript `renderValue` callback for links, badges, other templates, or DOM nodes.

`<cb-key-value-pairs>` · `@beforesemicolon/cube/data-display/key-value-pairs`

:::component
<cb-key-value-pairs direction="aligned" items='[{"id":"owner","label":"Owner","value":"Maya Chen"},{"id":"status","label":"Status","value":"Active"}]'></cb-key-value-pairs>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/data-display--key-value-pairs)
