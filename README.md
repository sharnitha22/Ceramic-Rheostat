# Ceramic Rheostat

An interactive HTML5 Canvas physics & thermal-regulation game where you operate a 2-node ceramic rheostat to control kiln coil resistance, conveyor belt speed, and chamber temperature while firing ceramic vessels.

## Features

- **2D Pottery Kiln Environment:** Procedural refractory firebrick walls, arched crown, glowing helical heating coils, exhaust flue, thermocouple probe, and industrial junction box.
- **Two-Node Kiln-Glaze Rheostat:** Drag the ceramic wiper (`N1 ↔ N2`) or use `↑ / ↓` (`W / S`) to adjust coil resistance (`2 Ω – 48 Ω`), circuit current (`A`), chamber temperature (`°C`), and conveyor speed (`px/s`).
- **Animated Conveyor & Ceramic Vessels:** Spawns vases, bowls, amphorae, and mugs with spacing, glaze progression, and interactive drag positioning.
- **Levels & Hazards:**
  - **Level 1 — Bisque Fire (`650–980°C`):** Introductory rheostat control with a single baffle obstacle and no thermal crack lines.
  - **Level 2 — Stoneware (`850–1080°C`):** Dual baffles, moving thermal crack lines, and `+ / -` polarity block alignment to form a stabilizing ceramic bridge.
  - **Level 3 — Porcelain (`980–1160°C`):** Tight high-fire tolerance near the `1215°C` overheat limit.
- **Audio & Visual Feedback:** Procedural Web Audio API sound effects with mute toggle (`M`), particle sparks, glaze bursts, and screen-shake feedback.

## Controls

- **Rheostat Power / Speed:** Drag the `N1 ↔ N2` slider or press `↑ / ↓` (`W / S`)
- **Position Ceramic / Polarity Blocks:** Click and drag directly on the canvas
- **Pause / Resume:** `Space`, `P`, or `Esc`
- **Mute / Unmute Sound:** `M` or **Sound** button
- **Debug Overlay:** `D` or **Debug** button

## Project Structure

```text
Ceramic Rheostat/
├── index.html          # Main HTML5 entry point, header controls, and state overlays
├── css/
│   └── styles.css      # Responsive dark industrial UI, HUD, and mobile layout
├── js/
│   ├── canvas.js       # ResponsiveCanvas controller (DPR + design-space scaling)
│   ├── engine.js       # Fixed-timestep game loop, layer pipeline, input, and telemetry
│   ├── state.js        # GameStateManager FSM (menu, playing, paused, victory, gameover)
│   ├── kiln.js         # 2D pottery kiln background (bricks, coils, industrial details)
│   ├── conveyor.js     # Kiln conveyor belt & speed smoothing driven by resistance
│   ├── ceramics.js     # Ceramic object spawning, movement, spacing, and positioning
│   ├── obstacles.js    # Kiln baffle obstacles, moving thermal crack lines, and AABB collisions
│   ├── polarity.js     # Positive (+) and negative (-) polarity blocks & bridge formation
│   ├── audio.js        # Procedural Web Audio API sound effects and mute toggle
│   ├── effects.js      # Particle sparks, glaze bursts, and screen-shake feedback
│   ├── rheostat.js     # Two-node kiln-glaze rheostat with adjustable coil resistance
│   └── main.js         # Scene initialization, level rules, HUD, and overlays
└── README.md
```

## Running Locally

Open `index.html` directly in any modern browser, or serve the folder with a static HTTP server.
