// ── Three.js Scene Object Builders ────────────────────────────
// Infinite grid planes (XY, XZ, YZ), infinite grey axes with dynamic
// numbered ticks, vector arrows, basis vectors, eigenvectors. Receives
// THREE at call-time for SSR safety.

import type { Vector3D, Matrix3x3, ComputedResult3D } from '../../types/index';
import type { RenderState3D } from './types';
import type { CanvasTheme } from './types';
import { SceneManager } from './threejs-scene-manager';
import {
  basisVectors as getBasisVectors,
  eigenDecomposition,
  determinant as mat3Determinant,
} from '../math/matrix3x3';
import { orthonormalize3D } from '../math/gram-schmidt';
import { fitLine } from '../math/least-squares';

// ── Theme-derived 3D color defaults ───────────────────────────

const DARK_3D: Required<CanvasTheme> = {
  canvasBg: '#121212',
  gridMinor: '#ffffff',
  gridMajor: '#ffffff',
  axisColor: '#aaaaaa',
  tickLabelColor: '#cccccc',
  tooltipBg: '#1e1e1e',
  tooltipText: '#e0e0e0',
};

const LIGHT_3D: Required<CanvasTheme> = {
  canvasBg: '#f5f5f8',
  gridMinor: '#000000',
  gridMajor: '#000000',
  axisColor: '#555555',
  tickLabelColor: '#555555',
  tooltipBg: '#ffffff',
  tooltipText: '#1a1a2e',
};

function resolve3DTheme(t?: CanvasTheme): Required<CanvasTheme> {
  if (!t) return DARK_3D;
  // If canvasBg is light-ish, assume light theme for 3D defaults
  const bg = t.canvasBg ?? '';
  const isLight =
    bg.startsWith('#') &&
    parseInt(bg.slice(1, 3), 16) > 0x99 &&
    parseInt(bg.slice(3, 5), 16) > 0x99 &&
    parseInt(bg.slice(5, 7), 16) > 0x99;
  const base = isLight ? LIGHT_3D : DARK_3D;
  return { ...base, ...t };
}

// ── Axis color coding (RGB convention) ────────────────────────

const AXIS_COLORS: Record<number, string> = {
  0: '#FF4444', // X = red
  1: '#44FF44', // Y = green
  2: '#4488FF', // Z = blue
};

// ── Helpers ───────────────────────────────────────────────────

