// ── Three.js Scene Manager ──────────────────────────────────
// Manages WebGLRenderer, PerspectiveCamera, Scene lifecycle.
// Tracks all added objects for clean disposal on mode toggle.
// Receives the Three.js module at init time to avoid SSR issues.

export class SceneManager {
  private _scene: unknown = null;
  private _camera: unknown = null;
  private _renderer: unknown = null;
  private _controls: unknown = null;
  private _tracked: Set<object> = new Set();
  /** Per-frame callback for dynamic objects (e.g. infinite grid). */
  private _frameUpdateFn: ((THREE: typeof import('three')) => void) | null = null;

  /** Initialize scene, camera, renderer, and orbit controls. */
  init(
    THREE: typeof import('three'),
    OrbitControls: unknown, // from three/examples/jsm/controls/OrbitControls
    canvas: HTMLCanvasElement,
    width: number,
    height: number
  ): void {
    const OC = OrbitControls as any;

    this._scene = new THREE.Scene();
    (this._scene as any).background = new THREE.Color('#333333');
    (this._scene as any).fog = new THREE.Fog('#333333', 10, 50);

    // Lights for MeshPhongMaterial depth cues
    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    (this._scene as any).add(ambient);
    
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.5);
    (this._scene as any).add(hemiLight);

    const directional = new THREE.DirectionalLight(0xffffff, 0.5);
    directional.position.set(5, 10, 7);
    (this._scene as any).add(directional);

    this._camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    (this._camera as any).position.set(8, 6, 8);
    (this._camera as any).lookAt(0, 0, 0);

    this._renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    (this._renderer as any).setSize(width, height);
    (this._renderer as any).setPixelRatio(Math.min(window.devicePixelRatio, 2));

    this._controls = new OC(this._camera as any, canvas);
    (this._controls as any).enableDamping = true;
    (this._controls as any).dampingFactor = 0.08;
    (this._controls as any).rotateSpeed = 0.7;
    (this._controls as any).zoomSpeed = 1.2;
    (this._controls as any).panSpeed = 0.8;
  }

  /** Update the scene background color (for theme changes). */
  setBackground(color: string): void {
    if (!this._scene) return;
    (this._scene as any).background = new (this._scene as any).background.constructor(color);
    if ((this._scene as any).fog) {
      (this._scene as any).fog.color = new (this._scene as any).background.constructor(color);
    }
  }

  setSize(width: number, height: number): void {
    if (!this._camera || !this._renderer) return;
    (this._camera as any).aspect = width / height;
    (this._camera as any).updateProjectionMatrix();
    (this._renderer as any).setSize(width, height);
  }

  getScene(): unknown {
    return this._scene;
  }
  getCamera(): unknown {
    return this._camera;
  }
  getRenderer(): unknown {
    return this._renderer;
  }
  getControls(): unknown {
    return this._controls;
  }

  /** Zoom camera toward target by a factor (>1 zooms in, <1 zooms out). */
  zoom(factor: number): void {
    const cam = this._camera as any;
    if (!cam) return;
    const pos = cam.position.clone();
    const target = pos.normalize().multiplyScalar(pos.length() / factor);
    cam.position.copy(target);
    cam.updateProjectionMatrix?.();
  }

  /** Reset camera to initial position. */
  resetCamera(): void {
    const cam = this._camera as any;
    if (!cam) return;
    cam.position.set(8, 6, 8);
    cam.lookAt(0, 0, 0);
    (this._controls as any)?.reset?.();
  }

  /** Set a per-frame update callback (called before each render). */
  setFrameUpdate(fn: ((THREE: typeof import('three')) => void) | null): void {
    this._frameUpdateFn = fn;
  }

  /** Get the current frame update callback. */
  getFrameUpdate(): ((THREE: typeof import('three')) => void) | null {
    return this._frameUpdateFn;
  }

  /** Track an object for disposal. Returns the object for convenience. */
  track<T>(obj: T): T {
    if (obj && typeof obj === 'object') {
      this._tracked.add(obj as object);
    }
    return obj;
  }

  /** Dispose only tracked objects and remove from scene. Keeps renderer alive. */
  clearTracked(): void {
    const scene = this._scene as any;
    for (const obj of this._tracked) {
      if (scene && typeof scene.remove === 'function') {
        try {
          scene.remove(obj);
        } catch {
          /* ignore */
        }
      }
      if ('dispose' in obj && typeof (obj as any).dispose === 'function') {
        try {
          (obj as any).dispose();
        } catch {
          /* ignore */
        }
      }
    }
    this._tracked.clear();
  }

  /** Dispose all tracked objects, renderer, and clear references. */
  dispose(): void {
    this.clearTracked();
    this._frameUpdateFn = null;

    if (this._renderer) {
      (this._renderer as any).dispose();
      this._renderer = null;
    }

    this._controls = null;
    this._camera = null;
    this._scene = null;
  }
}
