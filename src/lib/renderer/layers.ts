import type { RenderState } from './types';
import { worldToCanvas, canvasToWorld } from '../math/viewport';
import { magnitude, angleDeg, normalize, add as vecAdd, sub as vecSub } from '../math/vector2d';
import { basisVectors, eigenDecomposition, transformPoint, determinant as matrixDeterminant } from '../math/matrix2x2';

// ── Private helpers ────────────────────────────────────────────

function drawArrow(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  color: string,
  label?: string,
  dashed?: boolean
) {
  const prevDash = ctx.getLineDash();
  if (dashed) {
    ctx.setLineDash([5, 5]);
  }

  // Draw shaft
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.setLineDash(prevDash);

  // Arrowhead: triangular ~10px long, ~6px wide
  const angle = Math.atan2(toY - fromY, toX - fromX);
  const headLen = 10;
  const headWidth = 6;
  const leftAngle = angle + Math.PI / 2 - Math.asin(headWidth / (2 * headLen));
  const rightAngle = angle - Math.PI / 2 + Math.asin(headWidth / (2 * headLen));

  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(
    toX - headLen * Math.cos(angle + 0.4),
    toY - headLen * Math.sin(angle + 0.4)
  );
  ctx.lineTo(
    toX - headLen * Math.cos(angle - 0.4),
    toY - headLen * Math.sin(angle - 0.4)
  );
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  // Label near arrowhead offset by ~12px
  if (label !== undefined) {
    const offsetX = 12 * Math.cos(leftAngle);
    const offsetY = 12 * Math.sin(leftAngle);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(label, toX + offsetX, toY + offsetY);
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ── Draw layers (exported) ─────────────────────────────────────

/** Infinite grid clipped to viewport. */
export function drawGrid(
  ctx: CanvasRenderingContext2D,
  state: RenderState
): void {
  const tl = canvasToWorld({ x: 0, y: 0 }, state.viewport);
  const br = canvasToWorld(
    { x: state.canvasWidth, y: state.canvasHeight },
    state.viewport
  );

  const minX = Math.min(tl.x, br.x);
  const maxX = Math.max(tl.x, br.x);
  const minY = Math.min(tl.y, br.y);
  const maxY = Math.max(tl.y, br.y);

  // Minor grid every 0.5 world units, skip integers
  ctx.strokeStyle = state.canvasTheme?.gridMinor ?? '#2a2a4a';
  ctx.lineWidth = 0.5;

  for (let g = Math.floor(minX / 0.5) * 0.5; g <= maxX + 0.5; g += 0.5) {
    const rounded = Math.round(g);
    if (Math.abs(g - rounded) < 1e-9) continue; // skip integer positions

    const canvasPos = worldToCanvas({ x: g, y: 0 }, state.viewport);
    ctx.beginPath();
    ctx.moveTo(canvasPos.x, 0);
    ctx.lineTo(canvasPos.x, state.canvasHeight);
    ctx.stroke();
  }

  for (let g = Math.floor(minY / 0.5) * 0.5; g <= maxY + 0.5; g += 0.5) {
    const rounded = Math.round(g);
    if (Math.abs(g - rounded) < 1e-9) continue; // skip integer positions

    const canvasPos = worldToCanvas({ x: 0, y: g }, state.viewport);
    ctx.beginPath();
    ctx.moveTo(0, canvasPos.y);
    ctx.lineTo(state.canvasWidth, canvasPos.y);
    ctx.stroke();
  }

  // Major grid every 1 world unit
  ctx.strokeStyle = state.canvasTheme?.gridMajor ?? '#3a3a5a';
  ctx.lineWidth = 1;

  for (let g = Math.floor(minX); g <= Math.ceil(maxX); g++) {
    const canvasPos = worldToCanvas({ x: g, y: 0 }, state.viewport);
    ctx.beginPath();
    ctx.moveTo(canvasPos.x, 0);
    ctx.lineTo(canvasPos.x, state.canvasHeight);
    ctx.stroke();
  }

  for (let g = Math.floor(minY); g <= Math.ceil(maxY); g++) {
    const canvasPos = worldToCanvas({ x: 0, y: g }, state.viewport);
    ctx.beginPath();
    ctx.moveTo(0, canvasPos.y);
    ctx.lineTo(state.canvasWidth, canvasPos.y);
    ctx.stroke();
  }
}

/** X/Y axes with numbered ticks. */
export function drawAxes(
  ctx: CanvasRenderingContext2D,
  state: RenderState
): void {
  const tl = canvasToWorld({ x: 0, y: 0 }, state.viewport);
  const br = canvasToWorld(
    { x: state.canvasWidth, y: state.canvasHeight },
    state.viewport
  );

  const minX = Math.min(tl.x, br.x);
  const maxX = Math.max(tl.x, br.x);
  const minY = Math.min(tl.y, br.y);
  const maxY = Math.max(tl.y, br.y);

  ctx.strokeStyle = state.canvasTheme?.axisColor ?? '#666';
  ctx.lineWidth = 1.5;
  const tickLen = 6; // canvas pixels

  // X axis (world y=0)
  const xAxisCanvasY = worldToCanvas({ x: 0, y: 0 }, state.viewport).y;
  if (xAxisCanvasY >= -20 && xAxisCanvasY <= state.canvasHeight + 20) {
    ctx.beginPath();
    ctx.moveTo(0, xAxisCanvasY);
    ctx.lineTo(state.canvasWidth, xAxisCanvasY);
    ctx.stroke();

    // Ticks along x axis
    for (let g = Math.floor(minX); g <= Math.ceil(maxX); g++) {
      const canvasPos = worldToCanvas({ x: g, y: 0 }, state.viewport);
      ctx.beginPath();
      ctx.moveTo(canvasPos.x, xAxisCanvasY - tickLen / 2);
      ctx.lineTo(canvasPos.x, xAxisCanvasY + tickLen / 2);
      ctx.stroke();

      if (g !== 0) {
        ctx.font = '10px monospace';
        ctx.fillStyle = state.canvasTheme?.tickLabelColor ?? '#aaa';
        ctx.textAlign = 'center';
        ctx.fillText(String(g), canvasPos.x, xAxisCanvasY + 14);
      }
    }
  }

  // Y axis (world x=0)
  const yAxisCanvasX = worldToCanvas({ x: 0, y: 0 }, state.viewport).x;
  if (yAxisCanvasX >= -20 && yAxisCanvasX <= state.canvasWidth + 20) {
    ctx.beginPath();
    ctx.moveTo(yAxisCanvasX, 0);
    ctx.lineTo(yAxisCanvasX, state.canvasHeight);
    ctx.stroke();

    // Ticks along y axis
    for (let g = Math.floor(minY); g <= Math.ceil(maxY); g++) {
      const canvasPos = worldToCanvas({ x: 0, y: g }, state.viewport);
      ctx.beginPath();
      ctx.moveTo(yAxisCanvasX - tickLen / 2, canvasPos.y);
      ctx.lineTo(yAxisCanvasX + tickLen / 2, canvasPos.y);
      ctx.stroke();

      if (g !== 0) {
        ctx.font = '10px monospace';
        ctx.fillStyle = state.canvasTheme?.tickLabelColor ?? '#aaa';
        ctx.textAlign = 'right';
        ctx.fillText(String(g), yAxisCanvasX - 6, canvasPos.y + 3);
      }
    }
  }

  // Origin label "0" in bold
  const originCanvas = worldToCanvas({ x: 0, y: 0 }, state.viewport);
  ctx.font = 'bold 10px monospace';
  ctx.fillStyle = state.canvasTheme?.tickLabelColor ?? '#aaa';
  ctx.textAlign = 'right';
  ctx.fillText('0', originCanvas.x - 6, originCanvas.y + 14);
}

/** Semi-transparent transformed grid overlay when a matrix is active. */
export function drawTransformedGrid(
  ctx: CanvasRenderingContext2D,
  state: RenderState
): void {
  if (!state.activeMatrixId) return;
  const matrix = state.matrices.find((m) => m.id === state.activeMatrixId);
  if (!matrix) return;

  // Hide at extreme zoom or when matrix values are very large — transformed grid becomes visual noise
  const maxVal = Math.max(Math.abs(matrix.a), Math.abs(matrix.b), Math.abs(matrix.c), Math.abs(matrix.d));
  if (state.viewport.scale > 200 || maxVal > 10) return;

  const tl = canvasToWorld({ x: 0, y: 0 }, state.viewport);
  const br = canvasToWorld(
    { x: state.canvasWidth, y: state.canvasHeight },
    state.viewport
  );
  const minX = Math.min(tl.x, br.x) - 1;
  const maxX = Math.max(tl.x, br.x) + 1;
  const minY = Math.min(tl.y, br.y) - 1;
  const maxY = Math.max(tl.y, br.y) + 1;

  const colorWithAlpha = matrix.color + '66';
  ctx.strokeStyle = colorWithAlpha;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);

  // Collect transformed points for integer grid in visible range
  const startI = Math.floor(minX);
  const endI = Math.ceil(maxX);
  const startJ = Math.floor(minY);
  const endJ = Math.ceil(maxY);

  for (let i = startI; i <= endI; i++) {
    for (let j = startJ; j <= endJ; j++) {
      const p00 = transformPoint(matrix, { x: i, y: j });
      const c00 = worldToCanvas(p00, state.viewport);

      // Horizontal edge
      if (i < endI) {
        const p10 = transformPoint(matrix, { x: i + 1, y: j });
        const c10 = worldToCanvas(p10, state.viewport);
        ctx.beginPath();
        ctx.moveTo(c00.x, c00.y);
        ctx.lineTo(c10.x, c10.y);
        ctx.stroke();
      }

      // Vertical edge
      if (j < endJ) {
        const p01 = transformPoint(matrix, { x: i, y: j + 1 });
        const c01 = worldToCanvas(p01, state.viewport);
        ctx.beginPath();
        ctx.moveTo(c00.x, c00.y);
        ctx.lineTo(c01.x, c01.y);
        ctx.stroke();
      }
    }
  }

  ctx.setLineDash([]);
}

/** Draw basis vectors e1', e2' from origin. */
export function drawBasisVectors(
  ctx: CanvasRenderingContext2D,
  state: RenderState
): void {
  if (!state.activeMatrixId) return;
  const matrix = state.matrices.find((m) => m.id === state.activeMatrixId);
  if (!matrix) return;

  const { e1, e2 } = basisVectors(matrix);

  const originC = worldToCanvas({ x: 0, y: 0 }, state.viewport);
  const e1C = worldToCanvas(e1, state.viewport);
  const e2C = worldToCanvas(e2, state.viewport);

  drawArrow(
    ctx,
    originC.x,
    originC.y,
    e1C.x,
    e1C.y,
    '#22c55e',
    "e1'"
  );
  drawArrow(
    ctx,
    originC.x,
    originC.y,
    e2C.x,
    e2C.y,
    '#3b82f6',
    "e2'"
  );
}

/** Draw eigenvectors as dashed arrows for real eigenpairs. */
export function drawEigenvectors(
  ctx: CanvasRenderingContext2D,
  state: RenderState
): void {
  // Respect visibility toggle — hide eigenvectors when toggled off
  if (!state.showEigenvectors) return;
  if (!state.activeMatrixId) return;
  const matrix = state.matrices.find((m) => m.id === state.activeMatrixId);
  if (!matrix) return;

  const eigen = eigenDecomposition(matrix);
  if (eigen.real.length === 0) return;

  const originC = worldToCanvas({ x: 0, y: 0 }, state.viewport);

  for (const ep of eigen.real) {
    const dir = normalize(ep.vector);
    // Scale to ~2 units from origin in world space
    const scaled = { x: dir.x * 2, y: dir.y * 2 };
    const headC = worldToCanvas(scaled, state.viewport);

    drawArrow(
      ctx,
      originC.x,
      originC.y,
      headC.x,
      headC.y,
      matrix.color + 'aa',
      'λ=' + ep.value.toFixed(2),
      true // dashed
    );
  }
}

/** Draw user vectors and computed result vectors. */
export function drawVectors(
  ctx: CanvasRenderingContext2D,
  state: RenderState
): void {
  const originC = worldToCanvas({ x: 0, y: 0 }, state.viewport);
  const arrowLen = 10;

  // Draw user vectors first (behind computed results)
  for (const v of state.vectors) {
    const headC = worldToCanvas({ x: v.x, y: v.y }, state.viewport);

    drawArrow(
      ctx,
      originC.x,
      originC.y,
      headC.x,
      headC.y,
      v.color,
      v.name
    );

    // Drag ring at the vector head
    const isDragging = state.draggingVectorId === v.id;
    const isHovered = state.hoveredVectorId === v.id;
    let opacity = 0.4;
    if (isDragging) {
      opacity = 1;
    } else if (isHovered) {
      opacity = 0.8;
    }

    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.arc(headC.x, headC.y, 8, 0, Math.PI * 2);
    ctx.strokeStyle = v.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (isDragging) {
      ctx.fillStyle = v.color + '33'; // slight fill color on drag
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Draw computed result vectors semi-transparently
  for (const cr of state.computedResults) {
    const headC = worldToCanvas(cr.vector, state.viewport);
    const alphaColor = cr.color + 'aa';

    drawArrow(
      ctx,
      originC.x,
      originC.y,
      headC.x,
      headC.y,
      alphaColor,
      cr.label
    );
  }
}

/** Draw tooltip info box for hovered vector. */
export function drawTooltips(
  ctx: CanvasRenderingContext2D,
  state: RenderState
): void {
  if (!state.hoveredVectorId) return;
  const v = state.vectors.find((vec) => vec.id === state.hoveredVectorId);
  if (!v) return;

  const vec = { x: v.x, y: v.y };
  const mag = magnitude(vec);
  const ang = angleDeg(vec);

  // Three lines of text
  const line1 = `(${v.x.toFixed(2)}, ${v.y.toFixed(2)})`;
  const line2 = `‖${v.name}‖ = ${mag.toFixed(3)}`;
  const line3 = `θ = ${ang.toFixed(2)}°`;

  // Measure text to size box
  ctx.font = '12px sans-serif';
  const tw1 = ctx.measureText(line1).width;
  const tw2 = ctx.measureText(line2).width;
  const tw3 = ctx.measureText(line3).width;
  const maxTw = Math.max(tw1, tw2, tw3);

  const padding = 8;
  const lineHeight = 16;
  const boxW = maxTw + padding * 2;
  const boxH = lineHeight * 3 + padding * 2;

  // Position: default is to the right of the arrowhead
  let headC = worldToCanvas(vec, state.viewport);
  let boxX = headC.x + 14;
  let boxY = headC.y - 14;

  // Auto-position: if near right edge, show to the left instead
  if (boxX + boxW > state.canvasWidth) {
    boxX = headC.x - boxW - 14;
  }
  // If near top edge, move down
  if (boxY < 0) {
    boxY = 5;
  }
  // If near bottom edge, move up
  if (boxY + boxH > state.canvasHeight) {
    boxY = headC.y - boxH - 14;
  }

  // Draw box background
  ctx.globalAlpha = 0.92;
  roundRect(ctx, boxX, boxY, boxW, boxH, 6);
  ctx.fillStyle = state.canvasTheme?.tooltipBg ?? '#1a1a2e';
  ctx.fill();
  ctx.strokeStyle = v.color;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Draw text lines
  ctx.font = '12px sans-serif';
  ctx.fillStyle = state.canvasTheme?.tooltipText ?? '#eee';
  ctx.textAlign = 'left';
  ctx.fillText(line1, boxX + padding, boxY + lineHeight - 1);
  ctx.fillText(line2, boxX + padding, boxY + lineHeight * 2 - 1);
  ctx.fillText(line3, boxX + padding, boxY + lineHeight * 3 - 1);
}
