# Temporary compiler for Cube review builds

Built and packed from Before Semicolon Site Builder PR #95, commit
`e32a615086f52a2b4a5eef244adb347e0c97866a`, with Node 26.13.1 using
`npm ci && npm run build && npm pack`.

This development dependency lets GitHub and the hosted Playground build the
same JSON-generated components before Site Builder 1.19.0 is published.
It is not part of Cube's published files. Do not publish Cube from this
revision. Replace this tarball pin with the exact registry release and remove
the tarball before release.

The package is marked private only while it has this temporary pin. Remove
that marker when switching to the registry release.
