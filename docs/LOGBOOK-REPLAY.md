# Local logbook and replay (development branch)

This is a read-only review tool, independent of the live cockpit. It never polls the live game snapshot, creates a game stream or sends actions. The verified 0.17 installer and narrated demo predate this feature.

## Open and play

- PC: **Telemetry screens → View → Local logbook / replay → Open selected view**. No game or LAN sharing is required.
- Paired tablet: choose **Logbook / replay** beside Cockpit and Instruments. **Return to paired cockpit** leaves replay and returns to the normal authenticated cockpit; it sends no action.

Choose **Load synthetic gear-cycle example** to try the existing public fixture, clearly labeled **SYNTHETIC**. Or choose a sanitized JSON array / NDJSON recording with integer `offset_ms` values. Files are read locally in the browser, not uploaded. Maximum size is 2 MB, 10,000 records and 24 hours of ordered offsets. Invalid files show an error and leave any previous replay paused.

Use **Play / Pause**, **Restart**, the labeled **Seek** slider or timeline event buttons. Play runs at recorded speed and pauses when the page is hidden. The timeline shows nearby frame/freshness events. Missing readings stay missing; gaps longer than two seconds clear readings, matching the existing offline replay behavior. A disconnect marker clears the replay state. Seeking never changes live game or physical-panel state.

## Save, export and privacy

**Save current replay locally** keeps up to three sanitized recordings in this browser's local storage, with a combined 2 MB limit. Open or delete entries under **Saved on this browser**. Quota/storage errors are shown rather than claiming success. Saved/imported recordings are labeled as replay, never live state. This first logbook uses numbered entries; named recordings, live recording and a flight journal are future work.

Storage belongs to the exact browser/address/port. It survives refresh at that origin, but is not synchronized across devices. The PC read-only server uses an ephemeral port, so an app restart can change its origin. Use **Export sanitized recording** to retain a file and reopen it later. The tablet's normal sharing address is stable while its PC address/port stay unchanged. Clearing browser data deletes its local logbook. Keep exports private unless reviewed for sharing.

The existing [recording allowlist](../src/recordings.mjs) is applied before rendering, saving or exporting. Actor/account names, entity IDs, network settings, locations/contracts, wall-clock timestamps, credentials and arbitrary strings are discarded. Only defined numeric/boolean instruments and known gear/VTOL enum values survive. Filenames and raw imported text are not stored. Export uses the generic filename `starpanel-sanitized-replay.ndjson`. Local game readings can still be personal activity data; nothing is automatically committed or published.

For command-line sanitization and existing data provenance, see [Data reuse](DATA-REUSE.md). This is an independently implemented StarPanel interface; no upstream replay code or assets were copied.

## Verification boundary

Pure tests compare the browser timeline against the established offline replay model and cover gaps, seeking, explicit zero/false, invalid offsets, size limits and private-field removal. The real desktop entry-point smoke opens the served page and verifies the bundled synthetic example, seek, play/pause, restart, saved reload/delete, import errors and a narrow viewport. The replay page has no game controls, and the complete simulator journey records zero native action calls. These checks do not establish live-game, physical-hardware or iPad/Safari acceptance.

Project lead: RogueTech1. AI-assisted development and build work: ChatGPT (GPT/Codex).
