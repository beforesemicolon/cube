# Cube browser attribute contract

`observed-attributes.json` records the public attribute names and order from
Cube 1.4.1, plus the documented control groups shown by the production
Playground. It contains no component implementation. The package build
preserves this contract because a shared JSON base can move a property to a
different point in the generated inheritance chain without changing its
public component API.

When deliberately changing the public API, update the matching contract entry
and the component JSON. The Playground uses the same versioned order for its
controls. New component tags without an entry use generated attributes and
groups directly.
