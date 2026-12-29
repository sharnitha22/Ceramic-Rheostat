# Ceramic-Rheostat

Responsive HTML, CSS, and JavaScript starter workspace featuring a high-DPI HTML5 `<canvas>`.

## Project Structure

```text
Ceramic Rheostat/
├── index.html      # Main HTML5 entry point and canvas container
├── css/
│   └── styles.css  # Responsive layout, theme tokens, and mobile styling
├── js/
│   ├── canvas.js   # ResponsiveCanvas controller (DPR + design-space scaling)
│   ├── engine.js   # Fixed-timestep game loop, layer pipeline, input, and telemetry
│   ├── state.js    # GameStateManager FSM (menu, playing, paused, victory, gameover)
│   ├── kiln.js     # 2D pottery kiln background (bricks, coils, industrial details)
│   ├── conveyor.js # Kiln conveyor belt & ceramic vessels driven by resistance
│   ├── rheostat.js # Two-node kiln-glaze rheostat with adjustable coil resistance
│   └── main.js     # Scene initialization, thermal state ramp, HUD, and overlays
└── README.md
```

## Running Locally

Open `index.html` directly in a modern browser, or serve the folder with any static HTTP server.
