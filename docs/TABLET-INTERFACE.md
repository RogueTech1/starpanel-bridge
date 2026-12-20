# Tablet cockpit interface

**First flight** · Open Instruments, choose Ship or Foot, then Edit Layout. Arrange the cards and save a named layout. Configure local alerts for the readings you care about. Layouts and alerts stay in the browser profile for this bridge address (scheme, host and port). Changing devices, browsers, IP addresses or ports can show a different library. Return to the original profile and address to see your saved layouts.

StarPanel 0.17 provides an adaptive tablet cockpit/personal interface in the installed Windows tray app. It combines live game information with two independently paged touch-control banks. The complete I/O lookup, raw telemetry and diagnostics remain in the desktop app. There are no developer/reference tabs in Tablet mode.

![Tablet Instruments in Simulator mode](images/tablet-instruments.png)

Actual checked app with synthetic readings; [capture provenance](images/provenance.json).

## Connect

1. Put the PC and tablet on the same trusted Wi-Fi/LAN, outside guest-network isolation.
2. In desktop **Game connection**, select the **Star Citizen 5.0** schema profile, save the game telemetry passphrase and confirm fresh telemetry.
3. Open **Tablet cockpit**, select your actual Ethernet/Wi-Fi address and click **Show connection QR**. This enables local sharing if needed.
4. Scan with the tablet camera and open the link. Pairing is automatic, with no typed code. Each QR works once and expires after five minutes. Generate another for a second tablet. The manual alternative is `http://<PC-IP>:2944` plus the tablet pairing key from Tablet cockpit’s manual pairing options; this is not the game passphrase.
5. Leave **Auto manufacturer** selected. Landscape is recommended. Safari **Share → Add to Home Screen** can provide a standalone display.
6. Live controls start enabled automatically on supported game profiles, including after app restart, reconnect and configuration changes. The desktop Live controls checkbox can pause them manually for the current connection. Pairing, panel selection and theme changes never send game commands. The tablet cannot change this setting.

Restarting the app or rotating its tablet pairing key revokes sessions; re-pair when prompted. Sessions last up to 12 hours. Refresh the tablet after installing an update.

## Instruments and cockpit in one connection

Use **Cockpit** for paired native API controls and **Instruments** for a customizable instrument page. Choose card groups and one, two or three columns under **Customize instruments**. In 0.17.3, Ship and on-foot/EVA visibility, order and column counts are saved separately in this browser and follow reported state automatically. Existing shared column preferences migrate to both modes without losing choices. Only received readings appear; stale values clear. Changing pages, groups, columns or theme sends no game commands. The same pairing session is retained.

Portrait and landscape layouts use touch targets of at least 44 pixels and visible keyboard focus. Manufacturer styling follows the ship unless manually selected. A spectator/display session remains read-only at the server even if it opens the cockpit URL; simulator controls are also disabled.

In 0.17.3, **Customize instruments** also lists each card group in order. **Move up/down** works by touch or keyboard and returns the current mode to automatic packing; use **Edit Layout** to retain free positions. Focus stays with the moved group. Hidden groups retain their list order. **Reset Ship/Foot layout** restores that mode's order, visibility and automatic positions; column count, named copies and the other mode stay unchanged. Only populated groups render. These presentation changes send no API commands.

StarPanel 0.17.3 includes an original [12-column module canvas and Edit Layout mode](DASHBOARD-LAYOUT.md) with pointer move/resize and keyboard alternatives, plus a separate [local logbook / replay page](LOGBOOK-REPLAY.md). Automatic per-ship association and arbitrary individual-widget editing remain future work. The original 0.17 walkthrough predates these features.

## Named instrument layouts

Under **Customize instruments → Saved Ship layouts** (or **Saved Foot / EVA layouts**), enter a name and choose **Save new layout**. A layout stores the current mode's group order, visibility, pinned widget selection, column count and free module positions/sizes. Up to twelve layouts total are saved locally in this browser; names must be unique within a mode and contain 1–40 characters. The same name may be used independently in Ship and Foot.

