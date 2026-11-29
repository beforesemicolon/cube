---
name: "Avatar"
title: "Avatar"
description: "Identify a person or team with an image or initials. Supply the person\u2019s name as the accessible label."
order: 722
layout: document
---

# Avatar

Identify a person or team with an image or initials. Supply the person’s name as the accessible label.

`<cb-avatar>` · `@beforesemicolon/cube/data-display/avatar`

:::component
<cb-avatar initials="MC" accessible-label="Maya Chen"></cb-avatar>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/data-display--avatar)

## Fallbacks and sizing

`cb-avatar` derives stable fallback initials and a stable theme-token color
from `name`. An explicit `color` still wins. Its `tiny` and `xl` sizes are 20px
and 64px respectively, and every size remains overridable through
`--component-avatar-size-*` tokens.

Initials automatically use a contrasting neutral foreground for both seeded and
explicit `color` backgrounds, including CSS colors such as OKLCH, in light and
dark themes. `--component-avatar-foreground` (or the indexed
`--component-avatar-foreground-0` through `-5` tokens) overrides that choice.
When overriding the foreground, choose a readable pair with your background.

## Optional remove action

Set `removable` to show a separate keyboard-accessible × button. Supply
`remove-label` to localize its accessible name. It defaults to “Remove”
followed by the avatar's name. Do not nest a removable avatar inside another
button. Decorative mode only hides the image semantics when a remove
button is present; the button remains accessible.

:::component
<cb-avatar name="Maya Chen" removable remove-label="Remove Maya Chen"></cb-avatar>
:::

The button requests removal; it does not remove the element. Listen for
`remove` and use `event.detail.name` to identify the avatar. The optional
`originalEvent` is the native activation event. Cancel `beforeremove` to
block the request, or set `disabled` to disable the control. Style the
action through the `remove-control`, `remove-button`, and `remove-icon` parts.
