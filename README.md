# Heathrow Control

A single-player airport police dispatch and department management game. Direct teams across a schematic London Heathrow, answer competing reports, coordinate assistance and build a fictional department over successive shifts.

All map geometry is original. The airport outline, relative terminal positions and runway designations give the setting its identity. Buildings, interiors, roads, teams, timings, demands, scores and procedures are fictional. This game is unaffiliated with Heathrow Airport and any police service. It is unsuitable for navigation, emergency response or operational planning.

## Play a shift

1. Choose **Tutorial** for eight guided steps. The tutorial starts paused. Alternatively choose **New Career** and **Begin Shift** to use the prepared roster. **Quick Deploy** replaces the current roster with an automatically staffed one.
2. In the first standard career shift, look for **Lost property** after 90 simulated seconds. Click the report and the suggested **Dispatch** button. You can also select a unit and right-click the incident marker.
3. Watch the ETA and progress bar. On arrival, the crew works automatically. Select the next call, a passenger dispute, and watch for the request for security. Request the team, then resume if the clock paused. The next shoplifting report demonstrates transport and processing.
4. Keep some units available for urgent calls. A matching specialist speeds up the work. More units than required can reduce your score. Select a major report to see outstanding objectives. Support requests prefer idle local resources and otherwise use a limited external pool.
5. Click **T2**, **T3**, **T4** or **T5** for the fictional ground floor. Choose **1** for departures, or **G** for arrivals. Another floor's active report count appears on its button. The house icon returns to the overview. External crews walk automatically inside buildings.
6. At shift end, extend play or complete the handover. To end early, open the menu and choose **End shift**. Outstanding work transfers to the next team. The debrief records outcomes, response times, XP and funding. Choose **Next shift**, then visit **Department** to add resource capacity or recruit officers. A new slot needs a qualified lead and enough partners.
7. **Deployment** allows callsign edits, team changes, initial patrols and named presets. **Begin Shift** keeps those arrangements. Morning, afternoon and night start at 06:00, 14:00 and 22:00. Pick a future date to skip unplayed time.

At 1×, 20 in-game seconds pass each real second. An uninterrupted eight-hour shift takes about 24 minutes at 1× and 2 minutes 24 seconds at 10×. Paused time, menus and time spent in a hidden tab do not run the simulation. The clock on the main menu shows the actual London time. The shift clock and calendar are fictional.

## Controls

| Input | Effect |
| --- | --- |
| Click unit or incident | Inspect it and see available actions |
| Shift-click, or Multi-select | Toggle units in the current selection |
| Right-click map or report | Move or dispatch the selected team |
| Drag, scroll, plus or minus | Pan or zoom |
| Space | Pause or resume. Orders work while paused |
| 1, 2, 3, 4 | Set 1×, 2×, 5×, 10× |
| R, I, L | Toggle resources, toggle incidents, open radio log |
| P | Open patrol orders for a selected unit |
| F, H | Focus selection, return to overview |
| Escape | Clear a selection, close a panel or open the pause menu |

On touchscreens use **Move** and tap the destination, or tap a call and dispatch a unit. For custom patrols choose **Patrol → Draw route**, mark at least two points, undo as needed and save or assign the route. Crews resume their patrols after incident work. **Cancel order** ends the current assignment. The map's layers menu controls resolved incidents, support teams, labels, routes, patrol outlines and a minimap.

## Modes and settings

- **Career** preserves named officers, qualifications, crew deployment, service records, shift summaries, achievements, XP and funding. More experience unlocks capacity types. Arrests confer no extra XP. Shift results reflect completion, timeliness, proportionality, public assistance and coordination.
- **Sandbox** provides all resource types without financial restrictions. Set team numbers, additional personnel, conditions, local services, incident mix, assistance limits and shift length. Zero hours gives endless play. Zero frequency allows manual reports only. Use **+ Incident** to generate reports even while paused. The pause menu can add or remove police teams. Leave at least one team on duty. Custom combinations can deliberately leave objectives without a suitable agency. In that case use handover or change the next shift's configuration.
- **Tutorial** walks through the map, selection, dispatch, movement, patrol, support, development and handover. You can skip individual prompts. Use the pause menu to end a dismissed tutorial.
- **Difficulty** in Settings applies to new games. The briefing controls the specific shift. Probabilities range from 0 to 1. Standard uses approximately 70% routine, 25% developing and 5% major calls after the opening sequence. Mobility, weather and disruption affect travel and demand. Auto-pause for major reports, urgent messages and shift end is configurable. With automatic shift-end pause off, use **End shift** manually.
- **Audio** offers local notification tones and optional browser speech. Voices and speech quality depend on the browser and OS. Busy speech channels prioritise urgent updates. The searchable text radio always works.

## Running locally

Use Node.js 22.12+ or Node.js 24 with npm. No other service, database server, login, map API or secret is needed.

