# Heathrow Control development log

This is the handover file. Read the latest entry first. Use Node 22.12+ or 24, run `npm ci`, then `npm run dev`. Use `npm run build` for the strict type check and production bundle. Do not commit node_modules, dist or browser test output.

## 2026-12-12 · Foundations and dispatch engine

- Built a static React, TypeScript and Vite project. The simulation runs independently of React in one-second deterministic steps at 20 simulated seconds per real second at 1×. Zustand publishes changes to the UI. The schema in src/model.ts describes the serialisable state.
- Created an original fictional airport graph in src/geography.ts. Dijkstra routing connects exterior roads, four terminals and two floors each. Indoor travel and abstract transitions use separate travel times.
- Added orders, patrols, supporting teams, 55 incident templates, escalation, multi-agency requirements, transport and processing, shift handover and an airport activity model. All operational details are fictional.
- Open work at this stage was the live UI, persistence, balancing and verification. Check transition timing, auto-return to patrol and reassignment in tests.

## 2026-12-12 · Management, menus and saves

- Implemented the main menu with original artwork, career and sandbox configuration, roster validation, officer records, deployment presets, calendar, funding, statistics, achievements and debriefs. Settings include display, difficulty, sound, speech and controls.
- Added versioned IndexedDB saves with Zod validation, independent save slots, JSON exchange and local preferences. Browser storage is device and origin specific.
- Verified the menu and career briefing render in headless Chromium and the initial engine compiles. Save restoration, browser flows, progression, settings, invalid inputs and performance still require tests.

## 2026-12-12 · Interactive map checkpoint

- Added layered SVG artwork, markers, pan and zoom, location search, optional minimap, patrol areas, floor switching and route overlays in src/Map.tsx. The base geography is bundled and memoised.
- Current integration boundary is src/Live.tsx. Replace the temporary entry point with the HUD and wire AirportMap props, incident and unit controls, patrol drawing, radio and operations feeds, tutorial, sandbox incident creation and pause controls. No playable live screen yet.
- Known risks include overlapping markers at scale, sandbox roster regeneration, stale UI on reload and short screens. Verify all controls after integration. Automated tests, README, Netlify build verification and final polish are outstanding.
- Repository is rafcable-tech/Heathrow-Control, branch main. This checkpoint is development work, not a release.

## 2026-12-12 · Live shift integration

- Replaced the interim screen with the map-first HUD, multi-selection, contextual orders, patrol drawing and saved routes, resource and incident filters, radio search, airport feed, tutorial prompts, speed keys and pause menu. Connected scenario generation and service requests.
- The simulation is mutated through engine commands. The store runs fixed steps and publishes UI revisions. Modal screens suspend time without overwriting the selected speed.
- Pending verification includes visual overlap at common resolutions, dispatch to an interior, tutorial sequencing, edge cases, reloading and career progression. Next write Vitest and Playwright coverage and resolve findings before the release build.

## 2026-12-12 · Engine verification

- Added 20 Vitest tests for time, routing, assistance, resolution, custody, officer validation, progression, saves and stress conditions. All pass with npm test. Fixed an ETA discrepancy for zero-length path segments and supplied the correct area name in the patrol test.
- Confirmed the initial live HUD in Chromium at 1440 × 900. Browser actions, refresh, JSON transfer, tutorial, responsive layouts, final build and documentation are next.

## 2026-12-12 · Browser verification

- Playwright passed 3 Chromium scenarios. They cover creating and editing a career, movement, patrols, routine resolution, requesting support for a developing incident, an arrest, manual save and reload, debrief, funding, expansion, another shift, sandbox generation, floor selection, layers, logs, speech fallback, settings and JSON slot operations.
- The career scenario ends via manual handover. Next verify a timed shift, order controls on smaller displays, the full tutorial, right-click reassignment, and loading a moving unit. Inspect live selection layout and persistence around shift boundaries. Final build and instructions remain outstanding.

## 2026-12-12 · Shift boundaries, routing and tutorial

- The timed browser test now runs from 06:00 to 14:00, extends one hour and advances to the night shift. The guided browser test covers all eight steps, direct map orders, restoring a responding unit after reload, and custom patrol waypoints.
- Fixed the tutorial navigation check, duplicate sandbox roster generation, shift availability after loading, radio event association with past shifts, time remaining during floor transfers, and a Quick Deploy bug where new specialists could be allocated as unqualified partners. Added event log entries for resolution, assistance and processing.
- All 23 logic tests pass. Fixed an invalid font subset import and installed the simulated test clock before app initialisation. The new browser scenarios passed independently. A full integrated rerun remains due after final changes.
- Next strengthen imported save validation, check crowded interfaces, finish documentation, production build and clean deployment checks.

## 2026-12-12 · Data integrity and sandbox management

- Added live sandbox resource allocation and removal through the pause screen. Committed teams must finish their work before removal.
- Strengthened JSON validation for duplicate identifiers, inconsistent tasks, invalid clocks and broken route state. Corrected the active service label during external mobilisation and reserved local support callsigns.
- 25 Vitest checks pass. Next run the combined suite against the production bundle, check accessible layouts, and document deployment and remaining trade-offs.

## 2026-12-12 · Production verification and documentation

- Playwright now builds and serves the production dist bundle. The integrated production run passed all 6 Chromium tests, including the tablet viewport and blocked external networking. Vitest passed 26 tests. The build passes strict TypeScript including unused declarations.
- The first production test uncovered an interaction between autonomous patrol finds and the guided first three reports. The standard introduction now reserves those report numbers. The new regression test verifies the order even during rapid patrol cycles. Normal discoveries resume after the third report.
- Formatted the project, included third-party notices and added README.md with controls, architecture, setup, save recovery, test and GitHub/Netlify instructions. No external application services or tile providers are required.
- Remaining release checks are the clean-checkout install and final GitHub revision verification. The cloud preview serves dist on port 3000. No Netlify site has been published.

## 2026-12-12 · Release checkpoint

- Freshly cloned GitHub revision 33e4ce4 into an independent directory. npm ci, npm test and npm run e2e succeeded. All 26 simulation tests and all 6 production Chromium scenarios passed. The generated application files matched the primary build. This checkpoint only changes this log and trailing whitespace in the licence notices.
- Confirmed that port 3000 serves the static build with the configured cloud preview host and that a new career reaches its first live report. Source and deployment archives are supplied in the project chat. The GitHub repository is ready to import into Netlify. Publication is a separate action.
- No known blocking defects from the tested flows. The fictional map and two-floor terminal layouts are schematic. Custom sandbox configurations may make support unavailable. Extreme density can obscure some labels. Browser speech is optional, and local saves need manual export to transfer between origins. Long-running browser memory and physical-device frame rates have not been benchmarked. Browser tests used Chromium, including tablet-sized viewports.
- To resume, check out main, run npm ci and npm run dev. See README.md for architecture, testing and deployment. Recommended future work includes distinct interior designs, broader browser and assistive technology testing, and profiling extended sandbox sessions. Update this log with any new findings and verify save compatibility before changing the schema.
