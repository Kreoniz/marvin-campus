# Architecture

- `cmd/campus`: application configuration and graceful HTTP shutdown.
- `internal/httpapi`: routes, validation, response policies and client limits.
- `internal/timetable`: public planned snapshots and group/lecturer lesson
  overlaps. The optional HTTPS MCP endpoint shares the site's cache, upstream
  client and request limits. MCP access uses an invitation token.
- `internal/cache`: SQLite snapshots, freshness, same-key load coalescing and
  admission of at most 32 distinct refreshes. Fresh hits and existing-flight
  joins do not consume another refresh slot. Eviction recency writes have minute
  precision; snapshot check and expiry times are independent of recency.
- `internal/upstream`: one active source request, at most 32 admitted requests,
  cancellable queue waiting (25 seconds), 500 ms spacing and source cooldowns.
- `internal/schedule`: normalization and source cache lifetimes.
- `internal/share`: reading permanent legacy comparisons. Public creation is
  disabled; the existing database and links are retained.
- `src/lib`: pure schedule calculations, reversible URL encoding, query options,
  selection state, link synchronization, PWA integration and analytics policy.
  `schedule-ref` gives group/lecturer/room/VUC selections source-scoped string
  keys; natural canonical IDs remain at API boundaries. `ScheduleData` does not
  pretend a room is a group. Imported coverage is checked per entity and date.
- `src/app`: React providers, theme entry and application shell/help.
- `src/features/comparison`: page composition, comparison state, navigation,
  results and data status. It composes the independent groups and schedule UI.
  `use-schedule-hotkeys` registers physical Vim keys with TanStack Hotkeys;
  editable fields, composition and visible overlays retain keyboard ownership.
  The optional shortcut preference is separate from comparison state and URLs.
  View preference is validated in `view-preference.ts`, with separate general/VUC
  storage keys. `current-lesson.ts` selects current/next personal lessons using an
  explicit Omsk clock and the existing subgroup, coverage and expiry policies.
  Day, Week and List share `day-content.ts`/`DayEmpty` for empty-state truth.
- `src/features/groups`: group search, direct subgroup selection and ordering.
  Compact chips open a schedule menu with subgroup, spotlight and management
  actions; pressed spotlight state uses fill without decorative checks.
  In Day, the same menu's «Показать на шкале» action closes the popover before
  asking the primary calendar's ref handle to reveal the typed source and transfer
  focus to its lesson or status notice. This presentation action does not change
  selection, URL or history.
  Multiple spotlight IDs persist locally per general/VUC workspace. `ComparisonPage`
  waits for link/workspace restoration before pruning removed selections;
  spotlights do not change URLs or schedule data. The single schedule-search dialog combines the existing
  combobox search with the reusable ordering/removal list. Removing its last
  selection keeps search available. Management drag passes the final typed
  selection order through `onReorder` to `view.reorder` once; arrow/Alt moves
  remain individual operations. The exploratory name/icon chooser has been removed.
- `src/features/resources`: typed lecturer/auditorium queries and linked metadata
  actions adding to the same selected set. Unified search and kind visibility
  reuse the calendar/list, ordering and spotlight workflow. Resource HTTP
  endpoints allow only `lecturer` and `auditorium`; normalization whitelists public
  lesson fields and canonical refs, retaining legacy teacher/room strings. Cache
  and Query keys include resource kind and ID. Resource weeks reuse snapshot
  deadlines and the same typed persistent worker cache as group and VUC weeks.
- `internal/vuc` and `scripts/import-vuc.py`: bounded configured document datasets
  and a local importer. The API exposes a typed platoon catalogue and requested
  weeks or single dates with per-platoon covered/unresolved dates and source evidence; it accepts
  no public uploads or request-controlled filesystem paths. Optional configured
  originals are hash-verified at startup and served as the unchanged PDF/DOCX bytes
  by canonical VUC ID; availability is independent of date coverage.
  `scripts/update-vuc.py` freezes explicit current-semester inputs, invokes the
  importer and publishes a new dataset/originals directory together without
  changing live settings or removing prior sets. See `docs/vuc.md`.
