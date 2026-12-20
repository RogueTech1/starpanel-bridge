# Enable and verify game telemetry

**Rejected passphrase** · From 0.17.3, a game authentication or permission refusal pauses stream reconnection. Check game permissions, then enter and save the current passphrase under Game connection to restart. Temporary network errors still reconnect. Never put the game passphrase in a QR code or tablet.

This is StarPanel's own reproducible setup reference, checked against [SC Telemetry Deck's setup and API research](SC-TELEMETRY-DECK.md) on 26 November 2026. Commands below configure the game, not a board. Keep using the LIVE descriptor for LIVE; a newer PTU descriptor does not enable a disabled game service.

## Current LIVE 5.0 Windows setup

**Official CIG setup (checked 19 December 2026; SDK 5.0.4):** in Star Citizen open **Options → Comms, FOIP, VR & Head Tracking**. Set **Game Telemetry** to **Yes**; this starts the local service at `127.0.0.1:2942`. Set **Game Telemetry Actions** to **Yes** only if you deliberately want native game actions; it is off by default. Keep **Local Services Access** at **Local Only**. Copy the game's **Game Telemetry Passphrase** into StarPanel; regenerating it closes open streams, so save the replacement before reconnecting. CIG documents `authorization: Bearer <passphrase>` on every gRPC call and warns that external access exposes both passphrase and telemetry on the network. Source: [CIG Telemetry API](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/).

Open **Game connection → Game telemetry passphrase**, paste the value from Star Citizen's **Game Telemetry Passphrase** option, then choose **Save passphrase & reconnect**. The field clears after saving; the app only displays whether a value is saved. Use **Remove saved passphrase** to forget it.

The desktop app encrypts the saved passphrase with Electron safeStorage (Windows DPAPI) in this Windows account's private application settings. It is not included in panel exports, board programming, snapshots, or example configurations. The game connection sends it as `authorization: Bearer <passphrase>` on the telemetry stream and both action RPCs. Authentication refusal displays a generic message. Keep the game API on loopback. An authenticated local test server verifies transport behavior; successful connection to a particular LIVE build still requires a runtime test.

StarPanel's LIVE 5 profile sends this passphrase transport and discovers actions from the running service. A valid passphrase alone does not prove a particular LIVE build's schema, populated fields, action acceptance, physical panel, or local game connection.

The dated PTU reports below preserve historical observations. Their statements about older StarPanel versions are not the current setup instructions.

## LIVE 4.10.3 on Windows

1. Safely close Star Citizen and fully exit RSI Launcher, including its tray process.
2. Use **Enable telemetry startup setting** in StarPanel, or open PowerShell and run:

   ```powershell
   setx GRPC_CLIENT_SERVER_ENABLED true
   ```

3. Check the saved user setting:

   ```powershell
   [Environment]::GetEnvironmentVariable('GRPC_CLIENT_SERVER_ENABLED', 'User')
   ```

   Expected: `true`. `setx` saves future-process settings; it does not update an already running launcher or PowerShell. If starting the launcher from the same PowerShell session, also set `$env:GRPC_CLIENT_SERVER_ENABLED='true'` in that session before launching it. Otherwise start the launcher from a fresh Windows session/process that has inherited the new environment.
4. Start RSI Launcher and the game. Spawn your character; enter a pilot seat for vehicle data.
5. Select the game source in StarPanel and check **Live Data** and **Diagnostics**. Fresh character frames establish streaming; fresh vehicle fields establish ship data.

LIVE 4.10.3 exposes the read stream, without the PTU action RPCs. StarPanel is API-only, so this build supports outputs without any emulated-input fallback. A console command entered after launch cannot retroactively change the process startup environment.

## PTU / `user.cfg` alternative: preserve these steps for supported builds

Close the game. Find the installation folder for the actual channel being played, for example `C:\Program Files\Roberts Space Industries\StarCitizen\PTU`. Back up an existing `user.cfg`, then edit it, preserving unrelated entries. If creating it in Notepad, use **All files** so it is not saved as `user.cfg.txt`.

```ini
server.game.telemetry.enabled=1
server.game.telemetry.trigger.actions.enabled=1
```

The first setting enables telemetry on builds that start the service. Upstream reports the second setting was introduced in build **13273298** to gate action triggering. Earlier working PTU builds accepted actions without that setting. Restart the game after saving; do not rely on silent console output to prove either setting worked.

