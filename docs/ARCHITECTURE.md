# Architecture and integration boundaries

The Electron main process owns one game connection and the physical transports. Desktop renderers use a narrow preload IPC interface. Tablet clients and detached screens read snapshots of that same bridge, so opening displays does not add game telemetry subscriptions.

```mermaid
flowchart LR
  Game[Local Star Citizen native API] <--> Bridge[Bridge and freshness/action guards]
  Bridge <--> USB[USB / ESP32 TCP panels]
  Bridge <--> Master[DCSBIOSKit master and RS485 slaves]
  Bridge <--> Tablet[Paired tablet cockpit]
  Bridge --> Screens[Server-scoped read-only screens]
  Desktop[Desktop UI / preload IPC] --> Bridge
  Designer[Guided and advanced design validation] --> Config[Saved panel profiles]
  Config --> USB
  Config --> Master
```

- src/game.mjs handles schema-defined RPCs and bearer metadata. Windows stores the game passphrase encrypted outside the repository.
- src/bridge.mjs owns stream/reconnect state, advertised actions, transport devices and observation counts. src/panel.mjs merges independently expiring sections and enforces mappings, freshness, sequence/deduplication, rate and reconciliation constraints.
- src/tablet-server.mjs serves local assets and authenticated sessions. Explicit live cockpit actions require control scope, CSRF, fresh state, enabled controls and advertised native actions. Read-only sessions are rejected server-side; simulation and replay cannot command the game. There is no input-emulation fallback.
- src/tablet/ contains independently authored cockpit and instrument rendering. Saved themes/groups/layout preferences are local presentation data. Missing values remain unavailable.
- src/profiles.mjs validates board pins and compiles physical mappings. src/guided-panel.mjs creates starters and synthetic wiring/readout reviews without a game client or hardware transport.
- desktop/ separates task navigation, rendering, designer, board library and I/O lookup. Advanced tools stay outside the everyday connection flow.
- firmware/ and firmware-dcsbios/ implement device protocols. Master routing is distinct from panel I/O. Compiler compatibility does not prove bench electrical or game acceptance.

The canonical Windows workflow tests source, scans history/tree, compiles every shipped firmware target, inventories the package, builds the setup EXE and tests packaged/installed entry points. Manual release promotion reuses the checked artifact. See [CI/CD](CI-CD.md) and [branch flow](BRANCHING.md).
