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

## Manual radar pulse and opt-in repeat

The tablet offers a manual **Radar ping** only when `v_invoke_ping` is advertised. One explicit press sends at most one native request. **RADAR PULSE** offers Repeat off or every **3, 5, 10, 15 or 20 seconds**. Repeat starts off, is not saved and runs only in the current foreground cockpit tab after you select an interval. The first repeat request waits for that interval. Game availability, rate limits and cooldown determine the result.

**Intentional radar-only exception:** Justin explicitly requested timer ping be retained. [CIG's 5.0 SDK guidance](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/#game-actions) recommends direct player input instead of timers or loops; this feature is not represented as CIG-approved. It uses the ordinary authenticated native API and does not bypass game restrictions. Other game actions stay explicit-input only, and maintained-switch position reconciliation remains read-only.

Repeat stops on cockpit page exit, hiding/backgrounding the tab, ship/session change, reload or a rejected/uncertain request. It pauses for stale telemetry, disabled controls, on-foot/unsupported context, missing ping availability or a pending request. Simulator and spectator sessions never dispatch. There is no catch-up burst or backend ping job. Read-only refresh, alerts and LED animation remain separate.

Regressions cover all intervals and guardrails, zero requests while repeat is off, one explicit press, opt-in scheduling and stop-on-page-change using an isolated mock transport. Simulation/replay record zero game calls. No actual refueling, nozzle movement or live radar emission is claimed. Older artifacts remain immutable and lack the latest simulator/maintained-switch protections; require the new exact green candidate before packaged acceptance.
