---
name: "Activity feed"
title: "Activity feed"
description: "Show an ordered activity history with the actor, avatar, description, and time."
order: 1228
layout: document
---

# Activity feed

Provide entries in the order to display. Give every entry a stable ID. Use an ISO date or timestamp for `timestamp` and formatted text for `timestampLabel`. Plain descriptions are text. To display richer content, pass a JavaScript `renderDescription` callback. The application owns loading, formatting, and audit policy.

`<cb-activity-feed>` · `@beforesemicolon/cube/collaboration/activity-feed`

:::component
<cb-activity-feed accessible-label="Project activity" items='[{"id":"created","actor":"Maya Chen","initials":"MC","description":"Created the project","timestamp":"2026-11-29T12:00:00Z","timestampLabel":"November 29 at 12:00"}]'></cb-activity-feed>
:::

[{{t.cubeReference.openPlayground}}](/playground/?path=/story/collaboration--activity-feed)

The bold actor name and small timestamp share a line next to the avatar. The activity description appears below at the standard component text size.