**Known upstream regression:** builds **13273298 / 5.0.202.35026** and **13284307 / 5.0.202.46035** reportedly read the settings but do not start the local service. These instructions are not a demonstrated workaround. Upstream reports earlier builds 13238477, 13248297 and 13260598 worked. Recheck the installed build and [upstream status](https://github.com/Sokren/sc-telemetry-deck/blob/f6e8fe8a71c2bd07724f5e2fe8b803da9d2a0d66/docs/api/game-telemetry-api.md) after patches. StarPanel's current production profile remains LIVE 4.10.3.

## Prove each connection stage

The client defaults to loopback port 2942. If the game is deliberately listening elsewhere (some community examples use 50051), set the matching port in **Game connection → Advanced connection tools → Local game API endpoint**. This changes only the client and cannot restore a disabled service. See [community research](COMMUNITY-API-RESEARCH.md).

In the channel's `Game.log`, look for the setting being read, registration of `sc.game.telemetry.v1.GameTelemetryService`, and the local listener at `127.0.0.1:2942`. After spawning, look for initialization of the local player's telemetry component. A player component initialization line alone does not prove the service registered.

From PowerShell:

```powershell
Test-NetConnection -ComputerName 127.0.0.1 -Port 2942
Get-NetTCPConnection -LocalPort 2942 -State Listen -ErrorAction SilentlyContinue
```

A listener proves only TCP availability. To check decoded telemetry, use StarPanel's **Receiving** state or, with [grpcurl](https://github.com/fullstorydev/grpcurl) installed, run from this repository:

```powershell
grpcurl -plaintext -protoset schema/live/sc_extrait.desc -d '{}' 127.0.0.1:2942 sc.game.telemetry.v1.GameTelemetryService/TelemetryStream
```

Stop with Ctrl+C. The game does not provide reflection; a matching descriptor is required. On a compatible PTU build, use its freshly extracted descriptor instead. To discover PTU inputs without sending one:

```powershell
grpcurl -plaintext -protoset schema/local.desc -d '{}' 127.0.0.1:2942 sc.game.telemetry.v1.GameTelemetryService/ListTriggerableActions
```

On LIVE, an unimplemented action method is expected. A historical action list is not permission or proof that an action is accepted now. Even advertised actions may be context-inactive, filtered, rate-limited or refused. Check feedback after an input rather than repeatedly toggling it.

Connection refused means no accepting listener at that address. Recheck game build, startup inheritance and registration before changing firewall settings. Do not forward the game's loopback port to the internet. ESP32 Wi-Fi devices connect to StarPanel's separately paired port **2943**, not the game's port **2942**.

## Other PTU settings found upstream

Upstream identifies `server.game.telemetry.trigger.debounce.ms`, `server.game.telemetry.stream.interval.ms`, `server.game.telemetry.generate.without.clients`, `server.game.telemetry.test.data` and `server.game.telemetry.debug.displayinfo` in newer executables. Their behavior/defaults were not verified in that research. They are not required setup steps here; do not enable synthetic test data while validating real readouts or alter stream timing to fix a missing listener.

## Wine / Linux reference

StarPanel's installer targets Windows; these are game setup notes, not a Linux support claim. Upstream's Linux issue describes setting the same LIVE environment value in the game's Wine prefix:

```sh
export WINEPREFIX="/path/to/your/star-citizen/prefix"
wine reg add 'HKCU\Environment' /v GRPC_CLIENT_SERVER_ENABLED /t REG_SZ /d true /f
wine reg query 'HKCU\Environment' /v GRPC_CLIENT_SERVER_ENABLED
```

Close the game and other applications in that prefix, restart that prefix's Wine environment, then relaunch. PTU uses the channel's `user.cfg`; upstream labels Linux PTU setup untested. See [upstream issue #1](https://github.com/Sokren/sc-telemetry-deck/issues/1).

## Disable and protect local data

To remove the saved Windows user setting after closing the game/launcher:

```powershell
[Environment]::SetEnvironmentVariable('GRPC_CLIENT_SERVER_ENABLED', $null, 'User')
```

Remove the telemetry lines from your backed-up `user.cfg` if no longer wanted, then restart the relevant processes. Raw telemetry may contain a player name, balance, location, contract identifiers or shard identifiers. Keep logs/recordings private and use [sanitized data workflows](DATA-REUSE.md) before sharing. No credentials or captured player values are needed for these setup steps.

## Historical PTU passphrase research - 12 December 2026

Maintainer/source evidence, not verified runtime: [SC Telemetry Deck v0.5.0-beta.1](https://github.com/Sokren/sc-telemetry-deck/releases/tag/v0.5.0-beta.1) reports a new **Game Telemetry Passphrase** game option. Its beta client sends the configured value as gRPC metadata `authorization: Bearer <passphrase>`. The maintainer explicitly says authentication has not been tested against the game because the listener remains absent, including checked file version **5.0.204.47090** (11 December). CIG currently lists PTU build **13416434**; this is not a successful connection test for that build.

This paragraph records the v0.10.0 state, not the current StarPanel transport. A passphrase cannot repair a closed TCP port. Keep credentials out of examples, exports, logs and the public repository. No software or game settings were changed by this research check.

## Telemetry restoration report - 18 December 2026

**Official release confirmation:** [CIG's Alpha 5.0 LIVE release notes](https://robertsspaceindustries.com/spectrum/community/SC/forum/190048/thread/star-citizen-alpha-5-0-live-release-notes/9313430) announce 5.0 on LIVE. The announcement excerpt does not establish the exact LIVE changelist or successful telemetry operation.

**Maintainer runtime report:** [SC Telemetry Deck revision edf4454](https://github.com/Sokren/sc-telemetry-deck/tree/edf4454bb9cb55c6e42bf2cac51c859c4d43b2a4) reports the local API working again on **PTU 13461600 / 5.0.205.26720**, using the game passphrase. Its observed API table reports an unchanged schema and **191 actions**, up from the historical 112. This is upstream evidence, not a StarPanel local connection or hardware test. Some older paragraphs in that API guide still say no authentication; use the dated build row and current README's passphrase instructions for this build.

Current StarPanel supports the LIVE 5 profile, passphrase transport, and runtime action discovery. This does not turn the maintainer's PTU observation into a local LIVE, hardware, or action-acceptance test. Retrieve the passphrase from the game's options and keep it private. Do not assume the PTU changelist is the LIVE changelist or that all 191 listed actions succeed in every context. Production schema and firmware were not changed by this monitoring update.

## Official SDK update - 19 December 2026

CIG now publishes the [Telemetry API guide](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/), [generated API reference](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/), SDK downloads, and [StarDeck](https://developers.robertsspaceindustries.com/resources/streamdeck/), its open-source Stream Deck reference implementation. The documentation package identifies itself as SDK **5.0.4** for game release 5.0.0. CIG documents `TelemetryStream`, `ListTriggerableActions`, and `TriggerGameAction`, default 20 Hz streaming, and context-dependent frame sections; it does not validate this PC's game listener, ship fields, hardware, or actions.

CIG instructs applications to initiate an action from an actual player button press, **not in a loop or on a timer**, because actions are heavily rate-limited. StarPanel requires explicit player input for each native action. Simulator, replay and spectator paths cannot send game actions.

## LIVE schema extraction update - 20 December 2026

SC Telemetry Deck maintainer evidence from [LIVE build 13468618 / 5.0.205.33738](https://github.com/Sokren/sc-telemetry-deck/commit/a027ac0e05c3c09dc58544596fd3f9d065a3df99) reports that its extracted `sc_extrait.desc` is identical to the earlier 5.0 descriptor. This supports retaining StarPanel's existing LIVE 5 profile; it does **not** prove that this PC can connect, that a frame field is populated, or that an action is accepted. The maintainer's executable command-name table changed to 1,301 entries, but it is not a live action list. Do not copy its names into a panel: StarPanel discovers actions from the authenticated running service with `ListTriggerableActions`, then checks every `TriggerGameAction` response. The last upstream observed action list remains 191 actions on PTU 13461600 / 5.0.205.26720.

## Tablet interface

The 5.0 schema profile exposes the reviewed 174 game catalog entries plus computed readouts and discovers actions from the running game. Open Tablet cockpit and show a connection QR for the [iPad cockpit interface](TABLET-INTERFACE.md). Authentication stays on the PC; tablet pairing uses a separate key.
