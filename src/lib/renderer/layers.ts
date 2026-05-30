import type { RenderState } from './types';
import { worldToCanvas, canvasToWorld } from '../math/viewport';
import { magnitude, angleDeg, normalize } from '../math/vector2d';
import {
  basisVectors,
  eigenDecomposition,
  transformPoint,
  determinant as matrixDeterminant,
  inverse,
} from '../math/matrix2x2';
import { orthonormalize } from '../math/gram-schmidt';
import { svd2x2 } from '../math/svd';
import { fitLine } from '../math/least-squares';
import { niceStep } from './grid/niceStep';

// ── Private helpers ────────────────────────────────────────────

/** Resolve which matrix to use: active matrix if set, otherwise first available. */
function resolveMatrix(state: RenderState): ReturnType<typeof state.matrices.find> {
  if (state.activeMatrixId) {
    return state.matrices.find((m) => m.id === state.activeMatrixId);
  }
  return state.matrices.length > 0 ? state.matrices[0] : undefined;
}

// ── Label collision avoidance accumulator ─────────────────────
// Tracks placed label bounding boxes so drawArrow can nudge overlapping labels

interface PlacedLabel {
  x: number;
  y: number;
  w: number;
  h: number;
}

const LABEL_PAD = 4; // px padding around each label for collision checks

