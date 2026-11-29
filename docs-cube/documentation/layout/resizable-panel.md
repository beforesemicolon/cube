---
name: "Resizable Panel"
title: "Resizable Panel"
description: "Let users resize a panel within its minimum and maximum limits. Set a starting size with `value`."
order: 328
layout: document
---

# Resizable Panel

Let users resize a panel within its minimum and maximum limits. Set a starting size with `value`.

`<cb-resizable-panel>` · `@beforesemicolon/cube/layout/resizable-panel`

:::component
<cb-resizable-panel label="Inspector" value="240" min="160" max="400"
    resize-label="Resize inspector">
    <cb-box padding="12px">Selection properties</cb-box>
</cb-resizable-panel>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/layout--resizable-panel)

## Resize and reset

`cb-resizable-panel` accepts numeric pixel values or CSS dimensions for `value`
and `default-value`, plus `min`, `max`, `step`, `placement`, `collapse-at`, and
`variant="plain"` for consumer-owned panel surfaces. Pointer and keyboard
resizing emit `resize` and `resizeend`; Home or a divider double-click restores
the default and emits `reset`. The cancelable `beforeresize` and `beforereset`
events allow a controlled consumer to reject a change.

## Collapse a side panel

Set `collapsible` to include a disclosure button in the existing header. On
desktop the collapsed panel becomes a narrow vertical rail. At or below the
`collapse-at` viewport width, the panel uses the full available width, hides
the resize handle, and keeps its header visible when collapsed. Place the
panel in a layout that stacks the panel and main content at that breakpoint.
Reopening the panel restores its previous desktop width.

:::component
<cb-resizable-panel label="Inspector" value="280" min="180" max="420"
    placement="end" collapse-at="700" collapsible
    resize-label="Resize inspector" expand-label="Show inspector"
    collapse-label="Hide inspector">
    <cb-box padding="12px">Selection properties</cb-box>
</cb-resizable-panel>
:::

Set `expanded="false"` to start collapsed. Change the `expanded` property
to set the state from your app, or call `toggle()` to request a change.
The cancelable `beforetoggle` and the `toggle` events both carry
`{ expanded, originalEvent }`. The button supports Enter and Space, and
focus moves to it if a collapse hides the focused item.

For individual npm imports, register `@beforesemicolon/cube/action/button`
and `@beforesemicolon/cube/icons/icon` to show the disclosure control. For
classic category bundles, load the icons and action clients with the layout
client. The full Cube bundle already includes both controls.

Use `--component-resizable-panel-collapsed-width` to adjust the 48px desktop
rail. The `toggle` CSS part is the disclosure button; `toggle-control` is its
native control. The header and the resize handle retain their existing CSS
parts.
