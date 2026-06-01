---
aliases:
  - threejs-scene-objects.ts
tags:
  - blueprint
  - renderer
  - threejs
  - webgl
  - graphics
  - render-loop
  - meshes
type: file
related:
  - '[[types.ts]]'
  - '[[threejs-scene-manager.ts]]'
  - '[[niceStep.ts]]'
tests: []
tested_by: []
---

# 🎨 Three.js 3D Visualizer Objects

**Path:** `src/lib/renderer/threejs-scene-objects.ts`  
**Role:** Builder functions and updates for Three.js 3D visualizers, dynamic axes, and infinite grids.  
**🧠 Graphics & Rendering Pipeline:** Maps linear transformation states (`RenderState3D`) to three-dimensional WebGL meshes, line segments, billboarded text sprites, and colored geometries. It handles camera coordinate projections and builds mathematical volumes (parallelepipeds, spans, projections) for 3D rendering.

---

## Pipeline & State Architecture

This module manages the construction and updates of 3D objects in the scene:

- **Damping & Updates:** Rather than rebuilding static structures (like grids and axes) on every frame, properties are updated dynamically based on camera distance.
- **Resource Cleanup:** Textures and geometries generated on the fly are registered to the manager's tracking arrays to ensure clean disposal.

---

## Block 1: Imports, Theme Resolution & Color Utilities

### The Logic

```typescript
import type { Vector3D, Matrix3x3, ComputedResult3D } from '../../types/index';
import type { CanvasTheme, RenderState3D } from './types';
import type { SceneManager } from './threejs-scene-manager';
import { determinant as mat3Determinant } from '../math/matrix3x3';
import { niceStep } from './grid/niceStep';
import { fitLine } from '../math/least-squares';

// ── Private types and defaults ──────────────────────────────────

interface Theme3D {
  canvasBg: string;
  gridColor: string;
  axisX: string;
  axisY: string;
  axisZ: string;
  labelColor: string;
}

const DEFAULT_THEME_3D: Theme3D = {
  canvasBg: '#111827',
  gridColor: '#374151',
  axisX: '#ef4444',
  axisY: '#10b981',
  axisZ: '#3b82f6',
  labelColor: '#9ca3af',
};

function resolve3DTheme(canvasTheme?: CanvasTheme): Theme3D {
  if (!canvasTheme) return DEFAULT_THEME_3D;
  return {
    canvasBg: canvasTheme.canvasBg,
    gridColor: canvasTheme.gridMinor,
    axisX: '#ef4444', // keep standard R,G,B for X,Y,Z axes
    axisY: '#10b981',
    axisZ: '#3b82f6',
    labelColor: canvasTheme.tickLabelColor,
  };
}

function hexToThreeColor(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}
```

_Code Annotations:_ Imports 3D matrix math utilities and types. Defines fallback theme properties. `resolve3DTheme` resolves hex properties, and `hexToThreeColor` parses colors for Three.js.

### The Render Pipeline & State Flow

1. **Theme Setup:** When updating the scene, the theme builder processes the theme config to set colors for grid and axis meshes.
2. **Color Parsing:** Color strings are converted into hex integers for Three.js materials (`THREE.Color`).

### The 'Why' (Memory & GPU Efficiency)

- **Avoiding String Parsing on Tick:** Hex conversion (`hexToThreeColor`) is executed only during scene rebuild calls rather than on every frame render tick, minimizing CPU execution.

---

## Block 2: Camera Extent Evaluation & Label Texture Generators

### The Logic

```typescript
/** Calculate visible range in world units based on camera position and distance */
function getVisibleExtent(camera: any): number {
  if (!camera) return 10;
  const pos = camera.position;
  const dist = Math.sqrt(pos.x * pos.x + pos.y * pos.y + pos.z * pos.z);
  // Empirically determine visible boundary based on camera distance
  return Math.max(5, dist * 0.95);
}

/** Draw a dynamic texture containing a label using an internal canvas context */
function createLabelTexture(
  text: string,
  colorStr: string,
  fontSize = 32,
  width = 128,
  height = 64
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.fillStyle = colorStr;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2);
  }
  return canvas;
}
```

_Code Annotations:_ `getVisibleExtent` calculates viewport dimensions based on camera distance. `createLabelTexture` generates off-screen HTMLCanvasElements containing text markers.

