# Security and privacy

StarPanel Bridge runs locally. It has no project cloud account, telemetry upload or advertising. The desktop contacts GitHub for public release metadata on startup and every six hours, sending no gameplay data. User-selected help links open in the system browser. The game service is contacted on loopback port 2942. The optional panel server listens on TCP 2943 and requires a random per-install pairing key before accepting a client subscription.

Use the panel server on a trusted private LAN. The current TCP protocol is authenticated by a shared key but **not TLS encrypted**. Do not port-forward it or use it over an untrusted network. Wi-Fi credentials and pairing keys are stored on the board in ordinary NVS and in local app settings where applicable; firmware does not provide secure-element storage or flash encryption. Exported designs omit these secrets.

First-start Wi-Fi setup uses a device-named AP with password `StarPanel123`, an HTTP form and a ten-minute setup window. It is a provisioning convenience, not an internet administration interface. The form accepts credentials via POST and does not display saved secrets. Reopen setup from the USB-connected app when necessary. Prefer USB provisioning where you want to avoid the setup AP.

StarPanel uses supported native game API actions only, with no input emulation. Each explicit press can request one currently advertised action. Maintained-switch snapshots are diagnostic only and never trigger automatic reconciliation. Radar Pulse Repeat is the only timed action. It starts off and requires explicit opt-in. CIG recommends direct player input instead of timers. See [API behavior](docs/API-ONLY.md). The legacy DCS-BIOS serial format lacks the JSON protocol's session/duplicate protections; connect only trusted hardware.

Do not post app-data folders, raw configure packets, pairing keys, router passwords or unredacted gameplay logs in issues. Report a sensitive issue privately to the maintainer through the GitHub profile contact options rather than publishing an exploit or secret in a public issue. This repository does not currently advertise a dedicated security inbox or a guaranteed response SLA.
## Desktop updates

The update client uses only stable public releases from RogueTech1/starpanel-bridge. Release notes are plain text. The renderer cannot supply a URL or destination. Download redirects are restricted to GitHub's HTTPS release asset host. The Windows download retains its Internet zone marker.

Automatic installation is disabled for all files. Enabling it requires a production Authenticode signing identity, signed installer and release metadata, a trusted publisher identity pinned in the shipping client, and a maintained updater that verifies the Windows trust chain and publisher before execution. Test signed upgrades, wrong publishers, expired or revoked credentials, tampering and settings recovery on disposable runners first. A matching SHA-256 alone is insufficient.
