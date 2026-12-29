# Ceramic Rheostat

An interactive HTML5 Canvas physics & thermal-regulation game where you operate a 2-node ceramic rheostat to control kiln coil resistance, conveyor belt speed, and chamber temperature while firing ceramic vessels.

## Key Features

- **2D Pottery Kiln Environment:** Procedural refractory firebrick walls, arched crown, glowing helical heating coils, exhaust flue, thermocouple probe, and industrial junction box.
- **Two-Node Kiln-Glaze Rheostat:** Drag the ceramic wiper (`N1 â†” N2`) or use `â†‘ / â†“` (`W / S`) to adjust coil resistance (`2 Î© â€“ 48 Î©`), circuit current (`A`), chamber temperature (`Â°C`), and conveyor speed (`px/s`).
- **Animated Conveyor & Ceramic Vessels:** Spawns vases, bowls, amphorae, and mugs with spacing, glaze progression, and interactive drag positioning.
- **Levels & Hazards:**
  - **Level 1 â€” Bisque Fire (`650â€“980Â°C`):** Introductory rheostat control with a single baffle obstacle and no thermal crack lines.
  - **Level 2 â€” Stoneware (`850â€“1080Â°C`):** Dual baffles, moving thermal crack lines, and `+ / -` polarity block alignment to form a stabilizing ceramic bridge.
  - **Level 3 â€” Porcelain (`980â€“1160Â°C`):** Tight high-fire tolerance near the `1215Â°C` overheat limit.
- **Audio & Visual Feedback:** Procedural Web Audio API sound effects with mute toggle (`M`), particle sparks, glaze bursts, and screen-shake feedback.

## Controls

- **Rheostat Power / Speed:** Drag the `N1 â†” N2` slider or press `â†‘ / â†“` (`W / S`)
- **Position Ceramic / Polarity Blocks:** Click and drag directly on the canvas
- **Pause / Resume:** `Space`, `P`, or `Esc`
- **Mute / Unmute Sound:** `M` or **Sound** button
- **Debug Overlay:** `D` or **Debug** button

## Project Structure

```text
Ceramic Rheostat/
â”œâ”€â”€ index.html          # Main HTML5 entry point, header controls, and state overlays
â”œâ”€â”€ css/
â”‚   â””â”€â”€ styles.css      # Responsive dark industrial UI, HUD, and mobile layout
â”œâ”€â”€ js/
â”‚   â”œâ”€â”€ canvas.js       # ResponsiveCanvas controller (DPR + design-space scaling)
â”‚   â”œâ”€â”€ engine.js       # Fixed-timestep game loop, layer pipeline, input, and telemetry
â”‚   â”œâ”€â”€ state.js        # GameStateManager FSM (menu, playing, paused, victory, gameover)
â”‚   â”œâ”€â”€ kiln.js         # 2D pottery kiln background (bricks, coils, industrial details)
â”‚   â”œâ”€â”€ conveyor.js     # Kiln conveyor belt & speed smoothing driven by resistance
â”‚   â”œâ”€â”€ ceramics.js     # Ceramic object spawning, movement, spacing, and positioning
â”‚   â”œâ”€â”€ obstacles.js    # Kiln baffle obstacles, moving thermal crack lines, and AABB collisions
â”‚   â”œâ”€â”€ polarity.js     # Positive (+) and negative (-) polarity blocks & bridge formation
â”‚   â”œâ”€â”€ audio.js        # Procedural Web Audio API sound effects and mute toggle
â”‚   â”œâ”€â”€ effects.js      # Particle sparks, glaze bursts, and screen-shake feedback
â”‚   â”œâ”€â”€ rheostat.js     # Two-node kiln-glaze rheostat with adjustable coil resistance
â”‚   â””â”€â”€ main.js         # Scene initialization, level rules, HUD, and overlays
â””â”€â”€ README.md
```

## Running Locally

Open `index.html` directly in any modern browser, or serve the folder with a static HTTP server.
