# Changelog

## 0.17.6 — development

Windows now checks for Star Citizen before restoring Simulator and every five seconds during simulation. Detecting the game selects Live so simulated readings don't linger during play. Board programming defers the switch.

## 0.17.5 — development

Opt into background downloads, defer the update or prepare to restart. Manual interactive Setup reopens StarPanel. Signing and automatic execution remain disabled.

## 0.17.4 — development

Track, cancel and retry stable downloads in Help & about. Recheck staged installers before a manual Explorer handoff. No automatic installation or restart.

## 0.17.3 — development

Identify stale and offline readings without activating controls. Follow only fresh station changes and respect pinned panels. Pause game stream reconnection on authentication rejection so a user can correct the passphrase.

## 0.17.2 — manual game actions

Every native radar ping now requires a separate player press. Polling, holding a button, changing modes and reconnecting cannot trigger a ping.

## 0.17.1 — desktop update checks

Check stable releases from Help & about or automatically in the background. Save an integrity-checked installer on request. Installation stays manual because the project does not yet have a trusted signing identity. The installed simulator checks the update UI against an offline feed.

## Unreleased — tablet instrument ordering

- Redesign desktop/tablet instruments as a cohesive cockpit module canvas with original styling, visible Edit Layout, pointer move/resize, keyboard alternatives, collision handling, named geometry and Auto/Ship/Foot selection. Preserve pairing and hardware workflows; enrich explicitly synthetic preview readings/disabled controls without treating preview definitions as live permissions. Credit Citizen Telemetry screenshots as visual reference only.
- Remove scheduled radar actions and telemetry-driven maintained-switch dispatch to follow CIG's direct-player-input guidance. Preserve explicit supported single presses and read-only refresh/output behavior. Mark older preview artifacts as unsuitable for timed live use; require new exact CI evidence. Historical repeat/synchronization notes below describe removed behavior.
- Add explicitly selected, user-named Ship/Foot instrument profiles with save/apply/update/rename/delete and isolated per-mode columns. Preserve existing preferences during migration, keep resets separate from saved copies and never infer craft identity or send game commands from layout operations.
- Add an independently implemented read-only local logbook/replay page from PC screens and tablet navigation: synthetic fixture, sanitized browser-only import, timeline seek/play/pause/restart, explicit local save/delete and sanitized export. Keep gaps unavailable and replay separate from live actions; never store raw input or filenames. Document browser-origin persistence limits.
- Add up to eight local tablet visual alerts for radar altitude (m), speed (m/s), hydrogen (%) and oxygen (%), with explicit inclusive thresholds, saved enabled state and simulation labels. Missing, stale, invalid and out-of-mode readings cannot trigger; fresh recovery resumes evaluation. Rules contain no captured values and never dispatch game commands.
- Add touch-sized Move up/Move down controls with descriptive accessible names and retained keyboard focus. Save independent Ship and Foot/EVA card orders locally, restore them after refresh, and reset only the current mode. Existing visibility and column preferences migrate without losing choices; layout edits never dispatch game actions.
- Extend served-app simulator smoke to cover rendered order, refresh persistence, automatic mode switching, isolated reset, keyboard focus and narrow-tablet overflow, with zero native API calls. Keep the checked 0.17 installer and demo unchanged.

## 0.17.0 — workbench, telemetry screens and release automation

- Fit sparse tablet readout banks to their cards instead of leaving empty colored grid tracks.
- Label tablet simulator readings explicitly as synthetic instead of showing a misleading API LIVE age suffix.
- Make README a user front door, index the guides, retain detailed support separately and inventory packaged content; preserve usable offline links and exact-commit source links.
- Make desktop simulator controls read-only at both renderer and IPC boundaries; spectator sessions and replay remain command-free.
- Default new installs to LIVE 5.0 while preserving an explicitly selected legacy schema.
- Reorganize the PC app into a task-based sidebar with Overview, Game connection, Tablet cockpit and dedicated diagnostics. Keep QR setup prominent and errors visible.
- Add guided physical-panel starters with wiring/pin checks, synthetic previews and save-as-new designs; preserve advanced editing and separate physical input mappings.
- Add original, read-only second-monitor screens with automatic Ship/Foot views, selectable received-data groups, saved layout preferences and fullscreen. Credit Citizen Telemetry as inspiration without copying its restricted source.
- Automate Windows verification, privacy/secret scans, desktop smoke tests and installer artifacts. Compile all firmware and validate install/reinstall/uninstall on clean CI runners; manually promote the same verified artifact to a draft release.
- Add Cockpit/Instruments page switching in the same paired tablet session, saved per-mode card groups and column layouts; keep layout edits separate from native API actions.
- Add state-aware Overview guidance, tablet keyboard/touch improvements and consistent RogueTech1 / ChatGPT build credits.
- Patch high-severity build dependencies; document remaining moderate build-tool advisories separately from production dependencies.


