# Cube's declarative Site Builder port

## Original prerelease goal for `next`

JSON is the only checked-in source for component implementations. Compare
each port with the handwritten baseline before removing the old source from
the `next` branch. Keep tests, stories, and reusable non-component tooling.

- The Cube build compiles all 114 JSON definitions and shared bases with Site
  Builder, then packages those generated modules as Cube's existing npm and
  classic browser entry points.
- A Site Builder consumer can still install the JSON library and compile only
  the components, ancestors, themes, and assets its project uses.

Do not implement a definition by wrapping, importing, or re-exporting an old
component class. Reusable runtime helpers can operate on declared controls or
DOM surfaces. They must not substitute a handwritten component view for JSON.

## Cutover plan

1. Freeze the public Cube API at the handwritten baseline: package subpaths,
   class/base exports, runtime utilities, types, custom element tags, CSS
   exports, and names in the classic browser bundle. Generate compatibility
   facades from the public inventory rather than keeping component classes.
2. Compile the full library into a generated build directory before running
   bundlers, type checks, unit tests, Vite, or Storybook. Resolve relative test
   and story imports to these artifacts. Keep all original test assertions.
   Do not leave a fallback to the handwritten module if generation fails.
3. Preserve external dependencies in reusable browser runtimes. Build ESM/CJS
   modules against the package Web Component runtime and classic scripts
   against the caller-supplied BFS runtime. Keep public styling hooks and
   subclass compatibility across both builds.
4. Remove implementation sources once the tests and stories use the generated
   build. Fail verification if a catalog component is missing or has a checked-in
   handwritten implementation. Keep the comparison baseline in Git history.

## Gates for the original prerelease

1. Validate every actual tag, including Modal Renderer and both legacy
   sliders. Verify shared inheritance and an isolated Site Builder build
   without unused components or assets.
2. Run all existing Cube tests on generated code. Test public types and
   exported entry points against a clean consumer. Run real Chromium behavior
   comparisons for every component: inputs, gestures, accessibility, focus,
   cancelable actions, forms, and lifecycle as applicable.
3. Build and run local Storybook. Enumerate each story in the production
   Playground and compare the corresponding local story in light and dark,
   desktop and mobile. Exercise interactive states where applicable. Record
   and investigate any visual or behavioral mismatch rather than replacing
   a baseline.
4. Test a real packed Site Builder candidate in Cube and downstream builds.
   Release Site Builder first through its normal checks, then pin that release
   in Cube. Require exact-head green CI and validate the packed
   `1.5.0-next` package before publishing to npm with the `next` tag only.
5. Install the published prerelease in an isolated BOS checkout and validate
   its downstream build before reporting results. Do not update Cube's stable
   `latest` tag, do not target Cube `main`, and do not release from a partial port.

## First compiler gaps to verify

- Reactive computed values, reflection of public properties onto host state,
  and explicit DOM/method references where native interop requires them.
- A synchronous action path for cancelable events and form/focus work that must
  complete before the browser performs its default action.
- Reusable action and value helpers as named trusted module exports without
  loading unrelated components. Keep the public JSON schema portable rather
  than embedding class source or evaluating strings as code.
- Browser-independent generation of typed properties, methods, event detail
  types, and both npm module formats from the same definition.
- Package acquisition and publication of external assets based on reachability
  without copying a second complete copy of Cube into every published site.

The experiments below retain the handwritten comparison build while work is in
progress. The final prerelease cuts over to JSON-only component source.

## First experiments

These cases use real Chromium and two builds: normal Cube and Site Builder
output from JSON. No candidate imports the existing Cube class.

- **Toolbar:** Site Builder 1.18.0 renders the slot, accessible name and
  compared styles in both themes. Its initial and changed host size do not
  match. The local host binding patch passed the focused light and dark
  comparisons including size, disabled state, live label and click.
- **Badge:** Text, label fallback, size and slotted content matched in the
  local candidate. Array values lose separators and an invalid tone does not
  fall back to neutral. The focused test keeps both differences visible.