function labelsOverlap(a: PlacedLabel, b: PlacedLabel): boolean {
  return (
    a.x - LABEL_PAD < b.x + b.w + LABEL_PAD &&
    a.x + a.w + LABEL_PAD > b.x - LABEL_PAD &&
    a.y - LABEL_PAD < b.y + b.h + LABEL_PAD &&
    a.y + a.h + LABEL_PAD > b.y - LABEL_PAD
  );
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  color: string,
  label?: string,
  dashed?: boolean,
  fontStyle?: string,
  labelOffset?: number,
  placedLabels?: PlacedLabel[]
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
  ctx.lineTo(toX - headLen * Math.cos(angle + 0.4), toY - headLen * Math.sin(angle + 0.4));
  ctx.lineTo(toX - headLen * Math.cos(angle - 0.4), toY - headLen * Math.sin(angle - 0.4));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  // Label near arrowhead with collision avoidance
  if (label !== undefined) {
    const dist = labelOffset ?? 15;
    ctx.font = fontStyle || 'bold 15px sans-serif';
    const textW = ctx.measureText(label).width;
    const textH = 17; // approximate line height for 15px font

    // Start at default offset position
    let lx = toX + dist * Math.cos(leftAngle);
    let ly = toY + dist * Math.sin(leftAngle);

    // Nudge along the vector direction if overlapping with placed labels
    if (placedLabels) {
      const nudgeDir = { x: Math.cos(angle), y: Math.sin(angle) };
      const nudgeStep = 8; // px per nudge step
      const maxNudges = 6;
      for (let n = 0; n < maxNudges; n++) {
        const candidate: PlacedLabel = { x: lx, y: ly - textH * 0.7, w: textW, h: textH };
        const overlaps = placedLabels.some((pl) => labelsOverlap(candidate, pl));
        if (!overlaps) break;
        lx += nudgeDir.x * nudgeStep;
        ly += nudgeDir.y * nudgeStep;
      }
    }

    ctx.fillStyle = color;
    ctx.fillText(label, lx, ly);

    // Record this label's bounding box for future collision checks
    if (placedLabels) {
      placedLabels.push({ x: lx, y: ly - textH * 0.7, w: textW, h: textH });
    }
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
export function drawGrid(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const tl = canvasToWorld({ x: 0, y: 0 }, state.viewport);
  const br = canvasToWorld({ x: state.canvasWidth, y: state.canvasHeight }, state.viewport);

  const minX = Math.min(tl.x, br.x);
  const maxX = Math.max(tl.x, br.x);
  const minY = Math.min(tl.y, br.y);
  const maxY = Math.max(tl.y, br.y);

  // Minor grid: batch all lines into single path
  ctx.strokeStyle = state.canvasTheme?.gridMinor ?? '#222';
  ctx.lineWidth = 1;
  ctx.beginPath();

  const majorStep = niceStep(state.viewport.scale, 70);
  const minorStep =
    majorStep /
    (Math.round(majorStep / Math.pow(10, Math.floor(Math.log10(majorStep)))) === 2 ? 4 : 5);

  for (let g = Math.floor(minX / minorStep) * minorStep; g <= maxX + minorStep; g += minorStep) {
    if (Math.abs(g - Math.round(g / majorStep) * majorStep) < 1e-9) continue;
    const canvasX = worldToCanvas({ x: g, y: 0 }, state.viewport).x;
    ctx.moveTo(canvasX, 0);
    ctx.lineTo(canvasX, state.canvasHeight);
  }
  for (let g = Math.floor(minY / minorStep) * minorStep; g <= maxY + minorStep; g += minorStep) {
    if (Math.abs(g - Math.round(g / majorStep) * majorStep) < 1e-9) continue;
    const canvasY = worldToCanvas({ x: 0, y: g }, state.viewport).y;
    ctx.moveTo(0, canvasY);
    ctx.lineTo(state.canvasWidth, canvasY);
  }
  ctx.stroke(); // Single stroke call for all minor grid lines

  // Major grid: batch into single path
  ctx.strokeStyle = state.canvasTheme?.gridMajor ?? '#343434';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let g = Math.floor(minX / majorStep) * majorStep; g <= maxX + majorStep; g += majorStep) {
    const canvasX = worldToCanvas({ x: g, y: 0 }, state.viewport).x;
    ctx.moveTo(canvasX, 0);
    ctx.lineTo(canvasX, state.canvasHeight);
  }
  for (let g = Math.floor(minY / majorStep) * majorStep; g <= maxY + majorStep; g += majorStep) {
    const canvasY = worldToCanvas({ x: 0, y: g }, state.viewport).y;
    ctx.moveTo(0, canvasY);
    ctx.lineTo(state.canvasWidth, canvasY);
  }
  ctx.stroke(); // Single stroke call for all major grid lines
}

/** X/Y axes with numbered ticks. */
export function drawAxes(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const tl = canvasToWorld({ x: 0, y: 0 }, state.viewport);
  const br = canvasToWorld({ x: state.canvasWidth, y: state.canvasHeight }, state.viewport);

  const minX = Math.min(tl.x, br.x);
  const maxX = Math.max(tl.x, br.x);
  const minY = Math.min(tl.y, br.y);
  const maxY = Math.max(tl.y, br.y);

  ctx.strokeStyle = state.canvasTheme?.axisColor ?? '#666';
  ctx.lineWidth = 1.5;
  const tickLen = 6; // canvas pixels

  const step = niceStep(state.viewport.scale, 55); // 55px between labels

  // X axis (world y=0)
  const xAxisCanvasY = worldToCanvas({ x: 0, y: 0 }, state.viewport).y;
  if (xAxisCanvasY >= -20 && xAxisCanvasY <= state.canvasHeight + 20) {
    ctx.beginPath();
    ctx.moveTo(0, xAxisCanvasY);
    ctx.lineTo(state.canvasWidth, xAxisCanvasY);
    ctx.stroke();

    // Ticks along x axis
    for (let g = Math.floor(minX / step) * step; g <= maxX + step; g += step) {
      if (Math.abs(g) < 1e-9) continue; // Skip 0

      const canvasPos = worldToCanvas({ x: g, y: 0 }, state.viewport);
      ctx.beginPath();
      ctx.moveTo(canvasPos.x, xAxisCanvasY - tickLen / 2);
      ctx.lineTo(canvasPos.x, xAxisCanvasY + tickLen / 2);
      ctx.stroke();

      ctx.font = '10px monospace';
      ctx.fillStyle = state.canvasTheme?.tickLabelColor ?? '#aaa';
      ctx.textAlign = 'center';

      // Format number to avoid long decimals
      const label = parseFloat(g.toPrecision(10)).toString();
      ctx.fillText(label, canvasPos.x, xAxisCanvasY + 14);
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
    for (let g = Math.floor(minY / step) * step; g <= maxY + step; g += step) {
      if (Math.abs(g) < 1e-9) continue; // Skip 0

      const canvasPos = worldToCanvas({ x: 0, y: g }, state.viewport);
      ctx.beginPath();
      ctx.moveTo(yAxisCanvasX - tickLen / 2, canvasPos.y);
      ctx.lineTo(yAxisCanvasX + tickLen / 2, canvasPos.y);
      ctx.stroke();

      ctx.font = '10px monospace';
      ctx.fillStyle = state.canvasTheme?.tickLabelColor ?? '#aaa';
      ctx.textAlign = 'right';

      const label = parseFloat(g.toPrecision(10)).toString();
      ctx.fillText(label, yAxisCanvasX - 6, canvasPos.y + 3);
    }
  }

  // Origin label "0" in bold
  const originCanvas = worldToCanvas({ x: 0, y: 0 }, state.viewport);
  ctx.font = 'bold 10px monospace';
  ctx.fillStyle = state.canvasTheme?.tickLabelColor ?? '#aaa';
  ctx.textAlign = 'right';
  ctx.fillText('0', originCanvas.x - 6, originCanvas.y + 14);
}

/** Semi-transparent transformed grid overlay — controlled by its own visibility toggle. */
export function drawTransformedGrid(ctx: CanvasRenderingContext2D, state: RenderState): void {
  if (!state.visualizerStates?.transformedGrid) return;
  // Use interpolated matrix during animation, fall back to static matrix
  const matrix = state.interpolatedMatrix ?? resolveMatrix(state);
  if (!matrix) return;

  // Hide when matrix values are very large — transformed grid becomes visual noise
  const maxVal = Math.max(
    Math.abs(matrix.a),
    Math.abs(matrix.b),
    Math.abs(matrix.c),
    Math.abs(matrix.d)
  );
  if (maxVal > 10) return;

  // ── Singularity thresholds ────────────────────────────────────────
  const det = matrixDeterminant(matrix);
  const absDet = Math.abs(det);
  const SINGULARITY_THRESHOLD = 0.3; // below this, start thinning grid lines
  const MIN_ABS_DET = 0.01;          // below this, only draw image direction
  const SUBPIXEL_EPSILON_SQ = 4;      // (2px)² — skip lines shorter than 2 canvas pixels
  const MAX_GRID_LINES = 200; // cap total lines to prevent lag near singularity

  const tl = canvasToWorld({ x: 0, y: 0 }, state.viewport);
  const br = canvasToWorld({ x: state.canvasWidth, y: state.canvasHeight }, state.viewport);
  const vpMinX = Math.min(tl.x, br.x);
  const vpMaxX = Math.max(tl.x, br.x);
  const vpMinY = Math.min(tl.y, br.y);
  const vpMaxY = Math.max(tl.y, br.y);

  // ── Layer 3: Singular-state visual replacement ────────────────
  // When the matrix is essentially singular, draw only the image (range) direction
  // instead of a full grid that would collapse to a line/point.
  if (absDet <= MIN_ABS_DET) {
    const col1Mag = Math.sqrt(matrix.a * matrix.a + matrix.c * matrix.c);
    const col2Mag = Math.sqrt(matrix.b * matrix.b + matrix.d * matrix.d);
    let imageDir: { x: number; y: number } | null = null;
    if (col1Mag > 1e-10) {
      imageDir = { x: matrix.a / col1Mag, y: matrix.c / col1Mag };
    } else if (col2Mag > 1e-10) {
      imageDir = { x: matrix.b / col2Mag, y: matrix.d / col2Mag };
    }
    if (imageDir) {
      const colorWithAlpha = matrix.color + '66';
      ctx.strokeStyle = colorWithAlpha;
      ctx.lineWidth = 1.5;
      const scale = Math.max(vpMaxX - vpMinX, vpMaxY - vpMinY) * 2;
      const startP = worldToCanvas(
        { x: -imageDir.x * scale, y: -imageDir.y * scale },
        state.viewport
      );
      const endP = worldToCanvas(
        { x: imageDir.x * scale, y: imageDir.y * scale },
        state.viewport
      );
      ctx.beginPath();
      ctx.moveTo(startP.x, startP.y);
      ctx.lineTo(endP.x, endP.y);
      ctx.stroke();
    }
    return;
  }

  let minX, maxX, minY, maxY;
  const inv = inverse(matrix);

  if (inv) {
    // Transform viewport corners back to original space to find required grid bounds
    const corners = [
      { x: vpMinX, y: vpMinY },
      { x: vpMaxX, y: vpMinY },
      { x: vpMaxX, y: vpMaxY },
      { x: vpMinX, y: vpMaxY },
    ].map((p) => transformPoint(inv, p));

    minX = Math.min(...corners.map((c) => c.x));
    maxX = Math.max(...corners.map((c) => c.x));
    minY = Math.min(...corners.map((c) => c.y));
    maxY = Math.max(...corners.map((c) => c.y));
  } else {
    // ── Layer 4: Bounded fallback for singular matrices ───────────
    // Use 50% expansion instead of doubling to avoid excessive grid lines
    const w = vpMaxX - vpMinX;
    const h = vpMaxY - vpMinY;
    minX = vpMinX - w * 0.5;
    maxX = vpMaxX + w * 0.5;
    minY = vpMinY - h * 0.5;
    maxY = vpMaxY + h * 0.5;
  }

  const colorWithAlpha = matrix.color + '66';
  ctx.strokeStyle = colorWithAlpha;
  ctx.lineWidth = 1;

  // ── Layer 1: Determinant-aware grid density ───────────────
  // Scale step inversely with |det| near singularity to reduce line count
  let effectiveStep = niceStep(state.viewport.scale, 55);
  if (absDet < SINGULARITY_THRESHOLD) {
    const scaleFactor = Math.max(1, SINGULARITY_THRESHOLD / absDet);
    effectiveStep = effectiveStep * scaleFactor;
  }

  const startI = Math.floor(minX / effectiveStep) * effectiveStep;
  const endI = Math.ceil(maxX / effectiveStep) * effectiveStep;
  const startJ = Math.floor(minY / effectiveStep) * effectiveStep;
  const endJ = Math.ceil(maxY / effectiveStep) * effectiveStep;

  // We draw lines that span the calculated domain. Add a little padding to make
  // sure the lines reach completely off-screen after transformation.
  const paddingI = Math.max(effectiveStep, (endI - startI) * 0.1);
  const paddingJ = Math.max(effectiveStep, (endJ - startJ) * 0.1);
  const lineStartI = startI - paddingI;
  const lineEndI = endI + paddingI;
  const lineStartJ = startJ - paddingJ;
  const lineEndJ = endJ + paddingJ;

  let lineCount = 0;
  ctx.beginPath();

  // ── Layer 2: Sub-pixel degenerate line culling ──────────────
  // Vertical lines of the original grid (x = i)
  for (let i = startI; i <= endI + effectiveStep * 0.1 && lineCount < MAX_GRID_LINES; i += effectiveStep) {
    const p1 = transformPoint(matrix, { x: i, y: lineStartJ });
    const p2 = transformPoint(matrix, { x: i, y: lineEndJ });
    const c1 = worldToCanvas(p1, state.viewport);
    const c2 = worldToCanvas(p2, state.viewport);
    const dx = c2.x - c1.x;
    const dy = c2.y - c1.y;
    if (dx * dx + dy * dy < SUBPIXEL_EPSILON_SQ) continue;
    ctx.moveTo(c1.x, c1.y);
    ctx.lineTo(c2.x, c2.y);
    lineCount++;
  }

  // Horizontal lines of the original grid (y = j)
  for (let j = startJ; j <= endJ + effectiveStep * 0.1 && lineCount < MAX_GRID_LINES; j += effectiveStep) {
    const p1 = transformPoint(matrix, { x: lineStartI, y: j });
    const p2 = transformPoint(matrix, { x: lineEndI, y: j });
    const c1 = worldToCanvas(p1, state.viewport);
    const c2 = worldToCanvas(p2, state.viewport);
    const dx = c2.x - c1.x;
    const dy = c2.y - c1.y;
    if (dx * dx + dy * dy < SUBPIXEL_EPSILON_SQ) continue;
    ctx.moveTo(c1.x, c1.y);
    ctx.lineTo(c2.x, c2.y);
    lineCount++;
  }

  ctx.stroke(); // Single stroke call for all grid lines
}

/** Draw basis vectors e1', e2' from origin. */
export function drawBasisVectors(ctx: CanvasRenderingContext2D, state: RenderState): void {
  if (!state.visualizerStates?.basisVectors) return;
  const matrix = state.interpolatedMatrix ?? resolveMatrix(state);
  if (!matrix) return;

  const { e1, e2 } = basisVectors(matrix);

  const originC = worldToCanvas({ x: 0, y: 0 }, state.viewport);
  const e1C = worldToCanvas(e1, state.viewport);
  const e2C = worldToCanvas(e2, state.viewport);

  // Use smaller font (14px) and negative offset for î to move it above the x-axis tick labels
  drawArrow(
    ctx,
    originC.x,
    originC.y,
    e1C.x,
    e1C.y,
    '#888888',
    'î',
    false,
    'bold 14px sans-serif',
    -14
  );
  drawArrow(
    ctx,
    originC.x,
    originC.y,
    e2C.x,
    e2C.y,
    '#888888',
    'ĵ',
    false,
    'bold 14px sans-serif',
    14
  );
}

/** Draw eigenvectors as dashed arrows for real eigenpairs. */
export function drawEigenvectors(ctx: CanvasRenderingContext2D, state: RenderState): void {
  // Respect visibility toggle — hide eigenvectors when toggled off
  if (!state.visualizerStates?.eigenvectors) return;
  const matrix = state.interpolatedMatrix ?? resolveMatrix(state);
  if (!matrix) return;

  // Use pre-computed eigenResult if available
  const eigen = state.eigenResult ?? eigenDecomposition(matrix);
  if (eigen.real.length === 0) return;

  const originC = worldToCanvas({ x: 0, y: 0 }, state.viewport);

  const subscripts = ['₁', '₂', '₃'];
  for (let i = 0; i < eigen.real.length; i++) {
    const ep = eigen.real[i];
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
      '#FF69B4aa',
      'λ' + (subscripts[i] || ''),
      true // dashed
    );
  }
}

/** Draw user vectors and computed result vectors. */
export function drawVectors(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const originC = worldToCanvas({ x: 0, y: 0 }, state.viewport);
  const arrowLen = 10;

  // Accumulate placed labels for collision avoidance across all vectors
  const placedLabels: PlacedLabel[] = [];

  // Draw user vectors first (behind computed results)
  for (const v of state.vectors) {
    // Skip hidden vectors
    if ((v as any).visible === false) continue;
    const headC = worldToCanvas({ x: v.x, y: v.y }, state.viewport);

    drawArrow(
      ctx,
      originC.x,
      originC.y,
      headC.x,
      headC.y,
      v.color,
      v.name,
      undefined,
      undefined,
      undefined,
      placedLabels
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
      cr.label,
      undefined,
      undefined,
      undefined,
      placedLabels
    );
  }

  // Draw extra transient visuals from the animation engine (e.g. sliding Vector B)
  if (state.extraDrawables) {
    for (const ed of state.extraDrawables) {
      const tailC = worldToCanvas(ed.tail, state.viewport);
      const headC = worldToCanvas(ed.head, state.viewport);
      const prevAlpha = ctx.globalAlpha;
      if (ed.opacity !== undefined && ed.opacity < 1) {
        ctx.globalAlpha = prevAlpha * ed.opacity;
      }
      drawArrow(
        ctx,
        tailC.x,
        tailC.y,
        headC.x,
        headC.y,
        ed.color + 'cc',
        ed.label,
        ed.dashed,
        undefined,
        undefined,
        placedLabels
      );
      ctx.globalAlpha = prevAlpha;
    }
  }
}

/** Draw tooltip info box for hovered vector. */
export function drawTooltips(ctx: CanvasRenderingContext2D, state: RenderState): void {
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
  ctx.font = '14px sans-serif';
  const tw1 = ctx.measureText(line1).width;
  const tw2 = ctx.measureText(line2).width;
  const tw3 = ctx.measureText(line3).width;
  const maxTw = Math.max(tw1, tw2, tw3);

  const padding = 8;
  const lineHeight = 16;
  const boxW = maxTw + padding * 2;
  const boxH = lineHeight * 3 + padding * 2;

  // Position: default is to the right of the arrowhead
  const headC = worldToCanvas(vec, state.viewport);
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
  ctx.font = '14px sans-serif';
  ctx.fillStyle = state.canvasTheme?.tooltipText ?? '#eee';
  ctx.textAlign = 'left';
  ctx.fillText(line1, boxX + padding, boxY + lineHeight - 1);
  ctx.fillText(line2, boxX + padding, boxY + lineHeight * 2 - 1);
  ctx.fillText(line3, boxX + padding, boxY + lineHeight * 3 - 1);
}

// ── Advanced Visualizers ───────────────────────────────────────

/** Draw Determinant Area */
export function drawDeterminant(ctx: CanvasRenderingContext2D, state: RenderState): void {
  if (!state.visualizerStates?.determinant) return;
  const matrix = state.interpolatedMatrix ?? resolveMatrix(state);
  if (!matrix) return;

  const origin = worldToCanvas({ x: 0, y: 0 }, state.viewport);
  const p1 = worldToCanvas({ x: matrix.a, y: matrix.c }, state.viewport);
  const p2 = worldToCanvas({ x: matrix.a + matrix.b, y: matrix.c + matrix.d }, state.viewport);
  const p3 = worldToCanvas({ x: matrix.b, y: matrix.d }, state.viewport);

  ctx.beginPath();
  ctx.moveTo(origin.x, origin.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.closePath();

  ctx.fillStyle = matrix.color + '44';
  ctx.fill();
  ctx.strokeStyle = matrix.color;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Draw Span Shading */
export function drawSpanShading(ctx: CanvasRenderingContext2D, state: RenderState): void {
  if (!state.visualizerStates?.spanShading) return;
  if (state.vectors.length < 2) return;

  const args = state.visualizerArgs?.['spanShading'];
  const v1 = args?.[0]
    ? state.vectors.find((v) => v.id === args[0]) || state.vectors[0]
    : state.vectors[0];
  const v2 = args?.[1]
    ? state.vectors.find((v) => v.id === args[1]) || state.vectors[1] || state.vectors[0]
    : state.vectors[1] || state.vectors[0];
  if (!v1 || !v2) return;

  const origin = worldToCanvas({ x: 0, y: 0 }, state.viewport);
  const pp1 = worldToCanvas({ x: v1.x, y: v1.y }, state.viewport);
  const pp2 = worldToCanvas({ x: v1.x + v2.x, y: v1.y + v2.y }, state.viewport);
  const pp3 = worldToCanvas({ x: v2.x, y: v2.y }, state.viewport);

  ctx.beginPath();
  ctx.moveTo(origin.x, origin.y);
  ctx.lineTo(pp1.x, pp1.y);
  ctx.lineTo(pp2.x, pp2.y);
  ctx.lineTo(pp3.x, pp3.y);
  ctx.closePath();

  ctx.fillStyle = '#9b59b644';
  ctx.fill();
  ctx.strokeStyle = '#9b59b6';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Draw Gram-Schmidt */
export function drawGramSchmidt(ctx: CanvasRenderingContext2D, state: RenderState): void {
  if (!state.visualizerStates?.gramSchmidt) return;
  if (state.vectors.length < 2) return;

  // Use pre-computed basis if available
  const basis =
    state.gramSchmidtBasis ??
    orthonormalize([
      { x: state.vectors[0].x, y: state.vectors[0].y },
      { x: state.vectors[1].x, y: state.vectors[1].y },
    ]);

  const originC = worldToCanvas({ x: 0, y: 0 }, state.viewport);

  basis.forEach((v, i) => {
    const headC = worldToCanvas(v, state.viewport);
    drawArrow(ctx, originC.x, originC.y, headC.x, headC.y, '#eab308', 'u' + (i + 1), true);
  });
}

/** Draw SVD */
export function drawSVD(ctx: CanvasRenderingContext2D, state: RenderState): void {
  if (!state.visualizerStates?.svd) return;
  const matrix = state.interpolatedMatrix ?? resolveMatrix(state);
  if (!matrix) return;

  // Use pre-computed SVD if available
  const svd = state.svdResult ?? svd2x2(matrix);
  const originC = worldToCanvas({ x: 0, y: 0 }, state.viewport);

  const u1 = { x: svd.U.a, y: svd.U.c };
  const u2 = { x: svd.U.b, y: svd.U.d };

  const scaledU1 = { x: u1.x * svd.singularValues[0], y: u1.y * svd.singularValues[0] };
  const scaledU2 = { x: u2.x * svd.singularValues[1], y: u2.y * svd.singularValues[1] };

  const head1 = worldToCanvas(scaledU1, state.viewport);
  const head2 = worldToCanvas(scaledU2, state.viewport);

  drawArrow(ctx, originC.x, originC.y, head1.x, head1.y, '#f97316', 'σ₁u₁', true);
  drawArrow(ctx, originC.x, originC.y, head2.x, head2.y, '#d946ef', 'σ₂u₂', true);
}

// ── Kernel / Image Visualizer ───────────────────────────────────

/** Draw Kernel (Null Space) and Image (Range) for singular matrices */
export function drawKernelImage(ctx: CanvasRenderingContext2D, state: RenderState): void {
  if (!state.visualizerStates?.kernelImage) return;
  const matrix = state.interpolatedMatrix ?? resolveMatrix(state);
  if (!matrix) return;

  const det = matrixDeterminant(matrix);
  const isSingular = Math.abs(det) < 1e-10;

  // Only show kernel/image for singular matrices
  if (!isSingular) return;

  const { a, b, c, d } = matrix;

  // Compute kernel direction (null space): solve A·v = 0
  // For rank 1: kernel is perpendicular to rows
  let kernelDir: { x: number; y: number } | null = null;
  if (Math.abs(a) > Math.abs(b)) {
    kernelDir = normalize({ x: b, y: -a });
  } else if (Math.abs(b) > 1e-10) {
    kernelDir = normalize({ x: b, y: -a });
  } else if (Math.abs(c) > Math.abs(d)) {
    kernelDir = normalize({ x: d, y: -c });
  } else if (Math.abs(d) > 1e-10) {
    kernelDir = normalize({ x: d, y: -c });
  }

  // Compute image direction (column space)
  let imageDir: { x: number; y: number } | null = null;
  const col1Mag = Math.sqrt(a * a + c * c);
  const col2Mag = Math.sqrt(b * b + d * d);

  if (col1Mag > 1e-10) {
    imageDir = { x: a / col1Mag, y: c / col1Mag };
  } else if (col2Mag > 1e-10) {
    imageDir = { x: b / col2Mag, y: d / col2Mag };
  }

  // Draw kernel line (null space) - vectors that map to zero
  if (kernelDir) {
    const kernelScale = 2.5;
    const kernelStart = worldToCanvas(
      { x: -kernelDir.x * kernelScale, y: -kernelDir.y * kernelScale },
      state.viewport
    );
    const kernelEnd = worldToCanvas(
      { x: kernelDir.x * kernelScale, y: kernelDir.y * kernelScale },
      state.viewport
    );

    ctx.beginPath();
    ctx.moveTo(kernelStart.x, kernelStart.y);
    ctx.lineTo(kernelEnd.x, kernelEnd.y);
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowheads
    const angle = Math.atan2(kernelEnd.y - kernelStart.y, kernelEnd.x - kernelStart.x);
    drawArrowhead(ctx, kernelEnd.x, kernelEnd.y, angle, '#e74c3c');
    drawArrowhead(ctx, kernelStart.x, kernelStart.y, angle + Math.PI, '#e74c3c');

    // Label
    ctx.fillStyle = '#e74c3c';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Kernel (Null)', kernelEnd.x + 5, kernelEnd.y);
  }

  // Draw image line (range) - where outputs live
  if (imageDir) {
    const imageScale = 2.5;
    const imageStart = worldToCanvas(
      { x: -imageDir.x * imageScale, y: -imageDir.y * imageScale },
      state.viewport
    );
    const imageEnd = worldToCanvas(
      { x: imageDir.x * imageScale, y: imageDir.y * imageScale },
      state.viewport
    );

    ctx.beginPath();
    ctx.moveTo(imageStart.x, imageStart.y);
    ctx.lineTo(imageEnd.x, imageEnd.y);
    ctx.strokeStyle = '#3498db';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowheads
    const angle = Math.atan2(imageEnd.y - imageStart.y, imageEnd.x - imageStart.x);
    drawArrowhead(ctx, imageEnd.x, imageEnd.y, angle, '#3498db');
    drawArrowhead(ctx, imageStart.x, imageStart.y, angle + Math.PI, '#3498db');

    // Label
    ctx.fillStyle = '#3498db';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Image (Range)', imageEnd.x + 5, imageEnd.y);
  }

  // Info panel - only show if we actually drew something
  if (kernelDir || imageDir) {
    ctx.fillStyle = state.canvasTheme?.tickLabelColor ?? '#aaa';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Singular (det = 0)`, 10, state.canvasHeight - 30);
    ctx.fillText(`Rank: 1`, 10, state.canvasHeight - 14);
  }
}

// ── Least Squares Regression ────────────────────────────────────

/** Draw least squares linear regression fit */
export function drawLeastSquares(ctx: CanvasRenderingContext2D, state: RenderState): void {
  if (!state.visualizerStates?.leastSquares) return;
  const args = state.visualizerArgs?.['leastSquares'];
  const dataVectors =
    args && args.length > 0 ? state.vectors.filter((v) => args.includes(v.id)) : state.vectors;

  if (dataVectors.length < 2) return;

  // Treat vectors as data points for regression
  const points = dataVectors.map((v) => ({ x: v.x, y: v.y }));

  // Compute least squares fit
  let slope = 0;
  let intercept = 0;
  let r2 = 0;
  let hasFit = false;

  if (points.length >= 2) {
    try {
      const fit = fitLine(points.map((p) => [p.x, p.y] as [number, number]));
      slope = fit.slope;
      intercept = fit.intercept;
      r2 = fit.r2;
      hasFit = true;
    } catch {
      // Fit failed
    }
  }

  if (!hasFit) return;

  // Draw regression line
  const xMin = -3;
  const xMax = 3;
  const yMin = slope * xMin + intercept;
  const yMax = slope * xMax + intercept;

  const lineStart = worldToCanvas({ x: xMin, y: yMin }, state.viewport);
  const lineEnd = worldToCanvas({ x: xMax, y: yMax }, state.viewport);

  ctx.beginPath();
  ctx.moveTo(lineStart.x, lineStart.y);
  ctx.lineTo(lineEnd.x, lineEnd.y);
  ctx.strokeStyle = '#3498db';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Draw residual lines (vertical distance from points to line)
  ctx.strokeStyle = '#2ecc71';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);

  for (const point of points) {
    const lineY = slope * point.x + intercept;
    const pointCanvas = worldToCanvas(point, state.viewport);
    const lineCanvas = worldToCanvas({ x: point.x, y: lineY }, state.viewport);

    ctx.beginPath();
    ctx.moveTo(pointCanvas.x, pointCanvas.y);
    ctx.lineTo(lineCanvas.x, lineCanvas.y);
    ctx.stroke();
  }

  ctx.setLineDash([]);

  // Draw data points
  for (const point of points) {
    const canvasPoint = worldToCanvas(point, state.viewport);
    ctx.beginPath();
    ctx.arc(canvasPoint.x, canvasPoint.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#e74c3c';
    ctx.fill();
    ctx.strokeStyle = state.canvasTheme?.canvasBg ?? '#1a202c';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Info panel - offset upward to avoid overlap with other panels
  if (hasFit) {
    const sign = intercept >= 0 ? '+' : '-';
    ctx.fillStyle = state.canvasTheme?.tickLabelColor ?? '#aaa';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `y = ${slope.toFixed(3)}x ${sign} ${Math.abs(intercept).toFixed(3)}`,
      10,
      state.canvasHeight - 62
    );
    ctx.fillText(`R² = ${r2.toFixed(4)}`, 10, state.canvasHeight - 46);
  }
}

// ── Projection Snapper ──────────────────────────────────────────

/** Draw orthogonal projection of vectors */
export function drawProjectionSnapper(ctx: CanvasRenderingContext2D, state: RenderState): void {
  if (!state.visualizerStates?.projectionSnapper) return;
  if (state.vectors.length < 2) return;

  const args = state.visualizerArgs?.['projectionSnapper'];
  const v1 = args?.[0]
    ? state.vectors.find((v) => v.id === args[0]) || state.vectors[0]
    : state.vectors[0];
  const v2 = args?.[1]
    ? state.vectors.find((v) => v.id === args[1]) || state.vectors[1] || state.vectors[0]
    : state.vectors[1] || state.vectors[0];
  if (!v1 || !v2) return;

  const origin = { x: 0, y: 0 };
  const originC = worldToCanvas(origin, state.viewport);

  // Compute projection of v1 onto v2
  const v2MagSq = v2.x * v2.x + v2.y * v2.y;
  if (v2MagSq < 1e-10) return;

  const dotProduct = v1.x * v2.x + v1.y * v2.y;
  const scalar = dotProduct / v2MagSq;

  const projection = {
    x: scalar * v2.x,
    y: scalar * v2.y,
  };

  const residual = {
    x: v1.x - projection.x,
    y: v1.y - projection.y,
  };

  // Draw "onto" vector line (dashed line showing the line we're projecting onto)
  const v2Canvas = worldToCanvas(v2, state.viewport);
  const v2NegCanvas = worldToCanvas({ x: -v2.x, y: -v2.y }, state.viewport);

  ctx.beginPath();
  ctx.moveTo(v2NegCanvas.x, v2NegCanvas.y);
  ctx.lineTo(v2Canvas.x, v2Canvas.y);
  ctx.strokeStyle = 'rgba(231, 76, 60, 0.4)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Draw projection vector
  const projCanvas = worldToCanvas(projection, state.viewport);
  drawArrow(ctx, originC.x, originC.y, projCanvas.x, projCanvas.y, '#e74c3c', 'proj');

  // Draw residual vector (from projection to original)
  const v1Canvas = worldToCanvas(v1, state.viewport);
  ctx.beginPath();
  ctx.moveTo(projCanvas.x, projCanvas.y);
  ctx.lineTo(v1Canvas.x, v1Canvas.y);
  ctx.strokeStyle = '#2ecc71';
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 3]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Arrowhead for residual
  const residualAngle = Math.atan2(v1Canvas.y - projCanvas.y, v1Canvas.x - projCanvas.x);
  drawArrowhead(ctx, v1Canvas.x, v1Canvas.y, residualAngle, '#2ecc71');

  // Draw original vector
  drawArrow(ctx, originC.x, originC.y, v1Canvas.x, v1Canvas.y, '#3498db', 'v');

  // Right angle marker at projection
  const projAngle = Math.atan2(projection.y, projection.x);
  const perpAngle = projAngle + Math.PI / 2;
  const rightAngleSize = 15;

  const rightAngleStart = {
    x: projCanvas.x - rightAngleSize * Math.cos(projAngle),
    y: projCanvas.y - rightAngleSize * Math.sin(projAngle),
  };
  const rightAngleEnd = {
    x: projCanvas.x + rightAngleSize * Math.cos(perpAngle),
    y: projCanvas.y + rightAngleSize * Math.sin(perpAngle),
  };

  ctx.beginPath();
  ctx.moveTo(projCanvas.x, projCanvas.y);
  ctx.lineTo(rightAngleStart.x, rightAngleStart.y);
  ctx.lineTo(rightAngleEnd.x, rightAngleEnd.y);
  ctx.strokeStyle = '#2ecc71';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Info panel - offset upward to avoid overlap with Least Squares panel
  ctx.fillStyle = state.canvasTheme?.tickLabelColor ?? '#aaa';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Scalar: ${scalar.toFixed(3)}`, 10, state.canvasHeight - 94);
  ctx.fillText(`‖residual‖: ${magnitude(residual).toFixed(3)}`, 10, state.canvasHeight - 78);
}

// ── Helper ──────────────────────────────────────────────────────

function drawArrowhead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  color: string
): void {
  const headLen = 10;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(
    x - headLen * Math.cos(angle - Math.PI / 6),
    y - headLen * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    x - headLen * Math.cos(angle + Math.PI / 6),
    y - headLen * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
