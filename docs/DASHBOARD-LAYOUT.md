# Cockpit instrument canvas (development branch)

StarPanel's desktop telemetry screens and tablet **Instruments** share an original modular cockpit presentation: flight readings, fuel, power/shields/hull, weapons and personal vitals. It uses received fields only. The speed display leads the flight module, ratios use known maxima/scales, and missing subsystems do not become invented instruments. The SDK defines quantum fuel as a fraction. The tablet shows valid 0–1 readings as percentages.

The visual reference was [Citizen Telemetry's dashboard previews](https://github.com/sammgelfond/citizen-telemetry#dashboard-preview), specifically its dense system clusters, title-bar editing and readable instrument hierarchy. StarPanel's palette, CSS, geometry model, renderer and editor are independently implemented. No upstream code, imagery, ship silhouettes, fonts or other assets are copied or bundled. See [credits](../THIRD-PARTY-NOTICES.md).

## View the cockpit

- PC: **Telemetry screens → Open selected view**. Choose Auto, Ship or Foot, select card groups and use Fullscreen/F11. This window remains server-enforced read-only.
- Tablet: pair normally, choose **Instruments**, then Auto, Ship or Foot/EVA. Fullscreen expands the instrument view where the browser supports it. The normal **Cockpit** page retains explicit native controls and the separately documented opt-in radar option.

Ship/Foot preferences remain independent. Manual view selection affects only presentation and never changes your seat or game mode. Auto follows reported state and holds the previous mode when state is unknown. Manufacturer themes, pairing and the physical-panel builder are preserved. Tablet fullscreen retains its View/Edit/Exit controls and a source label while hiding surrounding setup/navigation chrome; exit fullscreen to restore it. iPad/Safari fullscreen support is not established by desktop tests.

## Edit positions and sizes

Choose the visible **Edit Layout** button. Drag a module title or its **Move** handle to place it on the 12-column canvas. Drag **Resize** at its lower corner to change width/height. Touch uses the same pointer handlers; physical touch acceptance still needs device testing. Other cards move downward when needed to keep content from overlapping.

Keyboard alternative: Tab to a module's **Move** button, then use arrow keys to move. Tab to **Resize**, then use left/right for width and up/down for height. Focus stays with the edited module. Escape cancels an in-progress pointer drag. Handles are at least 44 pixels high and have descriptive accessible names. Choose **Done editing** to return to viewing; completed moves/resizes save locally without a game request.

Portrait viewing stacks modules in their saved reading order for legibility; Edit Layout shows the editable canvas. Landscape/desktop retain the saved grid positions. Card contents scroll when you deliberately make a module too small. The layout is grouped instrument modules, not an editor for arbitrary cockpit buttons or individual custom widgets.

**Reset positions** restores automatic packing for the current mode and keeps visibility, column preference and named profiles. Choosing a column preset or using the older Move up/down list also returns that mode to automatic packing. **Reset Ship/Foot layout** restores the current order/visibility/positions; named copies and the other mode stay unchanged. Hidden/unavailable cards retain their stored geometry when other visible cards are edited; collisions are resolved when they return.

Tablet [named layouts](TABLET-INTERFACE.md#named-instrument-layouts-development-branch) include geometry as well as order, visibility and columns. Applying/updating a named profile is explicit. Older profiles migrate with automatic positions. Desktop and tablet preferences use separate browser storage, and desktop preview origins can change on app restart; synchronization/export of dashboard layouts remains future work.

## Evidence and remaining work

Pure tests cover bounds, malformed geometry, collision handling, old-preference migration and named-profile persistence. The actual served-app smoke uses keyboard controls and native pointer events inside StarPanel's test window, verifies saved positions after reload and captures desktop, tablet landscape/portrait and editing views. These UI test events are not game-input emulation. Simulator/replay and view edits dispatch zero game commands; opt-in radar is tested separately against an isolated mock transport.

Canonical Actions artifacts include `desktop-screen.png`, `desktop-dashboard-wide.png`, `desktop-dashboard-landscape.png`, `desktop-dashboard-portrait.png`, `desktop-tablet-grid-edit.png` and `desktop-smoke.json`, tied to the exact build SHA. Local before/after review images remain validation evidence rather than packaged assets. The preserved 0.17 installer/demo predates this redesign and is not overwritten. This first pass does not establish physical touch, live-game, iPad, arbitrary-widget editing or automatic ship-specific profile acceptance.

Project lead: RogueTech1. AI-assisted development and build work: ChatGPT (GPT/Codex).
