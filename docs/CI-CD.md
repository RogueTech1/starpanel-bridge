# CI/CD, installer releases and rollback

Earlier unsigned 0.17 preview artifacts remain historical evidence. Develop keeps automatic switch reconciliation disabled and simulator/replay read-only, while retaining user-requested radar repeat as an explicit opt-in exception. Require a successful canonical run on the exact new SHA with isolated mock regressions before considering a candidate. Preserve old artifacts; do not silently replace or promote them.

Build evidence requires `actionPolicy: direct-input-opt-in-radar-v1`, zero simulator/idle requests, one explicit mock request, one opt-in radar request and stop-on-page-change proof. The updated manual promotion workflow rejects artifacts without that evidence, even if an older build passed former checks. It still promotes the same checked artifact without rebuilding; this change does not publish a release or alter the preserved release branch.

Project lead: RogueTech1. AI-assisted development and build work: ChatGPT (GPT/Codex). Build evidence and the Actions summary include this credit.

GitHub Actions is the canonical build path. **Checks and Windows installer** runs on main, develop and release/** pushes, pull requests and manual dispatch. It uses one Windows job to verify tests/docs/public data, scan full Git history for private data and secrets, audit dependencies, run the desktop simulator smoke, compile all eight ESP32 and nine AVR firmware profiles, package the NSIS setup EXE and smoke-test the packaged app.

A GitHub-hosted Windows runner verifies the pinned public 0.17.0 installer SHA-256 before installation and isolated launch. It seeds synthetic settings and a sample design in the normal profile, upgrades in place, checks product versions, installed offline guides and the updater UI, reinstalls and uninstalls. File hashes verify preservation independently of isolated simulator launches. Never run this on your workstation. No real game or board is used. Tests include a synthetic stream replay through the bridge and HTTP screen API covering partial frames, ship/foot/EVA, stale subsystems, unavailable values and reconnect.

## Build downloads and evidence

CI uses the [documented NSIS controlled temporary-copy pattern](https://nsis.sourceforge.io/Docs/AppendixD.html) with `_?=` to wait for the actual uninstall result rather than only its launcher. Payload removal and settings preservation remain mandatory; the test does not manually delete installed payloads to hide a failure.

The lifecycle gate exercises the installer's normal default per-user location, discovers it from the product's own registry key and validates that it stays under the disposable runner's user-program folder. Installed EXE and ASAR hashes must match the packaged candidate. Reinstall must retain the location; uninstall must remove both payload and registration. A custom `/D` location showed uninstall failures during stabilization and is not validated or advertised as supported by this one-click release candidate. The upgrade gate covers only the pinned baseline, not migration of real user profiles.

Open a successful [Actions run](https://github.com/RogueTech1/starpanel-bridge/actions/workflows/checks.yml). Its **StarPanel-Bridge-Windows** artifact contains:

- StarPanel-Bridge-Setup-VERSION.exe: the Windows installer; end users need no Node, Git, terminal or development tools.
- SHA256SUMS.txt: checksums for the installer, firmware archive and build evidence.
- build-evidence.json: exact commit, package version, run ID/attempt, runtime, test count, packaged smoke, installer lifecycle and firmware manifests.
- firmware-images.zip: the same compiled firmware packaged in that installer.

The **simulator-ui-validation** artifact holds synthetic screenshots, verification output and smoke/lifecycle evidence, including failure diagnostics. Actions artifact downloads are zipped by GitHub; public release downloads below expose the EXE directly.

## Promote the same verified build

The manual **Promote verified installer to draft release** workflow replaces the old independent rebuild workflow. Supply a successful canonical **main or release/MAJOR.MINOR** run ID and its package version. It checks the run's repository, workflow, eligible branch and success, downloads the existing artifact, verifies SHA256 and commit/version provenance, and attaches those exact files to a **draft** release. It does not rebuild. PR artifacts cannot be promoted. Write permission exists only in the promotion job.

Review the draft's EXE, checksum, provenance, validation and release notes before manually publishing. This task does not automatically push a version tag or publish a release. No code signing is configured: the installer is unsigned and Windows SmartScreen may require review. Release notes must tell users to download **StarPanel-Bridge-Setup-VERSION.exe** directly. Preserve license and credit resources.

## Reproduce locally

Use a fresh Windows checkout and Node 22, then follow [reproduction](REPRODUCING.md) for pinned PlatformIO dependencies, all firmware targets and AVR uploader preparation. Run npm ci, npm run runtime:prepare, npm run verify, scripts/smoke-desktop.ps1, npm run dist and the smoke script with the packaged executable. CI runs the same commands from a clean runner without local vendor checkouts or developer settings. Firmware artifacts are checksummed; byte-for-byte reproducibility across different compiler environments is not claimed.

## Rollback

Keep a copy of the previous released installer. Exit StarPanel from its tray, back up its user configuration directory locally, then install the previous version. The uninstaller preserves user data, but new settings may not be understood by older versions; restore your own compatible backup when needed. Never attach that backup to issues or commits because it may contain pairing credentials. Firmware rollback is separate: program the previous release's matching board image and restore your saved design. Do not interrupt a board upload. This procedure is documented; a real cross-version downgrade remains unverified.

## Dependency audit policy

Production dependencies must pass npm audit with no reported vulnerabilities. Build dependencies are gated at high severity. At 0.17.0, npm reports ten moderate transitive findings rooted in glob's brace-path ignore handling in Electron packaging dependencies. High/critical findings were patched through minimatch, semver and tar updates. This is a known build-tool limitation; the full tree is not clean. Use trusted checkout paths and inputs, and review upstream fixes before releases. Advisory data can change.

## Attribution

Preserve THIRD-PARTY-NOTICES.md, LICENSE and licenses/ in source and installer resources. Reused code needs its upstream license and author attribution; inspiration-only references must accurately say no code/assets are bundled. See [credits](../THIRD-PARTY-NOTICES.md).

See [branch strategy](BRANCHING.md) for integration, stabilization and merge-back. Develop builds produce test installers but cannot be promoted directly to a release.
