---
name: "Theme Provider"
title: "Theme Provider"
description: "Apply Cube theme tokens to a subtree. Choose a light, dark, or system appearance and optionally provide a theme definition."
order: 1421
layout: document
---

# Theme Provider

Apply Cube theme tokens to a subtree. Choose a light, dark, or system appearance and optionally provide a theme definition.

`<cb-theme-provider>` · `@beforesemicolon/cube/theme/theme-provider`

:::component
<cb-theme-provider appearance="dark">
    <cb-card padding="16px">
        <cb-button label="Dark theme" variant="primary"></cb-button>
    </cb-card>
</cb-theme-provider>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/theme--theme-provider)

## Default text and choice sizing

Cube uses 14px for body text, 12px for standard component text, and 11px for captions. Form control text is at least 14px.
Use `--typography-body-font-size` for body text that reads the typography scale,
`--component-font-size` for general Cube component text, and
`--component-field-font-size` to increase form control text. Compact size variants do not reduce the field text below 14px.

The default checkbox and radio indicator is 28px; large is 36px. Indicator
sizes are separate from the click and touch area. Override the shared scale
with `--component-choice-size-md` or use `--component-checkbox-size` and
`--component-radio-size` for a specific control.
