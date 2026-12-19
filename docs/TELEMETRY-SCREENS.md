# Telemetry screens

Open **Telemetry screens** in the PC sidebar, choose Automatic, Ship or Personal and click **Open selected view**. Move the new window to another monitor. Choose **Fullscreen** (or F11 within that window). Repeat to open another window. Develop also offers **Local logbook / replay** in this selector; see its [separate guide](LOGBOOK-REPLAY.md).

**Choose cards** enables groups of received readings. Column presets return the current mode to automatic packing. **Edit Layout** adds pointer move/resize and keyboard alternatives on the [shared cockpit canvas](DASHBOARD-LAYOUT.md). Card visibility and positions are saved separately for Ship and Foot; desktop column presets remain shared. Windows share preferences on their next reload. These are grouped modules, not arbitrary custom widgets.

Automatic mode follows received seated, on-foot and EVA state. Unknown state preserves the previous view. Manufacturer accents follow the ship. Missing readings do not become invented instruments. Stale readings clear. Visible screens poll the existing bridge snapshot every 500 ms; minimized screens pause polling. No additional game gRPC stream is opened.

Local screens use a separate loopback-only HTTP server on an ephemeral port, sandboxed Electron windows and read-only server sessions. They do not enable LAN tablet sharing and cannot invoke game actions. Pairing invitations are single-use and expire after five minutes; sessions expire after 12 hours. Reopen the screen to reconnect. Closing the main app to the tray keeps screens and hardware working; Quit ends them.

Ship groups include flight, fuel, power/shields/hull, navigation, weapons/countermeasures, optional assists, crew vitals and location. Personal groups include vitals, environment, state and location. Optional performance shows received debug fields. Only fields supported and received from your game build appear.

The workflow was inspired by [Citizen Telemetry by sammgelfond](https://github.com/sammgelfond/citizen-telemetry). Its custom license does not permit unrestricted reuse; no upstream code or assets are bundled. See [credits](../THIRD-PARTY-NOTICES.md).
