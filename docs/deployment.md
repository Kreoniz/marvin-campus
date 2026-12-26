# Deployment

Deployment remains manual by the owner's choice. GitHub CI validates the
repository. The existing admin SSH connection runs the installed receiver.

## Current release 0.13.1 — 2026-12-26

[Campus 0.13.1](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.13.1)
was activated at `2026-12-26T17:25:30Z` from release revision
`9baff4ba6bef0a3d0f415047ed8ff837cbcda090`. The image config ID is
`sha256:398d5cee25ecbb31a855aa3dfc1a442af456043c4b49b846e323cd73df59c367`.
The published archive SHA-256 is
`2781cf9ba2c8306d15476e1b967fa63e82d9a0faa764b80978968062be7a22cf`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/51980971027)
passed for the release revision. Both published assets matched their local
digests. The isolated image and public site matched 40 file hashes, three
app-shell routes and API health. A VUC date matched 6 lessons from the
same week. Unauthenticated MCP requests returned 401. The receiver preserved
all 108 legacy comparisons. The SQLite backup passed `quick_check` and the
previous image matched its tag. Only the image selection changed in the
production environment.

Chromium checked the packaged calendar with synthetic schedules at widths
from 320 to 1550 px. Week, Day and List shared a page width. Checks covered
both themes, simultaneous lessons, preview pinning, Escape and focus return,
column controls, touch reordering, reduced motion and a 30-schedule week.
The clock stayed on one line at 18:51. Two tabs kept 0.13.0 while the update
waited. The next offline launch used 0.13.1 with cached schedules. Manual
rollback and reload of the other tab passed in isolation.

## Previous release 0.13.0 — 2026-12-26

[Campus 0.13.0](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.13.0)
was activated at `2026-12-26T12:59:26Z` from release revision
`13ca2e7b6bff9492afbd07a3d537a090b506a071`. The image config ID is
`sha256:c26a571ce8a3015b5a51754ce893ab2e31b7cf2b7689ff7048e5a6b050cdafc4`.
The published archive SHA-256 is
`42b2f6b8351a420b1e62cb6291db03ce07edb2bbafbf0d0f48eeb856be89297d`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/51949629230)
passed for the release revision. Both published assets matched their local
digests. The isolated image and public site matched 40 asset hashes and
passed three app-shell routes and API health checks. A live VUC date matched
6 lessons in the weekly response. MCP returned 401 without credentials.
The receiver preserved all 108 legacy comparisons. The SQLite backup passed
`quick_check`. The previous image was verified and only the selected image
changed in the production environment.

Chromium checked the packaged calendar with synthetic schedules at widths
from 320 to 1380 px. Scenarios covered shared lessons, possible meeting
times near a teacher's class, skipped weeks, stopping and resuming a search,
time sharing, drag and keyboard moves, pin undo, saved workspaces and Back.
A 30-schedule Week opened a time list and then the matching Day column.
Two open tabs retained 0.12.0 and an unfinished search while the update
waited. The next offline launch used 0.13.0 with cached schedules. Manual
rollback and reload of the other tab passed in isolation.

## Previous release 0.12.0 — 2026-12-26

[Campus 0.12.0](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.12.0)
was activated at `2026-12-26T11:49:36Z` from release revision
`89b95e0d186f05ab21094756971d481ec91e8c5d`. The image config ID is
`sha256:4d5d34d5253f1781c9665a8a2682d34def2a94dd9443b7305b44c1fea42ff017`.
The published archive SHA-256 is
`c802f2f12a5ffaf4e047c3fdf5b81d2f14d55d0edbf6bda114021049cac194ca`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/51942288904)
passed for the release revision. The isolated image and public site matched
all 37 asset hashes and passed three app-shell routes and API health checks.
A live VUC date matched 6 lessons in the weekly response. MCP returned
401 without credentials. The receiver preserved all 108 legacy comparisons.
The SQLite backup passed `quick_check`. The previous image was verified
and only the image selection changed in the environment.

Chromium checked seven visible dates with synthetic schedules at widths
from 320 to 1380 px. Opening a date preserved folded columns and keyboard
focus. Checks covered overlapping lessons, partial data, reduced motion,
touch scrolling, reordering and cancellation. With 30 schedules, a drag
reached the last position in Week, Day and the sidebar. Two open tabs
kept 0.11.0 and an unfinished search while the update waited. The next
offline launch opened 0.12.0 with cached schedules. Manual
rollback and reloading the other tab passed in the isolated browser.

