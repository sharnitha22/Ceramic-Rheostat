/**
 * Procedural 2D pottery kiln background renderer with:
 * - Industrial steel workshop backdrop, concrete floor, steel stand, and exhaust flue
 * - Outer steel kiln jacket with bands, bolts, latches, conduit/junction box,
 *   thermocouple probe, peephole plug, and warning nameplate
 * - Refractory ceramic firebrick walls (staggered masonry + radial arch voussoirs)
 * - Recessed inner chamber cavity with carved heating-element channels
 * - Coiled resistance heating elements with heat-reactive incandescent glow
 */
(function () {
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  /**
   * Deterministic pseudo-random generator (Mulberry32) so brick colors and
   * ceramic speckle textures stay crisp and stable across resizes and frames.
   */
  function createRng(seed) {
    let t = seed >>> 0;
    return function () {
      t += 0x6d2b79f5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, radius);
    } else {
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }
  }

  /**
   * Traces an arch-topped rectangular path (vertical side walls + elliptical dome arch).
   */
  function traceArchPath(ctx, left, right, springY, crownY, bottomY) {
    const cx = (left + right) / 2;
    const rx = (right - left) / 2;
    const ry = Math.max(1, springY - crownY);

    ctx.beginPath();
    ctx.moveTo(left, bottomY);
    ctx.lineTo(left, springY);
    ctx.ellipse(cx, springY, rx, ry, 0, Math.PI, 0, false);
    ctx.lineTo(right, bottomY);
    ctx.closePath();
  }

  function mixRgb(a, b, t) {
    const k = clamp(t, 0, 1);
    const r = Math.round(lerp(a[0], b[0], k));
    const g = Math.round(lerp(a[1], b[1], k));
    const bl = Math.round(lerp(a[2], b[2], k));
    return `rgb(${r}, ${g}, ${bl})`;
  }

  function mixRgba(a, b, t, alpha) {
    const k = clamp(t, 0, 1);
    const r = Math.round(lerp(a[0], b[0], k));
    const g = Math.round(lerp(a[1], b[1], k));
    const bl = Math.round(lerp(a[2], b[2], k));
    return `rgba(${r}, ${g}, ${bl}, ${alpha})`;
  }

  function computeLayout(width, height) {
    const isNarrow = width < 640;
    const floorHeight = clamp(height * 0.11, 46, 98);
    const floorY = height - floorHeight;

    const standHeight = clamp(height * 0.085, 34, 72);
    const kilnBottomY = floorY - standHeight;

    const topClearance = clamp(height * 0.14, 62, 128);
    const sideMargin = isNarrow ? Math.max(20, width * 0.07) : Math.max(76, width * 0.14);

    const maxKilnW = Math.min(width - sideMargin * 2, height * 1.12, 820);
    const kilnW = Math.max(220, maxKilnW);
    const maxKilnH = Math.max(220, kilnBottomY - topClearance);
    const kilnH = Math.min(maxKilnH, kilnW * 0.88);

    const kilnLeft = (width - kilnW) / 2;
    const kilnRight = kilnLeft + kilnW;
    const kilnTop = kilnBottomY - kilnH;

    const shellT = clamp(kilnW * 0.028, 10, 20);
    const wallT = clamp(kilnW * 0.105, 28, 72);
    const floorSlabT = clamp(kilnH * 0.095, 24, 52);
    const crownThickness = clamp(kilnW * 0.11, 30, 74);

    const outerSpringY = kilnTop + kilnH * 0.34;
    const outerCrownY = kilnTop;

    const chamberLeft = kilnLeft + shellT + wallT;
    const chamberRight = kilnRight - shellT - wallT;
    const chamberWidth = Math.max(80, chamberRight - chamberLeft);
    const chamberBottomY = kilnBottomY - shellT - floorSlabT;
    const chamberCrownY = outerCrownY + shellT + crownThickness;
    const chamberSpringY = Math.max(chamberCrownY + 34, outerSpringY + shellT * 0.65);

    // Subtle 3D cavity perspective inset for the back ceramic wall
    const backInsetX = clamp(chamberWidth * 0.095, 16, 46);
    const backInsetTop = clamp((chamberBottomY - chamberCrownY) * 0.07, 14, 34);
    const backInsetBottom = clamp((chamberBottomY - chamberCrownY) * 0.085, 16, 38);

    const backLeft = chamberLeft + backInsetX;
    const backRight = chamberRight - backInsetX;
    const backCrownY = chamberCrownY + backInsetTop;
    const backSpringY = chamberSpringY + backInsetTop * 0.35;
    const backBottomY = chamberBottomY - backInsetBottom;

    // Element row vertical coordinates (4 rows aligned inside the straight side wall span)
    const wallStraightH = Math.max(60, chamberBottomY - chamberSpringY);
    const rowCount = 4;
    const elementRows = [];
    for (let i = 0; i < rowCount; i++) {
      const frac = (i + 0.62) / (rowCount + 0.24);
      const y = chamberSpringY + wallStraightH * frac;
      const grooveH = clamp(wallStraightH * 0.105, 14, 24);
      elementRows.push({ y, grooveH });
    }

    const backWallStraightH = Math.max(50, backBottomY - backSpringY);
    const backElementRows = [];
    for (let i = 0; i < rowCount; i++) {
      const frac = (i + 0.62) / (rowCount + 0.24);
      const y = backSpringY + backWallStraightH * frac;
      const grooveH = clamp(backWallStraightH * 0.095, 11, 19);
      backElementRows.push({ y, grooveH });
    }

    return {
      width,
      height,
      isNarrow,
      floorY,
      floorHeight,
      standHeight,
      kilnLeft,
      kilnRight,
      kilnTop,
      kilnBottomY,
      kilnW,
      kilnH,
      cx: width / 2,
      shellT,
      wallT,
      floorSlabT,
      crownThickness,
      outerSpringY,
      outerCrownY,
      chamberLeft,
      chamberRight,
      chamberWidth,
      chamberCrownY,
      chamberSpringY,
      chamberBottomY,
      backLeft,
      backRight,
      backCrownY,
      backSpringY,
      backBottomY,
      elementRows,
      backElementRows,
    };
  }

  class KilnBackground {
    constructor() {
      this._staticCanvas = document.createElement("canvas");
      this._staticCtx = this._staticCanvas.getContext("2d");
      this._cacheKey = "";
      this._layout = null;
      this._motes = this._createMotes(36);
    }

    _createMotes(count) {
      const rng = createRng(91247);
      const motes = [];
      for (let i = 0; i < count; i++) {
        motes.push({
          x: rng(),
          y: rng(),
          speed: 0.025 + rng() * 0.055,
          swayAmp: 0.008 + rng() * 0.018,
          swayFreq: 0.8 + rng() * 1.4,
          phase: rng() * Math.PI * 2,
          radius: 0.9 + rng() * 1.9,
          alpha: 0.22 + rng() * 0.45,
        });
      }
      return motes;
    }

    getLayout(width, height) {
      return computeLayout(width, height);
    }

    _ensureStaticCache(width, height, dpr) {
      const key = `${width}x${height}@${dpr}`;
      if (this._cacheKey === key && this._layout) return;

      this._cacheKey = key;
      this._layout = computeLayout(width, height);

      this._staticCanvas.width = Math.max(1, Math.round(width * dpr));
      this._staticCanvas.height = Math.max(1, Math.round(height * dpr));

      const ctx = this._staticCtx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      this._drawWorkshopBackdrop(ctx, this._layout);
      this._drawExhaustFlue(ctx, this._layout);
      this._drawSteelStand(ctx, this._layout);
      this._drawExteriorShell(ctx, this._layout);
      this._drawIndustrialAccessories(ctx, this._layout);
      this._drawBackChamberWall(ctx, this._layout);
      this._drawCutawayCeramicWalls(ctx, this._layout);
      this._drawChamberPlinthAndRails(ctx, this._layout);
    }

    _drawWorkshopBackdrop(ctx, L) {
      const { width, height, floorY, cx, kilnTop, kilnBottomY } = L;

      // Dark industrial studio wall gradient
      const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY);
      wallGrad.addColorStop(0, "#151920");
      wallGrad.addColorStop(0.55, "#1c222b");
      wallGrad.addColorStop(1, "#14181e");
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, width, floorY);

      // Subtle vertical steel wall panel seams
      const panelW = clamp(width / 10, 88, 160);
      ctx.save();
      for (let x = (width % panelW) / 2; x < width; x += panelW) {
        ctx.strokeStyle = "rgba(0, 0, 0, 0.32)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, floorY);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 2, 0);
        ctx.lineTo(x + 2, floorY);
        ctx.stroke();
      }

      // Horizontal steel wainscot / dado rail across the workshop
      const railY = Math.round(floorY - (floorY - kilnBottomY) - L.kilnH * 0.14);
      ctx.fillStyle = "rgba(11, 14, 19, 0.45)";
      ctx.fillRect(0, railY, width, floorY - railY);
      ctx.fillStyle = "#2b333e";
      ctx.fillRect(0, railY - 4, width, 4);
      ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
      ctx.fillRect(0, railY - 4, width, 1);

      // Subtle overhead structural I-beam
      const beamH = clamp(height * 0.032, 16, 26);
      const beamGrad = ctx.createLinearGradient(0, 0, 0, beamH);
      beamGrad.addColorStop(0, "#242b35");
      beamGrad.addColorStop(0.5, "#191f27");
      beamGrad.addColorStop(1, "#0d1015");
      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, 0, width, beamH);

      // Subtle diagonal workshop piping on upper-left background
      ctx.strokeStyle = "#252c36";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, beamH + 30);
      ctx.lineTo(width, beamH + 30);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, beamH + 28);
      ctx.lineTo(width, beamH + 28);
      ctx.stroke();

      // Subtle back-wall ambient halo behind kiln
      const bgHalo = ctx.createRadialGradient(
        cx,
        (kilnTop + kilnBottomY) * 0.5,
        L.kilnW * 0.1,
        cx,
        (kilnTop + kilnBottomY) * 0.5,
        Math.max(width, height) * 0.65
      );
      bgHalo.addColorStop(0, "rgba(70, 56, 48, 0.25)");
      bgHalo.addColorStop(1, "rgba(10, 12, 16, 0.4)");
      ctx.fillStyle = bgHalo;
      ctx.fillRect(0, 0, width, floorY);
      ctx.restore();

      // Concrete studio floor slab
      const floorGrad = ctx.createLinearGradient(0, floorY, 0, height);
      floorGrad.addColorStop(0, "#2c3138");
      floorGrad.addColorStop(0.18, "#23282f");
      floorGrad.addColorStop(1, "#14171c");
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, floorY, width, L.floorHeight);

      // Crisp floor edge lip
      ctx.fillStyle = "#3a424d";
      ctx.fillRect(0, floorY, width, 2);
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.fillRect(0, floorY + 2, width, 3);

      // Deterministic concrete floor grain / aggregate
      const rng = createRng(40813);
      ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
      const speckCount = Math.min(260, Math.round((width * L.floorHeight) / 380));
      for (let i = 0; i < speckCount; i++) {
        const sx = rng() * width;
        const sy = floorY + 6 + rng() * (L.floorHeight - 10);
        const sw = 1 + rng() * 3.5;
        ctx.fillRect(sx, sy, sw, 1 + rng() * 1.2);
      }

      // Expansion joints in concrete slab
      ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
      ctx.lineWidth = 1.5;
      const jointPositions = [0.22, 0.5, 0.78];
      for (const pos of jointPositions) {
        const topX = cx + (pos - 0.5) * width * 0.72;
        const botX = cx + (pos - 0.5) * width * 1.05;
        ctx.beginPath();
        ctx.moveTo(topX, floorY + 2);
        ctx.lineTo(botX, height);
        ctx.stroke();
      }
    }

    _drawExhaustFlue(ctx, L) {
      const { cx, outerCrownY, kilnW } = L;
      const flueW = clamp(kilnW * 0.145, 48, 86);
      const hoodW = flueW * 1.65;
      const hoodH = clamp(L.kilnH * 0.068, 22, 36);
      const flueLeft = cx - flueW / 2;
      const hoodTop = outerCrownY - hoodH + 8;

      // Vertical insulated chimney flue running up to ceiling
      const flueGrad = ctx.createLinearGradient(flueLeft, 0, flueLeft + flueW, 0);
      flueGrad.addColorStop(0, "#21262e");
      flueGrad.addColorStop(0.28, "#464f5c");
      flueGrad.addColorStop(0.58, "#313844");
      flueGrad.addColorStop(1, "#181c22");
      ctx.fillStyle = flueGrad;
      ctx.fillRect(flueLeft, 0, flueW, hoodTop + 4);

      // Flue pipe bolted collar seam
      const collarY = Math.max(28, hoodTop * 0.45);
      ctx.fillStyle = "#2b323d";
      ctx.fillRect(flueLeft - 5, collarY - 5, flueW + 10, 10);
      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      ctx.fillRect(flueLeft - 5, collarY - 5, flueW + 10, 2);
      ctx.strokeStyle = "#11151a";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(flueLeft - 5, collarY - 5, flueW + 10, 10);

      // Ceiling escutcheon ring
      ctx.fillStyle = "#1c2128";
      ctx.fillRect(flueLeft - 14, 0, flueW + 28, 12);
      ctx.fillStyle = "#485260";
      ctx.fillRect(flueLeft - 14, 10, flueW + 28, 2);

      // Manual damper handle protruding from flue
      const damperY = Math.min(hoodTop - 16, collarY + 26);
      if (damperY > 24) {
        ctx.strokeStyle = "#6c7684";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(flueLeft + flueW, damperY);
        ctx.lineTo(flueLeft + flueW + 22, damperY - 8);
        ctx.stroke();

        // Insulated wooden/bakelite grip
        ctx.strokeStyle = "#9b3b24";
        ctx.lineWidth = 6.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(flueLeft + flueW + 14, damperY - 5);
        ctx.lineTo(flueLeft + flueW + 28, damperY - 10);
        ctx.stroke();
        ctx.lineCap = "butt";

        // Damper pivot bolt
        ctx.fillStyle = "#b0bac7";
        ctx.beginPath();
        ctx.arc(flueLeft + flueW - 2, damperY, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tapered exhaust hood resting over kiln crown
      const hoodGrad = ctx.createLinearGradient(cx - hoodW / 2, 0, cx + hoodW / 2, 0);
      hoodGrad.addColorStop(0, "#1f242c");
      hoodGrad.addColorStop(0.25, "#424b58");
      hoodGrad.addColorStop(0.6, "#2c333d");
      hoodGrad.addColorStop(1, "#161a20");
      ctx.fillStyle = hoodGrad;
      ctx.beginPath();
      ctx.moveTo(cx - hoodW / 2, outerCrownY + 12);
      ctx.lineTo(flueLeft - 4, hoodTop);
      ctx.lineTo(flueLeft + flueW + 4, hoodTop);
      ctx.lineTo(cx + hoodW / 2, outerCrownY + 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#0e1116";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Hood rivets
      ctx.fillStyle = "#7a8594";
      for (const offset of [-0.42, -0.22, 0, 0.22, 0.42]) {
        ctx.beginPath();
        ctx.arc(cx + offset * hoodW, outerCrownY + 4, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawSteelStand(ctx, L) {
      const { kilnLeft, kilnRight, kilnW, kilnBottomY, floorY, standHeight } = L;

      // Grounded shadow beneath the kiln on the concrete slab
      const shadowGrad = ctx.createRadialGradient(
        L.cx,
        floorY + 10,
        kilnW * 0.14,
        L.cx,
        floorY + 10,
        kilnW * 0.62
      );
      shadowGrad.addColorStop(0, "rgba(0, 0, 0, 0.65)");
      shadowGrad.addColorStop(0.65, "rgba(0, 0, 0, 0.35)");
      shadowGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = shadowGrad;
      ctx.fillRect(kilnLeft - 70, floorY - 4, kilnW + 140, L.floorHeight);

      // Horizontal steel cross-beam connecting legs
      const beamY = kilnBottomY + standHeight * 0.56;
      const beamH = clamp(standHeight * 0.19, 7, 12);
      ctx.fillStyle = "#20252d";
      ctx.fillRect(kilnLeft + 18, beamY, kilnW - 36, beamH);
      ctx.fillStyle = "rgba(255,255,255,0.09)";
      ctx.fillRect(kilnLeft + 18, beamY, kilnW - 36, 1.5);
      ctx.strokeStyle = "#0e1116";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(kilnLeft + 18, beamY, kilnW - 36, beamH);

      // Four heavy-duty steel legs (outer two prominent, inner two slightly recessed)
      const legs = [
        { x: kilnLeft + kilnW * 0.055, w: clamp(kilnW * 0.044, 16, 26), back: false },
        { x: kilnLeft + kilnW * 0.25, w: clamp(kilnW * 0.032, 12, 18), back: true },
        { x: kilnRight - kilnW * 0.25 - clamp(kilnW * 0.032, 12, 18), w: clamp(kilnW * 0.032, 12, 18), back: true },
        { x: kilnRight - kilnW * 0.055 - clamp(kilnW * 0.044, 16, 26), w: clamp(kilnW * 0.044, 16, 26), back: false },
      ];

      for (const leg of legs) {
        const legGrad = ctx.createLinearGradient(leg.x, 0, leg.x + leg.w, 0);
        if (leg.back) {
          legGrad.addColorStop(0, "#12151a");
          legGrad.addColorStop(0.5, "#1f252e");
          legGrad.addColorStop(1, "#0f1216");
        } else {
          legGrad.addColorStop(0, "#1c2129");
          legGrad.addColorStop(0.32, "#3f4855");
          legGrad.addColorStop(0.7, "#282f39");
          legGrad.addColorStop(1, "#14181e");
        }
        ctx.fillStyle = legGrad;
        ctx.fillRect(leg.x, kilnBottomY - 2, leg.w, standHeight + 4);
        ctx.strokeStyle = "#0b0e12";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(leg.x, kilnBottomY - 2, leg.w, standHeight + 4);

        // Floor mounting foot plate
        const padW = leg.w + (leg.back ? 8 : 14);
        const padX = leg.x - (padW - leg.w) / 2;
        ctx.fillStyle = leg.back ? "#191e24" : "#2e3540";
        drawRoundedRect(ctx, padX, floorY - 5, padW, 9, 2);
        ctx.fill();
        ctx.strokeStyle = "#0b0e12";
        ctx.stroke();

        // Leg bolts at top gusset
        if (!leg.back) {
          ctx.fillStyle = "#8a95a3";
          ctx.beginPath();
          ctx.arc(leg.x + leg.w * 0.5, kilnBottomY + 8, 2.2, 0, Math.PI * 2);
          ctx.arc(leg.x + leg.w * 0.5, beamY + beamH * 0.5, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    _drawExteriorShell(ctx, L) {
      const { kilnLeft, kilnRight, outerSpringY, outerCrownY, kilnBottomY, kilnW } = L;

      // Subtle outer drop shadow behind kiln shell
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 10;

      // Outer dark gunmetal steel casing
      const shellGrad = ctx.createLinearGradient(kilnLeft, 0, kilnRight, 0);
      shellGrad.addColorStop(0, "#232a33");
      shellGrad.addColorStop(0.12, "#3a4452");
      shellGrad.addColorStop(0.5, "#2b323d");
      shellGrad.addColorStop(0.86, "#363f4c");
      shellGrad.addColorStop(1, "#1c2128");
      traceArchPath(ctx, kilnLeft, kilnRight, outerSpringY, outerCrownY, kilnBottomY);
      ctx.fillStyle = shellGrad;
      ctx.fill();
      ctx.restore();

      // Brushed metal edge rim & subtle bevel
      traceArchPath(ctx, kilnLeft, kilnRight, outerSpringY, outerCrownY, kilnBottomY);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#525d6d";
      ctx.stroke();

      traceArchPath(ctx, kilnLeft - 1, kilnRight + 1, outerSpringY, outerCrownY - 1, kilnBottomY + 1);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#0e1116";
      ctx.stroke();

      // Horizontal steel reinforcing bands clamped along exterior sides
      const bandOffsets = [0.06, 0.34, 0.66, 0.94];
      const bandW = clamp(L.shellT * 0.95, 10, 16);
      const bandH = clamp(L.kilnH * 0.032, 12, 18);
      for (const f of bandOffsets) {
        const by = outerSpringY + (kilnBottomY - outerSpringY) * f - bandH / 2;
        for (const side of [-1, 1]) {
          const bx = side < 0 ? kilnLeft - bandW * 0.6 : kilnRight - bandW * 0.4;
          const bGrad = ctx.createLinearGradient(bx, by, bx, by + bandH);
          bGrad.addColorStop(0, "#5c6776");
          bGrad.addColorStop(0.45, "#3b434f");
          bGrad.addColorStop(1, "#1d2229");
          ctx.fillStyle = bGrad;
          drawRoundedRect(ctx, bx, by, bandW, bandH, 3);
          ctx.fill();
          ctx.strokeStyle = "#0c0f13";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // Rivets along outer arch steel rim
      ctx.save();
      const rivetCount = 14;
      const rx = (kilnRight - kilnLeft) / 2 - L.shellT * 0.48;
      const ry = outerSpringY - outerCrownY - L.shellT * 0.48;
      for (let i = 0; i <= rivetCount; i++) {
        const angle = Math.PI + (Math.PI * i) / rivetCount;
        const px = L.cx + Math.cos(angle) * rx;
        const py = outerSpringY + Math.sin(angle) * ry;
        this._drawRivet(ctx, px, py, clamp(kilnW * 0.0055, 2.1, 3.2));
      }

      // Rivets along vertical steel casing edges
      const sideRivetCount = 7;
      for (let i = 1; i <= sideRivetCount; i++) {
        const py = outerSpringY + ((kilnBottomY - outerSpringY) * i) / (sideRivetCount + 1);
        this._drawRivet(ctx, kilnLeft + L.shellT * 0.48, py, clamp(kilnW * 0.0055, 2.1, 3.2));
        this._drawRivet(ctx, kilnRight - L.shellT * 0.48, py, clamp(kilnW * 0.0055, 2.1, 3.2));
      }
      ctx.restore();

      // Base steel support lip tray under the kiln shell
      ctx.fillStyle = "#222830";
      drawRoundedRect(ctx, kilnLeft - 8, kilnBottomY - 6, kilnW + 16, 12, 3);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(kilnLeft - 6, kilnBottomY - 5, kilnW + 12, 2);
      ctx.strokeStyle = "#0b0e12";
      ctx.lineWidth = 1.6;
      drawRoundedRect(ctx, kilnLeft - 8, kilnBottomY - 6, kilnW + 16, 12, 3);
      ctx.stroke();
    }

    _drawRivet(ctx, x, y, r) {
      ctx.fillStyle = "#161a20";
      ctx.beginPath();
      ctx.arc(x + 0.6, y + 0.8, r, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, 0.2, x, y, r);
      grad.addColorStop(0, "#aab5c2");
      grad.addColorStop(0.65, "#596473");
      grad.addColorStop(1, "#2a313b");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawIndustrialAccessories(ctx, L) {
      const { kilnLeft, kilnRight, outerSpringY, kilnBottomY, floorY, shellT, wallT, isNarrow } = L;

      // 1. Thermocouple probe mounted through the left refractory wall
      const probeY = outerSpringY + (kilnBottomY - outerSpringY) * 0.24;
      const probeHeadW = clamp(L.kilnW * 0.055, 22, 36);
      const probeHeadH = clamp(L.kilnH * 0.048, 16, 26);

      // Braided armored cable dropping down from thermocouple head
      ctx.strokeStyle = "#48515e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(kilnLeft - probeHeadW * 0.72, probeY + probeHeadH * 0.4);
      ctx.bezierCurveTo(
        kilnLeft - probeHeadW * 1.4,
        probeY + 55,
        kilnLeft - probeHeadW * 0.9,
        floorY - 30,
        Math.max(8, kilnLeft - probeHeadW * 2.2),
        floorY + 10
      );
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Brass compression nut mounted to steel casing
      const brassGrad = ctx.createLinearGradient(0, probeY - 9, 0, probeY + 9);
      brassGrad.addColorStop(0, "#e5be6f");
      brassGrad.addColorStop(0.5, "#9c722c");
      brassGrad.addColorStop(1, "#5c4015");
      ctx.fillStyle = brassGrad;
      ctx.fillRect(kilnLeft - 12, probeY - 8, 14, 16);
      ctx.strokeStyle = "#19150d";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(kilnLeft - 12, probeY - 8, 14, 16);

      // Ceramic terminal block head
      const headGrad = ctx.createLinearGradient(0, probeY - probeHeadH / 2, 0, probeY + probeHeadH / 2);
      headGrad.addColorStop(0, "#e3dcd0");
      headGrad.addColorStop(0.6, "#b5aa98");
      headGrad.addColorStop(1, "#7c7263");
      ctx.fillStyle = headGrad;
      drawRoundedRect(ctx, kilnLeft - probeHeadW - 8, probeY - probeHeadH / 2, probeHeadW, probeHeadH, 5);
      ctx.fill();
      ctx.strokeStyle = "#1a1e24";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // 2. Brass peephole / spy-hole plug on right side wall
      const peepY = outerSpringY + (kilnBottomY - outerSpringY) * 0.22;
      ctx.fillStyle = brassGrad;
      ctx.fillRect(kilnRight - 2, peepY - 11, 14, 22);
      ctx.strokeStyle = "#1b160d";
      ctx.lineWidth = 1.3;
      ctx.strokeRect(kilnRight - 2, peepY - 11, 14, 22);

      // Tapered ceramic peep plug cap
      ctx.fillStyle = "#c9bca7";
      drawRoundedRect(ctx, kilnRight + 10, peepY - 7, 10, 14, 2);
      ctx.fill();
      ctx.strokeStyle = "#2b251d";
      ctx.stroke();

      // 3. Industrial Electrical Conduit & Junction Box on right side
      if (!isNarrow) {
        const boxW = clamp(L.kilnW * 0.095, 42, 62);
        const boxH = clamp(L.kilnH * 0.26, 92, 140);
        const boxX = kilnRight + 12;
        const boxY = outerSpringY + (kilnBottomY - outerSpringY) * 0.44;

        // Mounting brackets linking box to kiln shell
        ctx.fillStyle = "#20252d";
        ctx.fillRect(kilnRight - 2, boxY + 12, 16, 8);
        ctx.fillRect(kilnRight - 2, boxY + boxH - 20, 16, 8);

        // Armored vertical conduit running to floor
        const pipeX = boxX + boxW * 0.5 - 5;
        const pipeGrad = ctx.createLinearGradient(pipeX, 0, pipeX + 10, 0);
        pipeGrad.addColorStop(0, "#242a32");
        pipeGrad.addColorStop(0.4, "#677282");
        pipeGrad.addColorStop(1, "#1c2128");
        ctx.fillStyle = pipeGrad;
        ctx.fillRect(pipeX, boxY + boxH - 2, 10, floorY - (boxY + boxH) + 6);
        ctx.strokeStyle = "#0e1116";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(pipeX, boxY + boxH - 2, 10, floorY - (boxY + boxH) + 6);

        // Conduit collar clamps
        ctx.fillStyle = "#3f4855";
        ctx.fillRect(pipeX - 2, boxY + boxH + 4, 14, 6);
        ctx.fillRect(pipeX - 2, floorY - 8, 14, 8);

        // Steel junction box body
        const boxGrad = ctx.createLinearGradient(boxX, boxY, boxX + boxW, boxY);
        boxGrad.addColorStop(0, "#3b4452");
        boxGrad.addColorStop(0.5, "#2b323d");
        boxGrad.addColorStop(1, "#1f252d");
        ctx.fillStyle = boxGrad;
        drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 5);
        ctx.fill();
        ctx.strokeStyle = "#0d1015";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Recessed box faceplate border
        ctx.strokeStyle = "rgba(255,255,255,0.1)";
        ctx.lineWidth = 1;
        drawRoundedRect(ctx, boxX + 5, boxY + 5, boxW - 10, boxH - 10, 3);
        ctx.stroke();

        // Caution high-temperature stripe plate
        const warnY = boxY + boxH * 0.44;
        const warnH = 18;
        ctx.fillStyle = "#e0a526";
        ctx.fillRect(boxX + 9, warnY, boxW - 18, warnH);
        ctx.save();
        ctx.beginPath();
        ctx.rect(boxX + 9, warnY, boxW - 18, warnH);
        ctx.clip();
        ctx.fillStyle = "#181a1e";
        for (let sx = -10; sx < boxW; sx += 10) {
          ctx.beginPath();
          ctx.moveTo(boxX + 9 + sx, warnY + warnH);
          ctx.lineTo(boxX + 14 + sx, warnY + warnH);
          ctx.lineTo(boxX + 21 + sx, warnY);
          ctx.lineTo(boxX + 16 + sx, warnY);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Small warning text inside nameplate
        ctx.fillStyle = "#d0dae6";
        ctx.font = '700 8px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("1250Â°C", boxX + boxW / 2, boxY + boxH * 0.72);
        ctx.fillStyle = "#7e8a9a";
        ctx.font = '600 7px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText("240V AC", boxX + boxW / 2, boxY + boxH * 0.84);

        // Pilot bezel socket (lit glow drawn dynamically per frame!)
        const ledX = boxX + boxW / 2;
        const ledY = boxY + boxH * 0.24;
        ctx.fillStyle = "#15191f";
        ctx.beginPath();
        ctx.arc(ledX, ledY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#6e7a89";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Store pilot lamp coords for dynamic glow pass
        L.pilotLed = { x: ledX, y: ledY, r: 4.5 };

        // Left-side small stenciled manufacturer nameplate on outer wall
        const plateW = clamp(wallT * 0.9, 34, 52);
        const plateH = 18;
        const plateX = kilnLeft + shellT + (wallT - plateW) / 2;
        const plateY = kilnBottomY - shellT - 12;
        if (plateY > L.chamberBottomY) {
          ctx.fillStyle = "#20262e";
          drawRoundedRect(ctx, plateX, plateY - plateH / 2, plateW, plateH, 2);
          ctx.fill();
          ctx.strokeStyle = "#5c6776";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = "#c8b28e";
          ctx.font = '700 8px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("K-2400", plateX + plateW / 2, plateY + 0.5);
        }
      } else {
        L.pilotLed = null;
      }
    }

    _drawBackChamberWall(ctx, L) {
      const {
        chamberLeft,
        chamberRight,
        chamberCrownY,
        chamberSpringY,
        chamberBottomY,
        backLeft,
        backRight,
        backCrownY,
        backSpringY,
        backBottomY,
      } = L;

      // Clip to full inner chamber opening
      ctx.save();
      traceArchPath(ctx, chamberLeft, chamberRight, chamberSpringY, chamberCrownY, chamberBottomY);
      ctx.clip();

      // Perspective inner-wall side reveals & soffit ceiling depth
      const revealGrad = ctx.createLinearGradient(0, chamberCrownY, 0, chamberBottomY);
      revealGrad.addColorStop(0, "#3b2c22");
      revealGrad.addColorStop(0.5, "#594436");
      revealGrad.addColorStop(1, "#352820");
      ctx.fillStyle = revealGrad;
      ctx.fillRect(chamberLeft, chamberCrownY, chamberRight - chamberLeft, chamberBottomY - chamberCrownY);

      // Draw brick courses on the recessed left/right side perspective walls
      const sideRng = createRng(77123);
      const sideRows = 12;
      for (let i = 0; i < sideRows; i++) {
        const y0 = lerp(chamberSpringY, chamberBottomY, i / sideRows);
        const y1 = lerp(chamberSpringY, chamberBottomY, (i + 1) / sideRows);
        const by0 = lerp(backSpringY, backBottomY, i / sideRows);
        const by1 = lerp(backSpringY, backBottomY, (i + 1) / sideRows);

        const shade = 0.72 + sideRng() * 0.25;
        ctx.fillStyle = `rgb(${Math.round(115 * shade)}, ${Math.round(90 * shade)}, ${Math.round(70 * shade)})`;

        // Left perspective wall brick band
        ctx.beginPath();
        ctx.moveTo(chamberLeft, y0);
        ctx.lineTo(backLeft, by0);
        ctx.lineTo(backLeft, by1);
        ctx.lineTo(chamberLeft, y1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(35, 22, 14, 0.55)";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Right perspective wall brick band
        const shadeR = 0.68 + sideRng() * 0.24;
        ctx.fillStyle = `rgb(${Math.round(112 * shadeR)}, ${Math.round(87 * shadeR)}, ${Math.round(68 * shadeR)})`;
        ctx.beginPath();
        ctx.moveTo(chamberRight, y0);
        ctx.lineTo(backRight, by0);
        ctx.lineTo(backRight, by1);
        ctx.lineTo(chamberRight, y1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Draw kiln hearth floor perspective trapezoid
      const floorGrad = ctx.createLinearGradient(0, backBottomY, 0, chamberBottomY);
      floorGrad.addColorStop(0, "#5e4939");
      floorGrad.addColorStop(1, "#8f755d");
      ctx.fillStyle = floorGrad;
      ctx.beginPath();
      ctx.moveTo(backLeft, backBottomY);
      ctx.lineTo(backRight, backBottomY);
      ctx.lineTo(chamberRight, chamberBottomY);
      ctx.lineTo(chamberLeft, chamberBottomY);
      ctx.closePath();
      ctx.fill();

      // Floor refractory slab seam lines converging toward back wall
      ctx.strokeStyle = "rgba(28, 18, 12, 0.52)";
      ctx.lineWidth = 1.4;
      for (const f of [0.25, 0.5, 0.75]) {
        ctx.beginPath();
        ctx.moveTo(lerp(backLeft, backRight, f), backBottomY);
        ctx.lineTo(lerp(chamberLeft, chamberRight, f), chamberBottomY);
        ctx.stroke();
      }

      // Back recessed ceramic firebrick wall
      ctx.save();
      traceArchPath(ctx, backLeft, backRight, backSpringY, backCrownY, backBottomY);
      ctx.clip();

      // Mortar base
      ctx.fillStyle = "#3a2b20";
      ctx.fillRect(backLeft, backCrownY, backRight - backLeft, backBottomY - backCrownY);

      const rng = createRng(202612);
      const backW = backRight - backLeft;
      const backH = backBottomY - backCrownY;
      const brickH = clamp(backH / 16, 13, 21);
      const brickW = clamp(brickH * 2.35, 32, 52);
      const mortar = 2;

      const rowCount = Math.ceil(backH / brickH) + 1;
      for (let r = 0; r < rowCount; r++) {
        const y = backCrownY + r * brickH;
        const offset = r % 2 === 0 ? 0 : brickW * 0.5;
        const cols = Math.ceil(backW / brickW) + 2;

        for (let c = -1; c < cols; c++) {
          const x = backLeft + c * brickW + offset;
          const v = rng();
          // Aged warm buff refractory brick palette
          const br = Math.round(138 + v * 28);
          const bg = Math.round(112 + v * 24);
          const bb = Math.round(88 + v * 20);
          ctx.fillStyle = `rgb(${br}, ${bg}, ${bb})`;
          ctx.fillRect(x + mortar * 0.5, y + mortar * 0.5, brickW - mortar, brickH - mortar);

          // Subtle top bevel & bottom shadow on each brick
          ctx.fillStyle = "rgba(255, 232, 200, 0.08)";
          ctx.fillRect(x + mortar * 0.5, y + mortar * 0.5, brickW - mortar, 2);
          ctx.fillStyle = "rgba(20, 12, 8, 0.16)";
          ctx.fillRect(x + mortar * 0.5, y + brickH - mortar * 0.5 - 2, brickW - mortar, 2);

          // Fine ceramic grog speckles
          ctx.fillStyle = "rgba(42, 28, 18, 0.22)";
          for (let s = 0; s < 3; s++) {
            const sx = x + 3 + rng() * (brickW - 6);
            const sy = y + 3 + rng() * (brickH - 6);
            ctx.fillRect(sx, sy, 1.5, 1.5);
          }
        }
      }

      // Faint recessed heating-element channels carved across back wall
      for (const row of L.backElementRows) {
        const gy = row.y - row.grooveH / 2;
        ctx.fillStyle = "rgba(24, 14, 10, 0.72)";
        ctx.fillRect(backLeft, gy, backRight - backLeft, row.grooveH);
        ctx.fillStyle = "rgba(255, 224, 185, 0.11)";
        ctx.fillRect(backLeft, gy + row.grooveH, backRight - backLeft, 1.5);
      }

      // Deep concave shadow around arch crown & edges of back wall
      const backShade = ctx.createRadialGradient(
        L.cx,
        (backCrownY + backBottomY) * 0.56,
        backW * 0.14,
        L.cx,
        (backCrownY + backBottomY) * 0.52,
        Math.max(backW, backH) * 0.68
      );
      backShade.addColorStop(0, "rgba(0, 0, 0, 0.06)");
      backShade.addColorStop(0.7, "rgba(18, 10, 6, 0.34)");
      backShade.addColorStop(1, "rgba(10, 5, 3, 0.62)");
      ctx.fillStyle = backShade;
      ctx.fillRect(backLeft, backCrownY, backW, backH);

      ctx.restore();

      // Inner arch shadow border framing the back chamber wall
      traceArchPath(ctx, backLeft, backRight, backSpringY, backCrownY, backBottomY);
      ctx.strokeStyle = "rgba(16, 9, 5, 0.62)";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.restore();
    }

    _drawCutawayCeramicWalls(ctx, L) {
      const {
        kilnLeft,
        kilnRight,
        outerSpringY,
        outerCrownY,
        kilnBottomY,
        shellT,
        chamberLeft,
        chamberRight,
        chamberCrownY,
        chamberSpringY,
        chamberBottomY,
        cx,
      } = L;

      const innerShellLeft = kilnLeft + shellT;
      const innerShellRight = kilnRight - shellT;
      const innerShellCrownY = outerCrownY + shellT;
      const innerShellBottomY = kilnBottomY - shellT;

      // Clip precisely to the thick refractory brick ring (outer insulation minus inner chamber)
      ctx.save();
      traceArchPath(ctx, innerShellLeft, innerShellRight, outerSpringY, innerShellCrownY, innerShellBottomY);

      // Punch out inner chamber hole with evenodd winding
      const rx = (chamberRight - chamberLeft) / 2;
      const ry = Math.max(1, chamberSpringY - chamberCrownY);
      ctx.moveTo(chamberLeft, chamberBottomY);
      ctx.lineTo(chamberLeft, chamberSpringY);
      ctx.ellipse(cx, chamberSpringY, rx, ry, 0, Math.PI, 0, false);
      ctx.lineTo(chamberRight, chamberBottomY);
      ctx.closePath();
      ctx.clip("evenodd");

      // Refractory mortar bed base
      ctx.fillStyle = "#5c4a3a";
      ctx.fillRect(innerShellLeft, innerShellCrownY, innerShellRight - innerShellLeft, innerShellBottomY - innerShellCrownY);

      const rng = createRng(51937);

      // 1. Horizontal staggered insulating firebricks for vertical walls & hearth floor
      const wallBrickH = clamp(L.kilnH * 0.048, 16, 26);
      const wallBrickW = clamp(L.wallT * 0.56, 22, 42);
      const mortar = 2.2;

      const totalRows = Math.ceil((innerShellBottomY - outerSpringY) / wallBrickH) + 1;
      for (let r = 0; r < totalRows; r++) {
        const y = outerSpringY + r * wallBrickH;
        const offset = r % 2 === 0 ? 0 : wallBrickW * 0.5;
        const cols = Math.ceil((innerShellRight - innerShellLeft) / wallBrickW) + 2;

        for (let c = -1; c < cols; c++) {
          const x = innerShellLeft + c * wallBrickW + offset;
          const v = rng();
          const br = Math.round(205 + v * 30);
          const bg = Math.round(180 + v * 28);
          const bb = Math.round(145 + v * 26);

          ctx.fillStyle = `rgb(${br}, ${bg}, ${bb})`;
          ctx.fillRect(x + mortar * 0.5, y + mortar * 0.5, wallBrickW - mortar, wallBrickH - mortar);

          // Chamfer highlight & shadow
          ctx.fillStyle = "rgba(255, 248, 234, 0.22)";
          ctx.fillRect(x + mortar * 0.5, y + mortar * 0.5, wallBrickW - mortar, 2);
          ctx.fillStyle = "rgba(62, 42, 26, 0.22)";
          ctx.fillRect(x + mortar * 0.5, y + wallBrickH - mortar * 0.5 - 2, wallBrickW - mortar, 2);

          // Porous insulating firebrick texture speckles
          ctx.fillStyle = "rgba(92, 68, 46, 0.24)";
          for (let s = 0; s < 5; s++) {
            const sx = x + 3 + rng() * (wallBrickW - 6);
            const sy = y + 3 + rng() * (wallBrickH - 6);
            ctx.fillRect(sx, sy, 1.4 + rng() * 1.4, 1.2 + rng() * 1.2);
          }
        }
      }

      // 2. Radial arched voussoir firebricks curving smoothly around the kiln crown
      const innerRx = (chamberRight - chamberLeft) / 2;
      const innerRy = Math.max(1, chamberSpringY - chamberCrownY);
      const outerRx = (innerShellRight - innerShellLeft) / 2;
      const outerRy = Math.max(1, chamberSpringY - innerShellCrownY);

      const archCount = 19;
      for (let i = 0; i < archCount; i++) {
        const a0 = Math.PI + (Math.PI * i) / archCount + 0.012;
        const a1 = Math.PI + (Math.PI * (i + 1)) / archCount - 0.012;

        // Split arch ring into 2 staggered concentric courses for realism
        for (let ring = 0; ring < 2; ring++) {
          const r0 = ring / 2;
          const r1 = (ring + 1) / 2;
          const shift = ring === 1 ? (a1 - a0) * 0.3 : 0;
          const sa0 = Math.max(Math.PI, a0 + shift);
          const sa1 = Math.min(Math.PI * 2, a1 + shift);

          const inX = lerp(innerRx, outerRx, r0) + (ring === 1 ? 1.2 : 0);
          const inY = lerp(innerRy, outerRy, r0) + (ring === 1 ? 1.2 : 0);
          const outX = lerp(innerRx, outerRx, r1) - (ring === 0 ? 1.2 : 0);
          const outY = lerp(innerRy, outerRy, r1) - (ring === 0 ? 1.2 : 0);

          const v = rng();
          const br = Math.round(202 + v * 32 - ring * 10);
          const bg = Math.round(176 + v * 28 - ring * 9);
          const bb = Math.round(140 + v * 24 - ring * 8);

          ctx.fillStyle = `rgb(${br}, ${bg}, ${bb})`;
          ctx.beginPath();
          ctx.ellipse(cx, chamberSpringY, outX, outY, 0, sa0, sa1, false);
          ctx.ellipse(cx, chamberSpringY, inX, inY, 0, sa1, sa0, true);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "rgba(68, 48, 30, 0.45)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // Subtle ceramic fiber insulation seam lining right inside the outer steel jacket
      ctx.fillStyle = "#e8dfd1";
      ctx.fillRect(innerShellLeft, outerSpringY, 5, innerShellBottomY - outerSpringY);
      ctx.fillRect(innerShellRight - 5, outerSpringY, 5, innerShellBottomY - outerSpringY);
      ctx.fillRect(innerShellLeft, innerShellBottomY - 5, innerShellRight - innerShellLeft, 5);

      // Carved side heating-element grooves cut directly into the refractory cutaway walls
      const grooveDepth = clamp(L.wallT * 0.42, 14, 28);
      for (const row of L.elementRows) {
        const gy = row.y - row.grooveH / 2;

        // Left wall recessed groove
        ctx.fillStyle = "#2b1910";
        drawRoundedRect(ctx, chamberLeft - grooveDepth, gy, grooveDepth + 2, row.grooveH, 4);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 224, 184, 0.16)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Right wall recessed groove
        ctx.fillStyle = "#2b1910";
        drawRoundedRect(ctx, chamberRight - 2, gy, grooveDepth + 2, row.grooveH, 4);
        ctx.fill();
        ctx.stroke();
      }

      // Soft heat-darkening / kiln-wash edge gradient near the chamber opening
      const innerEdgeShade = ctx.createRadialGradient(
        cx,
        (chamberCrownY + chamberBottomY) * 0.54,
        Math.min(innerRx, innerRy) * 0.72,
        cx,
        (chamberCrownY + chamberBottomY) * 0.52,
        outerRx * 1.12
      );
      innerEdgeShade.addColorStop(0, "rgba(70, 38, 18, 0.36)");
      innerEdgeShade.addColorStop(0.55, "rgba(48, 28, 16, 0.08)");
      innerEdgeShade.addColorStop(1, "rgba(18, 12, 8, 0.28)");
      ctx.fillStyle = innerEdgeShade;
      ctx.fillRect(innerShellLeft, innerShellCrownY, innerShellRight - innerShellLeft, innerShellBottomY - innerShellCrownY);

      ctx.restore();

      // Crisp chamfered inner refractory edge outlining the cutaway chamber
      traceArchPath(ctx, chamberLeft, chamberRight, chamberSpringY, chamberCrownY, chamberBottomY);
      ctx.strokeStyle = "#3a2518";
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Outer jacket inner lip framing the brick wall
      traceArchPath(ctx, innerShellLeft, innerShellRight, outerSpringY, innerShellCrownY, innerShellBottomY);
      ctx.strokeStyle = "rgba(15, 19, 24, 0.78)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    _drawChamberPlinthAndRails(ctx, L) {
      const { chamberLeft, chamberRight, chamberBottomY, backLeft, backRight, backBottomY } = L;
      const shelfH = clamp(L.kilnH * 0.025, 8, 14);
      const stiltH = clamp(L.kilnH * 0.032, 10, 18);
      const shelfY = backBottomY + (chamberBottomY - backBottomY) * 0.42;

      const sLeft = lerp(backLeft, chamberLeft, 0.32) + 12;
      const sRight = lerp(backRight, chamberRight, 0.32) - 12;

      // Low refractory kiln furniture stilts resting on hearth floor
      const stiltW = clamp((sRight - sLeft) * 0.04, 12, 20);
      for (const sx of [sLeft + stiltW, sRight - stiltW * 2]) {
        ctx.fillStyle = "#544133";
        ctx.fillRect(sx, shelfY + shelfH * 0.6, stiltW, stiltH);
        ctx.strokeStyle = "#261a12";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(sx, shelfY + shelfH * 0.6, stiltW, stiltH);
      }

      // Cordierite kiln shelf slab (kept low so center chamber remains open)
      const slabGrad = ctx.createLinearGradient(0, shelfY - 4, 0, shelfY + shelfH);
      slabGrad.addColorStop(0, "#b89f82");
      slabGrad.addColorStop(0.55, "#8f755a");
      slabGrad.addColorStop(1, "#5c4936");
      ctx.fillStyle = slabGrad;
      drawRoundedRect(ctx, sLeft, shelfY, sRight - sLeft, shelfH, 2);
      ctx.fill();
      ctx.strokeStyle = "#2a1c13";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Top perspective face of the shelf
      ctx.fillStyle = "#c9b398";
      ctx.beginPath();
      ctx.moveTo(sLeft + 10, shelfY - 5);
      ctx.lineTo(sRight - 10, shelfY - 5);
      ctx.lineTo(sRight, shelfY);
      ctx.lineTo(sLeft, shelfY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(42, 28, 19, 0.65)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    /**
     * Draws a helical glowing resistance wire coil between (x0, y) and (x1, y).
     */
    _drawCoil(ctx, x0, x1, y, coilRadius, heat, pulse, isBack) {
      const length = Math.max(8, x1 - x0);
      const turns = Math.max(3, Math.round(length / (coilRadius * 1.15)));
      const effectiveHeat = clamp(heat * (0.94 + pulse * 0.06), 0, 1);

      // Cold oxidized Kanthal wire -> dull cherry red -> vivid orange -> incandescent yellow-white
      const coldWire = [92, 95, 102];
      const cherryWire = [180, 42, 20];
      const orangeWire = [255, 128, 34];
      const hotCore = [255, 238, 178];

      let outerColor;
      let coreColor;
      if (effectiveHeat < 0.35) {
        const k = effectiveHeat / 0.35;
        outerColor = mixRgb(coldWire, cherryWire, k);
        coreColor = mixRgb([125, 128, 134], [220, 72, 28], k);
      } else if (effectiveHeat < 0.72) {
        const k = (effectiveHeat - 0.35) / 0.37;
        outerColor = mixRgb(cherryWire, orangeWire, k);
        coreColor = mixRgb([220, 72, 28], [255, 196, 92], k);
      } else {
        const k = (effectiveHeat - 0.72) / 0.28;
        outerColor = mixRgb(orangeWire, [255, 172, 58], k);
        coreColor = mixRgb([255, 196, 92], hotCore, k);
      }

      // Soft additive radiant halo behind the coil
      if (effectiveHeat > 0.08) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const glowAlpha = (isBack ? 0.16 : 0.26) * Math.pow(effectiveHeat, 1.35);
        const halo = ctx.createLinearGradient(0, y - coilRadius * 2.8, 0, y + coilRadius * 2.8);
        halo.addColorStop(0, "rgba(255, 90, 20, 0)");
        halo.addColorStop(0.5, mixRgba([220, 50, 15], [255, 165, 55], effectiveHeat, glowAlpha));
        halo.addColorStop(1, "rgba(255, 90, 20, 0)");
        ctx.fillStyle = halo;
        ctx.fillRect(x0 - 12, y - coilRadius * 2.8, length + 24, coilRadius * 5.6);
        ctx.restore();
      }

      // Build helical sine-like zig-zag loop path
      const drawWirePath = () => {
        ctx.beginPath();
        const stepW = length / turns;
        ctx.moveTo(x0, y);
        for (let i = 0; i < turns; i++) {
          const sx = x0 + i * stepW;
          const midX = sx + stepW * 0.5;
          const ex = sx + stepW;
          ctx.bezierCurveTo(
            sx + stepW * 0.12,
            y - coilRadius * 1.15,
            midX - stepW * 0.08,
            y - coilRadius * 1.15,
            midX,
            y
          );
          ctx.bezierCurveTo(
            midX + stepW * 0.08,
            y + coilRadius * 1.15,
            ex - stepW * 0.12,
            y + coilRadius * 1.15,
            ex,
            y
          );
        }
      };

      ctx.save();
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      // Back shadow stroke so wire reads as 3D coiled depth
      ctx.strokeStyle = "rgba(18, 8, 4, 0.55)";
      ctx.lineWidth = isBack ? 3.2 : 4.4;
      ctx.translate(0, 1.4);
      drawWirePath();
      ctx.stroke();
      ctx.translate(0, -1.4);

      // Outer heated wire body
      ctx.strokeStyle = outerColor;
      ctx.lineWidth = isBack ? 2.6 : 3.7;
      drawWirePath();
      ctx.stroke();

      // Bright incandescent core center highlight
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = isBack ? 1.15 : 1.7;
      drawWirePath();
      ctx.stroke();

      ctx.restore();
    }

    _drawDynamicGlowAndElements(ctx, L, heat, timeSec) {
      const pulse = Math.sin(timeSec * 1.65) * 0.5 + 0.5;
      const effHeat = clamp(heat, 0, 1);

      // 1. Warm radiant interior wash spilling across the recessed chamber & brick walls
      if (effHeat > 0.04) {
        ctx.save();
        traceArchPath(ctx, L.chamberLeft, L.chamberRight, L.chamberSpringY, L.chamberCrownY, L.chamberBottomY);
        ctx.clip();

        ctx.globalCompositeOperation = "lighter";
        const washAlpha = 0.24 * Math.pow(effHeat, 1.3) * (0.94 + pulse * 0.06);
        const midY = (L.chamberSpringY + L.chamberBottomY) * 0.52;
        const chamberGlow = ctx.createRadialGradient(
          L.cx,
          midY,
          L.chamberWidth * 0.08,
          L.cx,
          midY,
          Math.max(L.chamberWidth, L.chamberBottomY - L.chamberCrownY) * 0.72
        );
        chamberGlow.addColorStop(0, `rgba(255, 138, 48, ${washAlpha * 0.75})`);
        chamberGlow.addColorStop(0.55, `rgba(255, 86, 22, ${washAlpha * 0.55})`);
        chamberGlow.addColorStop(1, "rgba(180, 32, 8, 0)");
        ctx.fillStyle = chamberGlow;
        ctx.fillRect(L.chamberLeft, L.chamberCrownY, L.chamberWidth, L.chamberBottomY - L.chamberCrownY);

        // Extra warm bloom right along left & right side element walls
        for (const sideX of [L.chamberLeft, L.chamberRight]) {
          const wallBloom = ctx.createRadialGradient(
            sideX,
            midY,
            10,
            sideX,
            midY,
            L.chamberWidth * 0.42
          );
          wallBloom.addColorStop(0, `rgba(255, 128, 36, ${washAlpha * 0.95})`);
          wallBloom.addColorStop(1, "rgba(255, 64, 16, 0)");
          ctx.fillStyle = wallBloom;
          ctx.fillRect(L.chamberLeft, L.chamberCrownY, L.chamberWidth, L.chamberBottomY - L.chamberCrownY);
        }

        ctx.restore();
      }

      // 2. Back wall horizontal coiled heating elements (clipped to recessed back wall)
      ctx.save();
      traceArchPath(ctx, L.backLeft, L.backRight, L.backSpringY, L.backCrownY, L.backBottomY);
      ctx.clip();
      for (let i = 0; i < L.backElementRows.length; i++) {
        const row = L.backElementRows[i];
        const rowPulse = Math.sin(timeSec * 1.9 + i * 0.7) * 0.5 + 0.5;
        this._drawCoil(
          ctx,
          L.backLeft + 4,
          L.backRight - 4,
          row.y,
          Math.max(3.5, row.grooveH * 0.34),
          effHeat,
          rowPulse,
          true
        );
      }
      ctx.restore();

      // 3. Cutaway left & right wall heating elements nestled in the side brick grooves
      const grooveDepth = clamp(L.wallT * 0.42, 14, 28);
      for (let i = 0; i < L.elementRows.length; i++) {
        const row = L.elementRows[i];
        const rowPulse = Math.sin(timeSec * 2.1 + i * 0.9) * 0.5 + 0.5;
        const r = Math.max(4.5, row.grooveH * 0.34);

        this._drawCoil(ctx, L.chamberLeft - grooveDepth + 4, L.chamberLeft + 1, row.y, r, effHeat, rowPulse, false);
        this._drawCoil(ctx, L.chamberRight - 1, L.chamberRight + grooveDepth - 4, row.y, r, effHeat, rowPulse, false);

        // Ceramic lead-through insulator pins holding each coil in the groove
        ctx.fillStyle = "#cfc3b0";
        ctx.beginPath();
        ctx.arc(L.chamberLeft - grooveDepth + 3.5, row.y, 2.2, 0, Math.PI * 2);
        ctx.arc(L.chamberRight + grooveDepth - 3.5, row.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Subtle warm bounce light cast onto outer concrete floor in front of kiln
      if (effHeat > 0.06) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const floorGlow = ctx.createRadialGradient(
          L.cx,
          L.floorY + 12,
          L.chamberWidth * 0.08,
          L.cx,
          L.floorY + 12,
          L.kilnW * 0.62
        );
        const fAlpha = 0.14 * Math.pow(effHeat, 1.5) * (0.95 + pulse * 0.05);
        floorGlow.addColorStop(0, `rgba(255, 118, 34, ${fAlpha})`);
        floorGlow.addColorStop(1, "rgba(255, 60, 12, 0)");
        ctx.fillStyle = floorGlow;
        ctx.fillRect(0, L.floorY - 8, L.width, L.floorHeight + 8);
        ctx.restore();
      }

      // 5. Animated junction box amber pilot LED
      if (L.pilotLed) {
        const { x, y, r } = L.pilotLed;
        const ledColor =
          effHeat > 0.08
            ? mixRgb([155, 58, 16], [255, 200, 74], effHeat * (0.88 + pulse * 0.12))
            : "#3a2d22";

        if (effHeat > 0.08) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const ledHalo = ctx.createRadialGradient(x, y, 0.5, x, y, r * 4.2);
          ledHalo.addColorStop(0, `rgba(255, 168, 42, ${0.55 * effHeat})`);
          ledHalo.addColorStop(1, "rgba(255, 100, 16, 0)");
          ctx.fillStyle = ledHalo;
          ctx.beginPath();
          ctx.arc(x, y, r * 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.fillStyle = ledColor;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();

        // Specular glass dot
        ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
        ctx.beginPath();
        ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Very subtle rising heat/kiln-dust motes inside chamber
      if (effHeat > 0.12) {
        ctx.save();
        traceArchPath(ctx, L.chamberLeft, L.chamberRight, L.chamberSpringY, L.chamberCrownY, L.chamberBottomY);
        ctx.clip();
        ctx.globalCompositeOperation = "lighter";

        const chamberH = L.chamberBottomY - L.chamberCrownY;
        for (const m of this._motes) {
          const progress = (m.y + timeSec * m.speed * (0.6 + effHeat * 0.9)) % 1;
          const my = L.chamberBottomY - progress * chamberH;
          const mx =
            L.chamberLeft +
            (m.x + Math.sin(timeSec * m.swayFreq + m.phase) * m.swayAmp) * L.chamberWidth;
          const fade = Math.sin(progress * Math.PI);
          const alpha = m.alpha * fade * Math.pow(effHeat, 1.2) * 0.72;

          ctx.fillStyle = `rgba(255, 198, 106, ${alpha})`;
          ctx.beginPath();
          ctx.arc(mx, my, m.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 7. Subtle outer vignette framing the workshop composition
      const vig = ctx.createRadialGradient(
        L.cx,
        L.height * 0.46,
        Math.min(L.width, L.height) * 0.32,
        L.cx,
        L.height * 0.5,
        Math.max(L.width, L.height) * 0.78
      );
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, "rgba(6, 8, 12, 0.46)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, L.width, L.height);
    }

    /**
     * Renders the complete 2D pottery kiln background onto ctx.
     * @param {CanvasRenderingContext2D} ctx
     * @param {{ width: number, height: number, dpr: number }} metrics
     * @param {{ heatLevel?: number, time?: number }} [options]
     */
    render(ctx, metrics, options = {}) {
      const { width, height, dpr } = metrics;
      const heat = clamp(options.heatLevel ?? 0.78, 0, 1);
      const timeSec = options.time ?? 0;

      this._ensureStaticCache(width, height, dpr);

      ctx.drawImage(this._staticCanvas, 0, 0, width, height);
      this._drawDynamicGlowAndElements(ctx, this._layout, heat, timeSec);
    }
  }

  window.KilnBackground = KilnBackground;
})();
