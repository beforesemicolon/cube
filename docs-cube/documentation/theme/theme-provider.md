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

Set the shared text roles under `tokens.typography`:

| Role | Theme path | Default |
| --- | --- | --- |
| Body | `body.fontSize` | 14px |
| Heading | `heading.fontSize` | Uses `fontSize.lg` (1.25rem) for the default heading |
| Form | `form.fontSize` | 14px, with a 14px minimum for editable controls |
| Shared sizes | `fontSize.xs`, `sm`, `md`, `lg`, `xl` | .75rem, .875rem, 1rem, 1.25rem, 1.5rem |

Standard component text stays at 12px and captions at 11px. The theme can
also override a specific component when it exposes a CSS token. For example,
`tokens.component.button.fontSize` maps to `--component-button-font-size`.
Existing overrides such as `--component-field-font-size` still take precedence
over the shared form size, subject to the 14px minimum.

The default checkbox and radio indicator is 28px; large is 36px. Indicator
sizes are separate from the click and touch area. Override the shared scale
with `--component-choice-size-md` or use `--component-checkbox-size` and
`--component-radio-size` for a specific control.
