# Cube's declarative Site Builder port

## Goal

Keep each existing Cube implementation and its adjacent Site Builder definition
until the generated implementation passes behavioral parity. Build one set of
definitions in two places:

- Cube builds its importable JavaScript components and types for BOS.
- A Site Builder project installs Cube's JSON library and compiles only the
  components, parents, themes, and assets it actually uses.

Do not implement a definition by wrapping, importing, or re-exporting the
existing Cube class. The existing class is a test baseline, not a dependency of
the generated component. Use shared CSS/theme resources and narrow reusable
helpers only when they replace a capability that is impractical to express
declaratively. A helper does not register an element or render a component.

## Gates

1. Enumerate every tag in the existing registration catalog, including
   ModalRenderer and both legacy sliders. Fail the full-suite test for a missing
   definition or missing used dependency. Do not expose a partial export under
   the stable package entry.
2. Validate the complete collection with Site Builder's component validator.
   Preserve public tag names, class exports, properties, defaults, named
   slots, CSS parts/tokens, and supported input/event contracts.
3. Build separate fixtures in two paths: the current published Cube runtime
   and an isolated Site Builder build with only the JSON library. Compare real
   browser render and update behavior in light and dark themes. Exercise focus,
   keyboard, cancelable events, form association/reset/submission, modal focus
   return, data rendering, gestures and asynchronous lifecycle as appropriate.
   Use the existing contract suite as the behavior checklist.
4. Add checks for two variants sharing a parent, the native inheritance chain,
   compiled CSS and JS shared between consumers, and absence of unused
   components and assets in a minimal site output. Install the packed npm
   library in a clean consumer.
5. Only then publish the stable library entry. Switching BOS to generated npm
   modules and removing the current source are later changes.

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

The first release remains additive. The existing Cube TypeScript, styles, npm
entry points, Storybook, and browser contracts are not removed.