## 0.15.0 — automatic ship and personal displays

- Follow reported locomotion to switch between ship controls and on-foot/EVA equipment, suit and personal readouts. Hide ship shortcuts on foot.
- Remember manual ship and personal bank choices independently, restoring ship panels on re-entry even when operator-mode following was manually disabled.
- Retain refueling controls from 0.14.0.

## 0.14.0 — Starlite refueling and radar

- Add a Refueling & docking bank, Starlite/Starfarer panel shortcut and automatic REFUEL-mode selection. Show actual operator-mode feedback and own-ship fuel readings without inventing nozzle/camera/transfer data.
- Add the radar ping control.

## 0.13.1 — live controls enabled by default

- Start supported live game connections with API controls enabled, including reconnection and configuration/profile changes. Keep simulator, validation sessions and legacy read-only profiles separate.
- Retain manual pause, stale-data/session/action checks and hazardous-action confirmation. Restore the previous control state after master firmware uploads.

## 0.13.0 — cockpit HUD visual refresh

- Restyle tablet controls using Tablet Deck and in-game Star Citizen MFD references: dark grid screens, angular primary controls, colored subsystem icons and bottom page markers.
- Add a labeled wireframe self-status MFD with received gauges and supported quick-access commands. Preserve manufacturer accent switching and cockpit-only operation.
- Remove the Command hold/Game default dropdown; tablet commands use game-default timing.

## 0.12.0 — integrated tablet cockpit

- Replace the default readout-card station with two independently paged touch-control banks, original system icons and compact live instruments.
- Show received location, jurisdiction, armistice, contract/objective progress and quantum navigation information alongside controls.
- Bind reviewed buttons to actual game feedback, preserve unknown states, and show acknowledgments on the cockpit without optimistic indicators.
- Automatically follow operating mode or remember manual bank selections per browser; retain all cockpit controls in a paged bank and QR pairing. Keep complete API lookup/diagnostics in the desktop app.
- Update instrument values and button states in place during ordinary telemetry refreshes.

## 0.11.1 — complete tablet controls and QR onboarding

- Browse every current API-advertised action independently of hardware mappings and station. Add searchable categories, operating panels, automatic operator-mode selection and station quick controls.
- Provide explicit confirmation for hazardous actions and optional bounded hold durations for actions advertising hold support. Preserve desktop arming, freshness and session guards.
- Add locally generated, single-use five-minute QR invitations with address selection and automatic tablet pairing. Persistent game credentials are not included.
- Document workflow research, panel selection, QR behavior and troubleshooting.

## 0.11.0 — authenticated LIVE telemetry and tablet cockpit

- Add encrypted local game-passphrase storage, authenticated streaming/RPC requests and explicit game schema selection.
- Serve an original manufacturer-themed local iPad dashboard using the existing stream, with station switching, populated live readouts and background polling suspension.
- Merge separately arriving telemetry sections with independent freshness expiry; observe stream/path metadata without saving gameplay captures.

## 0.10.0 — community API research and computed instruments

- Reviewed additional community schemas/projects with pinned source/license metadata. No additional CIG catalog paths or writable methods were established beyond the existing PTU reference.
- Added five clearly labeled computed API readouts for weapon counts/readiness and decoy/noise stock, with conservative missing/stale/zero handling and no inferred capacity.
- Added validated loopback-only API port selection in Diagnostics and CLI, without changing game settings or adding an external input path.
- Added a read-only `.proto` comparison tool and reproducible findings/source attribution. All game interaction remains API-only.

