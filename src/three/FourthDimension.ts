/**
 * FourthDimension - 4D Vector Projection with W-Slider
 *
 * Provides 4D to 3D to 2D projection for visualizing four-dimensional vectors:
 * - 4D vector representation (x, y, z, w)
 * - Perspective projection from 4D to 3D
 * - Perspective projection from 3D to 2D
 * - W-slider for exploring 4D cross-sections
 * - 4D rotation matrices (XY, XZ, XW, YZ, YW, ZW planes)
 * - Tesseract (hypercube) wireframe visualization
 */

export interface Vector4D {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  color?: string;
}

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface Vector2D {
  x: number;
  y: number;
}

export interface ProjectionConfig {
  /** Distance from viewer for 4D->3D projection */
  distance4D: number;
  /** Distance from viewer for 3D->2D projection */
  distance3D: number;
  /** Current w-plane position for cross-section */
  wSlice: number;
  /** Enable perspective projection */
  perspective: boolean;
  /** Scale factor for final 2D projection */
  scale2D: number;
  /** Center offset for 2D display */
  centerX: number;
  centerY: number;
}

export interface Rotation4D {
  plane: "xy" | "xz" | "xw" | "yz" | "yw" | "zw";
  angle: number;
}

export interface TesseractVertex {
  id: number;
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface TesseractEdge {
  from: number;
  to: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  z: number; // Depth for sorting
  scale: number; // Scale factor for size cues
}

/**
 * FourthDimension class for 4D vector projection and visualization.
 */
export class FourthDimension {
  private config: Required<ProjectionConfig>;
  private rotations: Rotation4D[];
  private container: HTMLElement | null;

  constructor(
    container?: HTMLElement | null,
    config?: Partial<ProjectionConfig>,
  ) {
    this.config = {
      distance4D: config?.distance4D ?? 2,
      distance3D: config?.distance3D ?? 3,
      wSlice: config?.wSlice ?? 0,
      perspective: config?.perspective ?? true,
      scale2D: config?.scale2D ?? 100,
      centerX: config?.centerX ?? 0,
      centerY: config?.centerY ?? 0,
    };
    this.rotations = [];
    this.container = container || null;
  }

  /**
   * Project 4D point to 3D space.
   */
  project4Dto3D(point: Vector4D): Vector3D {
    const { distance4D, perspective } = this.config;

    if (!perspective) {
      // Orthographic projection - just drop w
      return { x: point.x, y: point.y, z: point.z };
    }

    // Perspective projection: scale by 1/(distance + w)
    const wFactor = 1 / (distance4D + point.w);

    return {
      x: point.x * wFactor * distance4D,
      y: point.y * wFactor * distance4D,
      z: point.z * wFactor * distance4D,
    };
  }

  /**
   * Project 3D point to 2D space.
   */
  project3Dto2D(point: Vector3D): ProjectedPoint {
    const { distance3D, perspective, scale2D, centerX, centerY } = this.config;

    if (!perspective) {
      // Orthographic projection - just drop z
      return {
        x: point.x * scale2D + centerX,
        y: point.y * scale2D + centerY,
        z: point.z,
        scale: 1,
      };
    }

    // Perspective projection
    const zFactor = 1 / (distance3D + point.z);

    return {
      x: point.x * zFactor * distance3D * scale2D + centerX,
      y: point.y * zFactor * distance3D * scale2D + centerY,
      z: point.z,
      scale: zFactor * distance3D,
    };
  }

  /**
   * Project 4D point directly to 2D (via 3D intermediate).
   */
  project4Dto2D(point: Vector4D): ProjectedPoint & { original: Vector4D } {
    const point3D = this.project4Dto3D(point);
    const point2D = this.project3Dto2D(point3D);

    return {
      ...point2D,
      original: point,
    };
  }

  /**
   * Apply 4D rotation to a point.
   */
  rotate4D(point: Vector4D, rotations?: Rotation4D[]): Vector4D {
    const rots = rotations || this.rotations;
    if (rots.length === 0) {
      return point;
    }

    let { x, y, z, w } = point;

    for (const rotation of rots) {
      const cos = Math.cos(rotation.angle);
      const sin = Math.sin(rotation.angle);

      switch (rotation.plane) {
        case "xy": {
          const newX = x * cos - y * sin;
          const newY = x * sin + y * cos;
          x = newX;
          y = newY;
          break;
        }
        case "xz": {
          const newX = x * cos - z * sin;
          const newZ = x * sin + z * cos;
          x = newX;
          z = newZ;
          break;
        }
        case "xw": {
          const newX = x * cos - w * sin;
          const newW = x * sin + w * cos;
          x = newX;
          w = newW;
          break;
        }
        case "yz": {
          const newY = y * cos - z * sin;
          const newZ = y * sin + z * cos;
          y = newY;
          z = newZ;
          break;
        }
        case "yw": {
          const newY = y * cos - w * sin;
          const newW = y * sin + w * cos;
          y = newY;
          w = newW;
          break;
        }
        case "zw": {
          const newZ = z * cos - w * sin;
          const newW = z * sin + w * cos;
          z = newZ;
          w = newW;
          break;
        }
      }
    }

    return { ...point, x, y, z, w };
  }

  /**
   * Set w-slice position for cross-section visualization.
   */
  setWSlice(w: number): void {
    this.config.wSlice = w;
  }

  /**
   * Get current w-slice position.
   */
  getWSlice(): number {
    return this.config.wSlice;
  }

  /**
   * Filter points by w-slice (show only points near w value).
   */
  filterByWSlice(points: Vector4D[], tolerance: number = 0.1): Vector4D[] {
    const w = this.config.wSlice;
    return points.filter((p) => Math.abs(p.w - w) <= tolerance);
  }

