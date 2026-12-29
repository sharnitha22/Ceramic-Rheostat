(function () {
  const canvasEl = document.getElementById("rheostat-canvas");
  const metricsEl = document.getElementById("canvas-metrics");
  const pauseBtn = document.getElementById("btn-toggle-loop");
  const muteBtn = document.getElementById("btn-toggle-mute");
  const debugBtn = document.getElementById("btn-toggle-debug");

  const overlayEl = document.getElementById("state-overlay");
  const overlayBadgeEl = document.getElementById("overlay-badge");
  const overlayTitleEl = document.getElementById("overlay-title");
  const overlayDescEl = document.getElementById("overlay-desc");
  const overlayStatsEl = document.getElementById("overlay-stats");
  const menuInstructionsEl = document.getElementById("menu-instructions");
  const levelSelectorEl = document.getElementById("level-selector");
  const levelGridEl = document.getElementById("level-grid");
  const primaryBtn = document.getElementById("btn-overlay-primary");
  const restartBtn = document.getElementById("btn-overlay-restart");
  const secondaryBtn = document.getElementById("btn-overlay-secondary");

  if (!canvasEl) return;

  const STATES = window.GAME_STATES;
  const AMBIENT_TEMP_C = 24; // Room temperature baseline
  const MAX_TEMP_C = 1250;

  const LEVELS = {
    bisque: {
      id: "bisque",
      label: "Bisque Fire",
      targetMinC: 650,
      targetMaxC: 980,
      overheatTempC: 1240,
      progressRate: 8.0,
      overheatLimitSec: 4.0,
      enableThermalCracks: false,
      baffleCount: 1,
      targetFiredCount: 3,
      maxCrackedAllowed: 3,
      introHint: "LEVEL 1: Fire 3 vessels & avoid the baffle (Drag N1â†”N2 or â†‘/â†“)",
    },
    stoneware: {
      id: "stoneware",
      label: "Stoneware",
      targetMinC: 850,
      targetMaxC: 1080,
      overheatTempC: 1200,
      progressRate: 5.8,
      overheatLimitSec: 2.5,
      enableThermalCracks: true,
      baffleCount: 2,
      targetFiredCount: 5,
      maxCrackedAllowed: 2,
      introHint: "LEVEL 2: Align + / - Polarity Bridge to calm Thermal Cracks & boost firing!",
    },
    porcelain: {
      id: "porcelain",
      label: "Porcelain",
      targetMinC: 980,
      targetMaxC: 1160,
      overheatTempC: 1215,
      progressRate: 4.5,
      overheatLimitSec: 2.0,
      enableThermalCracks: true,
      baffleCount: 2,
      targetFiredCount: 5,
      maxCrackedAllowed: 2,
      introHint: "LEVEL 2: Align + / - Polarity Bridge to calm Thermal Cracks & boost firing!",
    },
  };

  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const gameState = {
    levelId: "bisque",
    heatLevel: 0.35,
    targetHeat: 0.35,
    coilResistance: 27.3,
    conveyorSpeed: 70,
    temperatureC: Math.round(AMBIENT_TEMP_C + (MAX_TEMP_C - AMBIENT_TEMP_C) * 0.35),
    firingProgress: 0,
    overheatTimer: 0,
    showDebug: false,
  };

  function getActiveLevel() {
    return LEVELS[gameState.levelId] || LEVELS.bisque;
  }

  const stateManager = new window.GameStateManager(STATES.MENU);
  const kiln = new window.KilnBackground();
  const conveyor = new window.KilnConveyor();
  const ceramics = new window.CeramicManager();
  const obstacles = new window.KilnObstacles();
  const polarity = new window.PolarityBlocks();
  const sfx = new window.SoundFX();
  const fx = new window.VisualEffects();
  const rheostat = new window.CeramicRheostat({ initialWiper: 0.45 });
  let engine = null;
  let prevBridgeStable = false;

  function resetSession() {
    rheostat.setWiper(0.45);
    conveyor.reset();
    ceramics.reset();
    obstacles.reset();
    polarity.reset();
    fx.reset();
    prevBridgeStable = false;
    const initialHeat = rheostat.getHeatOutput();
    gameState.heatLevel = initialHeat * 0.55;
    gameState.targetHeat = initialHeat;
    gameState.coilResistance = rheostat.getCoilResistance();
    gameState.conveyorSpeed = rheostat.getConveyorSpeedPxPerSec();
    gameState.temperatureC = Math.round(AMBIENT_TEMP_C + (MAX_TEMP_C - AMBIENT_TEMP_C) * gameState.heatLevel);
    gameState.firingProgress = 0;
    gameState.overheatTimer = 0;
  }

  function updateMetricsBadge(metrics, fps) {
    if (!metricsEl) return;
    const sizeText = `${metrics.width} Ã— ${metrics.height} @ ${metrics.dpr}x`;
    const stateLabel = stateManager.currentState.toUpperCase();
    const fpsText = prefersReducedMotion
      ? "REDUCED"
      : engine && engine.isPaused()
        ? stateLabel
        : fps > 0
          ? `${fps} FPS`
          : stateLabel;
    metricsEl.textContent = `${sizeText} â€¢ ${fpsText}`;
  }

  function syncOverlay(state, payload = {}) {
    if (!overlayEl) return;
    overlayEl.setAttribute("data-state", state);

    if (state === STATES.PLAYING) {
      overlayEl.classList.add("is-hidden");
      return;
    }

    overlayEl.classList.remove("is-hidden");

    const isMenu = state === STATES.MENU;
    if (menuInstructionsEl) menuInstructionsEl.hidden = !isMenu;
    if (levelSelectorEl) levelSelectorEl.hidden = !isMenu;

    if (isMenu) {
      overlayBadgeEl.textContent = "KILN READY";
      overlayTitleEl.textContent = "Ceramic Rheostat";
      overlayDescEl.textContent =
        "Regulate the kiln heating coils to fire your ceramic piece without overheating.";
      overlayStatsEl.hidden = true;
      primaryBtn.textContent = "Start Firing";
      if (restartBtn) restartBtn.hidden = true;
      secondaryBtn.hidden = true;
    } else if (state === STATES.PAUSED) {
      const level = getActiveLevel();
      overlayBadgeEl.textContent = "PAUSED";
      overlayTitleEl.textContent = "Firing Paused";
      overlayDescEl.textContent = `Level: ${level.label} (${level.targetMinC}â€“${level.targetMaxC}Â°C)`;
      overlayStatsEl.hidden = false;
      overlayStatsEl.textContent = `Temp: ${gameState.temperatureC}Â°C  â€¢  Progress: ${Math.round(gameState.firingProgress)}%`;
      primaryBtn.textContent = "Resume";
      if (restartBtn) restartBtn.hidden = false;
      secondaryBtn.textContent = "Main Menu";
      secondaryBtn.hidden = false;
    } else if (state === STATES.VICTORY) {
      const level = getActiveLevel();
      overlayBadgeEl.textContent = "VICTORY";
      overlayTitleEl.textContent = "Firing Complete!";
      overlayDescEl.textContent =
        payload.reason || `${level.label} reached vitrification cleanly.`;
      overlayStatsEl.hidden = false;
      overlayStatsEl.textContent = `Level: ${level.label}  â€¢  Peak Temp: ${gameState.temperatureC}Â°C`;
      primaryBtn.textContent = "Restart";
      if (restartBtn) restartBtn.hidden = true;
      secondaryBtn.textContent = "Main Menu";
      secondaryBtn.hidden = false;
    } else if (state === STATES.GAME_OVER) {
      const level = getActiveLevel();
      overlayBadgeEl.textContent = "GAME OVER";
      overlayTitleEl.textContent = "Thermal Failure";
      overlayDescEl.textContent =
        payload.reason || "Kiln temperature exceeded safe ceramic limits.";
      overlayStatsEl.hidden = false;
      overlayStatsEl.textContent = `Level: ${level.label}  â€¢  Temp: ${gameState.temperatureC}Â°C`;
      primaryBtn.textContent = "Restart";
      if (restartBtn) restartBtn.hidden = true;
      secondaryBtn.textContent = "Main Menu";
      secondaryBtn.hidden = false;
    }
  }

  function syncButtons() {
    if (pauseBtn) {
      const canPause = stateManager.is(STATES.PLAYING) || stateManager.is(STATES.PAUSED);
      const isPaused = stateManager.is(STATES.PAUSED);
      pauseBtn.disabled = !canPause;
      pauseBtn.textContent = isPaused ? "Resume" : "Pause";
      pauseBtn.setAttribute("aria-pressed", String(isPaused));
    }
    if (debugBtn) {
      debugBtn.setAttribute("aria-pressed", String(gameState.showDebug));
      debugBtn.classList.toggle("is-active", gameState.showDebug);
    }
    if (muteBtn) {
      const muted = sfx.isMuted();
      muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
      muteBtn.setAttribute("aria-pressed", String(muted));
      muteBtn.classList.toggle("is-active", muted);
    }
  }

  const responsiveCanvas = new window.ResponsiveCanvas(canvasEl, {
    maxDpr: 2,
    designWidth: 1280,
    designHeight: 720,
    scaleMode: "contain",
    onResize: (metrics) => {
      updateMetricsBadge(metrics, engine ? engine.getStats().fps : 0);
    },
  });

  engine = new window.GameEngine(responsiveCanvas, {
    fixedStep: 1 / 60,
    maxDelta: 0.05,
    maxSubSteps: 5,
    reducedMotion: prefersReducedMotion,
    onFixedUpdate: (dt) => {
      if (!stateManager.is(STATES.PLAYING)) return;

      const level = getActiveLevel();

      // Keyboard target heat adjustment (ArrowUp/W, ArrowDown/S) synced with rheostat wiper
      const rampRate = 0.55;
      if (engine.input.keys.has("ArrowUp") || engine.input.keys.has("KeyW")) {
        rheostat.setWiper(rheostat.getWiper() + rampRate * dt);
      }
      if (engine.input.keys.has("ArrowDown") || engine.input.keys.has("KeyS")) {
        rheostat.setWiper(rheostat.getWiper() - rampRate * dt);
      }
      gameState.targetHeat = rheostat.getHeatOutput();
      gameState.coilResistance = rheostat.getCoilResistance();
      gameState.conveyorSpeed = rheostat.getConveyorSpeedPxPerSec();
      conveyor.update(dt, gameState.conveyorSpeed);
      ceramics.update(dt, conveyor.speedPxPerSec, gameState.chamberBounds, gameState.temperatureC, level);
      const crackSpeedMult = polarity.isBridgeStable() ? 0.65 : 1;
      obstacles.update(dt, gameState.chamberBounds, level.baffleCount, level.enableThermalCracks, crackSpeedMult);
      const prevFired = ceramics.firedCount;
      const hits = obstacles.checkCollisions(ceramics.items);
      for (const hit of hits) {
        fx.emitSparks(hit.x, hit.y - hit.height * 0.5, "#f87171", 14);
        fx.triggerShake(5, 0.2);
        sfx.playCrack();
      }
      if (ceramics.firedCount > prevFired && gameState.chamberBounds) {
        fx.emitGlazeBurst(gameState.chamberBounds.right - 24, gameState.chamberBounds.bottom - 42);
        sfx.playFired();
      }
      fx.update(dt);

      // Smooth kiln thermal inertia in fixed-step time
      const diff = gameState.targetHeat - gameState.heatLevel;
      const thermalRate = diff > 0 ? 1.8 : 0.95;
      gameState.heatLevel += diff * Math.min(1, thermalRate * dt);
      if (Math.abs(diff) < 0.0005) {
        gameState.heatLevel = gameState.targetHeat;
      }

      gameState.temperatureC = Math.round(
        AMBIENT_TEMP_C + (MAX_TEMP_C - AMBIENT_TEMP_C) * gameState.heatLevel
      );

      // Firing progress & overheat check using active level rules
      polarity.update(dt);
      const bridgeStable = polarity.isBridgeStable();
      if (bridgeStable && !prevBridgeStable) {
        sfx.playBridgeLock();
      }
      prevBridgeStable = bridgeStable;
      const bridgeBonus = bridgeStable ? 1.35 : 1;
      if (gameState.temperatureC >= level.targetMinC && gameState.temperatureC <= level.targetMaxC) {
        gameState.firingProgress = Math.min(100, gameState.firingProgress + dt * level.progressRate * bridgeBonus);
        gameState.overheatTimer = Math.max(0, gameState.overheatTimer - dt * 1.5);
      } else if (level.enableThermalCracks && gameState.temperatureC >= level.overheatTempC) {
        gameState.overheatTimer += dt;
        if (gameState.overheatTimer >= level.overheatLimitSec) {
          stateManager.transition(STATES.GAME_OVER, {
            reason: `Sustained overheat (${gameState.temperatureC}Â°C) cracked the ${level.label} piece.`,
          });
          return;
        }
      } else {
        gameState.overheatTimer = Math.max(0, gameState.overheatTimer - dt);
      }

      const totalCracked = Math.max(ceramics.crackedCount, obstacles.collisionCount);
      if (totalCracked >= level.maxCrackedAllowed) {
        stateManager.transition(STATES.GAME_OVER, {
          reason: `Too many vessels shattered (${totalCracked}/${level.maxCrackedAllowed}).`,
        });
        return;
      }

      if (ceramics.firedCount >= level.targetFiredCount || gameState.firingProgress >= 100) {
        stateManager.transition(STATES.VICTORY, {
          reason: `Completed ${level.label}: ${ceramics.firedCount} vessels fired cleanly!`,
        });
      }
    },
    onStats: (stats) => {
      updateMetricsBadge(stats.metrics, stats.fps);
      syncButtons();
    },
  });

  // State machine hooks
  stateManager.onEnter(STATES.MENU, () => {
    resetSession();
    engine.pause();
  });

  stateManager.onEnter(STATES.PLAYING, (prev) => {
    if (prev !== STATES.PAUSED) {
      resetSession();
    }
    engine.resume();
  });

  stateManager.onEnter(STATES.PAUSED, () => {
    engine.pause();
  });

  stateManager.onEnter(STATES.VICTORY, () => {
    sfx.playVictory();
    engine.pause();
  });

  stateManager.onEnter(STATES.GAME_OVER, () => {
    sfx.playGameOver();
    fx.triggerShake(7, 0.28);
    engine.pause();
  });

  stateManager.onChange((nextState, _prev, payload) => {
    syncOverlay(nextState, payload);
    syncButtons();
    updateMetricsBadge(responsiveCanvas.getMetrics(), engine.getStats().fps);
    engine.renderNow();
  });

  // Layer 0: Full-bleed responsive 2D pottery kiln background
  engine.addLayer(
    "background",
    (ctx, metrics, frame) => {
      kiln.render(ctx, metrics, {
        heatLevel: gameState.heatLevel,
        time: frame.elapsedTime,
      });
    },
    0
  );

  // Layer 10: Main interactive chamber playfield slot & conveyor belt
  engine.addLayer(
    "world",
    (ctx, metrics) => {
      const L = kiln.getLayout(metrics.width, metrics.height);
      gameState.chamberBounds = {
        left: L.chamberLeft,
        right: L.chamberRight,
        top: L.chamberCrownY,
        bottom: L.chamberBottomY,
        width: L.chamberWidth,
        height: L.chamberBottomY - L.chamberCrownY,
        centerX: L.cx,
      };
      if (!stateManager.is(STATES.MENU)) {
        conveyor.render(ctx, gameState.chamberBounds, gameState.heatLevel);
        ceramics.render(ctx, gameState.chamberBounds);
        obstacles.render(ctx, gameState.chamberBounds);
        polarity.render(ctx, gameState.chamberBounds);
      }
    },
    10
  );

  // Layer 20: Interactive two-node kiln-glaze rheostat
  engine.addLayer(
    "rheostat",
    (ctx, metrics) => {
      if (stateManager.is(STATES.MENU)) return;
      rheostat.render(ctx, metrics);
    },
    20
  );

  // Layer 25: Visual feedback particles & sparks
  engine.addLayer(
    "effects",
    (ctx) => {
      fx.render(ctx);
    },
    25
  );

  // Layer 30: Professional telemetry HUD (resistance, speed, progress, objectives)
  engine.addLayer(
    "hud",
    (ctx, metrics) => {
      if (stateManager.is(STATES.MENU)) return;

      const level = getActiveLevel();
      const pad = metrics.isCompact ? 10 : 14;
      const boxW = metrics.isCompact ? Math.min(metrics.width - pad * 2, 230) : 272;
      const boxH = 92;
      const x = pad;
      const y = metrics.isCompact ? pad + 34 : metrics.height - boxH - pad;

      const totalCracked = Math.max(ceramics.crackedCount, obstacles.collisionCount);
      const progressPct = Math.max(
        gameState.firingProgress,
        (ceramics.firedCount / Math.max(1, level.targetFiredCount)) * 100
      );
      const clampedPct = Math.min(100, Math.round(progressPct));

      ctx.save();
      ctx.fillStyle = "rgba(15, 19, 24, 0.88)";
      ctx.strokeStyle =
        level.enableThermalCracks && gameState.temperatureC >= level.overheatTempC
          ? "rgba(248, 113, 113, 0.8)"
          : "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(x, y, boxW, boxH, 10);
      } else {
        ctx.rect(x, y, boxW, boxH);
      }
      ctx.fill();
      ctx.stroke();

      // Row 1: Level & Bridge status
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#94a3b8";
      ctx.font = '700 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(level.label.toUpperCase(), x + 11, y + 14);

      ctx.textAlign = "right";
      ctx.fillStyle = polarity.isBridgeStable() ? "#2dd4bf" : "#94a3b8";
      ctx.fillText(polarity.isBridgeStable() ? "BRIDGE: STABLE" : "BRIDGE: OPEN", x + boxW - 11, y + 14);

      // Row 2: Resistance | Conveyor Speed | Temp
      ctx.textAlign = "left";
      ctx.fillStyle = "#fb923c";
      ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(`${gameState.coilResistance.toFixed(1)} Î©`, x + 11, y + 34);

      ctx.textAlign = "center";
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(`${Math.round(gameState.conveyorSpeed)} px/s`, x + boxW * 0.5, y + 34);

      ctx.textAlign = "right";
      ctx.fillStyle =
        level.enableThermalCracks && gameState.temperatureC >= level.overheatTempC ? "#f87171" : "#fed7aa";
      ctx.fillText(`${gameState.temperatureC}Â°C`, x + boxW - 11, y + 34);

      // Row 3: Level Progress Bar
      const barX = x + 11;
      const barY = y + 50;
      const barW = boxW - 22;
      const barH = 7;
      ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = clampedPct >= 100 ? "#34d399" : "#fb923c";
      ctx.fillRect(barX, barY, (barW * clampedPct) / 100, barH);

      // Row 4: Objectives
      ctx.textAlign = "left";
      ctx.fillStyle = "#cbd5e1";
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(`FIRED: ${ceramics.firedCount}/${level.targetFiredCount}`, x + 11, y + 73);

      ctx.textAlign = "right";
      ctx.fillStyle = totalCracked > 0 ? "#fca5a5" : "#94a3b8";
      ctx.fillText(`CRACKED: ${totalCracked}/${level.maxCrackedAllowed}  â€¢  ${clampedPct}%`, x + boxW - 11, y + 73);

      ctx.restore();

      // Introductory Level hint banner
      if (stateManager.is(STATES.PLAYING) && level.introHint) {
        ctx.save();
        ctx.fillStyle = "rgba(15, 19, 24, 0.78)";
        ctx.strokeStyle = "rgba(251, 146, 60, 0.35)";
        ctx.lineWidth = 1;
        const hintW = Math.min(metrics.width - 28, 540);
        const hintX = (metrics.width - hintW) / 2;
        const hintY = 12;
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(hintX, hintY, hintW, 28, 999);
        } else {
          ctx.rect(hintX, hintY, hintW, 28);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#fed7aa";
        ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(level.introHint, metrics.width / 2, hintY + 14);
        ctx.restore();
      }
    },
    30
  );

  // Layer 40: Optional debug overlay (toggle with 'D' key or header button)
  engine.addLayer(
    "debug",
    (ctx, metrics, frame) => {
      if (!gameState.showDebug) return;

      const safeW = metrics.designWidth * metrics.scale;
      const safeH = metrics.designHeight * metrics.scale;
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(metrics.offsetX + 0.5, metrics.offsetY + 0.5, safeW - 1, safeH - 1);

      if (gameState.chamberBounds) {
        const b = gameState.chamberBounds;
        ctx.strokeStyle = "rgba(251, 146, 60, 0.7)";
        ctx.strokeRect(b.left, b.top, b.width, b.height);
      }
      ctx.restore();

      const lines = [
        `STATE: ${stateManager.currentState.toUpperCase()}  |  FPS: ${frame.fps}  |  RENDER: ${frame.frameMs.toFixed(2)} ms`,
        `DT: ${(frame.delta * 1000).toFixed(1)} ms  |  ALPHA: ${frame.alpha.toFixed(2)}  |  T: ${frame.elapsedTime.toFixed(1)} s`,
        `CANVAS: ${metrics.width}Ã—${metrics.height} @ ${metrics.dpr}x  |  SCALE: ${metrics.scale.toFixed(3)}`,
        `HEAT: ${Math.round(gameState.heatLevel * 100)}% -> ${Math.round(gameState.targetHeat * 100)}%  |  FIRED: ${Math.round(gameState.firingProgress)}%`,
      ];

      const panelX = 14;
      const panelY = 14;
      const panelW = Math.min(metrics.width - 28, 500);
      const panelH = lines.length * 17 + 16;

      ctx.fillStyle = "rgba(10, 14, 20, 0.86)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(panelX, panelY, panelW, panelH, 8);
      } else {
        ctx.rect(panelX, panelY, panelW, panelH);
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#e0f2fe";
      ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      lines.forEach((line, idx) => {
        ctx.fillText(line, panelX + 10, panelY + 9 + idx * 17);
      });
    },
    40
  );

  function togglePauseState() {
    if (stateManager.is(STATES.PLAYING)) {
      stateManager.transition(STATES.PAUSED);
    } else if (stateManager.is(STATES.PAUSED)) {
      stateManager.transition(STATES.PLAYING);
    }
  }

  function toggleDebug() {
    gameState.showDebug = !gameState.showDebug;
    syncButtons();
    engine.renderNow();
  }

  function restartGame() {
    resetSession();
    if (stateManager.is(STATES.PLAYING)) {
      engine.renderNow();
    } else {
      stateManager.transition(STATES.PLAYING);
    }
  }

  function selectLevel(levelId) {
    if (!LEVELS[levelId]) return;
    gameState.levelId = levelId;
    if (levelGridEl && levelGridEl.querySelectorAll) {
      const buttons = levelGridEl.querySelectorAll(".level-btn");
      for (const btn of buttons) {
        const selected = btn.getAttribute("data-level") === levelId;
        btn.classList.toggle("is-selected", selected);
        btn.setAttribute("aria-checked", String(selected));
      }
    }
  }

  if (levelGridEl) {
    levelGridEl.addEventListener("click", (event) => {
      const btn = event.target && event.target.closest ? event.target.closest(".level-btn") : null;
      if (!btn) return;
      selectLevel(btn.getAttribute("data-level"));
    });
  }

  if (primaryBtn) {
    primaryBtn.addEventListener("click", () => {
      stateManager.transition(STATES.PLAYING);
    });
  }

  if (restartBtn) {
    restartBtn.addEventListener("click", restartGame);
  }

  if (secondaryBtn) {
    secondaryBtn.addEventListener("click", () => {
      stateManager.transition(STATES.MENU);
    });
  }

  if (pauseBtn) {
    pauseBtn.addEventListener("click", togglePauseState);
  }

  if (debugBtn) {
    debugBtn.addEventListener("click", toggleDebug);
  }

  if (muteBtn) {
    muteBtn.addEventListener("click", () => {
      sfx.toggleMute();
      syncButtons();
      if (!sfx.isMuted()) sfx.playClick();
    });
  }

  canvasEl.addEventListener("pointerdown", (event) => {
    if (!stateManager.is(STATES.PLAYING)) return;
    const pos = responsiveCanvas.screenToCanvas(event);
    if (rheostat.handlePointerDown(pos.x, pos.y)) {
      gameState.targetHeat = rheostat.getHeatOutput();
      gameState.coilResistance = rheostat.getCoilResistance();
      gameState.conveyorSpeed = rheostat.getConveyorSpeedPxPerSec();
      canvasEl.style.cursor = "grabbing";
      engine.renderNow();
    } else if (polarity.handlePointerDown(pos.x, pos.y, gameState.chamberBounds)) {
      canvasEl.style.cursor = "grabbing";
      engine.renderNow();
    } else if (ceramics.handlePointerDown(pos.x, pos.y)) {
      canvasEl.style.cursor = "grabbing";
      engine.renderNow();
    }
  });

  canvasEl.addEventListener("pointermove", (event) => {
    if (!stateManager.is(STATES.PLAYING)) {
      canvasEl.style.cursor = "default";
      return;
    }
    const pos = responsiveCanvas.screenToCanvas(event);
    const changed = rheostat.handlePointerMove(pos.x, pos.y);
    const movedPol = polarity.handlePointerMove(pos.x, gameState.chamberBounds);
    const movedPot = ceramics.handlePointerMove(pos.x, gameState.chamberBounds);
    canvasEl.style.cursor =
      rheostat.dragging || polarity.dragged || ceramics.draggedItem ? "grabbing" : rheostat.hovered ? "grab" : "default";
    if (changed || movedPol || movedPot) {
      gameState.targetHeat = rheostat.getHeatOutput();
      gameState.coilResistance = rheostat.getCoilResistance();
      gameState.conveyorSpeed = rheostat.getConveyorSpeedPxPerSec();
      engine.renderNow();
    }
  });

  window.addEventListener("pointerup", () => {
    const rUp = rheostat.handlePointerUp();
    const pUp = polarity.handlePointerUp();
    const cUp = ceramics.handlePointerUp();
    if (rUp || pUp || cUp) {
      canvasEl.style.cursor = rheostat.hovered ? "grab" : "default";
    }
  });

  window.addEventListener("keydown", (event) => {
    const tag = event.target && event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (event.code === "Space" || event.code === "KeyP" || event.code === "Escape") {
      if (stateManager.is(STATES.PLAYING) || stateManager.is(STATES.PAUSED)) {
        event.preventDefault();
        togglePauseState();
      }
    } else if (event.code === "Enter" && stateManager.is(STATES.MENU)) {
      event.preventDefault();
      stateManager.transition(STATES.PLAYING);
    } else if (
      event.code === "KeyR" &&
      (stateManager.is(STATES.VICTORY) || stateManager.is(STATES.GAME_OVER))
    ) {
      event.preventDefault();
      stateManager.transition(STATES.PLAYING);
    } else if (event.code === "KeyD") {
      toggleDebug();
    } else if (event.code === "KeyM") {
      sfx.toggleMute();
      syncButtons();
      if (!sfx.isMuted()) sfx.playClick();
    }
  });

  /**
   * Public hooks for external controllers & testing.
   */
  window.setKilnHeat = function (value, options = {}) {
    const num = Number(value);
    if (!Number.isFinite(num)) return;
    const clamped = Math.min(1, Math.max(0, num));
    gameState.targetHeat = clamped;

    if (options.immediate || prefersReducedMotion) {
      gameState.heatLevel = clamped;
      gameState.temperatureC = Math.round(
        AMBIENT_TEMP_C + (MAX_TEMP_C - AMBIENT_TEMP_C) * clamped
      );
      engine.renderNow();
    }
  };

  window.startGame = () => stateManager.transition(STATES.PLAYING);
  window.restartGame = restartGame;
  window.selectLevel = selectLevel;
  window.triggerVictory = (reason) => stateManager.transition(STATES.VICTORY, { reason });
  window.triggerGameOver = (reason) => stateManager.transition(STATES.GAME_OVER, { reason });

  window.rheostatCanvas = responsiveCanvas;
  window.kilnBackground = kiln;
  window.ceramicRheostat = rheostat;
  window.gameEngine = engine;
  window.gameState = gameState;
  window.gameStateManager = stateManager;

  syncOverlay(stateManager.currentState);
  syncButtons();
  updateMetricsBadge(responsiveCanvas.getMetrics(), 0);
  engine.pause();
  engine.start();
})();
