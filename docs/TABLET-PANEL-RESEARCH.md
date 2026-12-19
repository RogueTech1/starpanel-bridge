# Tablet panel research and design

Reviewed 18 December 2026. These projects inform workflow organization only. StarPanel uses original layouts, text, CSS and manufacturer-inspired palettes; no third-party panel assets or key-emulation code are copied.

## Sources

- [Tablet Deck](https://nodiecode.github.io/tablet-deck/) and its [project README](https://github.com/nodiecode/tablet-deck): paged HUD panels, Combat, Mining & Salvage, Hauling & Exploration, Prospector and Vulture starter layouts, manufacturer themes and QR onboarding. Its input transport presses Windows keys. StarPanel keeps its API-only transport.
- [StarGlas features](https://starglas.eminentweb.ch/en/Features.html): dedicated flight, mining and salvage workflows. It groups power, shields and approach controls for flight; scanning and laser controls for mining; and scraping/structural/cargo controls for salvage. External ship catalog and travel-planning functions are not represented as live telemetry in StarPanel.
- [Respawn Icons Star Citizen 3.1](https://respawnicons.com/news/update-ad0800f3-9d59-46d0-921c-8cbc5eff096f): ship/on-foot interfaces, automatic manufacturer changes, Flight/Gunnery/HUD organization and career panels. It also uses keybinding setup; that is not adopted here. Only available game API controls and populated telemetry become StarPanel controls/readouts.

## Suggested panels

| Operating panel | Controls to keep together, when advertised |
| --- | --- |
| Flight & landing | Flight ready, engines, gear, VTOL, assists, speed settings and operator modes |
| Combat & targeting | Weapons, target selection, missiles, shields, countermeasures and power |
| Turret & gunnery | Turret modes, targeting, aiming settings, weapons and seat exit |
| Mining | Mining modes, laser/module/extraction actions, scan and ping |
| Salvage | Salvage modes, scraping, structural actions and tractor controls |
| Scanning | Radar, sensors, scan, ping and contacts |
| Quantum & navigation | Quantum travel, NAV/operator modes, route/map actions |
| Hauling & exploration | Doors, locks, cargo access, docking, refuel, lighting and travel |
| Power & shields | Allocation, subsystem power, shield controls and engines |
| On foot | Personal interaction, inventory, suit/helmet, weapons and communication |
| EVA & suit | EVA, suit, helmet and interaction actions |
| Crew & ship access | Seats, doors, locks, lights and communication |

These lists describe intended organization, not an assertion that every named feature is exposed by Star Citizen. Decks intersect the live advertised action list. There are no disabled placeholder controls for absent API features. API names/categories drive a best-effort grouping; **All API controls** is the definitive complete list and provides access to uncategorized future commands. No user hardware mapping is necessary.

Auto mode selects from actual actor locomotion, crew role and operator mode. It does not infer mining capability merely because a ship resembles a Prospector. Manual deck selection permits planning and operator preference without changing game state. Manufacturer selection continues to follow the reported ship. Controls show acknowledgments, not invented latched on/off indicators; only telemetry confirms the resulting state.

## Developer extension points

- `src/tablet-model.mjs`: pure mode selection and serializable deck definitions. Extend match expressions to improve categorization without limiting the server allowlist.
- `src/tablet-server.mjs`: current action inventory, authentication, short-lived QR invitations and command guards.
- `src/tablet/app.js`: touch UI, category/search filters and automatic invitation exchange. Do not add key emulation or hard-coded executable commands.
- `src/tablet/style.css`: original responsive manufacturer-inspired styling.

Test with synthetic inventory and a mocked game before using live controls. Actual game actions may have consequences; do not use eject or self-destruct as an installation smoke test.

## Integrated cockpit in 0.12

The default view adopts two independently paged control banks, alongside a compact live-instrument strip and game-information band. Original vector icons and manufacturer palettes retain StarPanel styling. Actual telemetry drives button indicators; an RPC acknowledgment is not used as a fictional state. Manual bank selections are browser-local and Auto station restores mode following. The tablet is dedicated to cockpit controls; All cockpit controls is a paged bank. The complete API lookup and diagnostic browsers remain in the desktop app.

## In-game MFD references for 0.13

Reviewed the [official CIG landing-guide cockpit screenshot](https://support.robertsspaceindustries.com/hc/en-us/articles/360020925254-How-to-Land-Your-Ship) and the [RSI Zeus MFD overview](https://game2gether.de/2024/09/star-citizen-bringt-die-rsi-zeus-cl-es-in-der-3-24-2-und-hat-die-mfds-ueberarbeitet/). Visual references include cyan/teal HUD readouts, PWR/WPN/THR/SHLD system tiles, wireframe self-status displays and bottom MFD paging. The delivered UI uses original CSS/SVG instead of distributing screenshots or game assets. A generic ship schematic is labeled as such and does not imply model-specific damage data. Command hold/Game default UI was removed; tablet actions use default game timing.