## Previous release 0.11.0 — 2026-12-26

[Campus 0.11.0](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.11.0)
was activated at `2026-12-26T11:05:52Z` from release revision
`931d1287712486892378c01400bbecd07f2cdad8`. The image config ID is
`sha256:e66afb9774a37e36158f8fe5d7868ff147bac6c49a552560b8bf9d22e1b62e6c`.
The published archive SHA-256 is
`09fa1af6b1cd2eca18a68e96028301ad4e8477e002be6a817a96f723428d4a06`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/51937368831)
passed for this revision. Both the isolated image and the live site matched
all 37 asset hashes. Three app-shell routes and API health passed.
A live VUC date matched 6 lessons in its weekly response. MCP returned
401 without credentials. The receiver preserved all 108 legacy comparisons.
The SQLite backup passed `quick_check`. The previous image was verified
and the environment changed only its image selection.

Chromium checked the Week layout with synthetic comparisons of up to
30 schedules. At 390 px, the timelines matched the three or four visible
columns. The pinned column stayed in place during a swipe. Folding kept
the comparison result and URL intact. Checks also covered incomplete
data, keyboard focus, touch dismissal and reduced motion. The packaged
app showed six or twelve columns at 1380 px. Two tabs kept 0.10.1 and
an unfinished search while the update waited. The next offline launch
opened cached schedules in 0.11.0. Manual rollback and reloading the
remaining tab also passed in the isolated browser.

## Previous release 0.10.1 — 2026-12-26

[Campus 0.10.1](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.10.1)
was activated at `2026-12-26T10:22:11Z` from revision
`da219030d055b47a1cc30754c6cf96b797f860e4`. The image config ID is
`sha256:3feda1d51eeb3d798e96a70bd2a6843795b1ebc754e106223bd07de758e0e984`.
The published archive SHA-256 is
`c74e351b59ffa6ef47e0c827dfd18b8b40c2c2d5bf81272df290cb95ae7b9dce`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/51932280699)
passed for the release revision. The isolated image and public site matched
all 37 file hashes and passed three app-shell routes and API health checks.
A live VUC day matched 6 lessons in the corresponding weekly data.
MCP returned 401 without credentials. All 108 legacy comparisons were
preserved. The SQLite backup passed quick_check, the rollback image was
verified and only the image selection changed in the environment.

Chromium checked Mint in light and dark modes using synthetic schedules.
Three columns fit at 320 px. At 390 px, changing between three and four
columns preserved the selected date, comparison results, URL and lesson
count for six schedules. The preference survived reload. The desktop
check used a 1360 px viewport. Two open tabs kept 0.10.0 and an unfinished
search while the update waited. The next offline launch opened 0.10.1
with cached schedules. A separate local check exercised manual rollback
and reloading the second tab.

## Previous release 0.10.0 — 2026-12-26

[Campus 0.10.0](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.10.0)
was activated at `2026-12-26T00:15:16Z` from revision
`03727877a307456412ee78b49621adbf654fbf2a`. The image config ID is
`sha256:b153984a35d3b0f6e6e773147e2b55d2908a510f0e8a3956fb69f8ff9c66db58`.
The published archive SHA-256 is
`e28082f344da2c9e4423e0bb76aeb50d14734104f745f5227ad28cfc08077194`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/51869189124)
passed for the release revision. The isolated image and public site matched
all 37 file hashes and passed three app-shell routes and API health checks.
A live VUC day matched all six lessons in the corresponding weekly data.
MCP returned 401 without credentials. All 108 legacy comparisons were
preserved. The SQLite backup passed quick_check, the rollback image was
verified and only the image selection changed in the environment.

Chromium checked the calendar with synthetic schedules at 320, 390 and
1360 px. At 390 px, the personal agenda requested one schedule and added
one more when comparing with a friend. The cached lesson kept its position
and focus during a refresh. Two tabs kept their active version and an open
search retained its input while the update waited. After both tabs closed,
0.10.0 opened offline with the saved schedule. A separate local test
exercised manual activation and reloading the second tab.

## Previous release 0.9.0 — 2026-12-16