Choose a saved name, then **Apply selected**. Selection alone changes nothing. Applying affects only the current mode; other-mode preferences and saved profiles remain unchanged. Current presentation survives refresh, while the library retains reusable copies. Ship/Foot mode switching restores that mode's current presentation, not a guessed ship-specific profile. You may name a layout after a ship and apply it manually.

After editing the current cards, choose **Update selected from current** to replace that saved copy explicitly. Changes are not automatically written into profiles. **Rename selected** changes only its name; **Delete selected** removes only the saved copy and leaves current instruments in place. **Reset Ship/Foot layout** resets current ordering and visibility but keeps named profiles and column count. Storage failures are shown without claiming the library was saved. Layouts are browser/address-local, not synchronized/exported to other tablets; names and preferences contain no captured telemetry or game actions. Native controls remain separate.

## Local telemetry alerts

Open **Local alerts → configure thresholds** on either tablet page. No rules are enabled by default. Choose a reading, **At or below** / **At or above**, then a threshold and **Add alert**. Equality counts as an alert. Suggested starting thresholds are radar altitude 100 m, speed 300 m/s, hydrogen 20% and oxygen 20%; choose the comparison suitable for your use. These are examples, not ship safety limits. Up to eight rules are saved in this browser. Uncheck a rule to disable it; remove and re-add it to change its reading, comparison or threshold. Other tablets have their own rules.

Hydrogen percentages require a received fraction from 0 to 1. Oxygen percentages require both a received current value and a valid maximum; no maximum is guessed. Missing values, float sentinels and invalid percentages show **Reading unavailable**. Ship-only rules wait while on foot/EVA. All enabled rules pause when the connection loses freshness or the page is hidden; fresh data resumes evaluation and recovered readings clear alerts immediately. Rule status is announced accessibly when it changes, rather than on every numeric update. Simulator alerts are labeled **SIMULATED**.

These are foreground visual notices only: no sound, OS/background notifications, game commands, recorded telemetry or cross-device synchronization. Only rule configuration is stored locally. Spectator sessions may configure these local notices without gaining game-control permission. Disconnect, threshold, persistence and mode behavior are covered by pure-model tests and served-app simulator smoke with zero native action calls. Live-game and iPad/Safari acceptance remain unverified.

## Operate the cockpit

Select the left and right control banks independently. Each bank shows up to eight buttons per page; its arrows change only that bank. The selectors offer Landing & flight, Flight assists, Power & shields, Ship systems, Quantum & navigation, Refueling & docking, Operator modes, Gunnery & targeting, Mining, Salvage & tractor, Radar & scanning, Doors & crew, Emergency systems and **All cockpit controls**. Only panels containing advertised controls or populated readouts appear.

**All cockpit controls** pages through ship/seat/vehicle controls from the current API inventory, including controls without hardware mappings. On-foot and EVA states show personal equipment, suit/environment and emote panels instead of ship controls. General diagnostic browsers remain in the desktop app. Use desktop **I/O Reference** for the complete API inventory and developer information.

Manual panel selection turns **Auto station** off within the current ship or personal interface and is remembered separately for each. Physical Ship ↔ Foot/EVA switching always follows telemetry, even with Auto station off. Returning to a seat restores your manual ship panels, including Refueling. No refresh or key press is needed. Turn Auto station back on to follow the reported operator mode:

| Mode | Left / right bank |
| --- | --- |
| Flight | Landing / Systems |
| Combat or missile | Gunnery / Power |
| Turret | Gunnery / Crew |
| Mining | Mining / Scanning |
| Salvage | Salvage / Crew |
| Scanning | Scanning / Navigation |
| Quantum navigation | Navigation / Systems |
| Refuel | Refueling / Systems |
| Other seated crew | Crew / Systems |
| On foot / EVA | Personal equipment / Suit & environment |
| Unidentified | Preserve the current display domain until a valid locomotion/seat state is received |

An unavailable panel falls back to a populated one. Controls remain API-advertised commands, not a claim that a particular ship or seat supports their execution; the game can reject a command in the wrong context.

## Live game information