- `presentation-cohort` and `use-presentation-cohort`: publication policy above
  independent query caches. The personal agenda observes just its active group
  or pair while navigation, links and search retain the complete selection.
  A week and typed selection set define a generation;
  the first usable snapshot for **each** source is shown as soon as it arrives,
  even when other reads or requests are pending. Replacements for published
  data coalesce for at most 1.2 seconds while requests run. Same-week retained inputs
  survive selection changes. Snapshot deadlines and current errors are checked
  independently of publication. A unique source occurrence can keep its card
  through an edit to its time or room without changing shared-event matching.
- `src/lib/planner.ts` calculates date presets, remaining breaks and pairwise
  intersections over the same subgroup-aware schedule data as the calendar.
  The planner requests one weekly pair at a time through the existing query
  client. It starts with the selected week when in range, respects Retry-After
  and checks snapshot expiry on reuse. Stop invalidates the search generation.
  Shared queries may finish without advancing a stopped search. No new server
  endpoint, person-tracking data or persistent search history is needed.
- `src/features/schedule`: time grid and lesson cards; geometry stays separate
  from the pure calculations in `src/lib`. Day and week views both render the
  same consolidated `lessonBlocks` events. `features/schedule/model` allocates
  vertical presentation lanes against semantic and painted bounds. Calendar
  display bounds are independent of domain intervals; VUC defaults to 09:00
  while preserving real earlier events. Presence gutters clear external card outlines.
  `WeekBoard` shares schedule headings, visibility and ordering between
  the default general Week and Day. In Week, `SevenDays` fixes seven equal
  columns to one time axis. `weekRanges` groups exact intervals before
  `verticalLayout` resolves partial overlaps. Each event keeps its identity.
  Wide layouts use `weekLessonCount` to include every class in a parallel
  bundle. Narrow layouts show up to three named time strips, and
  `overflowTimes` counts additional schedules. `WeekOverflow` uses the same
  entries in the desktop popover and mobile sheet. Only its explicit Day
  action changes the view.
  `useColumnOrder` handles pointer and keyboard gestures. `reorderColumns`
  maps the visible order into the full selection for one history change.
  In Day, `week-board.ts` projects folded and pinned keys onto the selection.
  It calls `verticalLayout`
  for each visible participant before spanning adjacent slots. Gaps and
  the frozen column boundary split spans into a full card and linked
  segments sharing the original block. The day overview follows the visible
  columns. The roster and comparison still receive the full selection,
  subject to display filters and calculation eligibility respectively.
  `useBoardMotion` measures keyed entries around explicit changes. It skips
  motion on data refreshes and respects reduced motion. The mobile roster
  and lesson details share a dismissible `Sheet` with focus restoration.
  `campus-expanded-week` selects the detailed, scrolling Week and
  `campus-four-across` stores the Day density preference. Neither flag is
  part of a shared URL.

  Compact Day and the detailed Week use `source-layout` projections based on
  `verticalLayout`'s semantic/painted-bound collision allocator. Canonical blocks render once.
  Their first selected visible member owns presentation; hidden kinds promote
  the next visible member. By default, active owned blocks get stable source
  bands in selection order, with internal overlap sublanes. The phone Week
  can project these bands onto fixed group positions (see below). The
  compact opt-out retains selection-priority ties and
  source affinity within free occupied lanes. Width tiers (160/144/128/112 pixels)
  follow retained rendered lanes, with six-pixel gaps and nine-pixel clearance.
  Card member labels/colors provide orientation without source headers.
  `ComparisonPage` owns the `orderedLanes` boolean and passes it to settings and
  both primary calendars. Guarded localStorage reads/writes use
  `campus-ordered-lanes` (`on`/`off`; only `off` disables lanes). Missing,
  unrecognized or inaccessible storage defaults to on. This local presentation
  choice never enters URLs/history, schedule data or calculation inputs and
  leaves List unchanged.
  Outside the fixed phone layout, sources without owned cards reserve no
  geometry. Known cards remain visible even with incomplete coverage. Week reports unavailable
  sources by date; Day keeps navigation in each selected source's menu and exposes
  honest empty/unknown/coverage notices. `sourceJump` resolves an owned first
  occurrence or an existing shared card containing the requested member; hidden
  source actions explain their state without redirecting or changing visibility.
  Day anchoring retains logical event identity with typed-source fallback,
  clamping offsets on contraction. Week navigation measures date columns and
  preserves date/offset anchors, including a previously focused keyed card when
  switching presentation modes. Day also remembers the focused card while
  settings owns keyboard focus. Initial/date/Today reveals stay pending until
  usable cohort geometry, unless deliberate scrolling cancels them. Repeated
  Today reveals without writing duplicate date history. All calendars use page
  vertical scrolling, horizontal navigation and focus reveal clearing the rail.
  General calendars default to Week. VUC defaults to List on all screens.
  The personal agenda uses the group snapshots and shared event identity
  from the general calendar. Selecting a friend only changes the agenda rows.
  In compact multi-day Week, `WeekOverview` draws all dates from the same
  canonical placements as the grid. The selected date mounts immediately.
  IntersectionObserver prepares nearby columns once per week. Date headings
  and scroll geometry remain present at every offset. Native scroll snapping
  settles before committing a swipe to the selected date. Cached column
  positions avoid remeasuring every date on each scroll event. With a coarse
  primary pointer, general Week uses native horizontal scrolling. The scroll
  container keeps its identity when the viewport crosses a breakpoint.
  Ordered phone Week fits three columns by default and four when
  `campus-four-across` is `on` and the viewport has room. The allocator
  preserves every collision sublane. Only column width and position change.
  Ordered phone groups reserve equal positions during loading. After
  checking semantic and painted overlaps for every participant, a shared
  card can span adjacent members. Unsupported layouts use ordinary bands.
  `campus-personal-week` and `campus-fold-friends` opt into independent
  personal projections. Only a saved `on` enables either one. With two to
  five groups and ordered lanes, `week-layout.ts` projects the personal
  group and an optional second group into cards and the others into fixed rail slots. Each shared
  lesson has a single trigger, even across nonadjacent slots. One chronological
  scan checks painted and semantic conflicts for every member, including aliases.
  Rail and List triggers share the local `LessonPreview` popover. Distinct simultaneous
  lessons keep their own time-aligned columns.
  The projection falls back to ordinary lanes for overlapping subgroups,
  military preparation and long lessons. It never changes calculation inputs.
  Manual lane overrides in `use-week-lanes.ts` are scoped to the visible
  selection set. The ordered allocator gives expanded schedules priority
  over folded ones and retains separate hit areas for collisions. Hiding a
  source filters presentation blocks only. Comparison uses the original rows.
  `src/lib/agenda.ts` projects complete reading entries,
  retaining individual bundle occurrences and participant records. The list
  groups exact intervals first. Only then does `agendaStarts` group equal starts
  for display, keeping distinct lessons and all end times. The optional
  personal projection keeps unambiguous overlaps in
  a separate disclosure and mounts those entries only when requested. The
  pair selector reuses `compareDay` on a local slice of existing schedules.
  Calendar layer and kind visibility are local UI state and never
  remove calculation participants. Rooms remain occupancy overlays. The vertical grids
  render presence/free ranges from `compareDay` through `ComparisonHighlights`;
  URL modes remain compatible and never filter the calculation inputs.
  Shared events retain full participant data; vertical lanes separate distinct events conflicting in time
  or painted bounds.

