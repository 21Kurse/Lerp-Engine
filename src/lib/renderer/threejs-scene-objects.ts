// ── Three.js Scene Object Builders ────────────────────────────
// Infinite grid planes (XY, XZ, YZ), infinite grey axes with dynamic
// numbered ticks, vector arrows, basis vectors, eigenvectors. Receives
// THREE at call-time for SSR safety.

import type { Vector3D, Matrix3x3, ComputedResult3D } from '../../types/index';
import type { RenderState3D } from './types';
import { SceneManager } from './threejs-scene-manager';
import { basisVectors as getBasisVectors, eigenDecomposition } from '../math/matrix3x3';

// ── Helpers ───────────────────────────────────────────────────

function hexToThreeColor(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

function createLabelTexture(text: string, color: string, fontSize = 48): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  canvas.width = 256;
  canvas.height = 64;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = `bold ${fontSize}px monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  return canvas;
}

// ── Compute visible world extent from camera ──────────────────

function getVisibleExtent(camera: any): { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number } {
  const fov = camera.fov * (Math.PI / 180);
  const aspect = camera.aspect;
  // Distance from camera to origin along view direction
  const dist = camera.position.length();
  const h = dist * Math.tan(fov / 2);
  const w = h * aspect;

  // Expand by factor so grid/axes extend beyond visible frustum edges
  const expand = 1.8;
  const halfX = w * expand;
  const halfY = h * expand;
  const cx = camera.position.x;
  const cy = camera.position.y;
  const cz = camera.position.z;

  return {
    minX: cx - halfX, maxX: cx + halfX,
    minY: cy - halfY, maxY: cy + halfY,
    minZ: cz - halfX, maxZ: cz + halfX, // use w for Z too since aspect handles X
  };
}

// Adaptive step based on visible range
function adaptiveStep(range: number): number {
  if (range > 800) return 50;
  if (range > 400) return 20;
  if (range > 200) return 10;
  if (range > 100) return 5;
  if (range > 40) return 2;
  return 1;
}

// ── Simpler grid builder — one per plane (XY, XZ, YZ) ─────────
class SimpleGridPlane {
  private majorLines: any = null;
  private minorLines: any = null;
  private axisA: number; // 0=x, 1=y, 2=z
  private axisB: number;
  private fixedAxis: number;
  private fixedVal: number;

  constructor(axisA: number, axisB: number, fixedAxis: number, fixedVal = 0) {
    this.axisA = axisA;
    this.axisB = axisB;
    this.fixedAxis = fixedAxis;
    this.fixedVal = fixedVal;
  }

  init(THREE: typeof import('three'), scene: any): void {
    const majorMat = new THREE.LineBasicMaterial({ color: '#3a3a5a', transparent: true, opacity: 0.6 });
    const minorMat = new THREE.LineBasicMaterial({ color: '#2a2a4a', transparent: true, opacity: 0.35 });

    this.majorLines = new THREE.LineSegments(new THREE.BufferGeometry(), majorMat);
    scene.add(this.majorLines);
    this.minorLines = new THREE.LineSegments(new THREE.BufferGeometry(), minorMat);
    scene.add(this.minorLines);
  }

  update(THREE: typeof import('three'), extent: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }): void {
    const mins = [extent.minX, extent.minY, extent.minZ];
    const maxs = [extent.maxX, extent.maxY, extent.maxZ];

    const rangeA = maxs[this.axisA] - mins[this.axisA];
    const rangeB = maxs[this.axisB] - mins[this.axisB];
    const majorStep = adaptiveStep(Math.max(rangeA, rangeB));
    const minorStep = majorStep / 2;
    const f = this.fixedVal;

    // Helper: make a triple from (a, b) values
    const tri = (av: number, bv: number): number[] => {
      const t = [f, f, f];
      t[this.axisA] = av;
      t[this.axisB] = bv;
      return t;
    };

    const majorPos: number[] = [];
    // Lines along axisA at each integer of axisB
    for (let g = Math.floor(mins[this.axisB] / majorStep) * majorStep; g <= maxs[this.axisB] + majorStep; g += majorStep) {
      const start = tri(mins[this.axisA] - majorStep, g);
      const end = tri(maxs[this.axisA] + majorStep, g);
      majorPos.push(...start, ...end);
    }
    // Lines along axisB at each integer of axisA
    for (let g = Math.floor(mins[this.axisA] / majorStep) * majorStep; g <= maxs[this.axisA] + majorStep; g += majorStep) {
      const start = tri(g, mins[this.axisB] - majorStep);
      const end = tri(g, maxs[this.axisB] + majorStep);
      majorPos.push(...start, ...end);
    }

    const minorPos: number[] = [];
    for (let g = Math.floor(mins[this.axisB] / minorStep) * minorStep; g <= maxs[this.axisB] + minorStep; g += minorStep) {
      if (Math.abs(g - Math.round(g / majorStep) * majorStep) < 1e-9) continue;
      const start = tri(mins[this.axisA] - minorStep, g);
      const end = tri(maxs[this.axisA] + minorStep, g);
      minorPos.push(...start, ...end);
    }
    for (let g = Math.floor(mins[this.axisA] / minorStep) * minorStep; g <= maxs[this.axisA] + minorStep; g += minorStep) {
      if (Math.abs(g - Math.round(g / majorStep) * majorStep) < 1e-9) continue;
      const start = tri(g, mins[this.axisB] - minorStep);
      const end = tri(g, maxs[this.axisB] + minorStep);
      minorPos.push(...start, ...end);
    }

    setLines(this.majorLines, THREE, majorPos);
    setLines(this.minorLines, THREE, minorPos);
  }

  getObjects(): any[] {
    return [this.majorLines!, this.minorLines!];
  }
}

function setLines(lines: any, THREE: typeof import('three'), positions: number[]): void {
  const geo = lines.geometry as any;
  if (positions.length === 0) { lines.visible = false; return; }
  lines.visible = true;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.attributes.position.needsUpdate = true;
}

// ── Dynamic infinite axis with numbered ticks ─────────────────

class DynamicAxis {
  private line: any = null;          // the main axis ray (Line)
  private arrowHead: any = null;     // small arrow at direction end
  private nameSprite: any = null;    // "X", "Y", or "Z" label
  private tickLines: any = null;     // tick marks (LineSegments, updated per frame)
  private labelSprites: SpriteLabel[] = []; // numbered labels

  private axisIndex: number; // 0=x, 1=y, 2=z

  constructor(axisIndex: number) {
    this.axisIndex = axisIndex;
  }

  init(THREE: typeof import('three'), scene: any): void {
    const greyColor = 0x888888;
    const dir = axisDirection(this.axisIndex);

    // Main axis line — will be extended dynamically each frame (two rays from origin)
    const geo = new THREE.BufferGeometry();
    // Initial: -20 to +20 along axis
    const positions = [0, 0, 0];
    positions[this.axisIndex] = -20;
    const positions2 = [...positions];
    positions2[this.axisIndex] = 20;
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...positions, ...positions2], 3));
    const mat = new THREE.LineBasicMaterial({ color: greyColor });
    this.line = new THREE.Line(geo, mat);
    scene.add(this.line);

    // Tick marks container
    const tickGeo = new THREE.BufferGeometry();
    tickGeo.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    const tickMat = new THREE.LineBasicMaterial({ color: greyColor });
    this.tickLines = new THREE.LineSegments(tickGeo, tickMat);
    scene.add(this.tickLines);

    // Axis name label — will be repositioned each frame
    const name = ['X', 'Y', 'Z'][this.axisIndex];
    const texCanvas = createLabelTexture(name, '#888');
    const texture = new THREE.CanvasTexture(texCanvas);
    const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
    this.nameSprite = new THREE.Sprite(spriteMat);
    this.nameSprite.scale.set(1.5, 0.4, 1);
    scene.add(this.nameSprite);

    // Origin "0" label — only on X axis
    if (this.axisIndex === 0) {
      const zeroCanvas = createLabelTexture('0', '#888', 42);
      const zeroTex = new THREE.CanvasTexture(zeroCanvas);
      const zeroMat = new THREE.SpriteMaterial({ map: zeroTex, transparent: true, depthTest: false });
      const zeroSprite = new THREE.Sprite(zeroMat);
      zeroSprite.position.set(-0.6, -0.35, 0.2);
      zeroSprite.scale.set(0.7, 0.3, 1);
      scene.add(zeroSprite);
    }
  }

  update(THREE: typeof import('three'), extent: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }): void {
    const mins = [extent.minX, extent.minY, extent.minZ];
    const maxs = [extent.maxX, extent.maxY, extent.maxZ];

    // Clamp to reasonable range — axes extend at least 20 in each direction
    const minExtent = Math.max(Math.abs(mins[this.axisIndex]), 20) + 5;
    const maxExtent = Math.max(maxs[this.axisIndex], 20) + 5;

    // Update main axis line (two rays: negative and positive from origin)
    const negPos = [0, 0, 0];
    negPos[this.axisIndex] = -minExtent;
    const posPos = [0, 0, 0];
    posPos[this.axisIndex] = maxExtent;
    const geo = this.line.geometry as any;
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...negPos, ...posPos], 3));
    geo.attributes.position.needsUpdate = true;

    // Position axis name label beyond the positive end
    const labelPos = [0, 0, 0];
    labelPos[this.axisIndex] = maxExtent + 1.5;
    this.nameSprite.position.set(labelPos[0], labelPos[1], labelPos[2]);

    // Numbered tick labels — adaptive step based on visible range
    const range = maxExtent + minExtent;
    const step = adaptiveStep(range);
    const tickLen = Math.max(0.15, step * 0.08);

    // Offset direction (perpendicular to this axis) for label placement
    const offsetDir = getAxisOffset(this.axisIndex);

    // Tick mark positions and label sprite creation
    const tickPositions: number[] = [];
    const startT = Math.floor(-minExtent / step) * step;
    const endT = Math.ceil(maxExtent / step) * step;

    // Reuse or create label sprites as needed
    // For simplicity, rebuild labels each frame (they're lightweight sprites)
    // Clear old labels
    for (const sl of this.labelSprites) {
      sl.sprite.visible = false;
    }

    let spriteIdx = 0;
    for (let t = startT; t <= endT + step * 0.5; t += step) {
      const rounded = Math.round(t / step) * step; // snap to avoid float drift
      if (Math.abs(rounded) < 1e-9) continue; // skip origin

      // Tick mark perpendicular to axis
      const tickStart = [0, 0, 0];
      const tickEnd = [0, 0, 0];
      tickStart[this.axisIndex] = rounded;
      tickEnd[this.axisIndex] = rounded;
      for (let d = 0; d < 3; d++) {
        if (d !== this.axisIndex) {
          tickStart[d] = offsetDir[d] * -tickLen;
          tickEnd[d] = offsetDir[d] * tickLen;
        }
      }
      tickPositions.push(...tickStart, ...tickEnd);

      // Label sprite — reuse existing or create new
      if (spriteIdx < this.labelSprites.length) {
        const sl = this.labelSprites[spriteIdx];
        sl.sprite.visible = true;
        const labelPosArr = [0, 0, 0];
        labelPosArr[this.axisIndex] = rounded;
        for (let d = 0; d < 3; d++) {
          if (d !== this.axisIndex) {
            labelPosArr[d] = offsetDir[d] * tickLen * 2.5;
          }
        }
        sl.sprite.position.set(labelPosArr[0], labelPosArr[1], labelPosArr[2]);
        // Update texture with current number
        sl.updateText(THREE, String(Math.round(rounded)));
      }

      spriteIdx++;
    }

    // Hide unused sprites
    for (let i = spriteIdx; i < this.labelSprites.length; i++) {
      this.labelSprites[i].sprite.visible = false;
    }

    // Update tick lines geometry
    const tickGeo = this.tickLines.geometry;
    if (tickPositions.length > 0) {
      tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPositions, 3));
      tickGeo.attributes.position.needsUpdate = true;
      this.tickLines.visible = true;
    } else {
      this.tickLines.visible = false;
    }
  }

  getObjects(): any[] {
    const objs: any[] = [this.line!, this.tickLines!, this.nameSprite!];
    for (const sl of this.labelSprites) objs.push(sl.sprite);
    return objs;
  }

  ensureLabels(scene: any, THREE: typeof import('three'), count: number): void {
    while (this.labelSprites.length < count) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(createLabelTexture('0', '#666', 40)), transparent: true, depthTest: false })
      );
      sprite.scale.set(0.6, 0.25, 1);
      sprite.visible = false;
      scene.add(sprite);
      this.labelSprites.push(new SpriteLabel(sprite));
    }
  }

  // Called after init to pre-populate label pool
  warmup(scene: any, THREE: typeof import('three')): void {
    this.ensureLabels(scene, THREE, 60); // enough for typical view
  }
}

class SpriteLabel {
  sprite: any;
  currentText = '';
  constructor(sprite: any) {
    this.sprite = sprite;
  }
  updateText(THREE: typeof import('three'), text: string): void {
    if (text === this.currentText) return;
    this.currentText = text;
    const canvas = createLabelTexture(text, '#666', 40);
    const tex = new THREE.CanvasTexture(canvas);
    (this.sprite.material as any).map = tex;
    (this.sprite.material as any).needsUpdate = true;
  }
}

function axisDirection(i: number): [number, number, number] {
  if (i === 0) return [1, 0, 0];
  if (i === 1) return [0, 1, 0];
  return [0, 0, 1];
}

function getAxisOffset(axisIndex: number): [number, number, number] {
  // Perpendicular offset direction for tick marks and labels
  if (axisIndex === 0) return [0, 0.35, 0];   // X axis → offset in +Y
  if (axisIndex === 1) return [0, 0, 0.35];   // Y axis → offset in +Z
  return [0, 0.35, 0];                        // Z axis → offset in +Y
}

// ── Vector arrows ─────────────────────────────────────────────

function getVec3(v: Vector3D | ComputedResult3D): { x: number; y: number; z: number } {
  if ('vector' in v) return v.vector;
  return { x: v.x, y: v.y, z: v.z || 0 };
}

function getName(v: Vector3D | ComputedResult3D): string {
  if ('name' in v) return v.name;
  return v.label;
}

export function createVectorArrow(
  THREE: typeof import('three'),
  manager: SceneManager,
  v: Vector3D | ComputedResult3D,
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const vec = getVec3(v);
  const colorHex = hexToThreeColor(v.color);
  const dir = new THREE.Vector3(vec.x, vec.y, vec.z);
  const len = dir.length();
  if (len < 1e-10) return;

  dir.normalize();
const arrow = new THREE.ArrowHelper(dir, new THREE.Vector3(0, 0, 0), len, colorHex, 0.3, 0.15);
  scene.add(arrow);
  manager.track(arrow);

  // Small interactive sphere at arrow tip for visual consistency with 2D drag ring
  const tipPos = dir.clone().multiplyScalar(len);
  const sphereGeo = new THREE.SphereGeometry(0.12, 8, 6);
  const sphereMat = new THREE.MeshPhongMaterial({ color: colorHex, transparent: true, opacity: 0.5 });
  const tipSphere = new THREE.Mesh(sphereGeo, sphereMat);
  tipSphere.position.copy(tipPos);
  scene.add(tipSphere);
  manager.track(tipSphere);

  // Name label at arrow head
  const name = getName(v);
  const texCanvas = createLabelTexture(name, v.color);
  const texture = new THREE.CanvasTexture(texCanvas);
  const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.position.copy(dir).multiplyScalar(len + 0.5);
  sprite.scale.set(1.2, 0.35, 1);
  scene.add(sprite);
  manager.track(sprite);
  manager.track(texture);
}

// ── Basis vectors visual ──────────────────────────────────────

export function createBasisVectorsVisual(
  THREE: typeof import('three'),
  manager: SceneManager,
  m: Matrix3x3,
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const bv = getBasisVectors(m);
  const basis = [bv.e1, bv.e2, bv.e3];
  const names = ["e1'", "e2'", "e3'"];

  for (let i = 0; i < 3; i++) {
    const vec = basis[i];
    const dir = new THREE.Vector3(vec.x, vec.y, vec.z);
    const len = dir.length();
    if (len < 1e-10) continue;

    dir.normalize();
    const colorHex = hexToThreeColor(m.color);
    const arrow = new THREE.ArrowHelper(dir, new THREE.Vector3(0, 0, 0), len, colorHex, 0.25, 0.12);
    (arrow.line as any).material.opacity = 0.6;
    (arrow.line as any).material.transparent = true;
    scene.add(arrow);
    manager.track(arrow);

    const texCanvas = createLabelTexture(names[i], m.color);
    const texture = new THREE.CanvasTexture(texCanvas);
    const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.copy(dir).multiplyScalar(len + 0.5);
    sprite.scale.set(1.2, 0.35, 1);
    scene.add(sprite);
    manager.track(sprite);
    manager.track(texture);
  }
}

// ── Eigenvectors visual ───────────────────────────────────────

export function createEigenvectorsVisual(
  THREE: typeof import('three'),
  manager: SceneManager,
  m: Matrix3x3,
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const eigen = eigenDecomposition(m);

  for (let i = 0; i < eigen.real.length; i++) {
    const ep = eigen.real[i];
    const dir = new THREE.Vector3(ep.vector.x, ep.vector.y, ep.vector.z);
    const len = dir.length();
    if (len < 1e-10) continue;

    dir.normalize();
    const eigLen = Math.abs(ep.value) * len;
    const arrow = new THREE.ArrowHelper(dir, new THREE.Vector3(0, 0, 0), Math.min(eigLen, 8), 0xffaa00, 0.2, 0.1);
    (arrow.line as any).material.opacity = 0.7;
    (arrow.line as any).material.transparent = true;
    scene.add(arrow);
    manager.track(arrow);

    const label = `λ${i + 1}=${ep.value.toFixed(1)}`;
    const texCanvas = createLabelTexture(label, '#ffaa00', 36);
    const texture = new THREE.CanvasTexture(texCanvas);
    const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.copy(dir).multiplyScalar(Math.min(eigLen, 8) + 0.5);
    sprite.scale.set(1.5, 0.4, 1);
    scene.add(sprite);
    manager.track(sprite);
    manager.track(texture);
  }
}

// ── Full scene update from state ──────────────────────────────

/** Clear all tracked objects and rebuild the scene from RenderState3D. */
export function updateScene(
  THREE: typeof import('three'),
  manager: SceneManager,
  state: RenderState3D,
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  // Remove all tracked objects from scene and dispose
  manager.clearTracked();

  // ── Dynamic infinite grid planes (XY at z=0, XZ at y=0, YZ at x=0) ──
  const grids: SimpleGridPlane[] = [
    new SimpleGridPlane(0, 1, 2, 0), // XY plane (z=0)
    new SimpleGridPlane(0, 2, 1, 0), // XZ plane (y=0)
    new SimpleGridPlane(1, 2, 0, 0), // YZ plane (x=0)
  ];

  for (const g of grids) {
    g.init(THREE, scene);
    for (const obj of g.getObjects()) manager.track(obj);
  }

  // ── Dynamic infinite axes with numbered ticks ──
  const axes: DynamicAxis[] = [
    new DynamicAxis(0), // X
    new DynamicAxis(1), // Y
    new DynamicAxis(2), // Z
  ];

  for (const ax of axes) {
    ax.init(THREE, scene);
    ax.warmup(scene, THREE);
    for (const obj of ax.getObjects()) manager.track(obj);
  }

  // ── Per-frame update: refresh grids + axes based on camera ──
  manager.setFrameUpdate((three) => {
    const cam = manager.getCamera() as any;
    if (!cam) return;

    const extent = getVisibleExtent(cam);

    for (const g of grids) g.update(three, extent);
    for (const ax of axes) ax.update(three, extent);
  });

  // ── Grey axes with numbered ticks — static part done above ──

  // ── Vectors ──
  for (const v of state.vectors) {
    createVectorArrow(THREE, manager, v);
  }

  // ── Computed results ──
  for (const r of state.computedResults) {
    createVectorArrow(THREE, manager, r);
  }

  // ── Active matrix: basis vectors + eigenvectors ──
  if (state.activeMatrixId) {
    const active = state.matrices.find(m => m.id === state.activeMatrixId);
    if (active) {
      createBasisVectorsVisual(THREE, manager, active);
      createEigenvectorsVisual(THREE, manager, active);
    }
  }
}