### The Render Pipeline & State Flow

1. **Billboard Creation:** Canvas labels are uploaded as dynamic textures (`THREE.CanvasTexture`) and mapped onto screen-facing sprites (`THREE.Sprite`) at the ends of vectors.
2. **Level of Detail (LOD) Checks:** Grid and axis renderers read the camera's visible extent to adjust line density.

### The 'Why' (Memory & GPU Efficiency)

- **Off-screen Canvas Texturing:** Canvas billboard sprites bypass heavy SVG layouts. Reusing textures and mapping them directly to simple sprites keeps GPU rasterization performant.

---

## Block 3: Dynamic 3D Grid Planes

### The Logic

```typescript
class SimpleGridPlane {
  private axis1: number;
  private axis2: number;
  private normalAxis: number;
  private coord: number;
  private isPrimary: boolean;
  private objects: any[] = [];
  private material: any = null;
  private lineMat: any = null;

  constructor(axis1: number, axis2: number, normalAxis: number, coord: number, isPrimary: boolean) {
    this.axis1 = axis1;
    this.axis2 = axis2;
    this.normalAxis = normalAxis;
    this.coord = coord;
    this.isPrimary = isPrimary;
  }

  init(THREE: typeof import('three'), scene: any, theme: Theme3D) {
    this.material = new THREE.MeshBasicMaterial({
      color: hexToThreeColor(theme.canvasBg),
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const gridColorHex = hexToThreeColor(theme.gridColor);
    this.lineMat = new THREE.LineBasicMaterial({
      color: gridColorHex,
      transparent: true,
      opacity: this.isPrimary ? 0.22 : 0.08,
    });
  }

  update(THREE: typeof import('three'), extent: number) {
    this.objects.forEach((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.parent) obj.parent.remove(obj);
    });
    this.objects = [];

    const step = niceStep(10 / extent, 100);
    const range = Math.ceil(extent / step) * step;

    const vertices: number[] = [];
    for (let i = -range; i <= range; i += step) {
      // Line parallel to axis2
      const p1 = [0, 0, 0];
      const p2 = [0, 0, 0];
      p1[this.axis1] = i;
      p1[this.axis2] = -range;
      p1[this.normalAxis] = this.coord;

      p2[this.axis1] = i;
      p2[this.axis2] = range;
      p2[this.normalAxis] = this.coord;

      vertices.push(...p1, ...p2);

      // Line parallel to axis1
      const q1 = [0, 0, 0];
      const q2 = [0, 0, 0];
      q1[this.axis2] = i;
      q1[this.axis1] = -range;
      q1[this.normalAxis] = this.coord;

      q2[this.axis2] = i;
      q2[this.axis1] = range;
      q2[this.normalAxis] = this.coord;

      vertices.push(...q1, ...q2);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    const segments = new THREE.LineSegments(geometry, this.lineMat);
    this.objects.push(segments);

    const activeScene = segments as any;
    if (activeScene) {
      const parentScene =
        (THREE as any).currentScene || (activeScene.parent ?? (THREE as any).scene);
      if (parentScene) parentScene.add(segments);
    }
  }

  getObjects() {
    return this.objects;
  }
}
```

_Code Annotations:_ `SimpleGridPlane` constructs gridlines for coordinate planes. `init` builds sharing materials, and `update` disposes old geometries and updates vertex attributes based on the current camera zoom level.

### The Render Pipeline & State Flow

1. **Dynamic Grid Slicing:** As the camera zooms in or out, `update` computes new grid step sizes and updates line vertices.
2. **Buffer Allocation:** Rebuilds line coordinates using `Float32BufferAttribute` arrays to update WebGL buffers.

### The 'Why' (Memory & GPU Efficiency)

- **Garbage Mitigation:** Reuses materials and disposes of old geometries before adding new ones, preventing CPU and GPU memory leaks.
- **Batched Rendering:** Draws grids using `LineSegments` to batch lines into a single draw call.

---

## Block 4: Dynamic 3D Axis System

### The Logic

