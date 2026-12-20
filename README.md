# StarPanel Bridge

StarPanel Bridge is an unofficial, independent Star Citizen companion project. It is not affiliated with, sponsored by, or endorsed by Cloud Imperium Games or Roberts Space Industries. Third-party names and marks belong to their respective owners.

[Official RSI fan guidance](https://support.robertsspaceindustries.com/hc/en-us/articles/360006895793-Star-Citizen-Fankit-and-Fandom-FAQ) · [CIG developer guidance](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/#acceptable-use) · [Manual controls](docs/API-ONLY.md)

A Star Citizen companion for an interactive tablet cockpit, second-monitor instruments and customizable Arduino/ESP32 cockpit panels. Game controls use supported native telemetry API calls—never emulated keyboard, mouse or controller input.

Project lead: RogueTech1. AI-assisted development and build work: ChatGPT (GPT/Codex).

## Before installing

Use this free community app on your gaming PC and your own paired peripherals. The game connection stays on loopback. Optional tablet and IP panel access sends readings over unencrypted LAN connections. Only enable it on a trusted private network. Keep the game passphrase on the PC. Desktop update checks contact GitHub without gameplay data. Read [security and incident guidance](SECURITY.md). Controls require supported actions and direct player input. Use Simulator to explore without sending commands.

## Get started

**[Download StarPanel Bridge for Windows](https://github.com/RogueTech1/starpanel-bridge/releases/latest)** · Choose the Setup EXE. The installer is unsigned. For LIVE passphrase support use 0.17.0 or newer. Start in **Simulator** to explore without a game or board.

| I want to… | Start here |
| --- | --- |
| Install on Windows | [Published installers](https://github.com/RogueTech1/starpanel-bridge/releases) · [Verified candidate builds](https://github.com/RogueTech1/starpanel-bridge/actions/workflows/checks.yml) |
| Connect Star Citizen | [Quick start](docs/QUICKSTART.md) · [Game version and passphrase setup](docs/TELEMETRY-SETUP.md) |
| Use a tablet or phone | [Pair by QR and use Cockpit / Instruments](docs/TABLET-INTERFACE.md) |
| Build a physical panel | [Guided starters and wiring](docs/GUIDED-PANELS.md) · [Choose a board](docs/BOARD-LIBRARY.md) |
| Use DCSBIOSKit hardware | [Dedicated master and slave setup](docs/DCSBIOSKIT.md) |
| Find a control or reading | [I/O reference and expected states](docs/IO-REFERENCE.md) |
| Fix a connection or device | [Troubleshooting](docs/TROUBLESHOOTING.md) |

Download **StarPanel-Bridge-Setup-VERSION.exe** for Windows x64. The installer includes firmware and upload tools; users do not need Node, Git, Python or an Arduino IDE. It is currently unsigned, so Windows SmartScreen may ask for review. Candidate Actions downloads are zipped by GitHub; the release process attaches the EXE directly.

1. Install and open StarPanel Bridge. Use **Game connection** for the version/passphrase or choose **Simulator** to explore without a game.
2. Open **Tablet cockpit** and show a QR, or **Telemetry screens** for a read-only second monitor.
3. Open **Panel designer → Guided start** to choose a board/starter, preview wiring and synthetic readings, then save a new design. Advanced editing remains available.
4. Close the window to keep the bridge in the tray; use the tray menu to Quit.

## What works, and what is verified

The app provides manufacturer-inspired cockpit banks, received game information, saved Ship/Foot instrument groups, automatic station switching, board templates, LED logic, maintained-switch mappings and separate master/slave workflows. Controls are available only through advertised native game actions with connection/freshness guards. Spectator sessions, simulator dashboards and replay do not dispatch game commands.

[Validation scope](docs/VALIDATION.md) separates software, compiler, real-game and physical-board evidence. The [release checklist](docs/RELEASE-ACCEPTANCE.md) records current acceptance and gaps. [Version 0.17.3](https://github.com/RogueTech1/starpanel-bridge/releases/tag/v0.17.3) includes the [cockpit module canvas and move/resize editor](docs/DASHBOARD-LAYOUT.md), [named layouts](docs/TABLET-INTERFACE.md#named-instrument-layouts), local tablet alerts and a [read-only logbook/replay](docs/LOGBOOK-REPLAY.md); the preserved 0.17 installer/demo predates those extensions. You can pin individual built-in widgets and choose eight editable MFD presets. Automatic per-ship matching and live recording remain future work. Read [complete support details](docs/PROJECT-OVERVIEW.md) before choosing hardware.

![PC workbench in Simulator mode](docs/images/dashboard.png)

Actual checked app, synthetic telemetry. [Screenshot provenance](docs/images/provenance.json).

## Guides and contributors

[Documentation index](docs/README.md) · [PC workbench](docs/PC-INTERFACE.md) · [Programming guide](docs/PROGRAMMING.md) · [AI board-programming skill](docs/AI-ASSISTANT.md)

Contributors: use [develop → main flow](docs/BRANCHING.md), [development setup](docs/DEVELOPMENT.md), [architecture](docs/ARCHITECTURE.md) and [canonical CI/CD](docs/CI-CD.md). [Contributing](CONTRIBUTING.md) explains board validation and review expectations.

## Credits and privacy

Inspired by [DCSBIOSKit](https://dcsbioskit.com/), [DCS-BIOS](https://github.com/DCS-Skunkworks/dcs-bios), [Citizen Telemetry by sammgelfond](https://github.com/sammgelfond/citizen-telemetry), [Tablet Deck by nodiecode](https://nodiecode.github.io/tablet-deck/) and [BORT](https://github.com/charliefoxtwo/Bort). Community API research also credits Sokren. Interfaces are independently implemented; upstream code/assets are not copied without applicable permission. Preserve [third-party credits and licenses](THIRD-PARTY-NOTICES.md).

[Privacy and repository audit](docs/PRIVACY-AUDIT.md) · [Synthetic data and safe reuse](docs/DATA-REUSE.md) · [License](LICENSE). Do not post app settings, pairing keys, passphrases or unredacted game captures.
