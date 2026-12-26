# Product rules

The app's public name is «Кампус». It compares public university schedules.
Presence means the interval
between a comparison participant's first and last in-person lessons, including breaks; it does
not establish a person's actual location. Free windows subtract all lessons,
including online lessons, from the participants' shared presence. Groups,
lecturers and covered VUC platoons can participate. A lecturer's result describes
teaching duties only. Rooms are occupancy overlays, not comparison participants;
their gaps do not establish physical availability or opening hours.
When a complete comparison has no shared presence, its summary explains whether
a selected group has no onsite lessons or the groups' presence does not overlap.
A group without onsite lessons is not silently excluded from the comparison.
Unavailable schedules and selections whose subgroup cannot be resolved are
marked in the group strip and excluded from calculations. If at least two usable
selections remain, show a partial result naming both the included subset and
excluded selections. With zero or one usable selection, show no shared result.
Keep the original selection and URL, and keep known lessons visible. A successful
empty week and usable saved data remain valid inputs; neither is excluded simply
for being empty or saved.

Shared lessons require matching source identity and event details. Matching
subject text and time alone do not establish a shared lesson. Unavailable data
must never be interpreted as an empty schedule.

The whole group is the default selection. Selecting a subgroup includes that
subgroup and group/stream lessons. The choice persists across weeks, including
weeks without subgroup data. Public subgroup numbers appear beside group names.
Lesson labels describe source membership, independently of that filter. A
whole-group lesson keeps the base group name when a subgroup is selected; shared
events retain each participant's own subgroup membership.

Saved subgroup identities are checked against the current response's catalogue.
A unique current public number can resolve an obsolete internal ID; conflicting
or ambiguous identities cannot establish free time. A subgroup missing from one
weekly catalogue is not by itself invalid. Raw-ID-only selections remain visible,
but cannot establish a complete comparison when subgroup lessons exist and the
response does not verify that ID.

