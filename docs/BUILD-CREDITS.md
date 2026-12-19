# Build credits and integration boundaries

Project lead: RogueTech1. AI-assisted development and build work: ChatGPT (GPT/Codex).

This credit is included in the app About page, README, build evidence, Actions summary and release process. It describes actual assistance and does not imply endorsement by OpenAI or upstream projects. Preserve the separate upstream license and inspiration notices in THIRD-PARTY-NOTICES.md and licenses/.

Cockpit controls and physical panels use supported native Star Citizen telemetry API actions. Ordinary layout/navigation changes, spectator screens, synthetic previews and replay send no game commands. There is no keyboard, mouse, controller or HID fallback. API support and received state depend on the running game build; fail closed when unavailable.

The canonical Windows CI compiles firmware, builds the installer, exercises the packaged and installed entry points and records checksums. Release promotion uses that exact artifact, remains draft for review and does not rebuild. See CI-CD.md for limitations and rollback. Commit bodies and CHANGELOG.md record the reason for changes and verification; source comments cover non-obvious integration constraints.
