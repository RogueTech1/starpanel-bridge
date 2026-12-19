# StarPanel Bridge

**Preview scope:** earlier unsigned 0.17 artifacts (including the preserved c56492f installer/demo) lack the latest simulator and maintained-switch protections. Develop keeps switch reports read-only and restores user-requested, off-by-default radar repeat as the sole timer exception. CIG recommends direct-input actions instead of timers; see [scope and limitations](docs/API-ONLY.md). Require the new exact green candidate before packaged acceptance.

A Star Citizen companion for an interactive tablet cockpit, second-monitor instruments and customizable Arduino/ESP32 cockpit panels. Game controls use supported native telemetry API calls—never emulated keyboard, mouse or controller input.

Project lead: RogueTech1. AI-assisted development and build work: ChatGPT (GPT/Codex).

## Get started

**0.17 is a release candidate.** The older published installer may not support current LIVE authentication. Evaluate a successful 0.17 build using the candidate link below; publication is a separate review step.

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

[Validation scope](docs/VALIDATION.md) separates software, compiler, real-game and physical-board evidence. The [release checklist](docs/RELEASE-ACCEPTANCE.md) records current acceptance and gaps. Develop adds the [cockpit module canvas and move/resize editor](docs/DASHBOARD-LAYOUT.md), [named layouts](docs/TABLET-INTERFACE.md#named-instrument-layouts-development-branch), local tablet alerts and a [read-only logbook/replay](docs/LOGBOOK-REPLAY.md); the preserved 0.17 installer/demo predates those extensions. Individual custom widgets, automatic per-ship matching and live recording remain future work. Read [complete support details](docs/PROJECT-OVERVIEW.md) before choosing hardware.

![PC workbench in Simulator mode](docs/images/dashboard.png)

Actual checked app, synthetic telemetry. [Screenshot provenance](docs/images/provenance.json).

## Guides and contributors

[Documentation index](docs/README.md) · [PC workbench](docs/PC-INTERFACE.md) · [Programming guide](docs/PROGRAMMING.md) · [AI board-programming skill](docs/AI-ASSISTANT.md)

Contributors: use [develop / release branch flow](docs/BRANCHING.md), [development setup](docs/DEVELOPMENT.md), [architecture](docs/ARCHITECTURE.md) and [canonical CI/CD](docs/CI-CD.md). [Contributing](CONTRIBUTING.md) explains board validation and review expectations.

## Credits and privacy

Inspired by [DCSBIOSKit](https://dcsbioskit.com/), [DCS-BIOS](https://github.com/DCS-Skunkworks/dcs-bios), [Citizen Telemetry by sammgelfond](https://github.com/sammgelfond/citizen-telemetry), [Tablet Deck by nodiecode](https://nodiecode.github.io/tablet-deck/) and [BORT](https://github.com/charliefoxtwo/Bort). Community API research also credits Sokren. Interfaces are independently implemented; upstream code/assets are not copied without applicable permission. Preserve [third-party credits and licenses](THIRD-PARTY-NOTICES.md).

[Privacy and repository audit](docs/PRIVACY-AUDIT.md) · [Synthetic data and safe reuse](docs/DATA-REUSE.md) · [License](LICENSE). Do not post app settings, pairing keys, passphrases or unredacted game captures. Independent fan project; not affiliated with Cloud Imperium Games or upstream projects.
