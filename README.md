# Ceramic Rheostat

An interactive HTML5 Canvas physics & thermal-regulation game where you operate a 2-node ceramic rheostat to control kiln coil resistance, conveyor belt speed, and chamber temperature while firing ceramic vessels.

## Key Features

- **2D Pottery Kiln Environment:** Procedural refractory firebrick walls, arched crown, glowing helical heating coils, exhaust flue, thermocouple probe, and industrial junction box.
- **Two-Node Kiln-Glaze Rheostat:** Drag the ceramic wiper (`N1 Ã¢â€ â€ N2`) or use `Ã¢â€ â€˜ / Ã¢â€ â€œ` (`W / S`) to adjust coil resistance (`2 ÃŽÂ© Ã¢â‚¬â€œ 48 ÃŽÂ©`), circuit current (`A`), chamber temperature (`Ã‚Â°C`), and conveyor speed (`px/s`).
- **Animated Conveyor & Ceramic Vessels:** Spawns vases, bowls, amphorae, and mugs with spacing, glaze progression, and interactive drag positioning.
- **Levels & Hazards:**
  - **Level 1 Ã¢â‚¬â€ Bisque Fire (`650Ã¢â‚¬â€œ980Ã‚Â°C`):** Introductory rheostat control with a single baffle obstacle and no thermal crack lines.
  - **Level 2 Ã¢â‚¬â€ Stoneware (`850Ã¢â‚¬â€œ1080Ã‚Â°C`):** Dual baffles, moving thermal crack lines, and `+ / -` polarity block alignment to form a stabilizing ceramic bridge.
  - **Level 3 Ã¢â‚¬â€ Porcelain (`980Ã¢â‚¬â€œ1160Ã‚Â°C`):** Tight high-fire tolerance near the `1215Ã‚Â°C` overheat limit.
- **Audio & Visual Feedback:** Procedural Web Audio API sound effects with mute toggle (`M`), particle sparks, glaze bursts, and screen-shake feedback.

## Game Controls

- **Rheostat Power / Speed:** Drag the `N1 Ã¢â€ â€ N2` slider or press `Ã¢â€ â€˜ / Ã¢â€ â€œ` (`W / S`)
- **Position Ceramic / Polarity Blocks:** Click and drag directly on the canvas
- **Pause / Resume:** `Space`, `P`, or `Esc`
- **Mute / Unmute Sound:** `M` or **Sound** button
- **Debug Overlay:** `D` or **Debug** button

## Project Structure

```text
Ceramic Rheostat/
Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ index.html          # Main HTML5 entry point, header controls, and state overlays
Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ css/
Ã¢â€â€š   Ã¢â€â€Ã¢â€â‚¬Ã¢â€â‚¬ styles.css      # Responsive dark industrial UI, HUD, and mobile layout
Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ js/
Ã¢â€â€š   Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ canvas.js       # ResponsiveCanvas controller (DPR + design-space scaling)
Ã¢â€â€š   Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ engine.js       # Fixed-timestep game loop, layer pipeline, input, and telemetry
Ã¢â€â€š   Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ state.js        # GameStateManager FSM (menu, playing, paused, victory, gameover)
Ã¢â€â€š   Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ kiln.js         # 2D pottery kiln background (bricks, coils, industrial details)
Ã¢â€â€š   Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ conveyor.js     # Kiln conveyor belt & speed smoothing driven by resistance
Ã¢â€â€š   Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ ceramics.js     # Ceramic object spawning, movement, spacing, and positioning
Ã¢â€â€š   Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ obstacles.js    # Kiln baffle obstacles, moving thermal crack lines, and AABB collisions
Ã¢â€â€š   Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ polarity.js     # Positive (+) and negative (-) polarity blocks & bridge formation
Ã¢â€â€š   Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ audio.js        # Procedural Web Audio API sound effects and mute toggle
Ã¢â€â€š   Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ effects.js      # Particle sparks, glaze bursts, and screen-shake feedback
Ã¢â€â€š   Ã¢â€Å“Ã¢â€â‚¬Ã¢â€â‚¬ rheostat.js     # Two-node kiln-glaze rheostat with adjustable coil resistance
Ã¢â€â€š   Ã¢â€â€Ã¢â€â‚¬Ã¢â€â‚¬ main.js         # Scene initialization, level rules, HUD, and overlays
Ã¢â€â€Ã¢â€â‚¬Ã¢â€â‚¬ README.md
```

## Running Locally

Open `index.html` directly in any modern browser, or serve the folder with a static HTTP server.
