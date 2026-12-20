# Guided physical panel setup

Open **Panel designer**. Choose your exact board in **Guided start**, then choose a template. This board choice is separate from your current advanced design until you save the starter:

- Four-instrument OLED: speed, altitude, landing gear and oxygen, supported on Arduino and ESP32 profiles.
- Gear deploy button + readout: one momentary GPIO-to-GND input mapped to the native deploy action, plus gear feedback on the OLED.
- ESP32 seven-pixel gear lamp: GPIO 3 where supported, seven WS2812 pixels, pulsing red when deployed, slow yellow strobe while retracting and solid green when retracted. Other/missing states remain unmatched; use advanced logic for additional states.

**Preview starter** shows wiring, synthetic readouts and whether a mapped action is advertised by the current source. It leaves your current editor design unchanged. **Save starter as new design** creates a new saved design with a fresh ID and loads it into the full editor. Save any unsaved advanced work first if you want to keep it. Nothing is uploaded or sent to the game by preview/save.

**Check current wiring** validates the advanced editor's current design, including duplicate GPIOs, reserved/unsupported pins and OLED bus conflicts. Errors block a valid preview. The normal save/program validator remains authoritative. Vendor slaves also require a unique saved bus address; the save workflow checks it. The DCSBIOSKit master uses **Master & RS485**, not a panel template.

Synthetic preview is an offline software check. It preserves zero values, labels missing feedback unavailable and never executes an input action. Reference-only mappings can be saved for later; actual use still requires fresh feedback, an advertised native API action and enabled controls. No keyboard, mouse or HID emulation is supported. Physical wiring and real-game operation still require bench/in-game validation.

Follow the displayed power and logic-voltage notes and the [hardware guide](HARDWARE.md). OLED starters use SSD1306 128×64 at 0x3C with the selected board's SDA/SCL. Buttons use internal pull-ups to GND. WS2812 chains use an external supply, common ground and appropriate signal-level translation; do not power them from a GPIO. Review [advanced programming](PROGRAMMING.md) and [designer](DESIGNER.md) when extending a starter.

### Try a button without a board

In Panel designer choose your board, then **Gear deploy button + readout** and **Preview starter**. The pin legend lists the button and display connection. **Test press** shows the mapped API name locally. It never sends a game command, writes a design or touches USB. A simulated or reference mapping does not establish live support. Review conflicts, then save as a new design. Use the component editor to change pins, momentary actions and output paths. Check current wiring again before choosing a port and programming explicitly. Maintained switch reports are diagnostic only.