[Campus 0.9.0](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.9.0)
was activated at `2026-12-16T02:59:32Z` from revision
`6b0ef7dd4bc030927a1d65d9424cf5026f0b4cc7`. The image config ID is
`sha256:1a6b37583cc4e7f39ec8d0b3284aac0b238c7b0e45f5f6832257c40099181bdd`.
The published archive SHA-256 is
`1810fe147afe6b42e8fc0430b03742a4b1ff09fd535d301f0e28e22c3664ec2e`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/49705887795)
passed for the release revision. Both the isolated container and public site
passed all 37 file hashes, three shell routes and API health checks. One live
VUC date matched all six lessons from its weekly response. MCP returned 401
without credentials. All 108 legacy comparisons were preserved. The SQLite
backup passed quick_check, the previous image was verified and only the
image selection changed in the environment.

Chromium exercised the personal agenda, comparing schedules with another
group, lecturer cards and hiding and restoring a lane at 390 and 1360 px.
The single-platoon list fetched only the two dates visited. With two 0.8.1
tabs open, the update waited without interrupting search. After both tabs
closed, 0.9.0 opened offline with a saved schedule and release notes.

## Previous release 0.8.1 — 2026-12-15

[Campus 0.8.1](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.8.1)
was activated at `2026-12-15T15:04:52Z` from revision
`7829311c305f6769770dea36e2194ea0c8ac01bb`. The image config ID is
`sha256:08f70ba1fff756d5bbf0c51e695fa29efc298421fcfde8956ad29e66b5f82c67`.
The archive SHA-256 is
`2611fffc846c57b1869b2577e5fa40584d0206dadf1e043c196c4929797ff03d`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/49570631990)
passed. The backend executable matched 0.8.0 byte for byte. Both the isolated
container and the public site passed all 37 file hashes, three shell routes
and API health checks. MCP returned 401 without credentials. The receiver
preserved all 108 legacy comparisons. The SQLite backup and previous image
were verified, and only the selected image changed in the environment.

Chromium exercised folding, hiding and restoring lanes with four groups
and two lecturers at 390 and 1440 px. The five-group personal week retained
its companion controls. The prepared 0.8.1 opened offline after both 0.8.0
tabs closed. A separate manual transition back to 0.8.0 in the local test
confirmed that the second tab could apply the update independently.

## Previous release 0.8.0 — 2026-12-15

[Campus 0.8.0](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.8.0)
was activated at `2026-12-15T14:28:18Z` from revision
`c1dfc9db4593e36bd62a99e166be8ad4a7a2e8f4`. The image config ID is
`sha256:5a76b71fee16d17a637667928139a14b4f478366ab477051ea1a119e28d83bcf`.
The archive SHA-256 is
`99a0fa4d2ef5882f0b68eacc28cc66362f190ef47d60dee1e534805b7b5d991b`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/49562739742)
passed on the tagged revision. Isolated and public HTTPS checks matched all
37 image files, three app-shell routes and API health. All 108 legacy
comparisons were retained. The container is healthy, the SQLite backup and
0.7.0 image are available, and only the image selection changed in the
environment. The public MCP endpoint returned 401 without a token.

Chromium exercised a shared lecturer lesson and pinned
headings at 390 px and a five-group week at 390 and 1440 px using image assets.
A prepared update from
0.7.0 opened offline after both old tabs closed. In a separate activation
using the previous build as the update target, the 0.8.0 menu reloaded
only the requesting tab and the second tab could still update on demand.

## Previous release 0.7.0 — 2026-12-14

[Campus 0.7.0](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.7.0)
was activated at `2026-12-14T05:23:17Z` from revision
`2ca233675c8de1490c719c6a6a3f861c57f02e20`. The image config ID is
`sha256:7e2b2ac365bcc0e1b53e433a26706584ea02a2aedde9a0fb37d8e1dac5eec103`.
The published archive SHA-256 is
`8c2def3823f06f36382b92bd0429dcbc83bd96b6c0d61c8a47571001ba3db7af`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/49219012517)
passed on the tagged revision. Isolated and public HTTPS checks matched all
37 files, three app-shell routes and API health. The receiver backed up SQLite
and preserved all 108 legacy comparisons. The running image is healthy, all
other environment settings are unchanged and the 0.6.0 image is available for
rollback. The public MCP route returned 401 without credentials.

Chromium verified a five-group comparison at 390 and 1440 px, including a
shared lesson and changing the companion without additional schedule requests.
With two 0.6.0 tabs open, the new worker waited and the search stayed intact.
After both tabs closed, 0.7.0 opened offline with a saved schedule and release
notes.

