---
name: "Page"
title: "Page"
description: "Keep an action bar above one scrolling page body."
order: 333
layout: document
---

# Page

Use a page in a height-constrained application shell. Place an action bar in
the `action-bar` slot and page content in the default slot. Only the body
scrolls, so a wrapping action bar remains visible as the viewport narrows.

`<cb-page>` · `@beforesemicolon/cube/layout/page`

:::component
<cb-page block-size="220px" accessible-label="Account details">
    <cb-action-bar slot="action-bar">
        <cb-heading slot="start" level="3">Account</cb-heading>
        <cb-button slot="actions">Save</cb-button>
    </cb-action-bar>
    <cb-box min-block-size="320px" padding="md">Account details</cb-box>
</cb-page>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/layout--page)

The page can fill a constrained flex or grid parent, or you can set
`block-size` directly. Do not add a second vertical scroll container inside
the body unless the content needs independent scrolling.

Set `accessible-label` to give the keyboard-scrollable body a named region.
The `action-bar`, `body`, and `content` parts expose the layout without
requiring CSS selectors for slotted component internals. Use `::part(body)`
to customize the scroll surface.