  /**
   * Create tesseract (hypercube) vertices.
   */
  createTesseract(size: number = 1): TesseractVertex[] {
    const vertices: TesseractVertex[] = [];
    let id = 0;

    // Generate all 16 vertices of a tesseract
    // Each coordinate can be +size or -size
    for (let i = 0; i < 16; i++) {
      const x = (i & 1 ? 1 : -1) * size;
      const y = (i & 2 ? 1 : -1) * size;
      const z = (i & 4 ? 1 : -1) * size;
      const w = (i & 8 ? 1 : -1) * size;

      vertices.push({ id: id++, x, y, z, w });
    }

    return vertices;
  }

  /**
   * Create tesseract edges (connect vertices that differ by one coordinate).
   */
  createTesseractEdges(): TesseractEdge[] {
    const edges: TesseractEdge[] = [];
    const vertices = this.createTesseract(1);

    // Connect vertices that differ by exactly one coordinate
    for (let i = 0; i < vertices.length; i++) {
      for (let j = i + 1; j < vertices.length; j++) {
        const v1 = vertices[i];
        const v2 = vertices[j];

        // Count differing coordinates
        let diffs = 0;
        if (v1.x !== v2.x) diffs++;
        if (v1.y !== v2.y) diffs++;
        if (v1.z !== v2.z) diffs++;
        if (v1.w !== v2.w) diffs++;

        // Connect if exactly one coordinate differs (edge of tesseract)
        if (diffs === 1) {
          edges.push({ from: v1.id, to: v2.id });
        }
      }
    }

    return edges;
  }

  /**
   * Get tesseract wireframe data.
   */
  getTesseractWireframe(size: number = 1): {
    vertices: TesseractVertex[];
    edges: TesseractEdge[];
  } {
    return {
      vertices: this.createTesseract(size),
      edges: this.createTesseractEdges(),
    };
  }

  /**
   * Project tesseract vertices to 2D.
   */
  projectTesseract(
    size: number = 1,
    options?: { rotate?: Rotation4D[] },
  ): {
    projectedVertices: (ProjectedPoint & { original: Vector4D })[];
    edges: TesseractEdge[];
  } {
    const wireframe = this.getTesseractWireframe(size);
    const rotations = options?.rotate || this.rotations;

    const projectedVertices = wireframe.vertices.map((vertex) => {
      const v4: Vector4D = {
        id: String(vertex.id),
        x: vertex.x,
        y: vertex.y,
        z: vertex.z,
        w: vertex.w,
      };

      const rotated = this.rotate4D(v4, rotations);
      const projected = this.project4Dto2D(rotated);

      return {
        ...projected,
        original: rotated,
      };
    });

    return {
      projectedVertices,
      edges: wireframe.edges,
    };
  }

  /**
   * Add rotation to apply.
   */
  addRotation(rotation: Rotation4D): void {
    // Remove existing rotation for same plane
    this.rotations = this.rotations.filter((r) => r.plane !== rotation.plane);
    this.rotations.push(rotation);
  }

  /**
   * Remove rotation for a plane.
   */
  removeRotation(plane: Rotation4D["plane"]): void {
    this.rotations = this.rotations.filter((r) => r.plane !== plane);
  }

  /**
   * Clear all rotations.
   */
  clearRotations(): void {
    this.rotations = [];
  }

  /**
   * Get current rotations.
   */
  getRotations(): Rotation4D[] {
    return [...this.rotations];
  }

  /**
   * Create w-slider UI element.
   */
  createWSlider(options?: {
    min?: number;
    max?: number;
    step?: number;
    onChange?: (w: number) => void;
    container?: HTMLElement;
  }): HTMLInputElement {
    const min = options?.min ?? -2;
    const max = options?.max ?? 2;
    const step = options?.step ?? 0.1;
    const container = options?.container || this.container;

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = String(min);
    slider.max = String(max);
    slider.step = String(step);
    slider.value = String(this.config.wSlice);

    const label = document.createElement("label");
    label.textContent = `W-slice: ${this.config.wSlice.toFixed(2)}`;
    label.style.display = "block";
    label.style.marginBottom = "8px";

    const valueSpan = document.createElement("span");
    valueSpan.textContent = String(this.config.wSlice.toFixed(2));

    slider.addEventListener("input", (e) => {
      const value = parseFloat((e.target as HTMLInputElement).value);
      this.config.wSlice = value;
      valueSpan.textContent = value.toFixed(2);
      options?.onChange?.(value);
    });

    const wrapper = document.createElement("div");
    wrapper.style.display = "flex";
    wrapper.style.flexDirection = "column";
    wrapper.style.gap = "4px";
    wrapper.appendChild(label);
    wrapper.appendChild(slider);

    if (container) {
      container.appendChild(wrapper);
    }

    return slider;
  }

  /**
   * Get current configuration.
   */
  getConfig(): Required<ProjectionConfig> {
    return { ...this.config };
  }

  /**
   * Update configuration.
   */
  setConfig(config: Partial<ProjectionConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Create a copy with modified configuration.
   */
  withConfig(config: Partial<ProjectionConfig>): FourthDimension {
    return new FourthDimension(this.container, { ...this.config, ...config });
  }

  /**
   * Destroy and cleanup.
   */
  destroy(): void {
    this.rotations = [];
    this.container = null;
  }
}

/**
 * Create FourthDimension instance.
 */
export function createFourthDimension(
  container?: HTMLElement | null,
  config?: Partial<ProjectionConfig>,
): FourthDimension {
  return new FourthDimension(container, config);
}