- `src/shared/ui`: small shared icon controls. Components import unlikely-ui
  through its public subpaths and style app layout with Tailwind utilities.
  The theme's `--u-font` uses the same local Onest as the initial document.
  `src/app/styles.css` loads Tailwind, the published DS stylesheet/adapter,
  the local font, semantic Tailwind theme aliases, the app's presence colors and
  a short opacity entrance with typed color properties for stripe transitions,
  decorative resource SVG masks and a short-height search-dialog fallback.
  Subgroups use the base group color; saved-data muting is handled separately in
  lesson cards. Dynamic schedule geometry
  and categorical colors use computed styles; there are no app component
  stylesheets or parallel control resets. TanStack React Query owns browser request state;
  the service worker owns persistent offline responses. The active view reads
  exact kind/owner/week saved responses with `saved-schedules.ts`, orchestrated by
  `use-comparison.ts`, while normal requests run. The newer usable observation
  wins for display without overwriting Query data or errors. Persistence runs
  in the worker after the network response can be delivered.
  `public-cache.js` supplies shared validation, payload bounds and effective
  deadlines to foreground readers and the standalone worker; `pwa-build.ts`
  inlines it into the worker and includes it in the build hash. Controlled GETs
  have one writer, the worker's fetch handler. A request begun before the page
  has a controller keeps the message handoff even if one arrives in flight.
  Offline availability is read from storage after the write.
  The existing shared store bounds responses to 100 entries and 2 MiB each,
  including the public VUC catalogue. The browser activates a prepared shell
  when the last controlled old window closes. The menu can also activate a
  waiting worker. Only the requesting tab reloads on controller change. Other
  old tabs offer a reload without sending a second activation message.
  The worker retains one preceding shell
  for their hashed assets.
  Deadline timers update stale/expired state in an idle tab and on Omsk Monday.
  Unknown groups in readable links resolve through a pool of three catalog
  lookups; URL order and ambiguity rejection are preserved.

