---
name: "Grid"
title: "Grid"
description: "Arrange children with CSS Grid. Pass a track expression to `columns` and set `gap` for spacing."
order: 326
layout: document
---

# Grid

Arrange children with CSS Grid. Pass a track expression to `columns` and set `gap` for spacing.

`<cb-grid>` · `@beforesemicolon/cube/layout/grid`

:::component
<cb-grid columns="repeat(2, minmax(0, 1fr))" gap="12px">
    <cb-card padding="12px">Design</cb-card>
    <cb-card padding="12px">Preview</cb-card>
</cb-grid>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/layout--grid)

Use `variant="cards"` without `columns` to fit as many cards as the width allows.
Set `columns` to override the preset, or leave both unset for one column.

## Empty state

Set `empty` on `cb-grid` when its slotted content represents an empty state. The
grid centers that content and makes it span every explicit column without
inspecting or restricting the slotted element type.

## Dividers

Set `dividers="horizontal"`, `"vertical"`, or `"both"` to mark gaps between
neighboring occupied cells. The default, `"none"`, adds no separators.
Dividers cover the middle 85% of the shared edge rather than outlining cells.
There is no outside or trailing line. A one-column grid can show horizontal
dividers only.

Use dividers with regular row-flow grids and the responsive `cards` variant.
Masonry, special layout variants, and explicit cell placement or spans do not
receive dividers. Use a nonzero `gap` for space between the line and cells.
The decorative `dividers` part uses the optional
`--component-grid-divider-color` and `--component-grid-divider-width`
custom properties.