```typescript
class DynamicAxis {
  private dim: number;
  private theme: Theme3D;
  private objects: any[] = [];
  private mat: any = null;
  private labelSprites: any[] = [];

  constructor(dim: number, theme: Theme3D) {
    this.dim = dim;
    this.theme = theme;
  }

  init(THREE: typeof import('three'), scene: any) {
    let colorHex = 0xffffff;
    if (this.dim === 0) colorHex = hexToThreeColor(this.theme.axisX);
    else if (this.dim === 1) colorHex = hexToThreeColor(this.theme.axisY);
    else colorHex = hexToThreeColor(this.theme.axisZ);

    this.mat = new THREE.LineBasicMaterial({
      color: colorHex,
      linewidth: 2,
      transparent: true,
      opacity: 0.8,
    });
  }

  update(THREE: typeof import('three'), extent: number) {
    this.objects.forEach((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.parent) obj.parent.remove(obj);
    });
    this.objects = [];

    this.labelSprites.forEach((sp) => {
      if (sp.material.map) sp.material.map.dispose();
      sp.material.dispose();
      if (sp.parent) sp.parent.remove(sp);
    });
    this.labelSprites = [];

    const range = Math.max(10, Math.ceil(extent));
    const vertices: number[] = [];

    // Line stretching across extent
    const p1 = [0, 0, 0];
    const p2 = [0, 0, 0];
    p1[this.dim] = -range;
    p2[this.dim] = range;
    vertices.push(...p1, ...p2);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    const line = new THREE.Line(geometry, this.mat);
    this.objects.push(line);

    // Ticks and labels
    const step = niceStep(10 / extent, 100);
    const tickLen = 0.15;

    const tickVerts: number[] = [];
    for (let i = -range; i <= range; i += step) {
      if (Math.abs(i) < 1e-9) continue; // skip origin

      const tp1 = [0, 0, 0];
      const tp2 = [0, 0, 0];
      tp1[this.dim] = i;
      tp2[this.dim] = i;

      // Tick perpendicular direction
      const perpDim = (this.dim + 1) % 3;
      tp1[perpDim] = -tickLen / 2;
      tp2[perpDim] = tickLen / 2;

      tickVerts.push(...tp1, ...tp2);

      // Create billboards for ticks
      const labelText = parseFloat(i.toPrecision(6)).toString();
      const texCanvas = createLabelTexture(labelText, this.theme.labelColor, 32);
      const texture = new THREE.CanvasTexture(texCanvas);
      const spriteMat = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(spriteMat);

      const sPos = [0, 0, 0];
      sPos[this.dim] = i;
      sPos[perpDim] = tickLen * 2;
      sprite.position.set(sPos[0], sPos[1], sPos[2]);
      sprite.scale.set(0.6, 0.3, 1);

      this.labelSprites.push(sprite);
    }

    const tickGeo = new THREE.BufferGeometry();
    tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickVerts, 3));
    const ticks = new THREE.LineSegments(tickGeo, this.mat);
    this.objects.push(ticks);

    const activeScene = line as any;
    if (activeScene) {
      const parentScene =
        (THREE as any).currentScene || (activeScene.parent ?? (THREE as any).scene);
      if (parentScene) {
        parentScene.add(line);
        parentScene.add(ticks);
        this.labelSprites.forEach((sp) => parentScene.add(sp));
      }
    }
  }

  getObjects() {
    return [...this.objects, ...this.labelSprites];
  }
}
```

_Code Annotations:_ `DynamicAxis` updates coordinate axes and ticks. Cleans up old geometries, maps coordinate ticks based on view offsets, and creates dynamic label sprites.

### The Render Pipeline & State Flow

1. **Dynamic Grid Recalculation:** Generates coordinates along the active axis and pushes lines and labels to the rendering pipeline.
2. **Text Sprite Disposals:** Replaces old textures to prevent graphics memory leaks during zoom updates.

### The 'Why' (Memory & GPU Efficiency)

- **Texture Disposals:** Properly calls `dispose()` on both canvas textures and material states. Neglecting texture cleanup leads to CPU/GPU leaks.

---

## Block 5: 3D Vector Drawing & Orthonormalization Helpers

### The Logic