- **Progress:** The released builder does not recognize the standard native
  `<progress>` element. A local compiler patch lets it compile. Ordinary
  updates match; toggling determinate mode replaces the native node, and
  computed clamping and tone fallback still differ. This definition is only
  included when a local builder is selected.
- **Button cancellation probe:** The generated action pipeline continues
  after a listener cancels `beforechange`. Current Cube leaves the state
  unchanged and does not emit `change`. Run the independent Chromium probe
  with `node --import tsx scripts/test-site-builder-button-probe.ts`.
  The probe is not the full Button definition and is not exported.

The complete catalog is 114 registered tags. A case's structural match is
not enough to mark it complete. The draft is not a release candidate.

The prototype follows Cube's existing inheritance hierarchy:
`Toolbar → ToolbarBase → BaseComponent`, with equivalent family bases for
Badge and Progress. The common base defines label, description, available
sizes and disabled behavior once. The browser check loads Toolbar and Badge
together, inspects both prototype chains and checks the shared base artifact
appears exactly once. These base definitions support the generated
inheritance chain; they are not visual components to insert into a page.

With the local compiler candidate, the three selected components now pass all
six Chromium theme comparisons. Progress keeps the same meter and uses Cube's
numeric bounds and tone fallback. Badge matches the tested list formatting and
tone fallback. The independent Button cancellation probe passes accepted and
cancelled clicks. These are focused tests, not a complete catalog or full
Button port. Badge and Progress use the final JSON filenames. Their tests need the local
compiler until the required capabilities are released.

The local compiler keeps a form-associated control's effective fieldset
disabled state separate from its authored `disabled` property. The real
Chromium regression confirms that the generated Button probe enables again
when its fieldset enables. The full Button port remains open.

Spinner now has standalone JSON and a shared SpinnerBase. Its original
`spinner.spec.ts` passes unchanged against handwritten Cube and the generated
component in light and dark. The focused parity run now covers four components
and eight appearance comparisons.

Heading also passes the original `heading.spec.ts` unchanged against the
handwritten and generated builds in Chromium. Its JSON inherits HeadingBase,
keeps native heading elements (including the default fallback), and hides
the description when empty. It passed both light and dark comparisons.

The Button toggle probe now mutates and checks the public `pressed` property,
not a private stand-in. With the local compiler, allowed clicks update both
the public property and ARIA; canceled clicks leave both unchanged.

Divider, Shortcut, and Skeleton also pass their original component contracts
unchanged against handwritten and generated builds. Additional browser
checks cover names, decoration, orientation, key parsing and limits, nested
placeholder counts, and animation state. The focused comparison covers
eight components in both themes. The local compiler adds bounded value
operations, conditional host binding branches, and the native kbd element.
The Skeleton uses stylesheet rules rather than relaxed page CSP for its
twelve supported column counts. No compiler change has been published yet.

Icon passes its unchanged catalog, filled/outlined SVG, and external image
contract. The generated implementation uses declarative data for paths and
aliases; it does not load a handwritten Icon class. Additional Chromium
checks verify URL handling and live accessible labels. The focused catalog is
now nine components. The separate Button native-form probe reproduces a
compiler gap, then verifies native submitter, validation, cancellation, and
reset behavior after the local fix. It is not a full Button parity result.

The exported Button now uses the real generated ButtonBase and
FormControlBase. Its original responsive, icon, inline, loading, focus, and
keyboard contract passes unmodified against handwritten and generated builds.
The comparison also checks cancelation and event detail, plus a host acting
as a tab with its own focus and accessible label. The form probe can test the
actual exported Button with `CUBE_BUTTON_USE_LIBRARY=1`; it checks native
submitter data, validation, reset, and inherited fieldset disabling. The
local compiler emits event bindings without inline handlers so they work
under the normal site security policy. Ten controls passed the focused
comparison in both themes. The catalog remains incomplete.

