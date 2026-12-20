# SC Telemetry Deck research and I/O cross-reference

Reviewed **26 November 2026**, originally pinned to [Sokren/sc-telemetry-deck commit f6e8fe8](https://github.com/Sokren/sc-telemetry-deck/tree/f6e8fe8a71c2bd07724f5e2fe8b803da9d2a0d66), with the dated official update below. This is an independently written factual reference for StarPanel, not upstream code or a promise that schema entries produce live values. See [our saved activation steps](TELEMETRY-SETUP.md) for configuration.

## What the crawl covered

Inspected the README, observed game API documentation, schema/update notes, descriptor, action snapshot, ship function/state handling, display readers, web API contract and setup UI. No upstream programs were executed. No player capture, executable, UI artwork or implementation was copied into StarPanel. At the reviewed November 26 revision, upstream listed its license as **To be decided**; this reference links to the original sources instead of vendoring them. See the dated license and official-SDK updates below.

Primary references at the reviewed revision:

- [README: setup, compatibility and limitations](https://github.com/Sokren/sc-telemetry-deck/blob/f6e8fe8a71c2bd07724f5e2fe8b803da9d2a0d66/README.md)
- [Observed game API and build status](https://github.com/Sokren/sc-telemetry-deck/blob/f6e8fe8a71c2bd07724f5e2fe8b803da9d2a0d66/docs/api/game-telemetry-api.md)
- [Descriptor extraction/update workflow](https://github.com/Sokren/sc-telemetry-deck/blob/f6e8fe8a71c2bd07724f5e2fe8b803da9d2a0d66/schema/README.md)
- [Action names and metadata](https://github.com/Sokren/sc-telemetry-deck/blob/f6e8fe8a71c2bd07724f5e2fe8b803da9d2a0d66/schema/actions.json)
- [Stateful ship action reference](https://github.com/Sokren/sc-telemetry-deck/blob/f6e8fe8a71c2bd07724f5e2fe8b803da9d2a0d66/src/ship/functions.ts)
- [Web API: a separate application API](https://github.com/Sokren/sc-telemetry-deck/blob/f6e8fe8a71c2bd07724f5e2fe8b803da9d2a0d66/docs/api/web-app-api.md)

## Upstream license update - 2 December 2026

Repository evidence: upstream [commit 14a7dcf](https://github.com/Sokren/sc-telemetry-deck/commit/14a7dcf44d94c9154e66ddb0f6a0582e6e054c2d) adds an MPL-2.0 LICENSE and package metadata. Its README separately reserves the project logo and icons; do not treat those assets as MPL-covered. This changes the previously undecided upstream licensing status, not game API availability. No upstream implementation or artwork was imported into StarPanel by this update. The intervening commits contain branding and licensing changes, with no game schema or listener restoration change. Official PTU remains 13329268; runtime restoration is not established by this license change.
## Comparison with StarPanel

| Reference | Catalog entries | Result |
| --- | ---: | --- |
| StarPanel LIVE descriptor | 124 | Production 4.10.3 readout baseline |
| Upstream reviewed descriptor | 174 | 50 added catalog paths, none removed, two presence changes compared with LIVE |
| StarPanel saved PTU descriptor | 174 | Same catalog entries/metadata as the reviewed descriptor |
| Historical PTU action snapshot | 112 | Same names and metadata as StarPanel's saved input reference |

There are no newly discovered action names to add from this snapshot. The two RPCs beyond LIVE are `ListTriggerableActions` and `TriggerGameAction`. Presence changed to explicit for `vehicle.state.flight.instruments.quantum_fuel` and `.altitude`. Catalog counts flatten non-repeated messages; repeated message collections occupy one entry, so these counts differ from upstream's count of newly declared protobuf fields.

The [machine-readable comparison](../data/research/sc-telemetry-deck-2026-11-26.json) includes all 50 added paths, types, enums, changed presence, RPC differences, descriptor hashes and provenance. It contains names/definitions, not gameplay values. Current StarPanel production builds keep using the LIVE descriptor. This documentation update does not silently enable PTU actions or change board firmware.

## Outputs: game to displays and indicators

Useful existing LIVE paths below are already cataloged; actual population depends on build, seat, ship and subsystem. A catalog entry is an available definition, not evidence it was received.

| Panel purpose | Field or family |
| --- | --- |
| Health, oxygen, hunger, thirst, body temperature | `actor.vitals.<gauge>.current` and `.max` |
| Heart rate, pressure, gravity, intoxication | `actor.vitals.heart_rate`, `.pressure`, `.gravity`, `.intoxication_level` |
| Outside conditions | `actor.environment.external_temperature`, `.ambient_radiation_rate`, `.breathable_atmosphere` |
| Seat/role and balance | `actor.state.locomotion`, `.crew_role`, `.seat_name`, `.uec_balance` |
| Gear, VTOL, transformation | `vehicle.state.flight.state.gear`, `.vtol`, `.transformation` |
| Flight instruments | `vehicle.state.flight.instruments.speed`, `.vertical_speed_indicator`, `.radar_altitude`, `.altitude`, `.heading` |
| Boost, fuel and G | `vehicle.state.flight.instruments.boost.*`, `.hydrogen_fuel`, `.quantum_fuel`, `.g_meter.*` |
| Lighting, doors and power | `vehicle.state.lights_enabled`, `.doors.*`, `.power.*` |
| Assists and warning lights | `vehicle.state.flight.settings.*`, `vehicle.state.annunciators.*` |
| Weapons / countermeasures | `weapons.weapons`, `weapons.countermeasures`, `weapons.preset_index`, `.preset_name`, `.settings.gimbals_locked` |
| Haptics / turret | `force_feedback.*`, `turret.light_amplification` |

`weapons.weapons` and `weapons.countermeasures` are repeated message arrays. Custom software must inspect each entry/type; an array index is not a stable device identity. Upstream derives weapon-ready counts by counting entries, and countermeasure percentages from the highest observed stock per model, not a game-provided capacity. Do not label such an estimate as a true maximum. Upstream notes absent hydrogen values on some ships and sentinel altitude values. StarPanel keeps unavailable readings distinct from valid zero/false and rejects the float-max sentinel.

### Additional PTU candidates already in our saved PTU schema

| Family | Potential panel use | Evidence boundary |
| --- | --- | --- |
| `header.sequence`, `.game_time_unix_ms` | Sequence/time diagnostics | Definition only in this comparison |
| `vehicle.state.shields.level`, `.faces`, `.health` | Shield faces and hull gauge | Requires receipt from matching build; do not assume 4.10.3 emits them |
| `vehicle.state.master_mode.*` | SCM/NAV and spool indicators | Definition does not supply an accepted mode command |
| `vehicle.state.quantum_travel.*` | State, spool/calibration, destination, ETA, distance | Upstream says the newer service was not starting; unverified here |
| `actor.state.operator_mode`, `.location.*` | Seat mode, location/jurisdiction, armistice indicator | Location collections need custom formatting |
| `actor.state.tracked_contract.*` | Contract title, objective progress, deadline | Private gameplay context; sanitize captures |
| `actor.state.crime_stat`, `.player_name` | Status/name display | Player identity must not enter public fixtures |
| `game.state`, `.menu_open`, `.game_mode` | Scene/menu status | Definition only |
| `game.debug.*` | FPS/timing, VRAM, network, server, shard diagnostics | Population/debug setting unverified; shard data may identify a session |

ESP32 readouts/LED rules can use supported scalar fields once the active schema and fresh stream supply them. Arduino/DCSBIOSKit readouts currently expose only speed, altitude, gear and oxygen in StarPanel's fixed RS485 map. Additional game fields do not automatically gain RS485 addresses: extend both host encoding and slave listeners as explained in [the master/slave guide](DCSBIOSKIT.md).

## Inputs: controls sent toward the game

Read `ListTriggerableActions` at runtime on a supported PTU build. Use that response as the advertised set; inspect the returned status after a call. The historical snapshot is a reference only. LIVE 4.10.3 has no game action RPCs; StarPanel provides no emulated-input fallback.

Examples from the historical PTU action reference:

| Function | Explicit actions or limitation |
| --- | --- |
| Gear | `v_deploy_landing_system` / `v_retract_landing_system` |
| Exterior lights | `v_lights_on` / `v_lights_off` |
| VTOL | `v_vtol_on` / `v_vtol_off` |
| Transformation | `v_transform_deploy` / `v_transform_retract` |
| Decoupling | `v_ifcs_vector_decoupling_on` / `v_ifcs_vector_decoupling_off` |
| G-safe / proximity assist | `v_ifcs_gsafe_on` / `_off`; `v_ifcs_proximity_assist_on` / `_off` |
| ESP | `v_ifcs_toggle_esp`; requires reliable feedback for position matching |
| Night vision | `v_light_amplification_on` / `v_light_amplification_off` |
| Master mode | `v_master_mode_set_nav` / `v_master_mode_set_scm` |
| Main power | `v_power_set_on` / `v_power_set_off` |
| Engine / weapon / shield power | `v_power_set_thrusters_on`, `v_power_set_weapons_on`, `v_power_set_shields_on`, with corresponding `_off` actions |
| Doors / locks | Names exist in snapshot, but upstream reports nine door/lock/port actions were refused in tested PTU contexts |
| Cruise / countermeasures / weapon groups / gimbals | Upstream reports no corresponding action RPC in this snapshot; readout availability does not establish writable controls |
| Character / emotes / flight-ready / ATC / ping / quantum | Browse the existing 112-entry input reference and runtime response; acceptance remains context-dependent |

Maintained switch reports are diagnostic only. Deploying and retracting are distinct enum states, even when both display yellow in the gear lamp. The flashlight's state is not exposed in upstream's reference, so its toggle cannot reliably implement a maintained position switch.

## Reproduce the crawl without copying upstream implementation

Run from a developer checkout with Node dependencies installed. The upstream checkout remains under ignored `validation/` and is not included in releases:

```powershell
git clone https://github.com/Sokren/sc-telemetry-deck.git validation/sc-telemetry-deck
git -C validation/sc-telemetry-deck checkout f6e8fe8a71c2bd07724f5e2fe8b803da9d2a0d66
node scripts/compare-telemetry.mjs schema/live/sc_extrait.desc validation/sc-telemetry-deck/schema/sc_extrait.desc desktop/assets/input-reference.json validation/sc-telemetry-deck/schema/actions.json
node scripts/compare-telemetry.mjs schema/local.desc validation/sc-telemetry-deck/schema/sc_extrait.desc
```

The comparison tool reads definitions only and does not connect to the game or execute upstream code. It compares catalog metadata and service names/signatures, not full protobuf wire compatibility or every nested repeated-message definition. For future updates, extract a descriptor from your own matching game build, inspect tag/type/enum changes, and record actual listener/stream/action results separately. Upstream's extraction utilities are linked for reference; obtain permission/a suitable license before redistributing its implementation.

SC Telemetry Deck's HTTP port **8743**, REST routes, SSE events and bearer token belong to that application. They are not extra CIG RPCs or StarPanel endpoints. StarPanel does not require installing it, opening its LAN access or importing its tokens. Keep our [activation guide](TELEMETRY-SETUP.md), [advanced board protocol](PROGRAMMING.md) and [privacy audit](PRIVACY-AUDIT.md) together when sharing this research.

## Historical PTU passphrase research - 12 December 2026

Maintainer/source evidence, not verified runtime: [SC Telemetry Deck v0.5.0-beta.1](https://github.com/Sokren/sc-telemetry-deck/releases/tag/v0.5.0-beta.1) reports a new **Game Telemetry Passphrase** game option. Its beta client sends the configured value as gRPC metadata `authorization: Bearer <passphrase>`. The maintainer explicitly says authentication has not been tested against the game because the listener remains absent, including checked file version **5.0.204.47090** (11 December). CIG currently lists PTU build **13416434**; this is not a successful connection test for that build.

This paragraph describes the then-current v0.10.0 state, not the current StarPanel transport. A passphrase cannot repair a closed TCP port. Keep credentials out of examples, exports, logs and the public repository. No software or game settings were changed by this research check.

## Telemetry restoration report - 18 December 2026

**Official release confirmation:** [CIG's Alpha 5.0 LIVE release notes](https://robertsspaceindustries.com/spectrum/community/SC/forum/190048/thread/star-citizen-alpha-5-0-live-release-notes/9313430) announce 5.0 on LIVE. The announcement excerpt does not establish the exact LIVE changelist or successful telemetry operation.

**Maintainer runtime report:** [SC Telemetry Deck revision edf4454](https://github.com/Sokren/sc-telemetry-deck/tree/edf4454bb9cb55c6e42bf2cac51c859c4d43b2a4) reports the local API working again on **PTU 13461600 / 5.0.205.26720**, using the game passphrase. Its observed API table reports an unchanged schema and **191 actions**, up from the historical 112. This is upstream evidence, not a StarPanel local connection or hardware test. Some older paragraphs in that API guide still say no authentication; use the dated build row and current README's passphrase instructions for this build.

This was the v0.10.0 compatibility conclusion. Current StarPanel has the LIVE 5 profile, sends the passphrase transport, and discovers the running service's actions at runtime; that does not make the PTU report a local LIVE or hardware acceptance. Retrieve the passphrase from the game's options and keep it private. Do not assume the PTU changelist is the LIVE changelist or that all 191 listed actions succeed in every context. Production schema and firmware were not changed by this monitoring update.

## Official CIG SDK and LIVE 5.0 update - 19 December 2026

**Official confirmation (CIG SDK 5.0.4):** CIG now publishes the [Telemetry API guide](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/), [generated API reference](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/), SDK downloads, and [StarDeck](https://developers.robertsspaceindustries.com/resources/streamdeck/), its open-source Stream Deck reference implementation. The SDK page identifies its documentation package as **5.0.4** for the 5.0.0 game release; it is documentation/versioned SDK evidence, not an exact LIVE changelist or a StarPanel runtime test. CIG's [Alpha 5.0 release page](https://robertsspaceindustries.com/en/comm-link/Patch-Notes/21486-Star-Citizen-Alpha-50) remains the official LIVE-5.0 release confirmation.

**Official transport and activation:** the default local service is gRPC on `127.0.0.1:2942`, and every call sends `authorization: Bearer <passphrase>` (case-sensitive `Bearer`). The game UI path is **Options → Comms, FOIP, VR & Head Tracking**: turn on **Game Telemetry**; independently opt in to **Game Telemetry Actions** for writes. The same settings are available in `user.cfg`, including `server.game.telemetry.enabled`, `.passphrase`, `.stream.interval.ms`, `.debug.displayinfo`, and `.trigger.actions.enabled`. CIG says the default frame cadence is 20 Hz and documents `TelemetryStream`, `ListTriggerableActions`, and `TriggerGameAction`; action availability and the returned status remain the authority for each running game/context.

**Official populated-frame boundary:** CIG documents `header` and `game` as always present (including menus), `actor` when a local player exists, `vehicle` while seated at vehicle controls, `weapons` when weapon controls are available, `turret` while operating one, and `events` when emitted; `force_feedback` is documented as not filled yet. The richest vehicle data is in a pilot seat. This is a schema/service contract, not proof that any individual ship, seat, field, Arduino/ESP32 panel, or StarPanel installation has been observed locally.

**Official cadence discrepancy — checked 19 December 2026:** the user-facing [CIG Telemetry API guide](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/) says the default `TelemetryStream` interval is 50 ms (20 Hz), while its generated [5.0.4 API reference](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/) describes `TelemetryStreamResponse` as streamed at approximately 30 Hz. Both are official documentation for game release 5.0.0, but neither is a local runtime measurement. Treat the explicit `server.game.telemetry.stream.interval.ms` setting (default 50 ms) as the configuration contract; StarPanel must tolerate actual cadence variance and must not promise 20 Hz or 30 Hz as a locally observed rate.

**Input policy:** CIG explicitly says game actions are heavily rate-limited and should be sent in response to a player pressing a device button, **not in a loop or on a timer**. StarPanel requires one deliberate press per native game action, including radar ping. There are no timed exceptions. Simulation, replay, and spectator paths remain unable to dispatch game actions.

**Maintainer comparison:** latest `Sokren/sc-telemetry-deck` checked was [dd0a7a3](https://github.com/Sokren/sc-telemetry-deck/commit/dd0a7a388b5d7d5ce1d1063f0f0269adfdda1796) (19 December). Relative to the recorded `edf4454` restoration report, its substantive telemetry documentation now links the official CIG SDK/StarDeck and presents LIVE 5.0 setup; its observed runtime table remains **PTU 13461600 / 5.0.205.26720**, passphrase-required, unchanged schema, **191 actions**. This is maintainer evidence, not a new observed build. The official StarDeck is a credible physical-control example and reference implementation, but StarPanel copies neither its code nor assets. `Purzifal/sc_make_proto` remains at [90a491d3](https://github.com/Purzifal/sc_make_proto/commit/90a491d362c2c76fef086080e00b1f0ff0b79917) (21 November); it still identifies the same local service and three RPCs, with no newer extraction evidence.

## LIVE schema extraction update - 20 December 2026

**Maintainer schema-definition evidence:** [SC Telemetry Deck commit `a027ac0`](https://github.com/Sokren/sc-telemetry-deck/commit/a027ac0e05c3c09dc58544596fd3f9d065a3df99) records an extraction from **LIVE build 13468618 / 5.0.205.33738**. Its `sc_extrait.desc` is reported **identical** to the preceding saved 5.0 descriptor. The executable command-name table changed from 948 to **1,301** names (**361 added, 8 removed**), but that table includes triggerable and non-triggerable commands; it is not a `ListTriggerableActions` result. The maintainer explicitly left `actions.json` unchanged because the game was closed, so the last observed runtime action evidence remains **191 actions on PTU 13461600 / 5.0.205.26720**.

This is a useful LIVE descriptor compatibility indication, not a connection, populated-frame, action-acceptance, or hardware test. In particular, do not add the 361 executable command names as StarPanel controls: StarPanel must continue to use the running service's authenticated `ListTriggerableActions` response and the returned `TriggerGameAction` status. No StarPanel descriptor, firmware, transport, or input policy changed from this report.

Upstream subsequently released [SC Telemetry Deck v0.5.3](https://github.com/Sokren/sc-telemetry-deck/releases/tag/v0.5.3), whose release notes state API contract **1.22.0 unchanged**. Its product/UI changes and deprecation of its own Stream Deck plugin in favor of CIG StarDeck do not alter the CIG gRPC contract. The upstream main tip checked was [`1415265`](https://github.com/Sokren/sc-telemetry-deck/commit/1415265a4c28347796753c45dc61c10f8c7f0783); `Purzifal/sc_make_proto` remains [`90a491d3`](https://github.com/Purzifal/sc_make_proto/commit/90a491d362c2c76fef086080e00b1f0ff0b79917).