```sh
git clone https://github.com/rafcable-tech/Heathrow-Control.git
cd Heathrow-Control
npm ci
npm run dev
```

Open the local URL printed by Vite. Serve the application over localhost or HTTPS for browser storage and secure browser APIs. For the release bundle run the following.

```sh
npm run build
npm run preview
```

## Verification

```sh
npm test
npx playwright install chromium
npm run e2e
```

Vitest runs engine tests. Playwright builds the static application, starts the preview on port 4173 and drives Chromium. The runner uses /usr/bin/chromium if available, in which case the browser installation step is optional. Keep port 4173 free. For a headless Linux CI image without browser dependencies use `npx playwright install --with-deps chromium` with the appropriate system permissions.

The suites exercise the clock, pause, route changes, disconnected destinations, floor transitions, escalation, service requirements, transport, processing, staff validation, progression, persistence, tutorial, save exchange, tablet controls and time-based handover. The load test simulates 56 police units plus supporting teams and 30 simultaneous reports. It is a simulation test and does not measure frame rates on your hardware. See [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md) for the most recent run and resumption notes.

## GitHub and Netlify

The source is in [rafcable-tech/Heathrow-Control](https://github.com/rafcable-tech/Heathrow-Control) on main. The repository root contains package.json, package-lock.json and netlify.toml.

1. In Netlify, choose **Add new project → Import an existing project → GitHub**. Allow Netlify to read the repository and select Heathrow-Control.
2. Choose main as the production branch. Leave the base directory at the repository root. The checked-in configuration selects Node 22, the build command `npm run build` and publish directory `dist`.
3. Deploy. No environment secrets, functions, rewrites or external assets are required. Verify the menu and a trial shift on the resulting HTTPS URL.
4. For subsequent releases, run both test commands, commit changes and push to main. Netlify's Git integration can then build each push. For manual hosting, upload the contents of dist with index.html at the site root.

## Saves and recovery

Each new game uses a new IndexedDB slot. The game saves periodically, after important changes, on manual save, when leaving a game and at debrief. **Continue Game** loads the most recently saved valid slot. **Load Game** supports rename, duplicate, export, import and confirmed deletion. The pause menu includes **Save a copy**. Exports contain the full serialised game and fictional personnel.

Data belongs to the current browser profile and site origin. A cloud preview, localhost and a Netlify domain have separate saves. Export JSON before changing device, origin or profile, clearing site data or ending a private session. Import creates a fresh slot. Invalid files are rejected and unreadable slots are skipped by Continue. Keep backups because storage quotas or browser cleanup can remove local data. Use one tab per game. Display and audio preferences use localStorage separately.

## Architecture

| File | Responsibility |
| --- | --- |
| src/model.ts | Zod schema, TypeScript types, seeded random source, difficulty and time helpers |
| src/geography.ts | Bundled locations, fictional roads, floor links, patrol areas and Dijkstra shortest paths |
| src/engine.ts | Fixed simulation ticks, routing, orders, arrival checks, resource release, custody, debrief and calendar |
| src/incidents.ts | 55 templates, needs, outcomes, demand, weather, linked disruption and radio events |
| src/career.ts | Recruitment, ranks, qualifications, roster validation, prices and level thresholds |
| src/save.ts | IndexedDB, JSON exchange, schema checks, version migration and local preferences |
| src/store.ts | Zustand UI state, clock driver, autosaving, tones and browser speech |
| src/Map.tsx | Memoised SVG map, projected markers, panning, zoom, layers and interior selection |
| src/Live.tsx and src/Feeds.tsx | HUD, orders, filters, searchable radio, sandbox generator and tutorial |
| src/Home.tsx, src/Manage.tsx and src/ui.tsx | Menus, slots, career and sandbox setup, settings, personnel and history |

The engine operates on plain serialisable data without React or browser timers. The driver accumulates elapsed time and runs one simulated second per step. Render updates use a separate cadence. The PRNG, in-flight route and transitions, active calls, logs and shift state are included in saves. An external map outage cannot prevent play because the app never fetches tiles.

## Scope and future work

The geographical layout is schematic. The terminals share a parametric two-floor design with varied spacing. The route graph connects representative points and uses short straight connections for freely placed destinations. Specialist work, handovers and processing are abstract. Previous shifts retain summaries, officer records and radio activity. The live map shows the current shift. Crowded markers are offset and labels are hidden at broad zoom. The interface prioritises desktop and tablet displays.

Possible future work includes more distinct terminal art and geometry, more narrative report variations, accessibility testing with screen readers, and extended profiling of long-running sandbox games across devices. These are recommendations for later releases.

The original menu illustration was generated for this project. The crest and airport schematics were created in SVG. The app bundles Inter, Barlow Condensed, IBM Plex Mono and Lucide icons. See [third-party notices](public/THIRD_PARTY_NOTICES.txt).