Link, ActionBar, Status, Banner, Toast, and Alert passed their original
browser contracts against handwritten and generated components. Link
keeps native navigation, inherited inline typography and wrapping, and
cancelable navigation. ActionBar exercises its real generated Button.
The feedback family shares MessageBase to observe slotted content and
derive supporting copy without duplicates. Alert matches cancelable button
dismissal and the synchronous public dismiss method. All 32 focused
comparisons passed across light and dark themes (16 of 114 components).

Box, Card, and Page use the same generated BoxBase for live layout values,
alias precedence and spacing tokens. Their original Chromium contracts passed
without edits. Page also passed its original narrow-screen test for a wrapping
action bar above a single keyboard-scrollable region. The focused integration
count is 19 components and 38 appearance comparisons.

The source catalog uses its final filenames for all definitions, including
shared bases. Row and Col preserve legacy alignment, spacing and container
resize behavior. PanelHeader and DockedPanel exercise cancelable disclosure,
keyboard activation, and nested Button ARIA states. Image matches fallback
loads, event detail and the accessible placeholder. These five passed their
original tests unchanged. The focused catalog now covers 24 controls with 48
comparisons. This remains a draft pending all 114 and the compiler release.

KeyValuePairs, ButtonGroup, Pagination, Breadcrumb, and Sidebar passed the
unchanged original Chromium contracts and the generated/handwritten parity
checks. The added cases cover custom value callbacks and keyed reordering,
nested action context, cancelable selection and navigation, and the public
Sidebar toggle return value. The prerelease draft now contains 29 of the
114 required components with 58 focused comparisons across both themes.

DeviceFrame, Checkbox, Switch, and Radio passed unchanged original Chromium
contracts. The generated form controls also passed native form data, reset,
required validation, fieldset disabling, and canceled keyboard input checks.
Radio grouping respects the form and shadow root. DeviceFrame preserves
cancelable orientation changes and its public method. The draft now covers
33 of 114 controls; all 66 focused theme comparisons passed.

NumberInput and Stepper passed their original tests and additional behavior
checks for cancelable edits, native bounds and step validity, submission,
form reset, disabled fieldsets, and keyboard/button stepping. The source and
release checks now track 35 of 114 controls.

ProgressSteps, ExpandableSection, and PropertyGroup also pass the original
Chromium contracts. Their generated controls preserve controlled step
selection, keyboard focus and touch layout, cancelable disclosure and reset,
slotted extras, and accessible disclosure IDs. PropertyGroup isolates events
from nested disclosures. The draft now has 38 of 114 controls.

EmptyState preserves live heading and icon changes, including keeping the
slotted action visible when the heading and icon are cleared. It composes the
generated Col, Row, Heading and Icon, and passes its original Chromium
contract and the focused light and dark comparison.

Field preserves the native disclosure, unique help/error references,
label-driven focus, and propagation of validation and accessibility state
to both native and generated controls. The focused browser fixture compares
against a generated NumberInput and native input/textarea replacements.
Field's unchanged spec also passed with a standalone handwritten TextInput
loaded only in the test fixture. No handwritten Field or TextInput code
ships in the generated artifact. Repeat that contract once the declarative
TextInput is available.

RemoteCursor and CommentPin share a generated StudioCanvasBase stylesheet
and event handlers. Both pass their unchanged component contracts and the
focused Chromium tests for named regions, marker graphics, disabled focus
state, cancelable activation, and keyboard nudge in light and dark.

Tree and CommentThread preserve the shared CollectionBase, including native
keyboard navigation, selected and disabled items, cancelable activation,
and an accessible empty message. Their unchanged Chromium contracts passed
against handwritten and generated definitions. The two collections and the
canvas markers also share one generated StudioViewBase stylesheet.

TokenInput composes generated buttons and uses a form-associated list to
submit repeated values under the same name. The original spec and additional
Chromium tests verify both appearances, multiple values, required validation,
cancelable changes, read-only behavior, and form reset.