```typescript
function orthonormalize3D(vectors: { x: number; y: number; z: number }[]): {
  x: number;
  y: number;
  z: number;
}[] {
  const basis: { x: number; y: number; z: number }[] = [];

  for (let i = 0; i < vectors.length; i++) {
    const v = vectors[i];
    let projX = 0,
      projY = 0,
      projZ = 0;

    for (let j = 0; j < basis.length; j++) {
      const u = basis[j];
      const uLenSq = u.x * u.x + u.y * u.y + u.z * u.z;
      if (uLenSq < 1e-10) continue;

      const dot = v.x * u.x + v.y * u.y + v.z * u.z;
      const scalar = dot / uLenSq;

      projX += scalar * u.x;
      projY += scalar * u.y;
      projZ += scalar * u.z;
    }

    const orthX = v.x - projX;
    const orthY = v.y - projY;
    const orthZ = v.z - projZ;

    const len = Math.sqrt(orthX * orthX + orthY * orthY + orthZ * orthZ);
    if (len > 1e-8) {
      basis.push({ x: orthX / len, y: orthY / len, z: orthZ / len });
    } else {
      basis.push({ x: 0, y: 0, z: 0 });
    }
  }

  return basis;
}

export function createVectorArrow(
  THREE: typeof import('three'),
  manager: SceneManager,
  v: { x: number; y: number; z: number; color: string; name?: string; id?: string },
  hoveredId?: string | null
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const dir = new THREE.Vector3(v.x, v.y, v.z);
  const len = dir.length();
  if (len < 1e-10) return;

  dir.normalize();

  const isHovered = hoveredId && v.id === hoveredId;
  const colorHex = hexToThreeColor(v.color);

  // Large arrow pointer structure
  const arrow = new THREE.ArrowHelper(
    dir,
    new THREE.Vector3(0, 0, 0),
    len,
    colorHex,
    isHovered ? 0.35 : 0.25,
    isHovered ? 0.18 : 0.12
  );
  if (isHovered) {
    (arrow.line as any).material.linewidth = 4;
  }
  scene.add(arrow);
  manager.track(arrow);

  // Dynamic billboard labeling
  if (v.name) {
    const texCanvas = createLabelTexture(v.name, v.color, 36);
    const texture = new THREE.CanvasTexture(texCanvas);
    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.copy(dir).multiplyScalar(len + 0.3);
    sprite.scale.set(0.8, 0.25, 1);
    scene.add(sprite);
    manager.track(sprite);
    manager.track(texture);
  }
}
```

_Code Annotations:_ `orthonormalize3D` orthogonalizes vectors using Gram-Schmidt algorithms. `createVectorArrow` instantiates a colored `THREE.ArrowHelper` and maps text labels using sprite billboard textures.

### The Render Pipeline & State Flow

1. **Interactive Scale adjustments:** Increases arrowhead and line sizes if the vector matches `hoveredId`.
2. **Label Alignment:** Moves label sprites along normalized vector directions to prevent overlaps with arrowhead meshes.

### The 'Why' (Memory & GPU Efficiency)

- **ArrowHelper Reuses:** Utilizes built-in WebGL structures (`ArrowHelper`) rather than building mesh cylinders from scratch, keeping draw call paths efficient.

---

## Block 6: Core Matrix Properties Visualizers

### The Logic

