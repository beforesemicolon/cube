---
name: "Presence"
title: "Presence"
description: "Show who is present in a shared workspace. Provide participant IDs, names, and optional status information."
order: 1223
layout: document
---

# Presence

Show who is present in a shared workspace. Provide participant IDs, names, and optional status information.

`<cb-presence>` · `@beforesemicolon/cube/collaboration/presence`

:::component
<cb-presence accessible-label="Project collaborators"
    items='[{"id":"maya","label":"Maya Chen","initials":"MC"},{"id":"noah","label":"Noah Williams","initials":"NW"}]'>
</cb-presence>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/collaboration--presence)

## Controlled selection

Set `selection` to show removable avatars and an add picker. Assign the
selected members to `items`, and supply the available choices in `choices`.
Both use the same `PresenceItem` shape. Use stable, unique IDs. The picker
shows an avatar, label, and optional description. It omits selected IDs.
Selection mode shows all selected members and wraps them; `max-visible`
only applies to the default presence mode.

:::component
<cb-presence accessible-label="Project members" selection add-label="Add member"
    items='[{"id":"maya","label":"Maya Chen"}]'
    choices='[{"id":"noah","label":"Noah Williams","description":"Designer"}]'>
</cb-presence>
:::

Cube emits `add` and `remove` with `{ item, value, originalEvent }`.
`value` is the member ID. Update `items` in application code to accept a
request. Cancel `beforeadd` or `beforeremove` to veto it. A selected item
with `removable: false` has no remove control. Set `remove-label` with
`{item}` for a localized template, or set `removeLabel` on the item.
When loading classic or scoped entries, register Dropdown and its
dependencies in addition to Presence and Avatar.