The general calendar opens in Week on phones and desktop. The VUC page starts
with List on both. Week, Day and List keep the same names as sources change.
With academic groups, “Мои пары” shows a personal agenda from the selected
date through Sunday.
A single group is implicit. Multiple groups require a personal choice.
The comparison button includes one other group's lessons and shows joint
presence only with complete data for the two. Choosing a companion from the
list remembers that preference locally. Only the active group or pair is
loaded here. Switching to the calendar restores the full selection.
The chosen view survives resizing, selection changes and restart,
separately for the general calendar and VUC. The header's “Ещё” button
opens display settings, theme and help.
The list preserves exact intervals and subjects, shows known shared lessons once
and expands parallel bundles into separate lessons. Lessons starting at the same
minute share one heading and a thin vertical guide. If their end times differ,
each row shows its own end time. Otherwise the heading shows the full range.
Entries use dividers. Room and teacher
details wrap naturally. The title and room are visible in the row. The title
opens the teacher, original audience labels and other source details. A complete
comparison can display its windows and shared presence in the chronology.
Partial or unavailable comparisons keep their explanation below the known lessons.
The saved «Моя группа» preference identifies which selected group supplies the
next lesson independent of order. List marks current and upcoming lessons separately on Omsk today.
Week retains the same information in accessible lesson names. Room changes require fresh, unambiguous
in-person lessons with known rooms.
List shows every lesson by default. When several begin at once, personal
intervals and entries come first, retaining each exact end time. The List
setting “Сворачивать пары других групп” opts into folding a friend's lesson
under the one personal interval it overlaps for two to five fresh group
schedules. Exact times remain visible inside.
Shared lessons involving the personal group stay in the main list. Multiple
overlaps, incomplete or saved data, spotlight and military preparation retain
the full chronology. With three to five groups, «С кем пересекаюсь» compares
the personal group with one other group or everyone. This local choice leaves
the main comparison, URL and selections intact. On desktop it sits beside
List. Elsewhere it opens from the summary. Incomplete comparisons never
establish a free window for the missing participant.
With a single eligible schedule, the list can use it without an explicit choice.
Its summary and freshness retain the same data semantics as the grid.
Schedule headings and 44px chips open a menu with subgroup selection,
personal group and spotlight toggles where available. Board headings group
fold, solo and pin in one row. “Ещё” opens management, removal and any
available action to clear spotlights. “Назад” returns to the main controls.
Active spotlights retain their categorical fill on chips and individual lessons.
Shared cards mark the edge and keep the participant names legible.
The whole-group option and unresolved selections retain their labels.
Scope captions never ellipsize;
the whole-group caption is “Все” and short subgroup numbers retain a separate
chevron. One schedule-search icon opens a dialog combining search and the complete
selection of all schedule kinds with move-up/down and removal. A nonempty query
gives the body to results; “Выбраны” opens management in the same
dialog, and Back restores the query and result scroll. Empty search shows quiet
management rows. The whole dialog can scroll at very short viewport heights.
Pointer and touch management drag commits its final insertion order once, so one Back/Forward
restores the pre/post-drop order. Cancellation leaves history unchanged.
Move-up/down buttons support touch; Alt+arrows remain available.
The same dotted grip works in search, the strip and the board. A drag suppresses the following click.
Removing the last group keeps the search open and focuses its
input. The unified search starts empty, without suggestions, and queries the
official group/lecturer/room categories plus the configured local VUC catalogue.
Results show compact Г/П/А/В kind markers with full accessible names.
The field shows outstanding searches and names the last pending category.
A failed category has its own retry while successful categories remain usable.
For the same query, results arriving later appear below the displayed rows.
An exact group match ranks first among results arriving together. Otherwise,
new results that can still be added precede selected ones. Published rows stay put.
Its reserved results area keeps the search field still while typing and loading.
Adding a schedule keeps the same search dialog, query and results open, including
the first addition from the welcome screen. The row stays in place and shows
“Загрузка пар” until a week is available, then “Добавлено”. An unavailable
week without a usable snapshot shows “Нет данных”. Focus returns to the search input; Escape, outside
click or Close dismisses the dialog. The 30-schedule cap disables further additions
and explains how to make space without closing the dialog.
Shorthand such as `АБ-101-2` first searches the complete real name. Only after
fresh results establish a unique exact `АБ-101` does it check that group's
selected week and offer a confirmed `/2` as an explicit result. Unknown or
ambiguous subgroups are not guessed; the confirmed base group can still be
chosen as a whole. This reuses the ordinary bounded week query, including on a
first search without a remembered catalogue.
The mobile calendar spans the available screen width, while controls and card
content keep their internal spacing. The compact header keeps group names and
subgroup scope visible. Display settings hold layer and kind visibility and
clearing all spotlights. Kind visibility changes cards only, not selection or
calculation; hidden selections remain marked and can be restored directly.
The compact layout also covers short landscape viewports up to 1000 pixels wide.
Its header stays at the viewport edge on an opaque theme-colored surface,
providing a solid boundary for native mobile scroll-edge effects. Day source
status sticks below it when present; keyboard scrolling reserves room for the app header.
The default general Week fits Monday through Sunday across the viewport.
All dates share one time axis. On wide screens, select a lesson for details.
Simultaneous classes stacked in one interval share a time label. The +N
count includes each hidden lesson in a parallel bundle and counts a confirmed
shared lesson once. Hover or keyboard focus previews the list. Click to keep
it open and press Escape to dismiss. On phones a single schedule shows rooms.
Up to three named schedules have their own strips. Further visible schedules
are counted once each at the start of their classes. Close starts share a tap
target and retain individual times in the list. The list stays in Week until
“Открыть день” opens Day at the first listed schedule. Folding affects display only.

Tap a date to open Day. Keyboard users can move between dates with the arrows
and press Enter. Back restores the originating Week, scroll and focused date
even when the two entries have the same date. Only explicit view choices
change the preferred screen. Week, Day and List share the same page width.
All views share header controls. VUC retains
its separate selections and published document dates.

The general ordered Day opens one date with schedules side by side.
Each date has one horizontal timeline per on-screen schedule. Rows match the
column order and colors, with morning on the left. A shared event marks
each participant. A plus count means only other schedules have lessons.
Ellipses indicate loading, a question mark indicates missing data and a
dash means a known empty date. The overview keeps a single keyboard tab
stop with arrow navigation. Tapping the selected date reveals its first column.

Week and Day share the same order and folding state. Drag headings or rows
in “Колонки” by the dotted handles. Alt with Left or Right moves a heading,
and Alt with Up or Down moves a row. Dropping across the pinned first
position releases the pin and offers undo. Only entries in the dragged strip or filtered
list change places. Escape cancels the gesture. A completed reorder updates
the comparison and its URL once.