```typescript
export function createBasisVectorsVisual(
  THREE: typeof import('three'),
  manager: SceneManager,
  m: Matrix3x3,
  theme: Theme3D
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const b1 = new THREE.Vector3(m.m00, m.m10, m.m20);
  const b2 = new THREE.Vector3(m.m01, m.m11, m.m21);
  const b3 = new THREE.Vector3(m.m02, m.m12, m.m22);

  const vectors = [
    { dir: b1, label: "i'", color: theme.axisX },
    { dir: b2, label: "j'", color: theme.axisY },
    { dir: b3, label: "k'", color: theme.axisZ },
  ];

  vectors.forEach((v) => {
    const len = v.dir.length();
    if (len < 1e-10) return;
    const normDir = v.dir.clone().normalize();
    const colorHex = hexToThreeColor(v.color);

    const arrow = new THREE.ArrowHelper(
      normDir,
      new THREE.Vector3(0, 0, 0),
      len,
      colorHex,
      0.2,
      0.1
    );
    scene.add(arrow);
    manager.track(arrow);

    const texCanvas = createLabelTexture(v.label, v.color, 36);
    const texture = new THREE.CanvasTexture(texCanvas);
    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.copy(normDir).multiplyScalar(len + 0.3);
    sprite.scale.set(0.8, 0.25, 1);
    scene.add(sprite);
    manager.track(sprite);
    manager.track(texture);
  });
}

export function createEigenvectorsVisual(
  THREE: typeof import('three'),
  manager: SceneManager,
  m: Matrix3x3
): void {
  // 3D Power Iteration approach for real eigenvalues
  const scene = manager.getScene() as any;
  if (!scene) return;

  // Compute a few eigenvector directions using basic iteration
  const evColors = ['#f59e0b', '#d946ef', '#06b6d4'];
  const vectors = [
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, 0, 1),
  ];

  const results: { dir: any; value: number }[] = [];

  for (const startVec of vectors) {
    let v = startVec.clone();
    let prevVal = 0;
    let convergent = false;

    // Power iteration steps
    for (let step = 0; step < 15; step++) {
      const nextV = new THREE.Vector3(
        m.m00 * v.x + m.m01 * v.y + m.m02 * v.z,
        m.m10 * v.x + m.m11 * v.y + m.m12 * v.z,
        m.m20 * v.x + m.m21 * v.y + m.m22 * v.z
      );
      const len = nextV.length();
      if (len < 1e-10) break;

      const dotVal = nextV.dot(v);
      v = nextV.normalize();

      if (Math.abs(dotVal - prevVal) < 1e-5) {
        convergent = true;
        prevVal = dotVal;
        break;
      }
      prevVal = dotVal;
    }

    if (convergent && Math.abs(v.lengthSq()) > 0.1) {
      // Check if duplicate
      const isDup = results.some((r) => Math.abs(Math.abs(r.dir.dot(v)) - 1) < 1e-3);
      if (!isDup) {
        results.push({ dir: v.clone(), value: prevVal });
      }
    }
  }

  results.forEach((ev, idx) => {
    const scale = 2.5;
    const dir = ev.dir.clone();
    const colorHex = hexToThreeColor('#ec4899'); // Pink for eigenvectors

    // Double-sided dashed lines representing eigenvectors
    const verts = new Float32Array([
      -dir.x * scale,
      -dir.y * scale,
      -dir.z * scale,
      dir.x * scale,
      dir.y * scale,
      dir.z * scale,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    const mat = new THREE.LineDashedMaterial({
      color: colorHex,
      dashSize: 0.15,
      gapSize: 0.1,
      transparent: true,
      opacity: 0.8,
    });
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    scene.add(line);
    manager.track(line);

    // Label on one side
    const label = `λ = ${ev.value.toFixed(2)}`;
    const texCanvas = createLabelTexture(label, '#ec4899', 32, 160, 64);
    const texture = new THREE.CanvasTexture(texCanvas);
    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.copy(dir).multiplyScalar(scale + 0.4);
    sprite.scale.set(1.4, 0.35, 1);
    scene.add(sprite);
    manager.track(sprite);
    manager.track(texture);
  });
}
```

_Code Annotations:_ `createBasisVectorsVisual` maps transformed basis vectors $\hat{i}', \hat{j}', \hat{k}'$ to the scene. `createEigenvectorsVisual` approximates eigenvector directions using a 3D Power Iteration algorithm and draws them using dashed lines.

### The Render Pipeline & State Flow

1. **Mathematical Approximation:** Iterates start vector arrays, runs power iteration loops to find convergence, and normalizes directions.
2. **Buffer Operations:** Generates vertex arrays for double-sided dashed lines and passes them to WebGL buffers.

### The 'Why' (Memory & GPU Efficiency)

- **Power Iteration Constraints:** The power iteration loop is capped at 15 steps (`step < 15`) to prevent performance drops during eigenvalue approximation.

---

## Block 7: Determinant Volume & Span Shading Visualizers

### The Logic