function hexToThreeColor(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

function createLabelTexture(text: string, color: string, fontSize = 96): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  canvas.width = 512;
  canvas.height = 128;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = `bold ${fontSize}px monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + fontSize * 0.05);

  return canvas;
}

// ── Compute visible world extent from camera ──────────────────

function getVisibleExtent(camera: any): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
} {
  const fov = camera.fov * (Math.PI / 180);
  const aspect = camera.aspect;
  const dist = camera.position.length();
  const h = dist * Math.tan(fov / 2);
  const w = h * aspect;

  const expand = 1.8;
  const halfX = w * expand;
  const halfY = h * expand;
  const cx = camera.position.x;
  const cy = camera.position.y;
  const cz = camera.position.z;

  return {
    minX: cx - halfX,
    maxX: cx + halfX,
    minY: cy - halfY,
    maxY: cy + halfY,
    minZ: cz - halfX,
    maxZ: cz + halfX,
  };
}

function adaptiveStep(range: number): number {
  if (range <= 0 || !isFinite(range)) return 1;
  // Aim for roughly 10 major grid lines across the visible range
  const rawStep = range / 10;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;

  let step: number;
  if (normalized < 1.5) step = 1;
  else if (normalized < 3.5) step = 2;
  else if (normalized < 7.5) step = 5;
  else step = 10;

  return step * magnitude;
}

// ── Simpler grid builder — one per plane (XY, XZ, YZ) ─────────

class SimpleGridPlane {
  private majorLines: any = null;
  private minorLines: any = null;
  private axisA: number;
  private axisB: number;
  private fixedAxis: number;
  private fixedVal: number;
  private isPrimary: boolean;

  constructor(axisA: number, axisB: number, fixedAxis: number, fixedVal = 0, isPrimary = false) {
    this.axisA = axisA;
    this.axisB = axisB;
    this.fixedAxis = fixedAxis;
    this.fixedVal = fixedVal;
    this.isPrimary = isPrimary;
  }

  init(THREE: typeof import('three'), scene: any, theme: Required<CanvasTheme>): void {
    const majorOpacity = this.isPrimary ? 0.6 : 0.35;
    const minorOpacity = this.isPrimary ? 0.15 : 0.05;
    const majorMat = new THREE.LineBasicMaterial({
      color: theme.gridMajor,
      transparent: true,
      opacity: majorOpacity,
      depthWrite: false,
    });
    const minorMat = new THREE.LineBasicMaterial({
      color: theme.gridMinor,
      transparent: true,
      opacity: minorOpacity,
      depthWrite: false,
    });

    this.majorLines = new THREE.LineSegments(new THREE.BufferGeometry(), majorMat);
    scene.add(this.majorLines);
    this.minorLines = new THREE.LineSegments(new THREE.BufferGeometry(), minorMat);
    scene.add(this.minorLines);
  }

  update(
    THREE: typeof import('three'),
    extent: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }
  ): void {
    const mins = [extent.minX, extent.minY, extent.minZ];
    const maxs = [extent.maxX, extent.maxY, extent.maxZ];

    const rangeA = maxs[this.axisA] - mins[this.axisA];
    const rangeB = maxs[this.axisB] - mins[this.axisB];
    const majorStep = adaptiveStep(Math.max(rangeA, rangeB));
    const minorStep = majorStep / 2;
    const f = this.fixedVal;

    const tri = (av: number, bv: number): number[] => {
      const t = [f, f, f];
      t[this.axisA] = av;
      t[this.axisB] = bv;
      return t;
    };

    const majorPos: number[] = [];
    for (
      let g = Math.floor(mins[this.axisB] / majorStep) * majorStep;
      g <= maxs[this.axisB] + majorStep;
      g += majorStep
    ) {
      const start = tri(mins[this.axisA] - majorStep, g);
      const end = tri(maxs[this.axisA] + majorStep, g);
      majorPos.push(...start, ...end);
    }
    for (
      let g = Math.floor(mins[this.axisA] / majorStep) * majorStep;
      g <= maxs[this.axisA] + majorStep;
      g += majorStep
    ) {
      const start = tri(g, mins[this.axisB] - majorStep);
      const end = tri(g, maxs[this.axisB] + majorStep);
      majorPos.push(...start, ...end);
    }

    const minorPos: number[] = [];
    for (
      let g = Math.floor(mins[this.axisB] / minorStep) * minorStep;
      g <= maxs[this.axisB] + minorStep;
      g += minorStep
    ) {
      if (Math.abs(g - Math.round(g / majorStep) * majorStep) < 1e-9) continue;
      const start = tri(mins[this.axisA] - minorStep, g);
      const end = tri(maxs[this.axisA] + minorStep, g);
      minorPos.push(...start, ...end);
    }
    for (
      let g = Math.floor(mins[this.axisA] / minorStep) * minorStep;
      g <= maxs[this.axisA] + minorStep;
      g += minorStep
    ) {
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
  if (positions.length === 0) {
    lines.visible = false;
    return;
  }
  lines.visible = true;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.attributes.position.needsUpdate = true;
}

// ── Dynamic infinite axis with numbered ticks ─────────────────

class DynamicAxis {
  private line: any = null;
  private tickLines: any = null;
  private theme: Required<CanvasTheme>;

  private axisIndex: number;

  constructor(axisIndex: number, theme: Required<CanvasTheme>) {
    this.axisIndex = axisIndex;
    this.theme = theme;
  }

  init(THREE: typeof import('three'), scene: any): void {
    const axisColor = AXIS_COLORS[this.axisIndex] ?? this.theme.axisColor;
    const tickLabelColor = AXIS_COLORS[this.axisIndex] ?? this.theme.tickLabelColor;

    const geo = new THREE.BufferGeometry();
    const positions = [0, 0, 0];
    positions[this.axisIndex] = -20;
    const positions2 = [...positions];
    positions2[this.axisIndex] = 20;
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([...positions, ...positions2], 3)
    );
    const mat = new THREE.LineBasicMaterial({ color: axisColor });
    this.line = new THREE.Line(geo, mat);
    scene.add(this.line);

    const tickGeo = new THREE.BufferGeometry();
    tickGeo.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    const tickMat = new THREE.LineBasicMaterial({ color: axisColor });
    this.tickLines = new THREE.LineSegments(tickGeo, tickMat);
    scene.add(this.tickLines);
  }

  update(
    THREE: typeof import('three'),
    extent: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }
  ): void {
    const mins = [extent.minX, extent.minY, extent.minZ];
    const maxs = [extent.maxX, extent.maxY, extent.maxZ];

    const minExtent = Math.max(Math.abs(mins[this.axisIndex]), 20) + 5;
    const maxExtent = Math.max(maxs[this.axisIndex], 20) + 5;

    const negPos = [0, 0, 0];
    negPos[this.axisIndex] = -minExtent;
    const posPos = [0, 0, 0];
    posPos[this.axisIndex] = maxExtent;
    const geo = this.line.geometry as any;
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...negPos, ...posPos], 3));
    geo.attributes.position.needsUpdate = true;

    const range = maxExtent + minExtent;
    const step = adaptiveStep(range);
    const tickLen = Math.max(0.15, step * 0.08);

    const offsetDir = getAxisOffset(this.axisIndex);

    const tickPositions: number[] = [];
    const startT = Math.floor(-minExtent / step) * step;
    const endT = Math.ceil(maxExtent / step) * step;

    for (let t = startT; t <= endT + step * 0.5; t += step) {
      const rounded = Math.round(t / step) * step;
      if (Math.abs(rounded) < 1e-9) continue;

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
    }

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
    return [this.line!, this.tickLines!];
  }
}

function axisDirection(i: number): [number, number, number] {
  if (i === 0) return [1, 0, 0];
  if (i === 1) return [0, 1, 0];
  return [0, 0, 1];
}

function getAxisOffset(axisIndex: number): [number, number, number] {
  if (axisIndex === 0) return [0, 0.35, 0];
  if (axisIndex === 1) return [0, 0, 0.35];
  return [0, 0.35, 0];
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
  hoveredId?: string | null
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const vec = getVec3(v);
  const colorHex = hexToThreeColor(v.color);
  const dir = new THREE.Vector3(vec.x, vec.y, vec.z);
  const len = dir.length();
  
  const isZero = len < 1e-10;
  if (isZero) {
    dir.set(1, 0, 0); 
  } else {
    dir.normalize();
  }

  const defaultHeadLen = hoveredId === v.id ? 0.4 : 0.3;
  const defaultHeadWidth = hoveredId === v.id ? 0.2 : 0.15;
  const headLen = len < defaultHeadLen ? len * 0.8 : defaultHeadLen;
  const headWidth = len < defaultHeadLen ? len * 0.4 : defaultHeadWidth;
  const shaftThickness = hoveredId === v.id ? 0.05 : 0.035;

  const group = new THREE.Group();
  
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });

  const shaftLen = Math.max(0, len - headLen);
  const cylinderGeo = new THREE.CylinderGeometry(shaftThickness, shaftThickness, 1, 8);
  cylinderGeo.translate(0, 0.5, 0); 
  const cylinder = new THREE.Mesh(cylinderGeo, mat);
  cylinder.scale.set(1, shaftLen, 1);
  
  const coneGeo = new THREE.ConeGeometry(defaultHeadWidth, defaultHeadLen, 16);
  coneGeo.translate(0, defaultHeadLen / 2, 0); 
  const cone = new THREE.Mesh(coneGeo, mat);
  cone.scale.set(headWidth / defaultHeadWidth, headLen / defaultHeadLen, headWidth / defaultHeadWidth);
  cone.position.y = shaftLen;

  group.add(cylinder);
  group.add(cone);
  
  const up = new THREE.Vector3(0, 1, 0);
  group.quaternion.setFromUnitVectors(up, dir);
  
  if (isZero) group.visible = false;
  
  scene.add(group);
  group.userData = { 
    vectorId: v.id,
    defaultHeadLen,
    defaultHeadWidth,
    shaftThickness,
    isCustomArrow: true
  };
  manager.track(group);
  manager.track(mat);
  manager.track(cylinderGeo);
  manager.track(coneGeo);

  const tipPos = dir.clone().multiplyScalar(isZero ? 1e-5 : len);
  const sphereGeo = new THREE.SphereGeometry(0.15, 8, 6); 
  const sphereMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0, 
    depthWrite: false,
  });
  const tipSphere = new THREE.Mesh(sphereGeo, sphereMat);
  tipSphere.position.copy(tipPos);
  
  if (isZero) tipSphere.visible = false;
  
  scene.add(tipSphere);
  tipSphere.userData = { vectorId: v.id };
  manager.track(tipSphere);
  manager.track(sphereGeo);
  manager.track(sphereMat);

  const name = getName(v);
  const texCanvas = createLabelTexture(name, v.color);
  const texture = new THREE.CanvasTexture(texCanvas);
  
  const renderer = manager.getRenderer() as any;
  if (renderer && renderer.capabilities) {
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  }
  
  const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.userData = { vectorId: v.id };
  sprite.position.copy(dir).multiplyScalar((isZero ? 1e-5 : len) + 0.5);
  sprite.scale.set(1.5, 0.375, 1);
  
  if (isZero) sprite.visible = false;
  
  scene.add(sprite);
  manager.track(sprite);
  manager.track(texture);
}

// ── Lightweight per-frame update for LERP interpolation ────────
// Repositions existing ArrowHelper + tip sphere + label sprite for
// computed result vectors without destroying/recreating them.

export function updateComputedResultPositions(
  THREE: typeof import('three'),
  manager: SceneManager,
  computedResults: ComputedResult3D[]
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const posMap = new Map<string, { x: number; y: number; z: number }>();
  for (const r of computedResults) {
    posMap.set(r.id, { x: r.vector.x, y: r.vector.y, z: r.vector.z });
  }

  scene.traverse((obj: any) => {
    const vid = obj.userData?.vectorId;
    if (!vid || !posMap.has(vid)) return;

    const pos = posMap.get(vid)!;
    const dir = new THREE.Vector3(pos.x, pos.y, pos.z);
    const len = dir.length();

    if (obj.userData?.isCustomArrow) {
      if (len < 1e-10) {
        obj.visible = false;
      } else {
        obj.visible = true;
        dir.normalize();
        
        const up = new THREE.Vector3(0, 1, 0);
        obj.quaternion.setFromUnitVectors(up, dir);
        
        const defaultHeadLen = obj.userData.defaultHeadLen ?? 0.3;
        const defaultHeadWidth = obj.userData.defaultHeadWidth ?? 0.15;
        const headLen = len < defaultHeadLen ? len * 0.8 : defaultHeadLen;
        const headWidth = len < defaultHeadLen ? len * 0.4 : defaultHeadWidth;
        const shaftLen = Math.max(0, len - headLen);
        
        const cylinder = obj.children[0];
        const cone = obj.children[1];
        
        if (cylinder && cone) {
            cylinder.scale.set(1, shaftLen, 1);
            cylinder.position.y = 0; 
            cone.scale.set(headWidth / defaultHeadWidth, headLen / defaultHeadLen, headWidth / defaultHeadWidth);
            cone.position.y = shaftLen;
        }
      }
    } else if (obj.isMesh && obj.userData?.vectorId === vid && !obj.userData?.isCustomArrow) {
      if (len < 1e-10) {
        obj.visible = false;
      } else {
        obj.visible = true;
        obj.position.set(pos.x, pos.y, pos.z);
      }
    } else if (obj.isSprite && obj.userData?.vectorId === vid) {
      if (len < 1e-10) {
        obj.visible = false;
      } else {
        obj.visible = true;
        dir.normalize();
        obj.position.copy(dir).multiplyScalar(len + 0.5);
      }
    }
  });
}

// ── Basis vectors visual ──────────────────────────────────────

export function createBasisVectorsVisual(
  THREE: typeof import('three'),
  manager: SceneManager,
  m: Matrix3x3,
  theme: Required<CanvasTheme>
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const bv = getBasisVectors(m);
  const basis = [bv.e1, bv.e2, bv.e3];
  const colors = ['#FF4444', '#44FF44', '#4488FF'];
  const names = ['î', 'ĵ', 'k̂'];
  const renderer = manager.getRenderer() as any;

  for (let i = 0; i < 3; i++) {
    const vec = basis[i];
    const dir = new THREE.Vector3(vec.x, vec.y, vec.z);
    const len = dir.length();
    if (len < 1e-10) continue;

    dir.normalize();
    const colorHex = hexToThreeColor(colors[i]);
    
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.8 });
    
    const headLen = 0.2;
    const headWidth = 0.06;
    const shaftLen = Math.max(0, len - headLen);
    
    const cylinderGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 8);
    cylinderGeo.translate(0, 0.5, 0);
    const cylinder = new THREE.Mesh(cylinderGeo, mat);
    cylinder.scale.set(1, shaftLen, 1);
    
    const coneGeo = new THREE.ConeGeometry(headWidth, headLen, 16);
    coneGeo.translate(0, headLen / 2, 0);
    const cone = new THREE.Mesh(coneGeo, mat);
    cone.position.y = shaftLen;
    
    group.add(cylinder);
    group.add(cone);
    
    const up = new THREE.Vector3(0, 1, 0);
    group.quaternion.setFromUnitVectors(up, dir);
    
    scene.add(group);
    manager.track(group);
    manager.track(mat);
    manager.track(cylinderGeo);
    manager.track(coneGeo);

    const texCanvas = createLabelTexture(names[i], colors[i], 84); 
    const texture = new THREE.CanvasTexture(texCanvas);
    if (renderer && renderer.capabilities) {
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    }
    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);

    const offset = new THREE.Vector3();
    if (i === 0) offset.set(0, -0.25, 0);
    else if (i === 1) offset.set(0.25, 0, 0);
    else offset.set(0, -0.25, 0);

    sprite.position
      .copy(dir)
      .multiplyScalar(len + 0.1)
      .add(offset);
    sprite.scale.set(1.2, 0.3, 1);
    scene.add(sprite);
    manager.track(sprite);
    manager.track(texture);
  }
}

// ── Eigenvectors visual ───────────────────────────────────────

export function createEigenvectorsVisual(
  THREE: typeof import('three'),
  manager: SceneManager,
  m: Matrix3x3
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const eigen = eigenDecomposition(m);

  const subscripts = ['₁', '₂', '₃'];
  for (let i = 0; i < eigen.real.length; i++) {
    const ep = eigen.real[i];
    const dir = new THREE.Vector3(ep.vector.x, ep.vector.y, ep.vector.z);
    const len = dir.length();
    if (len < 1e-10) continue;

    dir.normalize();
    const eigLen = Math.abs(ep.value) * len;
    const arrow = new THREE.ArrowHelper(
      dir,
      new THREE.Vector3(0, 0, 0),
      Math.min(eigLen, 8),
      0xffaa00,
      0.2,
      0.1
    );
    (arrow.line as any).material.opacity = 0.7;
    (arrow.line as any).material.transparent = true;
    scene.add(arrow);
    manager.track(arrow);

    const label = `λ${subscripts[i] || ''}`;
    const texCanvas = createLabelTexture(label, '#ffaa00', 36);
    const texture = new THREE.CanvasTexture(texCanvas);
    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.copy(dir).multiplyScalar(Math.min(eigLen, 8) + 0.5);
    sprite.scale.set(1.5, 0.4, 1);
    scene.add(sprite);
    manager.track(sprite);
    manager.track(texture);
  }
}

// ── 3D Determinant Volume (Parallelepiped) ────────────────────

/**
 * Creates a simple solid parallelepiped representing the determinant volume.
 */
export function createDeterminantVolume3D(
  THREE: typeof import('three'),
  manager: SceneManager,
  m: Matrix3x3,
  _theme: Required<CanvasTheme>
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const v1 = new THREE.Vector3(m.m00, m.m10, m.m20);
  const v2 = new THREE.Vector3(m.m01, m.m11, m.m21);
  const v3 = new THREE.Vector3(m.m02, m.m12, m.m22);

  const det = v1.dot(new THREE.Vector3().crossVectors(v2, v3));
  const volume = Math.abs(det);
  if (volume < 1e-10) return;

  const detColor = m.color || '#e67e22';

  // 8 corners of the parallelepiped
  const p = [
    [0, 0, 0],
    [v1.x, v1.y, v1.z],
    [v2.x, v2.y, v2.z],
    [v1.x + v2.x, v1.y + v2.y, v1.z + v2.z],
    [v3.x, v3.y, v3.z],
    [v1.x + v3.x, v1.y + v3.y, v1.z + v3.z],
    [v2.x + v3.x, v2.y + v3.y, v2.z + v3.z],
    [v1.x + v2.x + v3.x, v1.y + v2.y + v3.y, v1.z + v2.z + v3.z],
  ];

  // 6 faces as 2 triangles each (12 triangles total)
  const faces = [
    [0, 1, 3, 0, 3, 2], // bottom
    [4, 6, 7, 4, 7, 5], // top
    [0, 1, 5, 0, 5, 4], // front
    [2, 3, 7, 2, 7, 6], // back
    [0, 2, 6, 0, 6, 4], // left
    [1, 3, 7, 1, 7, 5], // right
  ];

  const allPositions: number[] = [];
  for (const face of faces) {
    for (const idx of face) {
      allPositions.push(p[idx][0], p[idx][1], p[idx][2]);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(allPositions, 3));
  geometry.computeVertexNormals();

  const material = new THREE.MeshBasicMaterial({
    color: hexToThreeColor(detColor),
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);
  manager.track(mesh);

  // Neon purple outline (12 edges of the parallelepiped)
  const edgePairs = [
    [0, 1],
    [0, 2],
    [0, 4],
    [1, 3],
    [1, 5],
    [2, 3],
    [2, 6],
    [3, 7],
    [4, 5],
    [4, 6],
    [5, 7],
    [6, 7],
  ];
  const edgeVerts: number[] = [];
  for (const [i, j] of edgePairs) {
    edgeVerts.push(p[i][0], p[i][1], p[i][2], p[j][0], p[j][1], p[j][2]);
  }
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgeVerts, 3));
  const edgeMat = new THREE.LineBasicMaterial({
    color: 0xbf5fff,
    transparent: true,
    opacity: 0.9,
  });
  const edges = new THREE.LineSegments(edgeGeo, edgeMat);
  scene.add(edges);
  manager.track(edges);

  // Volume label removed for cleaner visuals
}

// ── 3D Span Shading (Parallelogram/Parallelepiped) ────────────

/**
 * Creates a simple solid shape showing the span of selected vectors.
 * 2 vectors: parallelogram. 3 vectors: parallelepiped.
 */
export function createSpanShading3D(
  THREE: typeof import('three'),
  manager: SceneManager,
  vectors: { x: number; y: number; z: number }[],
  _theme: Required<CanvasTheme>
): void {
  const scene = manager.getScene() as any;
  if (!scene || vectors.length < 2) return;

  const v1 = vectors[0];
  const v2 = vectors[1];

  if (vectors.length === 2) {
    if (Math.hypot(v1.x, v1.y, v1.z) < 1e-10 || Math.hypot(v2.x, v2.y, v2.z) < 1e-10) return;

    // 4 corners: origin, v1, v1+v2, v2 → 2 triangles
    const positions = new Float32Array([
      0,
      0,
      0,
      v1.x,
      v1.y,
      v1.z,
      v1.x + v2.x,
      v1.y + v2.y,
      v1.z + v2.z,

      0,
      0,
      0,
      v1.x + v2.x,
      v1.y + v2.y,
      v1.z + v2.z,
      v2.x,
      v2.y,
      v2.z,
    ]);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();

    const material = new THREE.MeshBasicMaterial({
      color: 0x9b59b6,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    manager.track(mesh);

    // Neon purple outline (4 edges)
    const edgeVerts = [
      0,
      0,
      0,
      v1.x,
      v1.y,
      v1.z,
      v1.x,
      v1.y,
      v1.z,
      v1.x + v2.x,
      v1.y + v2.y,
      v1.z + v2.z,
      v1.x + v2.x,
      v1.y + v2.y,
      v1.z + v2.z,
      v2.x,
      v2.y,
      v2.z,
      v2.x,
      v2.y,
      v2.z,
      0,
      0,
      0,
    ];
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgeVerts, 3));
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0xbf5fff,
      transparent: true,
      opacity: 0.9,
    });
    const edges = new THREE.LineSegments(edgeGeo, edgeMat);
    scene.add(edges);
    manager.track(edges);
  } else if (vectors.length >= 3) {
    const v3 = vectors[2];

    // 8 corners of the parallelepiped
    const p = [
      [0, 0, 0],
      [v1.x, v1.y, v1.z],
      [v2.x, v2.y, v2.z],
      [v1.x + v2.x, v1.y + v2.y, v1.z + v2.z],
      [v3.x, v3.y, v3.z],
      [v1.x + v3.x, v1.y + v3.y, v1.z + v3.z],
      [v2.x + v3.x, v2.y + v3.y, v2.z + v3.z],
      [v1.x + v2.x + v3.x, v1.y + v2.y + v3.y, v1.z + v2.z + v3.z],
    ];

    // 6 faces as 2 triangles each (12 triangles total)
    const faces = [
      [0, 1, 3, 0, 3, 2], // bottom
      [4, 6, 7, 4, 7, 5], // top
      [0, 1, 5, 0, 5, 4], // front
      [2, 3, 7, 2, 7, 6], // back
      [0, 2, 6, 0, 6, 4], // left
      [1, 3, 7, 1, 7, 5], // right
    ];

    const allPositions: number[] = [];
    for (const face of faces) {
      for (const idx of face) {
        allPositions.push(p[idx][0], p[idx][1], p[idx][2]);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(allPositions, 3));
    geometry.computeVertexNormals();

    const material = new THREE.MeshBasicMaterial({
      color: 0x9b59b6,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    manager.track(mesh);

    // Neon purple outline (12 edges)
    const edgePairs = [
      [0, 1],
      [0, 2],
      [0, 4],
      [1, 3],
      [1, 5],
      [2, 3],
      [2, 6],
      [3, 7],
      [4, 5],
      [4, 6],
      [5, 7],
      [6, 7],
    ];
    const edgeVerts: number[] = [];
    for (const [i, j] of edgePairs) {
      edgeVerts.push(p[i][0], p[i][1], p[i][2], p[j][0], p[j][1], p[j][2]);
    }
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgeVerts, 3));
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0xbf5fff,
      transparent: true,
      opacity: 0.9,
    });
    const edges = new THREE.LineSegments(edgeGeo, edgeMat);
    scene.add(edges);
    manager.track(edges);
  }
}

// ── 3D Gram-Schmidt Orthonormal Basis ─────────────────────────

export function createGramSchmidt3D(
  THREE: typeof import('three'),
  manager: SceneManager,
  vectors: { x: number; y: number; z: number }[]
): void {
  const scene = manager.getScene() as any;
  if (!scene || vectors.length < 1) return;

  const basis = orthonormalize3D(vectors);

  const gsColor = '#eab308'; // Same yellow as 2D
  const colorHex = hexToThreeColor(gsColor);

  basis.forEach((v, i) => {
    const dir = new THREE.Vector3(v.x, v.y, v.z);
    const len = dir.length();
    if (len < 1e-10) return;

    dir.normalize();
    const arrow = new THREE.ArrowHelper(dir, new THREE.Vector3(0, 0, 0), len, colorHex, 0.2, 0.1);
    (arrow.line as any).material.opacity = 0.8;
    (arrow.line as any).material.transparent = true;
    // Dashed line style
    const dashedMat = new THREE.LineDashedMaterial({
      color: colorHex,
      dashSize: 0.15,
      gapSize: 0.1,
      transparent: true,
      opacity: 0.8,
    });
    (arrow.line as any).material = dashedMat;
    (arrow.line as any).computeLineDistances();
    scene.add(arrow);
    manager.track(arrow);

    const label = `u${i + 1}`;
    const texCanvas = createLabelTexture(label, gsColor, 36);
    const texture = new THREE.CanvasTexture(texCanvas);
    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.copy(dir).multiplyScalar(len + 0.5);
    sprite.scale.set(1.2, 0.35, 1);
    scene.add(sprite);
    manager.track(sprite);
    manager.track(texture);
  });
}

// ── 3D Kernel & Image ─────────────────────────────────────────

export function createKernelImage3D(
  THREE: typeof import('three'),
  manager: SceneManager,
  m: Matrix3x3
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const det = mat3Determinant(m);
  if (Math.abs(det) > 1e-10) return; // Only for singular matrices

  // Kernel: solve Ax = 0 via cross products of rows
  const rows = [
    new THREE.Vector3(m.m00, m.m01, m.m02),
    new THREE.Vector3(m.m10, m.m11, m.m12),
    new THREE.Vector3(m.m20, m.m21, m.m22),
  ];

  // Try cross product of pairs of rows to find kernel direction
  let kernelDir: any = null;
  for (let i = 0; i < 3 && !kernelDir; i++) {
    for (let j = i + 1; j < 3 && !kernelDir; j++) {
      const cp = new THREE.Vector3().crossVectors(rows[i], rows[j]);
      if (cp.length() > 1e-10) {
        kernelDir = cp.normalize();
      }
    }
  }

  // Rank-1 fallback: all rows are parallel, kernel is a 2D plane
  let kernelIsPlane = false;
  let kernelPlaneBasis: [any, any] | null = null;
  if (!kernelDir) {
    const rowDir = rows.find((r) => r.length() > 1e-10);
    if (rowDir) {
      rowDir.normalize();
      kernelIsPlane = true;
      const arbitrary =
        Math.abs(rowDir.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const k1 = new THREE.Vector3().crossVectors(rowDir, arbitrary).normalize();
      const k2 = new THREE.Vector3().crossVectors(rowDir, k1).normalize();
      kernelPlaneBasis = [k1, k2];
    }
  }

  // Image: non-zero column vectors
  const cols = [
    new THREE.Vector3(m.m00, m.m10, m.m20),
    new THREE.Vector3(m.m01, m.m11, m.m21),
    new THREE.Vector3(m.m02, m.m12, m.m22),
  ];

  const imageDirs: any[] = [];
  for (const col of cols) {
    if (col.length() > 1e-10) {
      imageDirs.push(col.clone().normalize());
      break; // First non-zero column is the image direction
    }
  }

  // Draw kernel line (red dashed)
  if (kernelDir) {
    const kernelScale = 4;
    const kernelVerts = new Float32Array([
      -kernelDir.x * kernelScale,
      -kernelDir.y * kernelScale,
      -kernelDir.z * kernelScale,
      kernelDir.x * kernelScale,
      kernelDir.y * kernelScale,
      kernelDir.z * kernelScale,
    ]);
    const kernelGeo = new THREE.BufferGeometry();
    kernelGeo.setAttribute('position', new THREE.BufferAttribute(kernelVerts, 3));
    const kernelMat = new THREE.LineDashedMaterial({
      color: 0xe74c3c,
      dashSize: 0.2,
      gapSize: 0.15,
      transparent: true,
      opacity: 0.8,
    });
    const kernelLine = new THREE.Line(kernelGeo, kernelMat);
    kernelLine.computeLineDistances();
    scene.add(kernelLine);
    manager.track(kernelLine);

    // Label
    const texCanvas = createLabelTexture('Kernel', '#e74c3c', 36);
    const texture = new THREE.CanvasTexture(texCanvas);
    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.set(
      kernelDir.x * (kernelScale + 0.5),
      kernelDir.y * (kernelScale + 0.5),
      kernelDir.z * (kernelScale + 0.5)
    );
    sprite.scale.set(1.5, 0.4, 1);
    scene.add(sprite);
    manager.track(sprite);
    manager.track(texture);
  }

  // Draw kernel plane for rank-1 matrices (red transparent)
  if (kernelIsPlane && kernelPlaneBasis) {
    const [k1, k2] = kernelPlaneBasis;
    const planeScale = 4;
    const positions = [
      // Two triangles forming a quad
      -k1.x * planeScale - k2.x * planeScale,
      -k1.y * planeScale - k2.y * planeScale,
      -k1.z * planeScale - k2.z * planeScale,

      k1.x * planeScale - k2.x * planeScale,
      k1.y * planeScale - k2.y * planeScale,
      k1.z * planeScale - k2.z * planeScale,

      k1.x * planeScale + k2.x * planeScale,
      k1.y * planeScale + k2.y * planeScale,
      k1.z * planeScale + k2.z * planeScale,

      -k1.x * planeScale - k2.x * planeScale,
      -k1.y * planeScale - k2.y * planeScale,
      -k1.z * planeScale - k2.z * planeScale,

      k1.x * planeScale + k2.x * planeScale,
      k1.y * planeScale + k2.y * planeScale,
      k1.z * planeScale + k2.z * planeScale,

      -k1.x * planeScale + k2.x * planeScale,
      -k1.y * planeScale + k2.y * planeScale,
      -k1.z * planeScale + k2.z * planeScale,
    ];
    const planeGeo = new THREE.BufferGeometry();
    planeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    planeGeo.computeVertexNormals();
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0xe74c3c,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const planeMesh = new THREE.Mesh(planeGeo, planeMat);
    scene.add(planeMesh);
    manager.track(planeMesh);

    // Label
    const texCanvas = createLabelTexture('Kernel (plane)', '#e74c3c', 36);
    const texture = new THREE.CanvasTexture(texCanvas);
    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.set(
      k1.x * (planeScale + 0.5),
      k1.y * (planeScale + 0.5),
      k1.z * (planeScale + 0.5)
    );
    sprite.scale.set(2, 0.4, 1);
    scene.add(sprite);
    manager.track(sprite);
    manager.track(texture);
  }

  // Draw image line (blue dashed)
  if (imageDirs.length > 0) {
    const imgDir = imageDirs[0];
    const imgScale = 4;
    const imgVerts = new Float32Array([
      -imgDir.x * imgScale,
      -imgDir.y * imgScale,
      -imgDir.z * imgScale,
      imgDir.x * imgScale,
      imgDir.y * imgScale,
      imgDir.z * imgScale,
    ]);
    const imgGeo = new THREE.BufferGeometry();
    imgGeo.setAttribute('position', new THREE.BufferAttribute(imgVerts, 3));
    const imgMat = new THREE.LineDashedMaterial({
      color: 0x3498db,
      dashSize: 0.2,
      gapSize: 0.15,
      transparent: true,
      opacity: 0.8,
    });
    const imgLine = new THREE.Line(imgGeo, imgMat);
    imgLine.computeLineDistances();
    scene.add(imgLine);
    manager.track(imgLine);

    // Label
    const texCanvas = createLabelTexture('Image', '#3498db', 36);
    const texture = new THREE.CanvasTexture(texCanvas);
    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.set(
      imgDir.x * (imgScale + 0.5),
      imgDir.y * (imgScale + 0.5),
      imgDir.z * (imgScale + 0.5)
    );
    sprite.scale.set(1.5, 0.4, 1);
    scene.add(sprite);
    manager.track(sprite);
    manager.track(texture);
  }
}

// ── 3D Least Squares ──────────────────────────────────────────

export function createLeastSquares3D(
  THREE: typeof import('three'),
  manager: SceneManager,
  vectors: { x: number; y: number; z: number }[]
): void {
  const scene = manager.getScene() as any;
  if (!scene || vectors.length < 2) return;

  // Project to XY plane for regression (treat as data points)
  const points: [number, number][] = vectors.map((v) => [v.x, v.y]);

  let slope = 0;
  let intercept = 0;
  let hasFit = false;

  try {
    const fit = fitLine(points);
    slope = fit.slope;
    intercept = fit.intercept;
    hasFit = true;
  } catch {
    return; // Fit failed
  }

  if (!hasFit) return;

  // Draw regression line in 3D (on z=0 plane, extending across visible range)
  const xMin = -6;
  const xMax = 6;
  const yMin = slope * xMin + intercept;
  const yMax = slope * xMax + intercept;

  const lineVerts = new Float32Array([xMin, yMin, 0, xMax, yMax, 0]);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(lineVerts, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: 0x3498db,
    transparent: true,
    opacity: 0.9,
    linewidth: 2,
  });
  const line = new THREE.Line(lineGeo, lineMat);
  scene.add(line);
  manager.track(line);

  // Draw residual lines and data points
  for (const v of vectors) {
    const lineY = slope * v.x + intercept;

    // Residual line (green dashed)
    const resVerts = new Float32Array([v.x, v.y, v.z, v.x, lineY, v.z]);
    const resGeo = new THREE.BufferGeometry();
    resGeo.setAttribute('position', new THREE.BufferAttribute(resVerts, 3));
    const resMat = new THREE.LineDashedMaterial({
      color: 0x2ecc71,
      dashSize: 0.1,
      gapSize: 0.08,
      transparent: true,
      opacity: 0.7,
    });
    const resLine = new THREE.Line(resGeo, resMat);
    resLine.computeLineDistances();
    scene.add(resLine);
    manager.track(resLine);

    // Data point sphere (red)
    const sphereGeo = new THREE.SphereGeometry(0.1, 8, 6);
    const sphereMat = new THREE.MeshPhongMaterial({
      color: 0xe74c3c,
      transparent: true,
      opacity: 0.9,
    });
    const sphere = new THREE.Mesh(sphereGeo, sphereMat);
    sphere.position.set(v.x, v.y, v.z);
    scene.add(sphere);
    manager.track(sphere);
  }
}

// ── 3D Projection Snapper ─────────────────────────────────────

export function createProjectionSnapper3D(
  THREE: typeof import('three'),
  manager: SceneManager,
  v1: { x: number; y: number; z: number },
  v2: { x: number; y: number; z: number }
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const u = new THREE.Vector3(v2.x, v2.y, v2.z);
  const uMagSq = u.lengthSq();
  if (uMagSq < 1e-10) return;

  const a = new THREE.Vector3(v1.x, v1.y, v1.z);
  const scalar = a.dot(u) / uMagSq;

  const projection = u.clone().multiplyScalar(scalar);
  const residual = a.clone().sub(projection);

  // Draw "onto" vector line (dashed, extending in both directions)
  const uNorm = u.clone().normalize();
  const lineScale = 3;
  const lineVerts = new Float32Array([
    -uNorm.x * lineScale,
    -uNorm.y * lineScale,
    -uNorm.z * lineScale,
    uNorm.x * lineScale,
    uNorm.y * lineScale,
    uNorm.z * lineScale,
  ]);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(lineVerts, 3));
  const lineMat = new THREE.LineDashedMaterial({
    color: 0xe74c3c,
    dashSize: 0.2,
    gapSize: 0.15,
    transparent: true,
    opacity: 0.4,
  });
  const ontoLine = new THREE.Line(lineGeo, lineMat);
  ontoLine.computeLineDistances();
  scene.add(ontoLine);
  manager.track(ontoLine);

  // Draw projection vector (red arrow from origin)
  const projDir = projection.clone().normalize();
  const projLen = projection.length();
  if (projLen > 1e-10) {
    const projArrow = new THREE.ArrowHelper(
      projDir,
      new THREE.Vector3(0, 0, 0),
      projLen,
      0xe74c3c,
      0.25,
      0.12
    );
    scene.add(projArrow);
    manager.track(projArrow);

    // Label for projection
    const texCanvas = createLabelTexture('proj', '#e74c3c', 36);
    const texture = new THREE.CanvasTexture(texCanvas);
    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.copy(projDir).multiplyScalar(projLen + 0.5);
    sprite.scale.set(1.2, 0.35, 1);
    scene.add(sprite);
    manager.track(sprite);
    manager.track(texture);
  }

  // Draw residual vector (green dashed from projection point to v1)
  if (residual.length() > 1e-10) {
    const resVerts = new Float32Array([projection.x, projection.y, projection.z, a.x, a.y, a.z]);
    const resGeo = new THREE.BufferGeometry();
    resGeo.setAttribute('position', new THREE.BufferAttribute(resVerts, 3));
    const resMat = new THREE.LineDashedMaterial({
      color: 0x2ecc71,
      dashSize: 0.1,
      gapSize: 0.08,
      transparent: true,
      opacity: 0.8,
    });
    const resLine = new THREE.Line(resGeo, resMat);
    resLine.computeLineDistances();
    scene.add(resLine);
    manager.track(resLine);

    // Arrowhead for residual
    const resDir = residual.clone().normalize();
    const resArrowLen = residual.length();
    const resArrow = new THREE.ArrowHelper(
      resDir,
      projection.clone(),
      resArrowLen,
      0x2ecc71,
      0.2,
      0.1
    );
    (resArrow.line as any).material.opacity = 0;
    (resArrow.line as any).material.transparent = true;
    scene.add(resArrow);
    manager.track(resArrow);
  }

  // Draw the original vector (blue arrow)
  const aDir = a.clone().normalize();
  const aLen = a.length();
  if (aLen > 1e-10) {
    const aArrow = new THREE.ArrowHelper(
      aDir,
      new THREE.Vector3(0, 0, 0),
      aLen,
      0x3498db,
      0.25,
      0.12
    );
    scene.add(aArrow);
    manager.track(aArrow);

    const texCanvas = createLabelTexture('v', '#3498db', 36);
    const texture = new THREE.CanvasTexture(texCanvas);
    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.copy(aDir).multiplyScalar(aLen + 0.5);
    sprite.scale.set(1.2, 0.35, 1);
    scene.add(sprite);
    manager.track(sprite);
    manager.track(texture);
  }

  // Right angle marker at projection point
  if (projLen > 1e-10 && residual.length() > 1e-10) {
    const markerSize = 0.25;
    const uDir = u.clone().normalize().multiplyScalar(-markerSize);
    const rDir = residual.clone().normalize().multiplyScalar(markerSize);
    const corner = projection.clone();

    const rightAngleVerts = new Float32Array([
      corner.x + uDir.x,
      corner.y + uDir.y,
      corner.z + uDir.z,
      corner.x,
      corner.y,
      corner.z,
      corner.x + rDir.x,
      corner.y + rDir.y,
      corner.z + rDir.z,
    ]);
    const raGeo = new THREE.BufferGeometry();
    raGeo.setAttribute('position', new THREE.BufferAttribute(rightAngleVerts, 3));
    const raMat = new THREE.LineBasicMaterial({
      color: 0x2ecc71,
      transparent: true,
      opacity: 0.8,
    });
    const raLine = new THREE.Line(raGeo, raMat);
    scene.add(raLine);
    manager.track(raLine);
  }
}

// ── Full scene update from state ──────────────────────────────

export function updateScene(
  THREE: typeof import('three'),
  manager: SceneManager,
  state: RenderState3D,
  rebuildInfrastructure = true
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const theme = resolve3DTheme(state.canvasTheme);

  // Update scene background to match theme
  manager.setBackground(theme.canvasBg);

  if (rebuildInfrastructure) {
    // Full teardown — needed on theme change, mode switch, or first build
    manager.clearTracked();

    // ── Fog for depth cues ──
    scene.fog = new THREE.FogExp2(hexToThreeColor(theme.canvasBg), 0.018);

    // ── XZ floor plane (subtle ground surface) ──
    const floorGeo = new THREE.PlaneGeometry(200, 200);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.04,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    scene.add(floor);
    manager.trackInfrastructure(floor);

    // ── Dynamic infinite grid planes (XY at z=0, XZ at y=0, YZ at x=0) ──
    const grids: SimpleGridPlane[] = [
      new SimpleGridPlane(0, 1, 2, 0, false), // XY plane (z=0) — secondary
      new SimpleGridPlane(0, 2, 1, 0, true), // XZ plane (y=0) — PRIMARY floor
      new SimpleGridPlane(1, 2, 0, 0, false), // YZ plane (x=0) — secondary
    ];

    for (const g of grids) {
      g.init(THREE, scene, theme);
      for (const obj of g.getObjects()) manager.trackInfrastructure(obj);
    }

    // ── Dynamic infinite axes with numbered ticks ──
    const axes: DynamicAxis[] = [
      new DynamicAxis(0, theme), // X
      new DynamicAxis(1, theme), // Y
      new DynamicAxis(2, theme), // Z
    ];

    for (const ax of axes) {
      ax.init(THREE, scene);
      for (const obj of ax.getObjects()) manager.trackInfrastructure(obj);
    }

    // ── Per-frame update: refresh grids + axes based on camera ──
    manager.setFrameUpdate((three) => {
      const cam = manager.getCamera() as any;
      if (!cam) return;

      const extent = getVisibleExtent(cam);

      for (const g of grids) g.update(three, extent);
      for (const ax of axes) ax.update(three, extent);
    });
  } else {
    // Data-only update — keep infrastructure, only clear data objects
    manager.clearData();
  }

  // ── Vectors ──
  for (const v of state.vectors) {
    // Skip hidden vectors
    if ((v as any).visible === false) continue;
    createVectorArrow(THREE, manager, v, state.hoveredVectorId);
  }

  // ── Computed results ──
  for (const r of state.computedResults) {
    createVectorArrow(THREE, manager, r, state.hoveredVectorId);
  }

  // ── Matrix-dependent visualizers: use active matrix or first available ──
  const activeMatrix = state.activeMatrixId
    ? state.matrices.find((m) => m.id === state.activeMatrixId)
    : state.matrices.length > 0
      ? state.matrices[0]
      : undefined;

  if (activeMatrix) {
    if (state.visualizerStates?.basisVectors) {
      createBasisVectorsVisual(THREE, manager, activeMatrix, theme);
    }
    if (state.visualizerStates?.eigenvectors) {
      createEigenvectorsVisual(THREE, manager, activeMatrix);
    }
    // ── 3D Determinant Volume ──
    if (state.visualizerStates?.determinant) {
      createDeterminantVolume3D(THREE, manager, activeMatrix, theme);
    }
    // ── 3D Kernel & Image ──
    if (state.visualizerStates?.kernelImage) {
      createKernelImage3D(THREE, manager, activeMatrix);
    }
  }

  // ── 3D Span Shading (uses selected vectors) ──
  if (state.visualizerStates?.spanShading && state.vectors.length >= 2) {
    const args = state.visualizerArgs?.['spanShading'];
    let spanVecs = state.vectors;
    if (args && args.length >= 2) {
      const selected = args
        .map((id) => state.vectors.find((v) => v.id === id))
        .filter((v): v is Vector3D => v !== undefined);
      if (selected.length >= 2) spanVecs = selected;
    }
    createSpanShading3D(THREE, manager, spanVecs, theme);
  }

  // ── 3D Gram-Schmidt ──
  if (state.visualizerStates?.gramSchmidt && state.vectors.length >= 1) {
    const args = state.visualizerArgs?.['gramSchmidt'];
    let gsVecs: { x: number; y: number; z: number }[];
    if (args && args.length > 0) {
      gsVecs = args
        .map((id) => state.vectors.find((v) => v.id === id))
        .filter((v): v is Vector3D => v !== undefined)
        .map((v) => ({ x: v.x, y: v.y, z: v.z }));
    } else {
      gsVecs = state.vectors.slice(0, 3).map((v) => ({ x: v.x, y: v.y, z: v.z }));
    }
    if (gsVecs.length >= 1) {
      createGramSchmidt3D(THREE, manager, gsVecs);
    }
  }

  // ── 3D Least Squares ──
  if (state.visualizerStates?.leastSquares && state.vectors.length >= 2) {
    const args = state.visualizerArgs?.['leastSquares'];
    let lsVecs: { x: number; y: number; z: number }[];
    if (args && args.length > 0) {
      lsVecs = args
        .map((id) => state.vectors.find((v) => v.id === id))
        .filter((v): v is Vector3D => v !== undefined)
        .map((v) => ({ x: v.x, y: v.y, z: v.z }));
    } else {
      lsVecs = state.vectors.map((v) => ({ x: v.x, y: v.y, z: v.z }));
    }
    if (lsVecs.length >= 2) {
      createLeastSquares3D(THREE, manager, lsVecs);
    }
  }

  // ── 3D Projection Snapper ──
  if (state.visualizerStates?.projectionSnapper && state.vectors.length >= 2) {
    const args = state.visualizerArgs?.['projectionSnapper'];
    const v1 = args?.[0]
      ? state.vectors.find((v) => v.id === args[0]) || state.vectors[0]
      : state.vectors[0];
    const v2 = args?.[1]
      ? state.vectors.find((v) => v.id === args[1]) || state.vectors[1] || state.vectors[0]
      : state.vectors[1] || state.vectors[0];
    if (v1 && v2) {
      createProjectionSnapper3D(
        THREE,
        manager,
        { x: v1.x, y: v1.y, z: v1.z },
        { x: v2.x, y: v2.y, z: v2.z }
      );
    }
  }
}