RadioGroup retains the single native radio group inside its shadow tree.
It normalizes and deduplicates options, preserves keyboard choice and ARIA
descriptions, and exposes cancelable selection, form entries, validation
and reset. Its unchanged spec and focused light/dark checks passed. The
focused test requests validation after rendering values: the handwritten
control can report its previous validity immediately after an options
change or reset.

Avatar retains locale-aware initials, a stable palette, real image failure
and recovery, automatic contrast, presence state, and cancelable keyboard
removal. ActivityFeed composes the generated Avatar and preserves native
timestamps, the layout, custom description renderers, and empty state.
Their unchanged contracts passed against handwritten and generated widgets,
and additional Chromium tests passed in both appearances.

EditableLabel preserves a draft separately from the committed form value,
including F2 focus, selection, cancelable edits, explicit save and cancel,
Escape, and an optional save on blur. Its unchanged spec and the focused
tests passed against the handwritten component and generated light/dark.

ColorSwatch normalizes the full hex palette, retains the alpha byte, and
supports pointer and keyboard selection in both text directions. Dynamic
colors respect the normal content security policy. The original test and
additional Chromium comparisons passed, including accessibility, form
submission/reset, and disabled fieldset behavior.

Tooltip uses a native top-layer surface, follows anchors in transformed and
nested scrollports, flips when it reaches an edge, respects explicit bounds,
and restores the trigger's existing description. TooltipProvider uses the
generated Tooltip and retains delayed focus/hover, shortcuts, disabled
button explanations, nested scope isolation, dismissal, and title cleanup.
All 45 original test runs passed across handwritten, generated light, and
generated dark. Only unported integration fixtures load their original
implementation. Four additional comparisons passed on the untouched
generated pages with normal content security policy.

SegmentedControl shares its normalized rows and orientation with
ChoiceGroupBase, and renders generated Tooltip and Button children.
Its original styling and interaction tests passed unchanged across the
handwritten version and generated versions in both themes. The focused
Chromium comparison also checks vertical arrow navigation, typeahead,
cancelled and accepted closes, and switching to multiple selection.

Tabs extends ChoiceGroupBase and composes generated Buttons. It preserves
manual and automatic roving activation, named panels, dirty markers,
close events, and custom headers supplied as DOM nodes or Markup templates.
The separate Markup runtime bridge keeps the template lifecycle intact.
The original 12 Chromium runs and the focused light/dark comparison passed.

RangeInput and its RangeSlider compatibility alias preserve scalar versus
paired native form values. Both generated controls passed focused checks
for bounded keyboard input, cancelable events, and changing variants.
The separate legacy Slider keeps its scalar API, native step="any",
vertical layout, and pointer interaction state. The original browser
contracts passed for keyboard and touch, range taps and dragging, value
normalization, ordered form values, fieldsets, restoration and reset.

VerificationCode retains one native form value while rendering separate cells.
All 33 original test runs passed across handwritten, generated light, and
generated dark, including paste/selection, invalid and complete states,
cancellable edits, masking with correct caret behavior, accessibility, and
native submission, restoration, and reset. The generated control preserves
literal string props so a code is never converted into a number by reflection.

ThemeProvider matches the bundled Cube token theme, updates slotted content
from inline and fetched definitions, and restores prior CSS values and
priorities. It rejects unsupported token values without replacing the last
working theme and aborts stale fetches. The original component contract and
focused Chromium runs passed in both appearances.

Popover and HoverCard share anchored panel positioning and cleanup without
using handwritten overlay classes. Fifteen original runs passed across
handwritten and generated light/dark builds. Focused tests cover cancelable
opening, keyboard and inside/outside focus, an iframe inside the panel,
viewport flip and clamping, and live tracking of transformed anchors.

Menu preserves accessible buttons, links, checkable items, group separators,
shortcuts, and custom renderers. It also preserves keyboard focus and scroll
controls in vertical, horizontal, and right-to-left layouts. All 18 original
runs passed across handwritten and generated light/dark, plus eight focused
comparisons across Menu, Link, Button and SegmentedControl.
