# API-only game interaction

StarPanel 0.9.0 and later read game outputs through `TelemetryStream` and send game inputs only through `TriggerGameAction`, using the current `ListTriggerableActions` response. There is no OS key-press emulation, keyboard helper, focus requirement or key-binding fallback. Physical board commands still use the existing USB/RS485/IP protocols, then the host resolves their aliases to API actions.

**LIVE 5.0 supports native actions when its running build exposes them and authentication succeeds. LIVE 4.10.3 is readout-only.** The legacy schema has no action RPCs. The running game must expose the action methods and advertise the selected action before inputs can work. A historical PTU action list does not enable input support. See [activation and verification](TELEMETRY-SETUP.md).

A landing-gear panel button may call an advertised deploy, retract or toggle API action. It never emulates the default N key or depends on your keyboard binding. A native API action can have the same result as an in-game button; that is supported.

## Configure inputs

Use current advertised actions in **I/O Reference** or the designer's suggestions. Each explicit momentary button/tablet/PC press may request one supported action. Automatic retries, queued macros and telemetry-driven position reconciliation are not supported. Maintained-switch snapshots are read-only diagnostics. The sole scheduling exception is user-requested, off-by-default [radar repeat](REFUELING.md#manual-radar-pulse-and-opt-in-repeat). [CIG's SDK guidance](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/#game-actions) recommends direct player input rather than timers; the exception is documented, not represented as official approval. Read-only polling and output animation remain separate.

## Upgrade existing mappings

Legacy `key_` mappings are disabled in memory at startup; the app reports the number disabled. Readouts remain usable and original saved configuration/design files are not automatically rewritten. There is no guessed conversion from a key to an API action, because custom game bindings may differ.

Open each affected saved panel, replace the old action with an advertised API action, set its OFF action if maintained, and save/program the interface normally. Imported designs and advanced mapping saves reject keyboard mappings. Existing board reports referencing disabled aliases cannot trigger game input. If the active game build lacks action support, keep readouts/LEDs and leave inputs disabled.

The installer no longer contains the old helper. No board firmware update is required solely to remove host-side emulation; API mapping changes still need the normal interface/EEPROM programming workflow. Simulator remains explicitly simulated and never sends game commands.
