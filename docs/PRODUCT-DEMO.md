# Product walkthrough and media notes

Project lead: RogueTech1. AI-assisted development and build work: ChatGPT (GPT/Codex).

The nightly walkthrough uses actual StarPanel app captures and the production served-tablet frontend with synthetic fixtures. It is not live-game or physical-hardware footage. No gameplay inputs, pairing codes, LAN addresses, player data or workstation paths are shown. Capture evidence records the exact source and zero native game calls.

The delivered media package is separate from Git:

- StarPanel-Bridge-0.17-Walkthrough.mp4 — 1080p narrated walkthrough, approximately 5½ minutes, with visible simulation labels and captions.
- StarPanel-Bridge-0.17-Captions.srt and StarPanel-Bridge-0.17-Transcript.md.
- Three 20-second clips for the cockpit, Ship/Foot instruments and guided panel builder, plus selected stills.
- media-evidence.json and checksums identify source, CI and technical validation.

The narrator is the existing Microsoft Zira Desktop Windows synthetic voice. Pronunciation hints cover StarPanel, RogueTech1, ESP32, API and DCS-BIOS. Audio encoding, levels and automatic transcription can be checked locally; this does not establish natural human delivery. The available voice remains synthetic and needs a human listening review before treating it as a polished public narration.

The story covers the PC connection journey; paired native API controls; saved Ship/Foot instrument groups; guided wiring and synthetic preview; advanced I/O mapping; Arduino/ESP32 and DCSBIOSKit roles; installer evidence and honest limitations. Full grid editing, configurable alerts and a logbook UI are described as future work, not demonstrated as finished.

Raw frames, narration WAVs, temporary browser profiles and large video renders remain in ignored local production directories. Only curated synthetic app images with [provenance](images/provenance.json) are committed. Do not copy private app data or unredacted captures into documentation. No YouTube upload is performed by this workstream. Release publication remains separately gated.
