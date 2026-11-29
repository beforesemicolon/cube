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

Cube uses 16px for body text and 14px for form text and general supporting copy.
Use `--typography-body-font-size` for body text that reads the typography scale,
`--component-font-size` for general Cube component text, and
`--component-field-font-size` for forms. Use a compact size or a specific
component token for intentionally smaller text.

The default checkbox and radio indicator is 28px; large is 36px. Indicator
sizes are separate from the click and touch area. Override the shared scale
with `--component-choice-size-md` or use `--component-checkbox-size` and
`--component-radio-size` for a specific control.
