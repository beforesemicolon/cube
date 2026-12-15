---
name: "Linked Values"
title: "Linked Values"
description: "Edit related values such as width and height. Supply comma-separated `values`, `field-labels`, and `names`."
order: 232
layout: document
---

# Linked Values

Edit related values such as width and height. Supply comma-separated `values`, `field-labels`, and `names`.

Use `names` and `values` for this two-field control. The singular `name` and `value` do not set or submit the pair. The containing form rejects values below `min` or above `max`, and rejects the pair when `error-text` is supplied. Disabled pairs are not submitted; read-only pairs are submitted without validation.

`<cb-linked-values>` · `@beforesemicolon/cube/form/linked-values`

:::component
<cb-linked-values accessible-label="Dimensions" values="320,240"
    field-labels="Width,Height" names="width,height">
</cb-linked-values>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/form--linked-values)