## Previous release 0.6.0 — 2026-12-11

[Campus 0.6.0](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.6.0)
was activated at `2026-12-11T07:26:19Z` from revision
`675dad7879f3ded81d0ef0c079b37dc10d89c60e`. The image config ID is
`sha256:6833a06d66f10e20b96402e588d735397e75dba358d3992fc3b22b810d9669cd`.
The published archive SHA-256 is
`a591eff96f56b6ee42506c6eaa35d703f3be2c181217d1b78a00a7481dba6dfc`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/48735919044)
passed on the tagged revision. The isolated image and public HTTPS checks
matched 37 build files, three app-shell routes and API health. The receiver
backed up SQLite and preserved all 108 legacy comparisons. The previous image
with the 0.5.0 frontend and Campus MCP remains available for rollback.

At a 390 px viewport, Chromium verified background preparation, preservation of
the open search in 0.5.0, activation after both old tabs closed, and an offline
launch of 0.6.0 with a saved schedule and release notes. The public MCP route
accepted authenticated discovery and rejected missing or invalid credentials.

## Previous release 0.5.0 — 2026-12-02

[Campus 0.5.0](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.5.0)
was activated at `2026-12-02T12:12:39Z` from revision
`47d8a40f7429cb83df34bfd0e8856a89fef842b9`. The image config ID is
`sha256:daac1a08fdefe152cf2c3b7d9bfadd91e38d9947b28b6382cad931d292ae2506`.
The published archive SHA-256 is
`0323b442ab63332abdc2b6f3495b2ad1700d366f5dda4470ce3c3696353da2d7`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/46878506949)
passed on the tagged revision. The isolated image and public HTTPS checks
matched 37 build files, three app-shell routes and API health. The receiver
backed up SQLite and preserved all 108 legacy comparisons. The running container
is healthy. The previous 0.4.0 image is available for rollback.

Chromium verified background preparation on reconnect, activation after both
old tabs closed, an offline launch with a saved schedule, and the 0.4.0 update
button. A second old tab could still load its original lazy bundle offline.
A later worker installation left an open 0.5.0 search intact and activated
between sessions.

## Previous release 0.4.0 — 2026-12-02

[Campus 0.4.0](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.4.0)
was activated at `2026-12-02T10:53:03Z` from revision
`21d172c14819eda89d61b4e649f2b9867ccd55e3`. The image config ID is
`sha256:2d0efc1aeff39fd83d2185678db008eaf0ff10d0bc4f507e5d5af4fa920c52bd`.
The published archive SHA-256 is
`5b04d5d1b8c0450e108878aa2adb87c2a5587b94963fa57c5f7ce752d746d31e`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/46865203628)
passed on the tagged revision. The isolated image and public HTTPS checks
verified all 37 build files, three app-shell routes and API health. The receiver
backed up SQLite and preserved all 108 legacy comparisons. The running container
is healthy. The previous 0.3.3 image is available for rollback.

Chromium verified a button-driven upgrade from 0.3.3 and an automatic upgrade
after the last old tab closed. The prepared 0.4.0 shell and its version history
opened offline.

## Previous release 0.3.3 — 2026-11-18

[Campus 0.3.3](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.3.3)
was activated at `2026-11-18T13:16:53Z` from revision
`e566a4ae964fb8d010b3d304551c2abbaacaf7f1`. The image config ID is
`sha256:412a78c274aefe4f2fbf11964125eb40836b4822514ddc67992028f4b5dfb66e`.
The published archive SHA-256 is
`c07d6573376a551833e3ce013d282098bebae7bdb744b357fe6e995ae6069ee1`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/44311690856)
passed on the tagged revision. The isolated image and public HTTPS checks
verified all 37 build files, three app-shell routes and API health. The receiver
backed up SQLite and verified all
108 legacy comparisons after activation. The running container is healthy.
Before and after activation, the Compose configuration, non-image environment,
VUC data and originals, receiver, container hardening, networks and volume matched.
The previous 0.3.2 image is available for rollback.

## Previous release 0.3.2 — 2026-11-18

[Campus 0.3.2](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.3.2)
was activated at `2026-11-18T09:00:13Z` from revision
`2f1fdbe11ad1d63c73a494fbc237c3e2e2fc4678`, image config ID
`sha256:ff19640bcb01c154c1517bc25d5329c3a728cdcaba116a400850e01e2d68c2a8`.
The release archive SHA-256 is
`13d38c5e6afbd60b7b99706a20521c008d20cb13d8f408b41e29a59a61641646`.