Open “Колонки” to search, filter, pin or fold schedules. In Day the overview docks
beside larger comparisons on wide screens and opens in a sheet on phones.
The personal group starts pinned if available. Pinning brings a schedule
to the left and holds it there when another column fits beside it. At least
one column remains open. The header menu offers the same actions, with a
shortcut under the grid to restore the most recently folded schedule or
show all. Pinning and folding are local to the page. Links and calculations
still use the complete selection and normal eligibility rules.

In Day a phone fits up to three columns by default. “Плотнее” tries four when
space permits. Wide screens fit up to six or twelve, depending on density.
Horizontal scrolling reveals more columns. A swipe changes the date within
the week when all columns fit. Density and “Подробная неделя с прокруткой” are
device preferences. The latter restores the multi-day calendar, where a
settled swipe on a phone selects the leading date. VUC keeps its calendar.

The mobile calendar follows the date controls immediately. Its brief result, partial count, freshness and a deduplicated VUC document download follow the timetable. The full included/excluded roster and calculation qualifications live in a closed-by-default disclosure. Desktop result cards also show only the result and a short partial count by default; they grow naturally when details are expanded, without an internal scrollbar. Day and Week use page scrolling vertically. The detailed Week and overflow lanes can scroll horizontally. Only the day selector shows the date
in mobile day view. A single selected group shows its timetable without a repeated
invitation to add another group.
When Day has no rendered lesson and no enabled meaningful comparison overlay,
it uses a compact notice rather than a full empty time scale. Day, Week and List
distinguish known-empty selected dates/subgroups, saved-empty data, hidden
lessons, loading and missing/unresolved coverage. Known lessons remain visible
in partial comparisons; hiding cards alone does not prove an empty day.
On Omsk today, the general Week shows the local clock on the hour
rail without repeating current and next markers on the cards. Day, desktop Week
and VUC can show a compact current/next summary for a single selected
group/subgroup or VUC. It includes simultaneous lessons,
saved/document qualifications and room/building or remote details. Other dates,
lecturers/rooms and unusable or unresolved inputs do not infer a personal
schedule or a finished day. The clock follows minute boundaries and focus return.
Custom scrollbars fade out fully when idle, preserving their reserved space.
The selected-schedule strip reserves an eight-pixel scrollbar track below its 44-pixel chips. Soft edge fades appear only where more selections can be scrolled into view. Exclusion outlines stay inside the 44-pixel chip bounds. The visible thumb is four pixels thick and never covers the schedule-menu control. The dragged chip follows the pointer while neighbouring chips show its destination.
Scrolling, hover, dragging and visible keyboard focus reveal them; focus left by
a click or tap does not. Forced-color mode keeps scrollbars visible.
Today stays beside the date, including desktop Week, and remains available in
the date picker. Repeated Today and `t` reveal the selected column without
adding duplicate date history. Cold/date navigation reveals the selected day
once the first usable cohort geometry appears; deliberate scrolling during
loading and later refresh anchors take precedence. The mobile selected date
retains an explicit system-color marker in forced colors, independently of focus.
Compact hour labels omit `:00`; full times remain available to assistive technology
and in lesson details. The time scale and event durations stay proportional.
Online lessons use a contrasting two-pixel dashed outline.
Shared presence is enabled by default and uses an amber bracket. Shared free
windows are available in the summary and highlighted in green by default. Display settings can hide either layer. Both layers require at least two usable participants. Their independent visibility is transient presentation state in Display
settings; it does not alter comparison inputs or links. Compact summaries show
both results. The existing URL mode remains readable and selects summary order
for old links; it no longer limits the visible calendar to one layer.
Sunday defaults to next Monday,
unless a date was explicitly selected. Group colors remain stable when reordered.
On the seven-day board and Day, colored edges mark ownership. Parallel
classes use translucent stripes, and the foreground follows the card surface
for subject, room and metadata. The detailed scrolling week and List retain
their decorative resource patterns.

