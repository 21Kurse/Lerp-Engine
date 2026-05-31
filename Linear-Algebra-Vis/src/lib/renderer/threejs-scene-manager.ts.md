---
aliases:
  - threejs-scene-manager.ts
tags:
  - blueprint
  - renderer
  - threejs
  - webgl
  - graphics
  - render-loop
  - state-tracking
type: file
related:
  - '[[types.ts]]'
  - '[[threejs-scene-objects.ts]]'
tests: []
tested_by: []
---

# 🎨 Three.js Scene Manager

**Path:** `src/lib/renderer/threejs-scene-manager.ts`  
**Role:** Orchestrates the Three.js 3D WebGL renderer lifecycle, OrbitControls, resize handlers, object resource tracking, and animation frame loops.  
**🧠 Graphics & Rendering Pipeline:** Coordinates 3D spatial visualizer elements. Instantiates the WebGL Renderer (`THREE.WebGLRenderer`), Perspective Camera (`THREE.PerspectiveCamera`), lighting passes, and OrbitControls. It drives updates to meshes, lines, shaders, and label billboards on each animation tick, translating the 3D world state into pixel frames on screen.

---

## Pipeline & State Architecture

The 3D render engine manages objects in distinct lifecycle categories:

- **Static Infrastructure:** Grid planes, axis structures, floor grids, lighting, and cameras that persist across different visualization modes.
- **Dynamic Math Data:** Meshes representing active vectors, projections, determinants, spans, and kernel/image planes.
- **Disposal Architecture:** To prevent GPU memory exhaustion, objects are tracked and systematically disposed of (geometries, materials, textures, buffers) when visual states change.

---

## Block 1: Imports & SceneManager Initialization

### The Logic

```typescript
import type * as THREE_TYPE from 'three';
import type { OrbitControls as ORBIT_CONTROLS_TYPE } from 'three/examples/jsm/controls/OrbitControls.js';

export class SceneManager {
  private _container: HTMLDivElement;
  private _scene!: THREE_TYPE.Scene;
  private _camera!: THREE_TYPE.PerspectiveCamera;
  private _renderer!: THREE_TYPE.WebGLRenderer;
  private _controls!: ORBIT_CONTROLS_TYPE;

  // Track objects to dispose of them properly and prevent memory leaks
  private _trackedInfrastructure: Array<THREE_TYPE.Object3D | THREE_TYPE.Texture> = [];
  private _trackedData: Array<THREE_TYPE.Object3D | THREE_TYPE.Texture> = [];

  private _frameUpdateCallback: ((three: typeof import('three')) => void) | null = null;
  private _animationFrameId: number | null = null;

  constructor(
    THREE: typeof import('three'),
    OrbitControls: typeof import('three/examples/jsm/controls/OrbitControls.js').OrbitControls,
    container: HTMLDivElement
  ) {
    this._container = container;

    // 1. Create Scene
    this._scene = new THREE.Scene();

    // 2. Camera: 45deg field of view
    this._camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    this._camera.position.set(5, 5, 8);

    // 3. WebGL Renderer with antialiasing
    this._renderer = new THREE.WebGLRenderer({ antialias: true });
    this._renderer.setSize(container.clientWidth, container.clientHeight);
    this._renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Cap at 2 for performance
    this._renderer.shadowMap.enabled = true;
    container.appendChild(this._renderer.domElement);

    // 4. Orbit Controls
    this._controls = new OrbitControls(this._camera, this._renderer.domElement);
    this._controls.enableDamping = true;
    this._controls.dampingFactor = 0.05;
    this._controls.maxPolarAngle = Math.PI / 2 + 0.1; // allow slightly below ground

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    this._scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 12, 8);
    this._scene.add(dirLight);

    const pointLight = new THREE.PointLight(0xffffff, 0.3);
    pointLight.position.set(-8, 3, -8);
    this._scene.add(pointLight);
  }

  public resize(width: number, height: number): void {
    if (!this._camera || !this._renderer) return;
    this._camera.aspect = width / height;
    this._camera.updateProjectionMatrix();
    this._renderer.setSize(width, height);
  }
}
```

_Code Annotations:_ Class variables store WebGL/ThreeJS handles. The constructor builds scene elements, configures cameras/renderers, restricts the device pixel ratio (`pixelRatio`) to 2, implements lighting, and initializes OrbitControls. `resize` updates aspect ratios and triggers `updateProjectionMatrix`.

### The Render Pipeline & State Flow

1. **Context Initialization:** Creates WebGL structures, appends the canvas to the container, and sets viewport boundaries.
2. **Camera Bounds Update:** Resizing triggers projection updates to recompute clip space matrices ($P \times V$).

### The 'Why' (Memory & GPU Efficiency)

- **Capping DPR:** High pixel ratios (e.g. 3x on Retina displays) increase pixel count and drag down performance. Capping the pixel ratio to `Math.min(devicePixelRatio, 2)` scales down GPU overhead while keeping visuals sharp.
- **Controlled Upgrades:** Limits camera projection matrix recalculations (`updateProjectionMatrix`) to resize triggers, saving performance.

---

## Block 2: Object Lifecycle & Tracking

### The Logic

