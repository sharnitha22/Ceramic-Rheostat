# Ceramic Rheostat

An interactive HTML5 Canvas physics & thermal-regulation game where you operate a 2-node ceramic rheostat to control kiln coil resistance, conveyor belt speed, and chamber temperature while firing ceramic vessels.

## Key Features

- **2D Pottery Kiln Environment:** Procedural refractory firebrick walls, arched crown, glowing helical heating coils, exhaust flue, thermocouple probe, and industrial junction box.
- **Two-Node Kiln-Glaze Rheostat:** Drag the ceramic wiper (`N1 ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬Â N2`) or use `ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬Ëœ / ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬Å“` (`W / S`) to adjust coil resistance (`2 ÃƒÅ½Ã‚Â© ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“ 48 ÃƒÅ½Ã‚Â©`), circuit current (`A`), chamber temperature (`Ãƒâ€šÃ‚Â°C`), and conveyor speed (`px/s`).
- **Animated Conveyor & Ceramic Vessels:** Spawns vases, bowls, amphorae, and mugs with spacing, glaze progression, and interactive drag positioning.
- **Levels & Hazards:**
  - **Level 1 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Bisque Fire (`650ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“980Ãƒâ€šÃ‚Â°C`):** Introductory rheostat control with a single baffle obstacle and no thermal crack lines.
  - **Level 2 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Stoneware (`850ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“1080Ãƒâ€šÃ‚Â°C`):** Dual baffles, moving thermal crack lines, and `+ / -` polarity block alignment to form a stabilizing ceramic bridge.
  - **Level 3 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Porcelain (`980ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“1160Ãƒâ€šÃ‚Â°C`):** Tight high-fire tolerance near the `1215Ãƒâ€šÃ‚Â°C` overheat limit.
- **Audio & Visual Feedback:** Procedural Web Audio API sound effects with mute toggle (`M`), particle sparks, glaze bursts, and screen-shake feedback.

## Game Controls

- **Rheostat Power / Speed:** Drag the `N1 ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬Â N2` slider or press `ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬Ëœ / ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬Å“` (`W / S`)
- **Position Ceramic / Polarity Blocks:** Click and drag directly on the canvas
- **Pause / Resume:** `Space`, `P`, or `Esc`
- **Mute / Unmute Sound:** `M` or **Sound** button
- **Debug Overlay:** `D` or **Debug** button

## Repository Structure

```text
Ceramic Rheostat/
ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ index.html          # Main HTML5 entry point, header controls, and state overlays
ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ css/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬ÂÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ styles.css      # Responsive dark industrial UI, HUD, and mobile layout
ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ js/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ canvas.js       # ResponsiveCanvas controller (DPR + design-space scaling)
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ engine.js       # Fixed-timestep game loop, layer pipeline, input, and telemetry
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ state.js        # GameStateManager FSM (menu, playing, paused, victory, gameover)
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ kiln.js         # 2D pottery kiln background (bricks, coils, industrial details)
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ conveyor.js     # Kiln conveyor belt & speed smoothing driven by resistance
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ ceramics.js     # Ceramic object spawning, movement, spacing, and positioning
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ obstacles.js    # Kiln baffle obstacles, moving thermal crack lines, and AABB collisions
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ polarity.js     # Positive (+) and negative (-) polarity blocks & bridge formation
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ audio.js        # Procedural Web Audio API sound effects and mute toggle
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ effects.js      # Particle sparks, glaze bursts, and screen-shake feedback
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ rheostat.js     # Two-node kiln-glaze rheostat with adjustable coil resistance
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬ÂÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ main.js         # Scene initialization, level rules, HUD, and overlays
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬ÂÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ README.md
```

## Running Locally

Open `index.html` directly in any modern browser, or serve the folder with a static HTTP server.