The API returns 429 plus Retry-After for a client limit, and 503 plus Retry-After
for local refresh saturation. Source failure is separate; saved data remains
visible with an honest warning. The generous per-client burst permits loading
up to 30 groups behind a shared NAT. Forwarded addresses are considered only
when the direct peer belongs to explicitly configured trusted proxy CIDRs.

## Reversible group codes

`ФИТ-232` stays `fit-232`. Letter tokens that can be decoded in more than one way
are separated after `~`: `Ю-232` is `~yu-232`, `ЫУ-232` is `~y_u-232`, `Ц-232`
is `~ts-232`, and `ТС-232` is `~t_s-232`. Latin original letters use l-prefixed
tokens: `FIT-232` is `~lf_li_lt-232`. This preserves alphabet identity and mixed
codes. The decoder accepts a compact code only when it has exactly one decoding.
No format-version parameter is required. Old ambiguous unseparated codes require
a fresh link rather than an arbitrary choice of the first matching group.

`s2` means public subgroup number 2. Exceptional catalog names use `gID`; a
subgroup without a public number uses `sidID`. Old `/s/id` comparisons already
contain source IDs and remain readable. Duplicate catalog names with distinct
source IDs must be resolved through explicit selection, never first-match lookup.

Subgroup resolution uses each response's own catalogue. The merged historical
catalogue retains menu labels, but cannot prove which conflicting ID is current.
Ambiguous public numbers and unverifiable raw-ID-only comparisons remain explicit;
absence from a week without subgroup-specific lessons does not invalidate it.

`/vuc` reuses `ComparisonPage` with a VUC-only catalogue and selection boundary.
Typed URLs retain that page context, while mixed comparisons keep `/compare`.
Its saved selection uses a separate local key; canonical source IDs and the
weekly API remain available. A single platoon in List or Day and military previews use
`GET /api/vuc/{id}?date=YYYY-MM-DD`. The client separates day and week keys in
TanStack Query, Cache Storage and presentation state. A valid cached week
can supply one known day offline. A day never supplies a week. `MilitaryPreview` reads
same-date VUC data within academic military-preparation details; its remembered
personal choice is presentation state, independent of comparison participants.
The shared preview shows the lessons for the selected date inline on the grid
and once in the day list. Only the grid measures how many complete rows fit
inside its existing time interval. The list disclosure holds the platoon
selector and document links.
Document rows remain complete on the dedicated page.
Popover hover, safe pointer travel and press semantics build on Base UI;
Campus explicitly pins an open preview on its first press.

Personal VUC choice uses the published unlikely-ui Select.
