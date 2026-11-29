---
name: "File Queue"
title: "File Queue"
description: "Show pending files, previews, upload progress, and per-file errors."
order: 231
layout: document
---

# File Queue

Use File Queue for files waiting to upload or already in progress. It uses the
native chooser through Cube File Picker. The component does not upload files
or enforce application-specific limits.

`<cb-file-queue>` · `@beforesemicolon/cube/form/file-queue`

:::component
<cb-file-queue accessible-label="Project uploads"
    items='[{"id":"plan","name":"plan.pdf"},{"id":"photo","name":"photo.png","status":"uploading","progress":42},{"id":"archive","name":"archive.zip","status":"error","error":"This archive is too large"}]'>
</cb-file-queue>
:::

Set `items` to records with a stable `id`, `name`, and optional `file`,
`thumbnail`, `icon`, `status`, `progress`, `error`, or `removable`. Use the
JavaScript property to provide native `File` objects. A supported local image
gets a temporary preview; other files show an extension-based icon. A
`thumbnail` must be an explicit image URL, not an original download URL.

- `filesrequest` gives the app the selected `files`. Add the records that your
  app accepts. Use `accept`, `multiple`, and `picker-enabled` to configure the
  chooser.
- Replace the `items` array to show `pending`, `uploading`, `complete`, or
  `error`. For uploads, use progress from 0 to 100 or omit it for an
  indeterminate progress bar. Validation and retry policy belong to the app.
- `removerequest` gives the app the item and its ID. Remove that item from the
  array only if the app accepts the request. Set `removable: false` to hide
  its remove button.

If you use separate modules or category scripts, load Media, Icons, and
Action for previews and picker buttons, and Feedback for upload progress. The complete Cube bundle includes all
dependencies.

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/form--file-queue)