- The instrument strip shows received flight speed, altitude, radar altitude, hydrogen fuel, shield level, hull and oxygen. On foot/EVA shows received personal vitals and environment data.
- The information band shows received location, jurisdiction, armistice state, tracked contract, objective text and progress. Quantum destination, ETA and remaining distance appear when supplied.
- Control-bank readouts show additional received subsystem state. Warning annunciators appear when reported active.
- Missing fields do not produce placeholder instruments. Zero and false remain valid readings. Independently arriving telemetry sections expire after two seconds.

Health/oxygen/hunger/thirst gauges require a received positive maximum; reviewed normalized hydrogen/shield/hull fields use their documented scale. The tablet also shows documented 0–1 quantum fuel values as percentages. Desktop hover text shows raw values. No capacities or percentage scales are invented.

Manufacturer themes follow the reported ship: RSI, Origin, Anvil, Aegis, Drake, Crusader, MISC, Mirai, ARGO, Consolidated Outland, Aopoa, Banu, Gatac, Esperia, Vanduul, Tumbril, Greycat and Kruger. Unknown manufacturers use the neutral palette. These are original manufacturer-inspired palettes/icons, not official cockpit artwork or MFD video feeds. All palettes use dark cockpit screens with manufacturer accents. The HUD uses angular control panels, colored PWR/WPN/THR/SHLD buttons, prominent Flight Ready/Quantum controls, MFD page markers and a self-status screen. Its wireframe is a generic labeled schematic, not an accurate ship model or per-component damage map. Gauges use only received values. Header shortcuts expose supported ATC, map, door and night-vision API actions.

See [Starlite refueling and manual radar ping](REFUELING.md) for the ship-specific panel and supported explicit controls. Timed game-action dispatch has been removed.

## Buttons and feedback

Reviewed bindings for gear, VTOL, lights, doors, master mode and subsystem power/assists show **STATE · …** from telemetry. The button label names the requested action; STATE names the current subsystem condition. A button labeled Shields off can correctly show STATE · ON until the game reports a change. Main-power aggregate state is not inferred from individual subsystem flags. Controls without a reviewed feedback binding say **API COMMAND** or **HOLD SUPPORTED**.

Command acknowledgments appear on the cockpit itself. Acceptance does not change indicators optimistically. Duplicate taps are blocked while sending, stale telemetry pauses controls, and uncertain outcomes are not retried. Eject, emergency exit, self-destruct and volatile-cargo jettison require explicit confirmation. The backend also enforces current API availability, PC arming, origin/CSRF checks, rate limits and stream session/sequence.

The tablet uses the game's default action timing. It has no Command hold/Game default dropdown. The advanced backend still validates optional hold requests for custom clients. There is no keyboard or HID emulation.

## QR and network details

QR images are generated locally. The link contains a random single-use invitation, not the persistent pairing key or game passphrase. The URL fragment is removed from the address bar and exchanged for an HttpOnly session cookie. Invitations are not stored in browser local storage and expire after five minutes. Reopening a new invitation in an existing tab is supported. Restarting sharing or rotating the key revokes invitations and sessions. Hide the QR when finished; anyone able to scan an unused invitation can join the dashboard.

HTTP does not encrypt local tablet traffic. Use a trusted LAN and do not forward port 2944 to the internet. If Windows requests network access, allow the app on your trusted private network. A QR cannot bypass network isolation or firewall rules. If a scan cannot reach the page, select the real LAN address rather than a VPN or virtual adapter and generate a new QR.

The server reuses the existing game stream. Tablet polling runs at two requests/second and pauses in hidden/background Safari. Ordinary updates change values and button states in place, preserving touch targets. This is not a guarantee of zero additional CPU/network cost; ESP32/Arduino publishing retains its existing timer.

## Validation and extension

A local authenticated LIVE 5.0 observation on 18 December 2026 received 869 frames in 45 seconds, 118 populated paths and 191 total API actions. No game action was sent during that observation. The descriptor remains the reviewed 174-entry definition. Field availability varies by ship and context.

Automated checks cover authentication, freshness, complete discovery, mode selection, real-feedback binding, missing/false/zero values and bounded holds. Browser QA used synthetic data and a mocked action transport for paging, acknowledgments without optimistic state, QR reopening and 1024 × 768 / 768 × 1024 sizing. Actual iPad Safari and every physical seat transition still require device validation.

