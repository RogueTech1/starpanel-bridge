# Starlite refueling panel

Open **REFUEL PANEL** in the tablet header while in a MISC Starlite or Starfarer, or select **Refueling & docking** in either bank. Opening the panel only changes the tablet layout; it does not deploy anything. Auto station switches to the refueling bank when the game reports REFUEL operator mode.

The live Starlite observation advertised these relevant commands:

| Panel command | API action | Meaning / evidence |
| --- | --- | --- |
| Enter refueling | `v_set_refuel_mode` | Select refueling operator mode. CIG's Starlite Q&A says entering this mode automatically extends the nozzle. The mode indicator confirms operator mode only, not physical nozzle deployment. |
| Return to flight | `v_set_flight_mode` | Leave refueling operator mode for flight. No independent nozzle-retraction feedback was exposed; retraction resulting from mode exit still needs in-game verification. |
| Docking request | `v_toggle_docking_request` | Request/toggle docking in the supported current context. |
| Hail target | `v_target_hail` | Hail the selected eligible ship. |
| ATC / lights | Advertised ATC and light actions | Supporting navigation/access controls. |

There is no separately advertised refueling-camera command, direct refueling-station seat-entry command, boom deploy/retract command, nozzle valve command, pod quantity, flow rate, price or transfer-progress stream in the observed API/schema. The tablet does not invent these controls or use key presses. Generic ship-transformation and remote-turret commands are not relabeled as fuel-boom or refueling-camera controls. If future builds advertise refuel/nozzle actions, the refueling inventory can include them by their actual names; their semantics still need review.

Hydrogen and quantum fuel readouts describe the current ship's own tanks. They do not measure its external sale/transfer pods. Quantum fuel retains the received raw value because the reviewed field contract does not establish a percent scale. Status indicators never infer that a nozzle is deployed merely because a command was accepted.

Sources: [CIG DefenseCon 2956 ship Q&A](https://robertsspaceindustries.com/en/comm-link/engineering/21086-Q-A-DefenseCon-2956-New-Ships), [readable archived Q&A](https://starcitizen.tools/Comm-Link:Q%26A_-_DefenseCon_2956_New_Ships). The current workflow differs from the older [3.17 refueling guide](https://robertsspaceindustries.com/en/comm-link/transmission/18593-Alpha-317-Ship-To-Ship-Refueling), so old keybind instructions are not treated as API support.

## Radar pulse and repeat

The tablet header offers **Radar ping** only when `v_invoke_ping` is advertised. Use **RADAR PULSE** to select Repeat off or repeat requests every **3, 5, 10, 15 or 20 seconds**. Selecting a repeat interval schedules its first request after that interval; the manual button can request an immediate pulse. Game cooldowns still determine whether an accepted request produces an actual pulse.

Repeat starts off, is local to the current browser tab and is not saved across reloads. It pauses for stale telemetry, paused controls, simulator mode, unsupported/on-foot context or missing ping availability. Hidden/backgrounding the cockpit, changing ship or changing stream session stops it. A rejected/uncertain request also stops repeat. Requests are never queued into catch-up bursts and pending manual controls take priority. There is no backend unattended ping job; the tray app can remain minimized while an active visible tablet runs the cadence.

Software tests cover every interval and the pause/reset rules. Browser command tests use a mocked game transport. No actual refueling, nozzle movement or radar emission is claimed from those tests.