```typescript
  public trackInfrastructure(obj: THREE_TYPE.Object3D | THREE_TYPE.Texture): void {
    this._trackedInfrastructure.push(obj);
  }

  /** Track dynamic mathematical data objects */
  public track(obj: THREE_TYPE.Object3D | THREE_TYPE.Texture): void {
    this._trackedData.push(obj);
  }

  /** Dispose target components to release GPU assets */
  private _disposeObject(obj: any): void {
    if (!obj) return;

    if (obj.dispose && typeof obj.dispose === 'function') {
      obj.dispose();
      return;
    }

    if (obj.geometry) {
      obj.geometry.dispose();
    }

    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach((mat) => mat.dispose());
      } else {
        obj.material.dispose();
      }
    }

    if (obj.children && obj.children.length > 0) {
      obj.children.forEach((child: any) => this._disposeObject(child));
    }
  }

  /** Clears dynamic math visualizer meshes without removing axes or background infrastructure */
  public clearData(): void {
    this._trackedData.forEach((obj) => {
      if (obj instanceof (this._scene as any).constructor.parent || (obj as any).isObject3D) {
        this._scene.remove(obj as THREE_TYPE.Object3D);
      }
      this._disposeObject(obj);
    });
    this._trackedData = [];
  }

  /** Clears and disposes both data and infrastructure layers */
  public clearTracked(): void {
    this.clearData();

    this._trackedInfrastructure.forEach((obj) => {
      if (obj instanceof (this._scene as any).constructor.parent || (obj as any).isObject3D) {
        this._scene.remove(obj as THREE_TYPE.Object3D);
      }
      this._disposeObject(obj);
    });
    this._trackedInfrastructure = [];
  }

  public setBackground(colorHex: string): void {
    if (this._scene) {
      this._scene.background = new (this._scene as any).constructor.parent.Color(colorHex);
    }
  }
}
```

_Code Annotations:_ `track` and `trackInfrastructure` register objects to lifecycle arrays. `_disposeObject` recursively traverses children to release geometry, material, and texture allocations. `clearData` and `clearTracked` handle scene deletion and resource disposal.

### The Render Pipeline & State Flow

1. **Tracking Synchronization:** When new meshes (e.g. arrows, parallelepipeds) are added to the scene, they register to tracking arrays.
2. **Targeted Disposal:** Rebuilding visualizers clears existing items in dynamic buffers to prepare the WebGL scene for new elements.

### The 'Why' (Memory & GPU Efficiency)

- **Preventing WebGL Memory Leaks:** Simply calling `scene.remove(mesh)` does not release resources. The underlying geometries, shaders, textures, and VBO buffers persist in GPU memory. Explicitly calling `geometry.dispose()` and `material.dispose()` is required to free WebGL memory and prevent system instability.
- **Selective Preservation:** `clearData` preserves static background structures (axes, grids) while clearing math visualizers, avoiding scene rebuild overhead on every frame update.

---

## Block 3: Render Loop Management & Disposal Lifecycle

### The Logic

```typescript
  public setFrameUpdate(callback: (three: typeof import('three')) => void): void {
    this._frameUpdateCallback = callback;
  }

  public start(THREE: typeof import('three')): void {
    if (this._animationFrameId) return;

    const animate = () => {
      this._animationFrameId = requestAnimationFrame(animate);

      // Damp OrbitControls movements
      if (this._controls) this._controls.update();

      // Trigger frame updates
      if (this._frameUpdateCallback) {
        this._frameUpdateCallback(THREE);
      }

      // Render frame
      if (this._renderer && this._scene && this._camera) {
        this._renderer.render(this._scene, this._camera);
      }
    };

    this._animationFrameId = requestAnimationFrame(animate);
  }

  public stop(): void {
    if (this._animationFrameId) {
      cancelAnimationFrame(this._animationFrameId);
      this._animationFrameId = null;
    }
  }

  public getScene(): THREE_TYPE.Scene { return this._scene; }
  public getCamera(): THREE_TYPE.PerspectiveCamera { return this._camera; }
  public getRenderer(): THREE_TYPE.WebGLRenderer { return this._renderer; }
  public getControls(): ORBIT_CONTROLS_TYPE { return this._controls; }

  /** Full cleanup on visualizer teardown */
  public dispose(): void {
    this.stop();
    this.clearTracked();

    if (this._controls) {
      this._controls.dispose();
    }

    if (this._renderer) {
      this._renderer.dispose();
      const dom = this._renderer.domElement;
      if (dom && dom.parentNode) {
        dom.parentNode.removeChild(dom);
      }
    }
  }
}
```

_Code Annotations:_ `start` drives the rendering process via `requestAnimationFrame`. `stop` pauses updates. `dispose` performs a complete teardown of controls, renderer contexts, DOM elements, and tracking arrays.

### The Render Pipeline & State Flow

1. **Loop Tick:** The frame loop queries controls damping, executes the update callback, and renders the scene.
2. **Context Cleanup:** Tearing down the component cancels frame loops, disposes WebGL contexts, and detaches the canvas.

### The 'Why' (Memory & GPU Efficiency)

- **Preventing Background Frame Loops:** Canceling the animation frame loop via `cancelAnimationFrame` halts execution when components unmount, preventing CPU and memory leaks.
- **Controls Damping:** Calling `controls.update()` updates damping factors to ensure smooth rotations without introducing stuttering.

---

## ⚠️ Rendering Bottlenecks & Stability Concerns

- **Frame Blocking Updates:** Code inside `_frameUpdateCallback` must not allocate memory or trigger layout refreshes. Computations must be pre-calculated.
- **Deep Disposal Coverage:** Materials with nested maps (e.g. canvas labels with dynamic textures) must have their textures disposed of explicitly: `texture.dispose()`. Failing to clear textures is a common source of WebGL memory exhaustion.
