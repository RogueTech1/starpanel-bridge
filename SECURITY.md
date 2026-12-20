# Security and privacy

StarPanel Bridge runs locally. It has no project cloud account, telemetry upload or advertising. The desktop contacts GitHub for public release metadata on startup and every six hours, sending no gameplay data. User-selected help links open in the system browser. The game service is contacted on loopback port 2942. The optional panel server listens on TCP 2943 and requires a random per-install pairing key before accepting a client subscription.

Use the panel server on a trusted private LAN. The current TCP protocol is authenticated by a shared key but **not TLS encrypted**. Do not port-forward it or use it over an untrusted network. Wi-Fi credentials and pairing keys are stored on the board in ordinary NVS and in local app settings where applicable; firmware does not provide secure-element storage or flash encryption. Exported designs omit these secrets.

First-start Wi-Fi setup uses a device-named AP with password `StarPanel123`, an HTTP form and a ten-minute setup window. It is a provisioning convenience, not an internet administration interface. The form accepts credentials via POST and does not display saved secrets. Reopen setup from the USB-connected app when necessary. Prefer USB provisioning where you want to avoid the setup AP.

StarPanel uses supported native game API actions only, with no input emulation. Each explicit press can request one currently advertised action. Maintained-switch snapshots are diagnostic only and never trigger automatic reconciliation. Radar ping requires one explicit player press per request. See [API behavior](docs/API-ONLY.md). The legacy DCS-BIOS serial format lacks the JSON protocol's session/duplicate protections; connect only trusted hardware.

Do not post app-data folders, raw configure packets, pairing keys, router passwords or unredacted gameplay logs in issues. Report a sensitive issue privately to the maintainer through the GitHub profile contact options rather than publishing an exploit or secret in a public issue. This repository does not currently advertise a dedicated security inbox or a guaranteed response SLA.
## Desktop updates

The update client uses only stable public releases from RogueTech1/starpanel-bridge. Release notes are plain text. The renderer cannot supply a URL or destination. Download redirects are restricted to GitHub's HTTPS release asset host. The Windows download retains its Internet zone marker.

Automatic installation is disabled for all files. Enabling it requires a production Authenticode signing identity, signed installer and release metadata, a trusted publisher identity pinned in the shipping client, and a maintained updater that verifies the Windows trust chain and publisher before execution. Test signed upgrades, wrong publishers, expired or revoked credentials, tampering and settings recovery on disposable runners first. A matching SHA-256 alone is insufficient.

## Local displays and incident response

StarPanel is a free, independent community project. It has no advertising, paid controls or donor-only functionality. Its design is informed by [CIG's public StarDeck reference](https://github.com/cig-oss/sc-stardeck-plugin) and [developer terms, sections 4–5](https://github.com/cig-oss/sc-stardeck-plugin/blob/main/LICENSE). No StarDeck code, marks or assets are bundled. Check the current terms before distributing an integration.

The desktop connects to the local game API over loopback. Its saved game passphrase uses Electron safeStorage on Windows. Pair tablets with a StarPanel invite or pairing credential, never the game passphrase. Keep invites, QR codes, session cookies and logs private. Leave LAN access off unless using your own local devices. Tablet HTTP and the panel TCP protocol lack transport encryption. A network observer may read telemetry or capture credentials and issue commands in an authorized session. Use only an isolated trusted network. Never forward these ports.

If you suspect exposure, disable tablet and IP access, revoke pairing sessions, rotate exposed credentials, and preserve minimal redacted evidence privately. For a confirmed or reasonably suspected compromise putting players, RSI or the game at risk, contact [RSI Support](https://support.robertsspaceindustries.com/hc/en-us/requests/new) privately without delay and within 24 hours of awareness. Describe timing, impact and containment without secrets. Use a private maintainer contact if available via [the project lead](https://github.com/RogueTech1). If none is available, request a private channel without posting details. Do not send credentials or private recordings.
