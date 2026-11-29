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

Set sizes in the theme rather than in individual component styles. For
example, these keys under `tokens.component` set the value for all
components in a theme provider:

| Key | Default | Where it applies |
| --- | --- | --- |
| `fontSize` | 12px | Standard component text |
| `title.fontSize` | 14px | Component titles |
| `caption.fontSize` | 11px | Captions and metadata |
| `micro.fontSize` | 10px | Keycaps and compact editor labels |
| `field.fontSize` | 14px | Editable form controls |
| `field.minFontSize` | 14px | Minimum text size in those controls |

Body text uses `tokens.typography.body.fontSize` (14px). Components that
support specific overrides read those before the shared role. Inline links
inherit surrounding paragraph text unless an explicit link override is set.

The default checkbox and radio indicator is 28px; large is 36px. Indicator
sizes are separate from the click and touch area. Override the shared scale
with `--component-choice-size-md` or use `--component-checkbox-size` and
`--component-radio-size` for a specific control.
