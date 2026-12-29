(function () {
  const canvasEl = document.getElementById("rheostat-canvas");
  const metricsEl = document.getElementById("canvas-metrics");

  if (!canvasEl) return;

  function drawGrid(ctx, width, height, step = 32) {
    ctx.beginPath();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;

    for (let x = step; x < width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }

    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }

    ctx.stroke();
  }

  function drawCrosshair(ctx, width, height) {
    const cx = Math.round(width / 2) + 0.5;
    const cy = Math.round(height / 2) + 0.5;

    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, height);
    ctx.moveTo(0, cy);
    ctx.lineTo(width, cy);
    ctx.stroke();
    ctx.restore();
  }

  function renderScene(ctx, { width, height, dpr }) {
    drawGrid(ctx, width, height, 32);
    drawCrosshair(ctx, width, height);

    const cx = width / 2;
    const cy = height / 2;
    const boxWidth = Math.min(width - 40, 360);
    const boxHeight = Math.min(height - 40, 120);

    if (boxWidth <= 80 || boxHeight <= 60) return;

    const x = cx - boxWidth / 2;
    const y = cy - boxHeight / 2;

    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.strokeStyle = "#0f766e";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, boxWidth, boxHeight, 10);
    } else {
      ctx.rect(x, y, boxWidth, boxHeight);
    }
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#0f172a";
    ctx.font = '600 16px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText("Ceramic Rheostat Canvas Ready", cx, cy - 12);

    ctx.fillStyle = "#475569";
    ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(`${width} × ${height} px  •  DPR ${dpr}`, cx, cy + 16);
  }

  function updateMetrics({ width, height, dpr }) {
    if (!metricsEl) return;
    metricsEl.textContent = `${width} × ${height} px @ ${dpr}x`;
  }

  window.rheostatCanvas = new window.ResponsiveCanvas(canvasEl, {
    maxDpr: 2,
    onResize: updateMetrics,
    onRender: renderScene,
  });
})();
