# Cube

A design system and TypeScript web component library for building accessible, themeable interfaces. Explore interactive components and examples in the [Playground](#playground), or browse the [Cube documentation](docs-cube/documentation/index.md).

## Usage

```js
import '@beforesemicolon/cube'
```

```html
<cb-button label="Save"></cb-button>
```

Import the full library, a category such as `@beforesemicolon/cube/action`, or an individual component such as `@beforesemicolon/cube/action/button`. For classic browser scripts, load WebComponent first, then Cube's full or category client.

## Build with AI

Read the [Cube agent skill](skills/beforesemicolon-cube/SKILL.md) and the [AI quick start](https://cube.beforesemicolon.com/documentation/build-with-ai).
Find the index at `node_modules/@beforesemicolon/cube/ai/index.json`, or open the
[version-pinned Cube 1.5.0-next index](https://cdn.jsdelivr.net/npm/@beforesemicolon/cube@1.5.0-next/ai/index.json)
after publication. Change the version in the URL only to match your installed release.
The packaged skill includes the offline component guides and local examples for every tag.
The index points to individual component records, and `custom-elements.json` supplies
the Custom Elements Manifest. Neither is part of a runtime bundle.

## Components

| Category | Custom elements |
| --- | --- |
| Action | `cb-button-group`, `cb-button`, `cb-split-button` |
| Text | `cb-heading`, `cb-shortcut` |
| Form | `cb-calendar`, `cb-checkbox`, `cb-code-editor`, `cb-combobox`, `cb-css-value-input`, `cb-date-picker`, `cb-editable-label`, `cb-editable-list`, `cb-field`, `cb-file-picker`, `cb-file-queue`, `cb-json-editor`, `cb-linked-values`, `cb-masked-input`, `cb-number-input`, `cb-radio-group`, `cb-radio`, `cb-range-input`, `cb-rich-text-editor`, `cb-rich-text-toolbar`, `cb-select`, `cb-stepper`, `cb-switch`, `cb-text-input`, `cb-textarea`, `cb-time-picker`, `cb-token-input`, `cb-unit-input`, `cb-verification-code` |
| Layout | `cb-action-bar`, `cb-box`, `cb-col`, `cb-divider`, `cb-docked-panel`, `cb-grid`, `cb-page`, `cb-panel-header`, `cb-resizable-panel`, `cb-row`, `cb-sidebar`, `cb-toolbar`, `cb-workspace` |
| Navigation | `cb-breadcrumb`, `cb-link`, `cb-menu`, `cb-pagination`, `cb-progress-steps`, `cb-segmented-control`, `cb-tabs` |
| Overlay | `cb-alert-dialog`, `cb-bottom-sheet`, `cb-command-palette`, `cb-context-menu`, `cb-drawer`, `cb-dropdown`, `cb-hover-card`, `cb-modal`, `cb-modal-renderer`, `cb-popover`, `cb-tooltip-provider`, `cb-tooltip` |
| Feedback | `cb-alert`, `cb-banner`, `cb-empty-state`, `cb-flashbar`, `cb-progress`, `cb-skeleton`, `cb-spinner`, `cb-status`, `cb-toast` |
| Data display | `cb-accordion`, `cb-avatar`, `cb-badge`, `cb-card`, `cb-code-preview`, `cb-expandable-section`, `cb-file-browser`, `cb-key-value-pairs`, `cb-layer-tree`, `cb-list`, `cb-table`, `cb-tree` |
| Media | `cb-audio-player`, `cb-image`, `cb-video-player` |
| Charts | `cb-cartesian-chart`, `cb-pie-chart` |
| Styling | `cb-color-picker`, `cb-color-swatch`, `cb-gradient-editor` |
| Editor | `cb-artboard`, `cb-bezier`, `cb-device-frame`, `cb-guide-overlay`, `cb-marquee-selection`, `cb-property-group`, `cb-rulers`, `cb-selection-overlay`, `cb-timeline`, `cb-viewport` |
| Collaboration | `cb-activity-feed`, `cb-comment-pin`, `cb-comment-thread`, `cb-presence`, `cb-remote-cursor` |
| Icons | `cb-icon` |
| Theme | `cb-theme-provider` |

## Playground

```sh
npm ci
npm run storybook
```

Open the [Playground on localhost](http://localhost:6006) for live controls and usage examples.

Open **What’s new in 1.4** in the Playground sidebar for interactive demos:

- **Project workspace:** Scroll under a fixed action bar, add or remove teammates,
  edit a custom milestone list, and resize or collapse the activity panel.
- **Files and command shortcuts:** Compare image previews and file type icons,
  pick or remove files without uploading them, and try the action dropdown.
- **Typography and choices:** Compare body and form text, icon tabs, and the checkbox and radio sizing.

## Site Builder component library

The `next` branch prepares the Cube `1.5.0-next` prerelease. It will publish
under npm's `next` tag, without moving the stable `latest` tag.

Each `site-builder.json` definition lives beside its current TypeScript component.
Site Builder generates the component from JSON without loading the handwritten
class. Shared bases are emitted once, and the site includes only the components
and dependencies it uses. Existing Cube imports are unchanged.

Register `"cube": "@beforesemicolon/cube/site-builder"` in
`componentLibraries`, and use a component such as `"name": "cube:Toolbar"`.
Set `defaultTheme` to `cube:light`, `cube:dark`, or `cube:system`.

Run `npm run build:site-builder` to validate the complete source catalog.
Run `npm run test:site-builder` to compare generated and handwritten behavior
in Chromium. Set `CUBE_SITE_BUILDER_CASES=toolbar` for a focused run. Before the
new compiler is published, set `CUBE_SITE_BUILDER_ROOT` to a locally built
Site Builder checkout when developing.

Packing and release verification require all component definitions and the
unfiltered Chromium comparison with the locked compiler. A filtered run or
local compiler override cannot pass the release gate.