```typescript
export function createDeterminantVolume3D(
  THREE: typeof import('three'),
  manager: SceneManager,
  m: Matrix3x3,
  theme: Theme3D
): void {
  const scene = manager.getScene() as any;
  if (!scene) return;

  const v1 = new THREE.Vector3(m.m00, m.m10, m.m20);
  const v2 = new THREE.Vector3(m.m01, m.m11, m.m21);
  const v3 = new THREE.Vector3(m.m02, m.m12, m.m22);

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

export function createSpanShading3D(
  THREE: typeof import('three'),
  manager: SceneManager,
  vectors: { x: number; y: number; z: number; color: string }[],
  theme: Theme3D
): void {
  const scene = manager.getScene() as any;
  if (!scene || vectors.length < 2) return;

  const v1 = vectors[0];
  const v2 = vectors[1];

  // Draw 2D planar parallelogram span region
  if (vectors.length === 2) {
    const p = [
      [0, 0, 0],
      [v1.x, v1.y, v1.z],
      [v1.x + v2.x, v1.y + v2.y, v1.z + v2.z],
      [v2.x, v2.y, v2.z],
    ];

    const verts = [...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]];

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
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

    // Outline (4 edges)
    const edgeVerts = [...p[0], ...p[1], ...p[1], ...p[2], ...p[2], ...p[3], ...p[3], ...p[0]];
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
```

_Code Annotations:_ `createDeterminantVolume3D` maps determinant bounds to a 3D parallelepiped. `createSpanShading3D` shades 2D planar bounds or 3D volume scopes using multi-face coordinates.

### The Render Pipeline & State Flow

1. **Mesh Construction:** Maps vector coordinate points to vertex position arrays to build paralleliped volumes.
2. **Buffer Processing:** Computes vertex normals and pushes position data to WebGL buffers.

### The 'Why' (Memory & GPU Efficiency)

- **Depth Write Disabled:** Disabling depth writes (`depthWrite: false`) for semi-transparent volume meshes prevents them from obscuring grid lines behind them, ensuring correct layering.

---

## Block 8: Gram-Schmidt & Subspace Visualizers

### The Logic

```typescript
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
```

_Code Annotations:_ `createGramSchmidt3D` draws the orthogonal vectors. `createKernelImage3D` computes kernel vectors using cross products and maps kernel/image spaces.

### The Render Pipeline & State Flow

1. **Dimension Evaluation:** Determines matrix singularity to map subspaces.
2. **Dynamic Plane Generation:** For rank-1 matrices, builds planar polygon arrays and maps them to meshes.

### The 'Why' (Memory & GPU Efficiency)

- **Dynamic Normal Computations:** Automatically calls `computeVertexNormals()` on custom geometries to ensure correct lighting calculations.

---

## Block 9: Least Squares & Projection Visualizers

### The Logic

```typescript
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
```

_Code Annotations:_ `createLeastSquares3D` computes linear regression curves and draws data points using sphere meshes. `createProjectionSnapper3D` projects vectors onto others and adds right-angle markers.

### The Render Pipeline & State Flow

1. **Math Integration:** Runs regressions and projections to map geometry coordinates.
2. **Dynamic Meshing:** Builds data point spheres (`SphereGeometry`) and adds them to the scene.

### The 'Why' (Memory & GPU Efficiency)

- **Low Segment Spheres:** Uses low segment counts for data points (`SphereGeometry(0.1, 8, 6)`) to minimize polygon count, keeping GPU vertex overhead low.

---

## Block 10: Unified 3D Update Lifecycle

### The Logic

```typescript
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
```

_Code Annotations:_ Orchestrates scene updates. Handles infrastructure updates (grids, axes, fog), data updates (clearing dynamic meshes), and processes visualizer flags to rebuild vectors, volumes, and projections.

### The Render Pipeline & State Flow

1. **Scene Rebuilding:** Identifies state changes to rebuild static elements (grids, axes) or clear dynamic meshes.
2. **Visualizer Rendering:** Evaluates active flags (SVD, spans, eigenvectors) to build and track the corresponding geometries.

### The 'Why' (Memory & GPU Efficiency)

- **Infrastructure Buffering:** Uses `rebuildInfrastructure` checks to avoid rebuilding grid planes and axes when only vectors or matrices are modified, saving draw calls.

---

## ⚠️ Rendering Bottlenecks & Stability Concerns

- **Camera Zoom Bottlenecks:** Rapid scrolling triggers frequent grid and axis updates, causing frame rate drops as geometry buffers are repeatedly reallocated.
- **Dynamic Textures:** Dynamic texture canvas updates during vector dragging can cause micro-stutters.
- **Geometry Cleanup:** Custom geometries must be registered with the manager's tracking arrays to ensure clean resource disposal when changing visualizers.