Implementation: `src/tablet/cockpit.js` contains panel/feedback presentation rules; `src/tablet/app.js` renders the cockpit; `src/tablet-server.mjs` authenticates and relays API commands. Run `npm run verify` and build with `npm run dist`. See [Reproducing](REPRODUCING.md) and [panel research](TABLET-PANEL-RESEARCH.md).

## Signal and station changes

In 0.17.3, **LIVE** means the bridge has a fresh frame. **STALE** means the last frame is over two seconds old. **OFFLINE** means the game or bridge connection is lost. Controls clear on loss of freshness. A muted last-known summary may retain speed, altitude or heart rate from the same session. It cannot feed alerts or commands. Missing data stays unavailable. Simulator and replay are read-only.

**Auto station** follows fresh pilot, crew, turret, on-foot and EVA context. Select a control bank to pin your choices for that mode, then enable Auto station to follow again. Switching presentation never sends game commands. Saved Ship and Foot instrument layouts remain separate.

The status and station patterns were independently implemented with reference to [StarDeck](https://github.com/cig-oss/sc-stardeck-plugin). This is a web cockpit, with no native Stream Deck adapter. See [network privacy](../SECURITY.md) before pairing.

### Gear request feedback

When a supported manual gear action has a known starting position and ship, the tablet waits up to ten seconds for a later fresh sample showing the target position. An observed change describes telemetry, not proof of causation. The request is never retried. A missing transition shows **No change observed**. A stale signal or changed ship ends observation. Without usable feedback, only the API response is available.

**Pinned widgets** · In Instruments, open Customize and select a shield gauge, gear indicator or radar altitude. Foot has oxygen and heart rate. Save a named layout to retain the selection. The widget list stores only built-in IDs. A missing or invalid value reads Unavailable.

**Replay** · The last recorded frame card uses only sanitized local timeline data. It remains visibly historical during gaps and never represents a current reading or enables controls.

### Hit alerts

Use **Hit alerts** next to the theme selector to enable or disable a short amber edge and text label. The overlay passes touches through and honors reduced motion. Top means front, bottom means rear. Left and right mark the corresponding shield faces. This is a shield-loss estimate, never an attacker bearing.

A fresh transition from nominal or off to minor or major HIT is required. The bridge compares adjacent vehicle samples up to 500 ms apart. Only a single clear face loss of at least 0.001 of maximum can indicate a side. Bubble shields, ambiguous losses and missing face data give a neutral notice. Missing HIT, an unknown seat or a lost stream cannot establish a hit. A sustained indicator is not repeated. A short burst may coalesce between tablet polls.

See the SDK [incoming projectile indicator](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/messages/vehicleannunciator/), [annunciator states](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/enums/vehicleannunciator-annunciatorstate/) and [shield-face order](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/messages/vehicleshields/). Verified with synthetic events only. The live seated sample established subsystem presence, not an impact or shield configuration.

### MFD starters

In **Instruments → MFD**, start with **My layout** or select an editable preset. Each preset has a separate browser copy. Customize its groups, pin widgets, edit the grid or save a named profile. My layout and Foot settings remain separate.

- **Flight / landing** emphasizes speed, heading, gear and radar altitude. Radar altitude and altitude are separate measurements.
- **SCM** emphasizes flight, system status and power. SCM alone never selects Combat.
- **Scan** presents mode and ship readings. Use Cockpit for a single manual ping when advertised. No contacts are inferred.
- **NAV / quantum** uses reported phase, destination, progress and fuel only where available. No route or ETA is synthesized.
- **Combat / turret** is read-only. Hull, warnings, weapon summaries and shield faces depend on reported fields.
- **Mining**, **Salvage** and **Engineering** organize ship systems. They make no assumptions about ore, tools, beams or cargo.

Select Follow station with Auto view and automatic cockpit banks to enable presentation changes. A stable context must persist for at least 750 ms. Active quantum takes priority over explicit work modes, then a known turret seat, master mode and seat default. Unknown and stale contexts do not choose a new preset. Choose any specific preset to pin it. Editing suspends automatic selection. See the [design references and acceptance checks](BUILD-SPEC.md).
