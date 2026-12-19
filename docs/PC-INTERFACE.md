# PC workbench

The sidebar groups tasks into Play, Build and Inspect. Overview summarizes the game stream, control availability, tablet sharing and hardware. Errors remain visible above the active page.

- **Game connection:** select the matching game version and save the telemetry passphrase. Advanced connection tools hold API port settings and launcher setup.
- **Telemetry screens:** open read-only windows for another monitor; see [screen guide](TELEMETRY-SCREENS.md).
- **Tablet cockpit:** generate a connection QR, select the PC address and scan it on your tablet. Manual pairing and revocation are in advanced options; see [tablet guide](TABLET-INTERFACE.md).
- **Devices & controls:** connect USB/IP devices and inspect their mapped readouts.
- **Panel designer / Board library / Master & RS485:** design, program and connect physical hardware. The master has a separate workflow.
- **Live data / I/O reference:** inspect received values or find supported inputs, outputs and expected states. Reference lookup sends no commands.
- **Diagnostics:** raw received frames and connection logs. Avoid sharing these without reviewing private game details.

Ctrl+1 opens Overview, Ctrl+2 Game connection, Ctrl+3 Tablet cockpit and Ctrl+4 Panel designer. Closing the window keeps the bridge in the tray. Use the tray to reopen or Quit. Rendering pauses while minimized; telemetry and connected devices keep running.