Ordinary detailed week cards use the group color on their edge and a lighter tint
behind the time, room and subject. Lecturer and auditorium cards use a
lightly tinted neutral surface, a categorical inset edge and distinct cap/door glyphs
repeated diagonally. Text strokes and an opaque outline around the text keep labels and metadata links
legible over the stronger motif, including List. Resource selection chips use the same grammar;
spotlight uses categorical fill with dark motifs and no inset edge. In forced
colors, a double inset marker identifies spotlighted cards and List entries
independently of the outer focus/popup outline and remote dashed border.
Short calendar cards reserve space for a side-only marker so it cannot cross text.
Lecturer chips match group width and may truncate a long surname. The full label is available in the menu. Visible kind text/icons also identify them. Parallel bundles
retain their stripe meaning and omit the decorative resource motif. Remote dashes,
saved clocks and individual spotlight markers remain independent.

The optional multi-day Week opens with full cards by default. With two to five groups, ordered
lanes and a chosen personal group, even with active spotlights, “Свернуть остальные” switches to
one rail per other group in selection order. Pressing a rail opens lesson
details in place, keeping the date and scroll position. “Оба расписания” or
“Все расписания” restores all cards. With three to five groups, “Показать рядом с моей”
in another group's menu shows its cards beside the personal schedule. The remaining
groups use rails. “Свернуть до полосы” closes the second column. This choice is
local to the open page and does not change order, links or comparison inputs. The personal week and List folding
preferences persist separately on this device and never enter shared links.

In the multi-day ordered Week without a platoon, tap a lane header to fold that schedule
into rails or tap its number to expand. The toolbar can keep the personal,
highlighted or first schedule open while folding the rest. The eye button or
schedule menu hides one lane at a time, keeping at least one expanded.
Hidden chips move to the end of the strip. Showing a lane restores its position.
The strip respects reduced motion. These overrides last
until the selection changes or the page closes. Calculations and links keep
every selected schedule.

The default Week keeps date headings visible during page scrolling. Matching group codes can be omitted from single-group cards.
The common time axis prioritizes the live clock, starts on the selected day,
then frequently shared start times. Cards keep their own time where needed.
In Week and Day, a mint tag marks the next known personal room on fresh
lessons. It includes an arrow when space permits. The corresponding start
time is accented when visible on today's time axis. In the multi-day view on wide screens
a newly revealed off-screen date is centred when space allows.
A regular lecturer lesson shows the first selected visible lecturer on its
own line with the attending group or source audience below. Extra selected
members are counted and remain available in details.

The multi-day phone Week gives a single timetable two adjacent dates when
possible. Ordered lanes fit up to three columns across by default. When four
fit at a minimum of 80 px per card, “По 4 в ряд” below the grid switches
to four. “По 3 в ряд” restores the larger cards. This device preference
also applies to mixed source bands. Additional columns scroll horizontally.
For two to five groups the default ordered view uses equal lanes. Pending schedules
keep their place, so loading a missing group cannot move the others in this
layout. A shared card can span adjacent members. Overlaps within one group,
parallel bundles, long lessons and military preparation retain the ordinary
scrollable layout. The time scale stays constant across the week.

Outside the board, Day and the detailed Week can use stable schedule lanes in selection order for
that date. Only sources owning visible canonical cards reserve a band; shared-only
aliases, hidden sources and sources without owned cards reserve none. Known cards
remain visible when their source has incomplete coverage. Actual or minimum
painted-height overlaps within a band get internal sublanes. Adjacent cards and
bands have six-pixel gaps and nine-pixel rail/presence/focus clearance, without
kind-transition gaps or source headers. Colors, member labels and kind icons
identify schedules. Outside the phone Week layout, width follows retained rendered lanes: 160 pixels for up to
three, 144 for four to six, 128 for seven to twelve, and 112 above twelve.
Cards do not stretch into spare viewport space.

Display settings offer “Дорожки расписаний”, checked by default, with the help
“В порядке выбора. Выключите для компактного вида.” Turning it off immediately
packs events into reusable lanes in both Day and Week. Compact placement preserves
semantic/painted collision safety, selection-order ties and bounded source
affinity. The choice persists locally across reloads, dates, workspace changes
and resizing; missing, unrecognized or blocked storage defaults to lanes on.
It affects the Day and Week grids. List, URLs, history, counts and calculations
are independent of this preference.

One full shared card belongs to the first selected visible participating source,
including a lecturer or room moved ahead of its groups. Every canonical block
appears once, retaining full membership and details. Hidden owner kinds promote
the next visible member. Selection, counts, presence and free-window calculations
are unchanged. Member order follows selection order in every view and details.
Shared vertical cards use categorical member sectors beneath the heading.
Capacity follows measured width and available height, with readable leading
names and a remainder for dense membership. Horizontal rows keep one fitting
row regardless of duration. Full membership remains in details; saved collapsed
members retain their clock marker. Spotlight uses fill without decorative checks.