[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/44271361856)
passed on the exact tagged source. The isolated image and public HTTPS matched
all 37 build files, including Onest and the service worker. Health and
3 app-shell routes also passed in both environments.

The receiver created a consistent SQLite backup and preserved all
108 legacy comparisons. Before/after checks matched for Compose, the
receiver, non-image environment, VUC data and originals, hardening, networking
and the cache volume. The previous healthy 0.3.1 image remains available
for rollback.

## Previous release 0.3.1 — 2026-11-02

[Campus 0.3.1](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.3.1)
was activated at `2026-11-02T08:51:39Z` from revision
`1f4897ebf19be18c7d23be0a6d2678a05842ce3b`, image config ID
`sha256:adb96af5c8413e458910c77425a890825dfa961b8055213dc1507f9a45e6ea0b`.
The release archive SHA-256 is
`538d959f56872c144c73d0d2b433a70ac592caf688068e82dc0d25b5f343c7af`.

The receiver verified provenance, created a SQLite backup, preserved all 108
legacy comparisons and verified canonical HTTPS assets. Before/after snapshots
matched for Compose, non-image environment, VUC data and originals, hardening,
networking and volume. The previous 0.3.0 image remains available for rollback.
The isolated image and private HTTPS checks verified health and all 35 built files.
Canonical HTTPS was verified locally on the server with normal TLS verification;
public DNS was unavailable during activation.

## Previous release 0.3.0 — 2026-11-02