## 0.9.0 — API interaction only

- Removed the Windows keyboard helper, emulation implementation, key-binding UI and native build/package steps. All game inputs now use advertised API actions.
- Reject legacy key mappings in imported/saved designs and advanced configurations. At startup, disable legacy input mappings in memory while preserving readouts and original files; show a migration notice.
- Added separate ON/OFF API action fields for maintained switches and converted shipped examples/tests to API actions.
- LIVE 4.10.3 is explicitly readout-only; there is no fallback input path when the game lacks action RPCs.

## 0.8.1 — dedicated master controller section

- Made the DCSBIOSKit Master Controller prominent in Board library and separately grouped in the designer dropdown as a setup shortcut, preserving the current panel.
- Added a dedicated Master controller tab with its own port connection, restore controls, devices/log and fixed UART1/2/3 TX-enable D2/D3/D4 mapping.
- Kept master firmware/port protection separate from standard Mega and slave panel GPIO/EEPROM profiles.

## 0.8.0 — full vendor board library

- Added a searchable Board library covering all 16 reviewed DCSBIOSKit store products and existing standalone profiles, with product links and distinct master/slave/passive/custom roles.
- Added separate Nano Shield and Mega Shield panel profiles sharing verified slave images; address validation/collision checks include all slave variants.
- Conservatively reserved conflicting backlight pins, including removing D6 from the legacy Nano slave profile. Existing D6 designs require reassignment before upload.
- Documented DevKit controller/bootloader/pinout limits and prevented passive/unverified products from appearing as panel flash targets.
- Added plain-English names and purpose descriptions for every bundled output/action, searchable in I/O Reference and shown in designer choices; uncertain units and newly discovered actions are explicitly labeled.
- Added expected output states/values with friendly enum meanings, exact wire constants/codes, boolean semantics, numeric guidance and unavailable-state rules.

## 0.7.0 — integrated I/O Reference

- Replaced separate catalog/mapping lookup tabs with a searchable input/output reference, version/category/status filters, live readings, enums, mapped aliases and copyable examples.
- Added reference-to-designer insertion with active-schema, action-advertisement, board and component checks.
- Added exact Arduino listener snippets for assigned RS485 readouts and gated reference refresh to the visible tab.

### Telemetry research documentation

- Saved version-specific Windows/Wine telemetry activation, PTU action-enable setting, listener/stream verification and rollback instructions with upstream attribution.
- Compared SC Telemetry Deck's pinned schema/action reference: 50 catalog entries beyond LIVE, matching our saved PTU catalog, and no new action names. Documented read-only/action limitations and privacy-sensitive fields.
- Added a read-only descriptor/action comparison tool and an attributed metadata snapshot. Production game schema and board firmware remain unchanged.

## 0.6.0 — privacy cleanup and complete master/slave workflow

- Added vendor-compatible DCSBIOSKit Master Controller routing firmware and a separate role-checked master upload/restore flow. Slave/panel EEPROM writes remain separate.
- Documented output broadcasts, slave polling, addresses, unique input messages and BORT's contextual role. Bus-capable fields show private RS485 addresses in Mappings.
- Fixed bus readouts to use raw telemetry rather than requiring default desktop aliases.
- Audited Git history, public source and unpacked release contents. Removed local probes, unused prototypes and duplicate/session-specific writeups.
- Replaced gameplay snapshots with synthetic fixtures. Kept replay, sanitization, tests and reproducible build/deployment tools.
- Reduced notices to bundled dependencies while preserving legal attribution. Excluded unused upstream credential-bearing examples and dependency badge/readme material from cleaned packages.
- Added public-tree/privacy and history-secret checks to verification/CI.

## 0.5.0 — initial public release

Windows tray app, point-and-click panel designer, common ESP32/Arduino profiles, Wi-Fi/USB readouts, maintained switches, LED rules, Live Data and initial DCSBIOSKit slave adapter. See the current guides and validation matrix for supported scope.