In the compact Day view, each selected schedule's menu offers «Показать на шкале».
After the menu closes, this reveals and focuses its first owned occurrence, or an existing
shared card actually containing it when it has no owned occurrence. This can
skip an owner's earlier solo lesson. Hidden-kind choices explain the hidden
state without changing visibility or redirecting focus to a card. Genuinely
empty, unknown and uncovered sources create no visual columns; their distinct
states remain accessible through source menus, compact notices and data details. A shared-only
member is labelled as shared, never empty. Shared-only aliases add no empty bands.
Logical event anchoring retains the event through reorder or width changes,
with a source fallback if it disappears. Keyboard focus clears the actual rail.

Long vertical event text starts at the top. Short free intervals keep true height;
inline text appears only when it fits, and exact ranges are visible in the day
summary outside horizontal scrolling. Long calculation membership is collapsible.
Missing data remains explicit and never establishes an empty schedule.
Teacher and auditorium schedules add to the same calendar from linked lesson
metadata or unified search; there is no separate resource inspector. Only
canonical source IDs create links; unknown IDs remain plain text and virtual
rooms have no physical-room link. Identities include source and kind, so equal
numeric IDs can coexist. Their events retain actual group/stream audience,
teacher details and visible kind distinctions. Proven shared events combine
missing metadata deterministically and retain conflicts explicitly.
Large teacher rosters may expand after three names; one teacher stays visible.
Mixed comparisons can be copied and restored; old group links retain their
meaning. Recently opened lecturer, auditorium and VUC weeks use the same bounded
offline store as groups. Unopened or expired weeks fail explicitly. Search results retain the 24-hour grace
period and explicit retry rather than becoming indefinite fresh data.

VUC is a local document import, not a live website feed. A selectable platoon
retains its document period, exact original dates, source cells and warnings.
Coverage and unresolved dates belong to each platoon independently. Unknown or
ambiguous days never establish an empty timetable or free windows. Ambiguous
cells remain visible as source text outside the timed grid. Merged cells keep
their original time headings; continuous envelopes crossing breaks are marked
unresolved for calculation. The main catalogue is the explicitly configured current-semester input set; old
documents are kept privately and never selected by filesystem timestamps. An
operator command prepares a new complete dataset and exact originals from explicit
inputs, leaving the old set intact; switching both paths requires an API restart.
Archived data is never shifted into the current year. A date action opens a nearby covered date explicitly when other schedules
are already selected. Source documents/imported data remain outside Git.
Compact status names the local document's import time and unchecked website
freshness; live-source checks are reported separately in mixed comparisons.
When import time is unknown, details label checkedAt as server response time.
Displayed, machine-readable and tooltip timestamps describe the same event.

In the default Day, changing the date slides the date marker and fades
the timetable into place. Pinning, folding, restoring and changing density
move the affected columns. Phone sheets slide in and can be dismissed by
pulling the handle, pressing Escape or using the close button.
The multi-day phone Week animates the selected date and slides to a nearby date. Distant jumps land directly with a short fade. Neighbouring lessons
are readable as soon as they enter the viewport. Other views fade in mounted
live-source lesson entries over 180 ms without moving their geometry.
Available VUC document cards remain static; an unknown lesson kind has no question-mark badge.
Saved/fresh, focus and parallel-stripe colors interpolate over 300 ms; data
status and clock markers update immediately. Revalidation of an existing entry
does not replay its entrance. Reduced-motion preferences disable these effects.
Each schedule's first usable snapshot appears when it arrives, including
independent device reads while the network is pending. Replacements of
already visible data coalesce for up to 1.2 seconds while requests run and
settle immediately once requests finish. Valid published
same-week inputs remain visible when another schedule is added. Other-week
lessons are never retained beneath new dates. Publication cannot extend snapshot
expiry; errors and hard expiry remain explicit while an update is held.