[Campus 0.3.0](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.3.0)
was active at <https://campus.kreoniz.ru> from merge revision
`e4f314ed0d8ff240690e725761ef11f64db0374a`, image
`marvin-campus:e4f314ed0d8ff240690e725761ef11f64db0374a`, with OCI version
`0.3.0` and image config ID
`sha256:3caa6291149d69f51f5a08d0e5512bb67351ebca7461d1dc607d2e2a8d0ce5a5`.
The compressed image archive SHA-256 is
`4fdd84869c58cdc03621b8803d867114570c2522daee2fc9fe5f9a95d9b889c6`.
The release includes the Linux amd64 image archive and its checksum.
[PR 6](https://github.com/Kreoniz/marvin-campus/pull/6) was merged after its
validation passed; [main CI](https://github.com/Kreoniz/marvin-campus/actions/runs/41340095171)
also passed on the exact tagged source revision.

The unchanged app-only receiver activated the healthy image at
`2026-11-01T19:26:55Z` after a consistent SQLite backup. All 108 legacy
comparisons retained their count and digest. Before/after hashes confirmed
unchanged Compose, receiver, non-image environment and VUC dataset/originals.
Container hardening, networking and the data volume were preserved. The previous
healthy `marvin-campus:b0ef82e3bffe642df64dce742887449babfc4d9d` image and
private backups remain available for rollback.

Independent HTTPS verification matched all 35 built files, health, three
app-shell routes, six VUC week responses and the exact 77,053-byte original.
The isolated local release container passed health, all 35 file hashes and
three app-shell routes before activation. The deployed application source
matched main; the activation record is a later documentation-only commit.

Release checks passed: 171 frontend tests, TypeScript, lint, tracked formatting,
production build, Go race/vet, 12 importer/updater tests, 17 receiver tests and
privacy/history/Gitleaks scans. The existing bundle-size warning remains.
One council code-review round used two Terra and two Sol reviewers; all
actionable findings were fixed. See [release behavior](releases/0.3.0.md) and
[the review and validation record](reviews/2026-11-02-issue-5-code-council.md).

Native browser Back/Forward and focus, offline relaunch, actual two-tab PWA
activation and physical-device readability remain unverified. Static component
renders and worker VM checks do not establish those behaviors. Lane-width
alternatives, resource actions and performance investigations remain open in
[issue 5](https://github.com/Kreoniz/marvin-campus/issues/5).

## Previous release 0.2.3 — 2026-10-31

[Campus 0.2.3](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.2.3)
was activated at <https://campus.kreoniz.ru> from revision
`b0ef82e3bffe642df64dce742887449babfc4d9d`, image
`marvin-campus:b0ef82e3bffe642df64dce742887449babfc4d9d`, with OCI version
`0.2.3` and image config ID
`sha256:696835cf82d6b4157598acd65d619c873ff058d3cacbff210422a66d1be26b18`.
The compressed image archive SHA-256 is
`05c6546067f5512d0248463d6e7bf7beab6ddcc1578b1a6803dbebd78f3ef259`.
[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/41205979844) passed
on the exact tagged source revision.

The receiver activated the healthy image at `2026-10-31T13:44:01Z` after a
consistent SQLite backup. All 108 legacy comparisons retained their count and
digest. Before/after hashes confirmed unchanged Compose, non-image environment
and VUC dataset/originals. Container hardening, networking and the data volume
were preserved. The previous healthy
`marvin-campus:4165588c1b3b6690851c999a7fa9c1199f45858b` image and
private backups remain available for rollback.

Independent HTTPS verification matched all 35 built files, health, three
app-shell routes, six VUC week responses and the exact 77,053-byte original.
The isolated local runtime passed the same HTTP checks before activation.
An initial local health-event harness timed out despite a healthy container;
state inspection and the subsequent HTTP checks passed without an image change.

Before/after captures and focused Chromium checks covered 320px, 390px and
desktop layouts, scrolling, theme changes, settings layering, Escape/focus return,
schedule menus, Day/Week switching and clearance below the compact header.
Physical iPhone/PWA behavior remains unverified; local WebKit could not launch
due to a missing system library. The native iOS blur was not reproduced in
Chromium. See [release behavior and limits](releases/0.2.3.md).

Release checks passed: 134 frontend tests, TypeScript, lint, tracked formatting,
production build and privacy/Gitleaks scans. CI also passed Go race/vet.
Unchanged importer/updater and receiver checks were reused. The existing
bundle-size warning remains.

## Previous release 0.2.2 — 2026-10-31

[Campus 0.2.2](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.2.2)
was activated at <https://campus.kreoniz.ru> from revision
`4165588c1b3b6690851c999a7fa9c1199f45858b`, image
`marvin-campus:4165588c1b3b6690851c999a7fa9c1199f45858b`, with OCI version
`0.2.2` and image config ID
`sha256:00beaf8ceadfc4b4f196a8a0c6376f966f4572c00d78d34239090a696b6d812f`.
The compressed image archive SHA-256 is
`ef2368072db4bd1b51e9f4e6f431041b3a1223b936c0bfd801832ac835b84de2`.
[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/41166394948) passed
on the exact source revision identified by the Git tag and image.

The receiver activated the healthy image at `2026-10-31T04:00:21Z` after a
consistent SQLite backup. All 108 legacy comparisons retained their count and
digest. Separate before/after hashes confirmed unchanged Compose, non-image
environment and VUC dataset/originals. Hardening, networking and the existing
volume were preserved. The previous healthy
`marvin-campus:988ea766bcc9120e417b04a6282aaf96a97a4e34` image and
private backups remain available for rollback.

Independent HTTPS verification matched all 35 built files, health, three
app-shell routes, six VUC week responses and the exact 77,053-byte original.
The isolated local runtime passed the same HTTP checks before activation.

The spotlight reload failure was reproduced before the fix. Two new storage
regressions and nine focused app browser scenarios passed, including delayed
link/workspace restoration, removal, clearing, separate VUC preferences and
320px layouts. Release checks passed: all 134 frontend tests, TypeScript, lint,
formatting, production build and privacy/Gitleaks scans; CI also passed Go
race/vet. Unchanged importer/updater and receiver checks were reused. The existing
bundle-size warning remains. See [release behavior and browser limits](releases/0.2.2.md).

## Previous release 0.2.1 — 2026-10-31

[Campus 0.2.1](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.2.1)
was activated at <https://campus.kreoniz.ru> from revision
`988ea766bcc9120e417b04a6282aaf96a97a4e34`, image
`marvin-campus:988ea766bcc9120e417b04a6282aaf96a97a4e34`, with OCI version
`0.2.1` and image config ID
`sha256:ee7061ba3d4353cbd8cab955fc4ad387eca1595eeecceff30de05314e3077f21`.
The compressed image archive SHA-256 is
`fceeae27668d83628e80183825c42093a3f627327d9c50d531275c8d0a17b77c`.
[GitHub CI](https://github.com/Kreoniz/marvin-campus/actions/runs/41161332880)
passed on the exact release revision. The Git tag and runtime image identify
that same commit; the activation record is a later documentation-only commit.

The receiver activated the healthy image at `2026-10-31T02:48:35Z` after
creating a consistent SQLite backup. All 108 legacy comparisons retained their
count and digest. Separate before/after hashes confirmed unchanged Compose,
non-image environment settings and current VUC dataset/originals. Container
hardening, networking, the named volume and absence of host ports were retained.
The previous healthy `marvin-campus:440ad797b815387892aa69e12456b47bd791d713`
image and private backups remain available for rollback.

Independent HTTPS verification matched all 35 built files, public health,
three app-shell routes, all six VUC week responses and the exact 77,053-byte
original. Historical original access remained unavailable. The isolated local
runtime passed the same HTTP checks before activation.

Release validation passed: 132 frontend tests, TypeScript, lint, tracked-tree
formatting, production build, privacy and Gitleaks scans. CI also passed Go race
and vet. Eleven existing actual-app alpha.3 Chromium scenarios apply to the
unchanged UI implementation. Importer/updater and receiver source trees are
identical to 0.2.0, so their nine and 17 successful checks were reused. The
existing frontend bundle-size warning remains. See [the release changes](releases/0.2.1.md)
and [browser coverage limits](reviews/2026-10-31-unlikely-ui-alpha3.md).

## Previous release 0.2.0 — 2026-10-31

[Campus 0.2.0](https://github.com/Kreoniz/marvin-campus/releases/tag/v0.2.0)
was activated at <https://campus.kreoniz.ru> from merge revision
`440ad797b815387892aa69e12456b47bd791d713`, image
`marvin-campus:440ad797b815387892aa69e12456b47bd791d713`, with OCI version
`0.2.0` and image config ID
`sha256:7a0008afdaedefca83f97fbc879ad826be7ea48b3998f3445767dcdfbe8f871c`.
The compressed image archive SHA-256 is
`9dc73ad52a7ce86cfe59304e00e6cbdf15c2d9029b4c6a8afc13d5c6b6549eec`.
[PR 4](https://github.com/Kreoniz/marvin-campus/pull/4) was merged after successful
GitHub CI. The tag, image revision and merged source identify the same commit.

The receiver activated the image at `2026-10-31T02:10:23Z`, after verifying its
provenance and creating a consistent SQLite backup. All 108 legacy comparisons
retained their count and digest. Non-image environment settings, networking,
container hardening and the named volume were preserved, apart from the two
explicit VUC configuration fields described below. The previous healthy
`marvin-campus:cf8dffa29446d7176d4ad33b19ffcd7e63565780` image and private backups
remain available for rollback.

The current semester document set is stored in the existing data volume,
outside the image and Git: six platoons and 476 imported lessons. A separate
Compose override adds only `VUC_DATA_PATH` and `VUC_ORIGINALS_DIR`; the base
production Compose file is unchanged. The previous configuration was backed up
before adding this override. See [the document workflow](vuc.md).

Independent HTTPS verification matched all 35 built file hashes, public health
and three app-shell routes. All six VUC week endpoints responded with the
expected type, the current original download matched its supplied 77,053 bytes
exactly, and a historical original remained unavailable. This release used DOCX;
successful live PDF parsing was not exercised.

Release checks passed: 140 frontend tests, TypeScript, lint, tracked-tree
formatting, build, Go race tests/vet, nine importer/updater tests, 17 receiver
validation/rollback tests and privacy/history/Gitleaks scans. Two compiled-image
browser scenarios covered the lane setting, shared-card popup and current VUC
download presentation. Their tested candidate and the merged release image have
identical runtime layers. The existing frontend bundle-size warning remains.

The first streamed upload timed out before activation. Uploading the same archive
to private staging and feeding it locally to the unchanged receiver succeeded;
its checksum, size, provenance, backup and rollback checks were retained.

## Previous release — 2026-10-30

The approved calendar UI was activated at <https://campus.kreoniz.ru> from revision
`cf8dffa29446d7176d4ad33b19ffcd7e63565780`, image
`marvin-campus:cf8dffa29446d7176d4ad33b19ffcd7e63565780` with image ID
`sha256:6018701a838d9d6fcd21d77b2ee6329f6bda918a7cc195dfb9a8e1ebd9bb98d4`.
The compressed image archive SHA-256 is
`7e4f119f7d38f7d141c60e1f11789568227c1e6e2f5e179860660be0a9f300ac`.

The manual receiver verified provenance, created a consistent SQLite backup,
activated a healthy container and preserved the count and digest of all 108
legacy comparisons. Production Compose, networking, the named volume and all
non-image environment settings were retained. Independent HTTPS verification
matched all 35 built file hashes, health and two app-shell routes. The previous
`marvin-campus:2026-10-24-ui-1` image remains available for rollback.

Release checks passed: 76 frontend tests, TypeScript, lint, tracked-tree
formatting, build, Go race tests/vet, 17 receiver validation/rollback tests and
privacy/history/Gitleaks scans. [PR 3](https://github.com/Kreoniz/marvin-campus/pull/3)
was merged into `main` as `94d082a6fb975ab211498da0bbf6cc74f77913b3`; animation and
teacher/room work were not included in that release.
At that time GitHub Actions jobs were blocked by account payments/spending
limits, and the owner chose manual delivery. No deployment secrets were installed
in GitHub. This historical restriction did not affect the 0.2.0 validation job.

## Release artifact

Build from the exact committed tracked tree. Keep local reports, environment
files and other untracked material out of the build context. Use Node 26 in the
frontend image and preserve the project's pinned pnpm version.

Tag the image `marvin-campus:<full 40-character commit SHA>` and attach these
OCI labels at build time:

- `org.opencontainers.image.source=https://github.com/Kreoniz/marvin-campus`
- `org.opencontainers.image.revision=<the same full commit SHA>`
- `org.opencontainers.image.version=<the package version, for example 0.2.0>`

An additional build/run URL label is useful for CI-built images but is optional
for manual releases. Export the single tag with `docker save`, compress it with
gzip, and record the SHA-256 of the compressed archive.

## Receiver installation

The receiver assumes the existing Campus project at `/opt/marvin-campus`,
Compose project `marvin-campus`, service `app`, the existing `.env` and cache
volume `marvin-campus_cache` mounted at `/data`. The database is
`/data/campus.sqlite`. Verify these facts against the live host before use.
Do not replace production Compose with the repository's example: production
networking, DNS, proxy membership and environment must remain unchanged.

Install `deploy/receive.sh` and `deploy/receive.py` root-owned, without group or
world write permission, under `/opt/marvin-campus/deploy/`. The host requires
Python 3.11 or newer, Docker with Compose, and normal HTTPS certificate trust.
The receiver makes no university-source requests and requires no application
credentials. It must run through the existing authorized admin SSH connection.

For the manual release, set `SSH_ORIGINAL_COMMAND` to the exact string
`deploy <revision> <compressed archive SHA-256>` when invoking the installed
receiver, and pipe the archive to its standard input. Use the existing private
SSH alias; never put host addresses or private key paths in this repository.
The receiver accepts no other commands. A future restricted deployment key can
force this same receiver, but installing such a key is outside this release.

## Activation and rollback

The receiver serializes deployments and bounds compressed input to 256 MiB and
expanded input to 768 MiB. It validates every tar entry, the single expected
RepoTag, the image config's source/revision labels and non-root command before
loading the archive. Modern `docker save` archives with `blobs/sha256` config
paths are supported. The config hash is checked against the loaded image ID.
Existing immutable image tags cannot be overwritten with different contents.

Before activation, the previous image must be healthy and still match its tag.
The receiver saves the existing environment file and a consistent SQLite backup
using SQLite's backup API. `quick_check` must pass. Backup files and immutable
release evidence remain root-private under the host's `backups` directory.
The count and digest of legacy comparisons are checked without recording their
payloads in the evidence.

Only `CAMPUS_IMAGE` changes in `.env`; Compose is run with no build or pull and
without recreating dependencies. The receiver checks image ID, non-root user,
read-only root filesystem, capability drops, no-new-privileges, the named cache
volume and absence of host port publication. It then checks internal health,
the canonical public `/`, referenced JS/CSS assets, service worker and manifest.
Internal and public file hashes must agree. The canonical `/` is intentional:
other app-shell routes can have route-specific social metadata.

Failed activation restores the previous environment and healthy image, and the
command returns a failure status. The previous image and backups are retained;
there is no automatic pruning. The receiver does not restore the database during
an image rollback. Releases requiring incompatible database migrations need a
separate migration and recovery plan.

To verify an archive locally without Docker or production access:

```sh
python3 deploy/receive.py --check-archive REVISION ARCHIVE_SHA256 image.tar.gz
```

Run the receiver's validation/rollback tests before a release:

```sh
python3 -m unittest discover -s deploy -p 'test_*.py'
```
