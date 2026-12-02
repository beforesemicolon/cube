---
name: "Key-value pairs"
title: "Key-value pairs"
description: "Display a read-only list of labels and values, with optional groups and columns."
order: 1118
layout: document
---

# Key-value pairs

Each label appears above its value by default. Use `columns` to arrange pairs side by side on wide containers. For named sections, use `groups`. Give each pair and group a stable ID. Use `direction="aligned"` if a label should sit next to its value instead.

`<cb-key-value-pairs>` · `@beforesemicolon/cube/data-display/key-value-pairs`

:::component
<cb-key-value-pairs columns="2" items='[{"id":"owner","label":"Owner","value":"Maya Chen"},{"id":"status","label":"Status","value":"Active"}]'></cb-key-value-pairs>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/data-display--key-value-pairs)

## Custom values

The `value` property accepts text or a number. To render a link, a status,
or another interactive element, assign the item in JavaScript and return a
Markup template or a DOM node from `renderValue(item)`. When the renderer
returns `null` or `undefined`, Cube displays the plain `value` instead.

```ts
pairs.items = [{
    id: 'health',
    label: 'Health',
    value: 'Available',
    renderValue: ({ value }) =>
        html`<cb-status tone="success" label=${value}></cb-status>`,
}]
```

[Try custom values in the Playground](/playground/?path=/story/data-display--key-value-pairs-custom-values)