Each group spotlight can be toggled independently; several groups can be active.
A shared event matches if any participant is selected, retaining its normal
subject and metadata. Each participant sector or list badge is emphasized
independently: selected participants retain their categorical fill;
other participants are muted even within a matching shared event.
Other events keep their group hues with a quieter fill and readable text;
they remain interactive and retain their positions. Remote dashed
outlines, parallel-event stripes and saved-data clock markers remain explicit.
Opening lesson details retains the full participant colors and information.
Spotlight survives reloads and date, subgroup and view changes. Its typed IDs are
saved locally, separately for the general calendar and VUC. Initial link/workspace
restoration must settle before missing selections are pruned. Removing a group drops only
that group from the spotlight set. Fewer than two remaining groups clears the
set. Display settings and the schedule menu can clear all spotlights together.
Viewing a temporary link does not prune highlights belonging to the saved workspace.
Spotlight and Day/Week/List are saved local preferences; neither enters comparison
URLs or changes the presence/free calculation.

Each multi-day Week date has its own minimum width derived from its retained rendered
lanes in the chosen presentation mode. Empty dates retain a column; unknown, failed, expired
or uncovered sources remain explicitly named in the day's unavailable status
and calculation details. Known lessons remain visible even when their source is
excluded from calculation. Navigation measures actual date columns and preserves
the visible date/offset across geometry changes. Lane allocation reserves both
the true interval and the minimum painted height, so short events cannot collide.
In compact mode, nonoverlapping events from different sources can reuse the same lane. An isolated
lesson stays compact. Pressing a card highlights it without moving its geometry.
Calendar positions still represent the actual duration. A long military
preparation card uses that space to show the chosen VUC platoon's lessons.
Simultaneous distinct lessons of one group use stripes. Saved comparison ranges
retain their color with dashed edges and a weaker free-window fill. Layers use
the same usable comparison subset independently of spotlight selection.

Subgroups use their group's unchanged base color and retain their visible public
numbers. There is no subgroup shade setting. The side-index concept (03) is
preferred for future exploration but remains a mockup, with implementation deferred.
Saved-data muting is independent of subgroup membership and remains enabled.

### Finding time together

One schedule shows the current and next rooms or the first upcoming lessons
on the selected date. Alternatives, online classes and saved data are labelled.
With multiple participants, the next common break uses the remaining duration
on Omsk today and looks through Sunday. Only dates with complete comparison
coverage qualify. The full summary retains earlier intervals. Sharing a time
includes the date, Omsk time, participants and a live link. No time is reserved.

“Пересечения” compares two selected groups or lecturers on demand. The
editable semester presets are September through January and February through
August. These are date shortcuts. A custom search is limited to 217 days.
Only weeks with usable data for both participants contribute results. Missing
weeks can be retried. A common class requires a matching nonempty event ID
and occurrence details. Other time overlaps show both subjects and locations.
Presence covers the interval between on-site lessons and includes teaching time.

With a group and a lecturer, “У аудитории” suggests at most ten minutes
directly before or after a published on-site lesson with a room. Both schedules
must be clear during that time within the group's on-site day. Online classes
also block time. The suggestions cannot confirm presence or travel time.

Home restores the last saved selection separately for the calendar and VUC.
A different general comparison opened by link leaves an existing workspace
untouched until “Сохранить набор”. “К своему” returns Home. An ordinary edit
outside that temporary comparison saves the selection. Learning public group
names for offline links is independent of saving the workspace. Repeated edits
with no change add no history entry. Actual edits retain Back/Forward steps.

Comparisons live in readable URLs, not on the server. Current-week source data
is cached for thirty minutes, future weeks for an hour, past weeks for a day; group
searches for a day. A successful stale snapshot is available for at most another
24 hours and retains its original check time. There is no manual source refresh.
Usable saved responses appear during reload and revalidation, including when
other selected schedules are still pending. A visible online comparison
revalidates active schedules when freshness ends. A failed or stale response
does not start an automatic retry loop. A stable status row
shows freshness and opens per-group details; affected cards/participants use a
muted background and clock marker. Derived results and empty days identify saved
data too. A missing or expired snapshot never becomes an empty schedule.
The details show a common check minute only for matching fresh states/times;
individual timestamps remain available, and differing or failed states are explicit.

