# Tablet and physical panel build specification

StarPanel is an unofficial community project. Use the [RSI announcement](https://robertsspaceindustries.com/en/comm-link/transmission/21500-Introducing-Telemetry-StarDeck) for product scope and the [telemetry SDK](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/) for API behavior. The SDK reviewed is 5.0.4 under a 5.0.0 URL. Record actual game channel, build, schema, frame sequence and populated paths for each acceptance session. Never infer compatibility from a version label.

## First run

Start in Simulator. Select telemetry manually in the game settings and follow [connection setup](TELEMETRY-SETUP.md). Leave game key bindings untouched. Check the channel and local endpoint, then the current passphrase. Open Live Data and confirm fresh frames before evaluating I/O. If fields are missing, check seat, role and equipment. Use [network precautions](../SECURITY.md) before enabling a LAN device.

## Acceptance matrix

| Priority | Requirement | Test and evidence | Status |
| --- | --- | --- | --- |
| P0 | Version and capabilities | Record LIVE or PTU, exact build, schema RPCs, advertised actions and observed fields. Treat omitted subsystems as unavailable. Distinguish false, zero and absent. | Schema and synthetic tests exist. New builds need live evidence. |
| P0 | Connection and credentials | Distinguish off, loading, live, stale, offline and auth required. Keep game credentials on loopback, out of pairing, export and logs. Pause on UNAUTHENTICATED until credentials are re-entered. Distinguish throttled and unavailable without command retry. | Freshness and authentication simulation covered. Unified startup and error states remain partial. |
| P0 | Player control | Require one deliberate press and runtime support for native noncombat actions. No key emulation, timed actions, macros, action retries or switch reconciliation. Reject stale and view-only requests. | Manual ping and transport gates tested. Review all advertised actions against current noncombat scope before expanding controls. |
| P0 | Feedback | Show requested, refused, observed change, signal lost or no change observed. Require a later fresh reading in the same session and craft. Never infer success from an acknowledgement. | Gear first. Other stateful actions need verified feedback paths. |
| P0 | Presentation | Only fresh known context may change panels. Manual pin wins. Keep saved Ship and Foot layouts. Simulate crew, turret, seat exit and reconnect. Assert zero commands from navigation, replay, simulation and dry run. | Served cockpit and model tests. Real iPad orientation and touch pending. |
| P0 | DIY panel | Choose board and starter, map buttons and feedback, flag pin and bus conflicts, review legend, dry-run and save. Program explicitly only after checking target and port. | Validate synthetic wiring and compile 17 targets in CI. Verify USB, IP and RS485 on physical hardware separately. |
| P1 | Views | Provide flight, foot and crew starters. Offer mining, salvage and scanning only with corresponding fresh SDK context. Show quantum progress, shields, fuel, vitals and annunciators only from populated readings. | Existing automatic banks and instruments provide a starting point. Validate availability per ship. |
| Deferred | Force feedback and navigation | Wait for official populated force_feedback data and physical measurements. Never infer coordinates, missing contacts or undocumented rate limits. | No hardware or route-planning claims. |

## Design backlog

[StarDeck](https://github.com/cig-oss/sc-stardeck-plugin) informed the distinction between stale readings and offline transport. [Flight Panel Systems](https://flightpanelsystems.com/) informed glanceable instrumentation and feedback. Implement independently without imported artwork, commands or services.

- Add explicit per-ship and role associations to named layouts after identity stability is verified. Unknown craft keep the selected default.
- Open a tile's local history in sanitized read-only replay to inspect changes without issuing actions.
- Export the validated pin legend for assembly. Extend physical verification to maintained switch diagnostics, never automatic dispatch.
- Keep native Stream Deck support separate from browser and DIY hardware acceptance.

## Evidence boundary

CI uses synthetic fixtures, a mock action transport and disposable Windows installation. Real acceptance requires a consenting operator to record channel/build, role, device model, orientation, reported signals and result for each deliberate input. Do not commit player details, passphrases, raw captures or pairing credentials. No live acceptance is implied by CI.

## Showcase inspiration and acceptance

The [Hadron Coalition showcase](https://www.youtube.com/watch?v=O3AiUxPQwpQ) is a feature reference. The supplied transcript notes point to SC Telemetry Deck for glanceable controls, Citizen Telemetry for configurable instruments, Mobi Cockpit and AuxHUD for last readings and replay, and VerseMFD for modular widgets and station views. StarPanel keeps original graphics and a distinct physical-panel workflow. No third-party artwork or game files are required.

1. Follow fresh pilot, crew, turret and personal views. Respect a pinned bank. Explain disabled controls in text. No command can follow a presentation change.
2. Select bounded gauges, numeric readings and annunciators above grouped instruments. Save and reapply the selection per named profile. Missing data must never render as zero.
3. Show a local event card from allowlisted replay fields only. Identify its time and recorded state explicitly. During a gap keep history separate from current readings. Never dispatch or share data.
4. Keep the dry-run button legend and wiring conflicts visible alongside the starter workflow. Hardware programming remains a separate deliberate step.

Live read-only check on LIVE 5.0.205.33738, manifest 13468618, pilot role: 97 of 97 samples contained gear, speed, radar altitude, hydrogen, quantum fuel, shields, annunciators and a quantum block. Standard altitude was absent in all samples. 191 actions were advertised. No actions were invoked. Presence of a block does not establish populated navigation coordinates, a guaranteed cadence or successful control.
