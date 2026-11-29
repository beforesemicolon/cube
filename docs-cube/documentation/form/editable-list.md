---
name: "Editable List"
title: "Editable List"
description: "Let users add or remove labeled entries. Supply initial `items` and set `controlled` when the application owns the collection."
order: 228
layout: document
---

# Editable List

Let users add or remove labeled entries. Supply initial `items` and set `controlled` when the application owns the collection.

`<cb-editable-list>` · `@beforesemicolon/cube/form/editable-list`

:::component
<cb-editable-list accessible-label="Tags" placeholder="New tag" add-label="Add tag"
    items='[{"id":"draft","label":"Draft"}]'>
</cb-editable-list>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/form--editable-list)

## Controlled lists

`cb-editable-list` supports both self-managed form collections and
caller-controlled workflows. Set `controlled` and bind `draft-value`; the list
then emits `input` with `{ value }`, `add` with `{ value, id }`, and `remove`
with `{ id }` without mutating caller-owned items. `adding`, `loading`, item
`removing`, `rows`/`chips` variants, and the `entry`, `entry-extra`,
`suggestions`, `item-content-<id>`, and `item-actions-<id>` slots cover async
and rich collection composition.

## Custom row body

Assign a `renderItem` JavaScript property to render the body of each
display row. It receives the normalized item and
returns a Cube template, DOM node, plain text, number, or null. Set it to
`null` to restore the standard icon, label, and description. A slotted
`item-content-<id>` element still overrides the body for that item. Cube
retains the surrounding keyed row and owns the edit, reorder, and remove
controls.

```js
list.items = [{ id: 'draft', label: 'Draft', value: 'draft' }]
list.renderItem = (item) => {
    const label = document.createElement('strong')
    label.textContent = item.label
    return label
}
list.allowReorder = false
```

Set `allowReorder` to false (or `allow-reorder="false"`) to hide reorder
buttons and block moves. Controlled lists still let the application own
updates and do not show the list's built-in reorder buttons.