The installable PWA keeps a complete application build and recently opened group,
lecturer, auditorium and VUC weeks for offline restart, plus the public VUC
catalogue. The shared store holds at most 100 responses of at most 2 MiB each.
Per-source details report the actual saved week and original timestamps after a
successful storage read, or a missing, expired or unavailable entry. Browser
eviction and storage denial can remove availability; installation alone does not
guarantee it. Reading a snapshot never extends its freshness or hard cutoff,
including the shorter TTL when an Omsk future week becomes current.
Unopened weeks, missing coverage and unavailable data never become empty
schedules. Originals and private attendance are not automatically cached.
HTTP errors and cancelled requests remain errors. The browser prepares app
updates in the background. A prepared build activates after the last window
controlled by the previous worker closes or when a user explicitly applies a ready
update from the menu. Schedule refresh continues within
an open session. One previous complete shell supplies hashed JS/CSS to windows
left open by the update button.
The installation icons use a dark background and a bold character outline.
The manifest uses the dark Mint canvas for launch. The browser toolbar follows
the app's light or dark canvas, including a saved preference or a system change.

Keyboard day selectors support Left/Right and Home/End. Page Up/Page Down change
weeks while preserving the selected weekday; week controls also support
Left/Right. Commands are scoped to navigation controls and do not intercept
typing, native selects or open dialogs. Ordinary keyboard access works at every
viewport width; the small command set adds no hotkey dependency.

Lesson hover previews use the library's pointer-safe region. A first click pins
an open preview; a second click, Escape, Close or outside press dismisses it.
Moving from the card into its popup keeps the preview available.
Compact fine-pointer previews open beside the card when a side fits; otherwise
details require a press. Touch popups may overlap tall cards to remain bounded.
Hovered, keyboard-focused and popup-owning cards retain a visible outline, including
resource cards with decorative inset shadows. Resource names use quieter 12px
selection-chip text. VUC chips show the compact source label without a shield
or repeated “взвод” caption and keep the same 44px height.

The dedicated `/vuc` page compares VUC sources only, using the same calendar,
list, scope and data-status components with a separate saved selected set. Opening an explicit VUC link is a temporary view: only a subsequent selection edit adopts that set as the saved VUC workspace. The first catalogue addition opens the timetable. The search button can add more platoons. A single platoon in List or Day offers its covered dates and loads the selected date only. A compact VUC link shares the existing date row; the empty main welcome also links to the page.
The general calendar still accepts mixed VUC selections. Military-preparation
lesson details can preview one personally chosen VUC schedule for the same date;
this preference does not join a comparison or infer a group-to-platoon mapping.

A military-preparation row in List shows its exact interval and participants.
The personally chosen platoon's lessons are visible once per day next to the
first such row. In Day and Week, long military preparation cards show as many
complete platoon lessons as fit and indicate how many more are available.
The full list is accessible in the grid card's details. The preview has
independent freshness and retention. Document
warnings, source intervals, unparsed cells, and the original download remain
available in details and on the dedicated VUC page. An explicit empty personal
choice remains empty even if one VUC is in the comparison. Download availability
is confirmed by a usable active catalogue and is independent of date coverage.
The footer deduplicates downloads by document.

Where selected VUC sources share the same compact platoon name, navigation, management, membership details and calculation exclusions add document years and, if needed, an existing source description. Identical metadata falls back to the document-scoped ID. Non-colliding names stay compact; chips retain their 44px height and show the disambiguator on a secondary line. Labels never change source identity or date coverage.

The VUC page puts its calendar before results and the compact document download. Day and Week use page scrolling vertically and keep horizontal scrolling for tracks. Rendered time scales start at 09:00 by default and end after the latest known event; actual earlier or later times remain visible. Week's unknown date retains a 09:00–18:00 scale without implying empty coverage. Day without a rendered lesson or meaningful enabled overlay uses the compact unknown-data notice instead.

Lecturer and room cards use a tinted surface and a diagonal kind pattern. A lecturer card keeps the cap icon with the name, including on shared lessons. Other resource cards remain neutral. Hover colors transition over 150ms unless reduced motion is requested. Amber presence brackets reserve a gutter clear of card borders and their hover/focus outlines. Date controls center their label; header action targets stay at least 44px while their gaps remain compact. The footer source link has no extra separator.

Vim shortcuts are enabled by default and can be disabled persistently in Display settings. Physical keys work with Russian layouts: h/l change day, Shift+h/l move seven days, j/k scroll, gg/Shift+g reach the calendar edges, t selects today, / opens schedule search, 1/2/3 select Day/Week/List and ? opens help. These commands ignore editable fields, composition and visible dialogs/popovers; existing scoped Arrow/Home/End/Page commands remain available.
