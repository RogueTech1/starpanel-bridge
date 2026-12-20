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

Hydrogen and quantum fuel readouts describe the current ship's own tanks. They do not measure its external sale/transfer pods. The [SDK flight instruments](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/messages/vehicleflightinstruments/) define quantum fuel as a 0–1 fraction, omitted without capacity. The tablet formats valid fractions as percentages. Status indicators never infer that a nozzle is deployed merely because a command was accepted.

Sources: [CIG DefenseCon 2956 ship Q&A](https://robertsspaceindustries.com/en/comm-link/engineering/21086-Q-A-DefenseCon-2956-New-Ships), [readable archived Q&A](https://starcitizen.tools/Comm-Link:Q%26A_-_DefenseCon_2956_New_Ships). The current workflow differs from the older [3.17 refueling guide](https://robertsspaceindustries.com/en/comm-link/transmission/18593-Alpha-317-Ship-To-Ship-Refueling), so old keybind instructions are not treated as API support.

## Manual radar pulse

The tablet offers a manual **Radar ping** only when `v_invoke_ping` is advertised. One explicit press sends at most one native request. Game availability and cooldown still determine whether the request produces a pulse.

Scheduled repeat was removed following [CIG's 5.0 SDK game-action guidance](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/#game-actions): native actions must follow player input rather than timers or loops. Read-only telemetry refresh remains active. Earlier 0.17 preview installers contain the old repeat feature; they are not approved for timed live use. Keep those artifacts as historical evidence and use a corrected, exact green candidate before considering live input acceptance.

Regression checks cover background polling with zero requests, one explicit ping producing one request, read-only maintained-switch reports, and command-free simulation/replay. Browser action checks use an isolated mock transport. No actual refueling, nozzle movement or radar emission is claimed from them.
