# Panel designer and logic

## Design, program, connect

A design has a board, name, component list and, for DCSBIOSKit slaves, a unique address. Components get stable host aliases when programmed, so changing a label does not change wiring. **Save design** stores it locally. **Export design** produces a `.starpanel.json` file suitable for sharing; **Import design** opens one for review. Check imported pins, bindings and slave addresses before uploading.

ESP32 workflow: upload firmware once, then **Send interface to board** after each design change. The board acknowledges saving to nonvolatile storage. Arduino workflow: **Upload saved Arduino design** writes the bundled firmware and an EEPROM configuration in one operation; repeat this after changing the design. Designs do not carry network passwords or pairing keys.

Readouts appear in component order, up to six OLED lines. Select a scalar field for a useful number/string. Complex messages/collections are available for custom clients but render as `[complex]` on the starter OLED. Values use raw game units. Character health/oxygen current/max are shown on desktop cards. Numeric FLT_MAX unavailable sentinels become `null`; stale instruments become unavailable after two seconds.

## Buttons

Add **Button**, choose a free GPIO, then enter an advertised game API action. The board sends a discrete command on the active-low edge, with 35 ms debounce. The host calls `TriggerGameAction`; it never emulates OS key presses. **Enable controls** gates live API calls and resets at app start. Confirm the resulting state through telemetry.

API mode is available for schemas with an action service. Only the currently advertised allowlist may execute. A historical action reference remains in I/O Reference for discovery, clearly labeled; it is not an executable allowlist. The designer provides separate ON and OFF API actions. There is no keyboard emulation path. LIVE 4.10.3 supports readouts only.

## Maintained switches

Maintained-switch position reports are now **read-only diagnostics**. Existing feedback and ON/OFF configuration is preserved, but entering a ship, receiving telemetry, reconnecting or repeated board reports never dispatches an action to match the switch. A mismatch is shown in **Maintained switches**. No automatic retry or deferred synchronization occurs.

The board protocol currently repeats positions and does not reliably distinguish a fresh deliberate input from a periodic snapshot. Automatic reconciliation was therefore disabled to follow [CIG's direct-player-input guidance](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/#game-actions). Use a momentary button or explicit tablet/PC control for native actions. Future maintained-edge support needs an independently verified protocol before activation; existing designs are not silently converted into presses.

## LED rules

**Add WS2812 rule** creates a landing-gear example. Select its GPIO and **LED count** (1–64 pixels in one chain). All pixels currently share the selected rule and animation phase; independent per-pixel instruments are a custom-firmware task. Changing the count in the app does not increase your power supply's capability.

Choose a telemetry field, then add up to four cases. Each case has:

| Setting | Options |
| --- | --- |
| Condition | Equals, does not equal, contains text, greater than, less than |
| Value | Literal boolean, enum/string, or numeric threshold |
| Effect | Solid, pulse, slow strobe |
| Color | RGB color picker |
| Brightness | 1–255, default 64 |
| Cycle | 200–10000 ms, default 2400 |

The **first matching case wins**. Earlier cases take priority. With no match, missing data, or stale telemetry the whole chain goes off. Pulse rises and falls across one cycle; strobe is on for half the cycle. Comparisons `greater`/`less` require actual numeric telemetry; equality compares literal values. `contains` is case-sensitive text matching.

The gear example has deployed → red pulse, text containing `ING` → yellow strobe (both motion states), retracted → solid green. Unknown states match nothing. Other examples: hydrogen fuel `< 0.15` → blinking amber, `shields.level > threshold` → blue, or a boolean warning `true` → red. Choose fields and thresholds from observed game values rather than assuming undocumented units.

## Multiple panels and capacity

Each design has unique aliases. The host supports 32 field aliases and 32 button aliases including defaults. Six readout lines and one LED source can be selected per ESP32, and eight physical inputs per board. Multiple sources can reuse a telemetry path under different panel aliases. Saved-design count is limited to 16. IP clients subscribe to at most 32 host aliases; eight clients can connect simultaneously.

Removing a component and reprogramming the same design replaces its aliases. **Advanced mapping JSON** is available for custom clients. Back up app data before editing it; host mappings are shared by active panels. Wi-Fi credentials are separate from design files. Advanced programmers should use the [protocol guide](PROGRAMMING.md).


## Live Data view

The **Live Data** tab lists the scalar fields currently present in decoded telemetry, including indexed collection entries. Filter by path to inspect a subsystem. It refreshes at 1 Hz while visible, with a 1000-row bound and cell updates instead of rebuilding unchanged rows. Missing/stale frames clear the current table. It is a live-inspection view, not the schema catalog of possible fields.

Minimizing/hiding the app or leaving the tab pauses table rendering. Hidden renderer polling is also paused. The host telemetry connection, 5 Hz panel forwarding, network clients and maintained-switch logic run independently in the main process and continue in the tray.
