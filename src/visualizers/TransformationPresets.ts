/**
 * TransformationPresets - Standard Transformation Library
 *
 * Provides a collection of standard linear transformation matrices:
 * - Identity matrices (2x2, 3x3)
 * - Scaling transformations
 * - Rotation transformations (2D, 3D)
 * - Reflection transformations
 * - Shear transformations
 * - Projection transformations
 * - Custom matrix presets
 */

import type { Mat2x2, Matrix3x3 } from '../lib/math/types';

export type TransformationType =
  | 'identity2x2'
  | 'identity3x3'
  | 'scale2x2'
  | 'scale3x3'
  | 'rotate2d'
  | 'rotateX'
  | 'rotateY'
  | 'rotateZ'
  | 'reflectX'
  | 'reflectY'
  | 'reflectOrigin'
  | 'shearX'
  | 'shearY'
  | 'projectX'
  | 'projectY'
  | 'custom';

export interface TransformationPreset {
  id: string;
  name: string;
  description: string;
  type: TransformationType;
  matrix2x2?: Mat2x2;
  matrix3x3?: Matrix3x3;
  category: 'basic' | 'rotation' | 'reflection' | 'shear' | 'projection' | 'scaling';
  tags: string[];
}

export interface TransformationParams {
  scaleX?: number;
  scaleY?: number;
  scaleZ?: number;
  angle?: number; // in radians
  shearFactor?: number;
  axis?: 'x' | 'y' | 'z';
}

/**
 * Generate a random ID for transformations.
 */
function generateId(): string {
  return `transform-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Create a 2x2 matrix.
 */
function createMatrix2x2(
  a: number, b: number,
  c: number, d: number,
  name: string = 'M',
  color: string = '#3498db'
): Mat2x2 {
  return {
    id: generateId(),
    name,
    a, b, c, d,
    color,
  };
}

/**
 * Create a 3x3 matrix.
 */
function createMatrix3x3(
  m00: number, m01: number, m02: number,
  m10: number, m11: number, m12: number,
  m20: number, m21: number, m22: number,
  name: string = 'M',
  color: string = '#e74c3c'
): Matrix3x3 {
  return {
    id: generateId(),
    name,
    m00, m01, m02,
    m10, m11, m12,
    m20, m21, m22,
    color,
  };
}

/**
 * TransformationPresets class for managing transformation library.
 */
export class TransformationPresets {
  private presets: Map<string, TransformationPreset>;
  private customPresets: Map<string, TransformationPreset>;

  constructor() {
    this.presets = new Map();
    this.customPresets = new Map();
    this.initializePresets();
  }

  /**
   * Initialize built-in transformation presets.
   */
  private initializePresets(): void {
    // Identity matrices
    this.presets.set('identity2x2', {
      id: 'identity2x2',
      name: 'Identity (2x2)',
      description: '2D identity matrix - no transformation',
      type: 'identity2x2',
      matrix2x2: createMatrix2x2(1, 0, 0, 1, 'I', '#8b5cf6'),
      category: 'basic',
      tags: ['identity', '2d', 'no-op'],
    });

    this.presets.set('identity3x3', {
      id: 'identity3x3',
      name: 'Identity (3x3)',
      description: '3D identity matrix - no transformation',
      type: 'identity3x3',
      matrix3x3: createMatrix3x3(
        1, 0, 0,
        0, 1, 0,
        0, 0, 1,
        'I', '#8b5cf6'
      ),
      category: 'basic',
      tags: ['identity', '3d', 'no-op'],
    });

    // Scaling transformations
    this.presets.set('scale2x2', {
      id: 'scale2x2',
      name: 'Scale (2x2)',
      description: '2D scaling matrix - configurable scale factors',
      type: 'scale2x2',
      matrix2x2: createMatrix2x2(1, 0, 0, 1, 'S', '#3498db'),
      category: 'scaling',
      tags: ['scale', '2d', 'resize'],
    });

    this.presets.set('scale3x3', {
      id: 'scale3x3',
      name: 'Scale (3x3)',
      description: '3D scaling matrix - uniform or non-uniform scaling',
      type: 'scale3x3',
      matrix3x3: createMatrix3x3(
        1, 0, 0,
        0, 1, 0,
        0, 0, 1,
        'S', '#3498db'
      ),
      category: 'scaling',
      tags: ['scale', '3d', 'resize'],
    });

    // Rotation transformations
    this.presets.set('rotate2d', {
      id: 'rotate2d',
      name: 'Rotate 2D',
      description: '2D rotation matrix - rotates by angle θ',
      type: 'rotate2d',
      matrix2x2: createMatrix2x2(1, 0, 0, 1, 'R', '#e74c3c'),
      category: 'rotation',
      tags: ['rotate', '2d', 'angle'],
    });

    this.presets.set('rotateX', {
      id: 'rotateX',
      name: 'Rotate X',
      description: '3D rotation around X-axis',
      type: 'rotateX',
      matrix3x3: createMatrix3x3(
        1, 0, 0,
        0, 1, 0,
        0, 0, 1,
        'Rx', '#e74c3c'
      ),
      category: 'rotation',
      tags: ['rotate', '3d', 'x-axis'],
    });

    this.presets.set('rotateY', {
      id: 'rotateY',
      name: 'Rotate Y',
      description: '3D rotation around Y-axis',
      type: 'rotateY',
      matrix3x3: createMatrix3x3(
        1, 0, 0,
        0, 1, 0,
        0, 0, 1,
        'Ry', '#e74c3c'
      ),
      category: 'rotation',
      tags: ['rotate', '3d', 'y-axis'],
    });

    this.presets.set('rotateZ', {
      id: 'rotateZ',
      name: 'Rotate Z',
      description: '3D rotation around Z-axis',
      type: 'rotateZ',
      matrix3x3: createMatrix3x3(
        1, 0, 0,
        0, 1, 0,
        0, 0, 1,
        'Rz', '#e74c3c'
      ),
      category: 'rotation',
      tags: ['rotate', '3d', 'z-axis'],
    });

    // Reflection transformations
    this.presets.set('reflectX', {
      id: 'reflectX',
      name: 'Reflect X',
      description: 'Reflection across Y-axis (flips X)',
      type: 'reflectX',
      matrix2x2: createMatrix2x2(-1, 0, 0, 1, 'Fx', '#f59e0b'),
      category: 'reflection',
      tags: ['reflect', 'flip', 'x-axis'],
    });

    this.presets.set('reflectY', {
      id: 'reflectY',
      name: 'Reflect Y',
      description: 'Reflection across X-axis (flips Y)',
      type: 'reflectY',
      matrix2x2: createMatrix2x2(1, 0, 0, -1, 'Fy', '#f59e0b'),
      category: 'reflection',
      tags: ['reflect', 'flip', 'y-axis'],
    });

    this.presets.set('reflectOrigin', {
      id: 'reflectOrigin',
      name: 'Reflect Origin',
      description: 'Reflection through origin (180° rotation)',
      type: 'reflectOrigin',
      matrix2x2: createMatrix2x2(-1, 0, 0, -1, 'Fo', '#f59e0b'),
      category: 'reflection',
      tags: ['reflect', 'origin', '180'],
    });

    // Shear transformations
    this.presets.set('shearX', {
      id: 'shearX',
      name: 'Shear X',
      description: 'Horizontal shear transformation',
      type: 'shearX',
      matrix2x2: createMatrix2x2(1, 0, 0, 1, 'H', '#10b981'),
      category: 'shear',
      tags: ['shear', 'horizontal'],
    });

    this.presets.set('shearY', {
      id: 'shearY',
      name: 'Shear Y',
      description: 'Vertical shear transformation',
      type: 'shearY',
      matrix2x2: createMatrix2x2(1, 0, 0, 1, 'V', '#10b981'),
      category: 'shear',
      tags: ['shear', 'vertical'],
    });

    // Projection transformations
    this.presets.set('projectX', {
      id: 'projectX',
      name: 'Project X',
      description: 'Projection onto X-axis',
      type: 'projectX',
      matrix2x2: createMatrix2x2(1, 0, 0, 0, 'Px', '#06b6d4'),
      category: 'projection',
      tags: ['project', 'x-axis'],
    });

    this.presets.set('projectY', {
      id: 'projectY',
      name: 'Project Y',
      description: 'Projection onto Y-axis',
      type: 'projectY',
      matrix2x2: createMatrix2x2(0, 0, 0, 1, 'Py', '#06b6d4'),
      category: 'projection',
      tags: ['project', 'y-axis'],
    });
  }

  /**
   * Get a preset by ID.
   */
  getPreset(id: string): TransformationPreset | undefined {
    return this.presets.get(id) || this.customPresets.get(id);
  }

  /**
   * Get all presets.
   */
  getAllPresets(): TransformationPreset[] {
    return [...this.presets.values(), ...this.customPresets.values()];
  }

  /**
   * Get presets by category.
   */
  getByCategory(category: string): TransformationPreset[] {
    const all = this.getAllPresets();
    return all.filter(p => p.category === category);
  }

  /**
   * Get presets by type.
   */
  getByType(type: TransformationType): TransformationPreset[] {
    const all = this.getAllPresets();
    return all.filter(p => p.type === type);
  }

  /**
   * Search presets by name or tags.
   */
  search(query: string): TransformationPreset[] {
    const lowerQuery = query.toLowerCase();
    const all = this.getAllPresets();
    return all.filter(p =>
      p.name.toLowerCase().includes(lowerQuery) ||
      p.description.toLowerCase().includes(lowerQuery) ||
      p.tags.some(tag => tag.includes(lowerQuery))
    );
  }

  /**
   * Create a rotation matrix (2D).
   */
  createRotation2D(angle: number): Mat2x2 {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return createMatrix2x2(
      cos, -sin,
      sin, cos,
      'R(θ)', '#e74c3c'
    );
  }

  /**
   * Create a rotation matrix (3D, X-axis).
   */
  createRotationX(angle: number): Matrix3x3 {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return createMatrix3x3(
      1, 0, 0,
      0, cos, -sin,
      0, sin, cos,
      'Rx(θ)', '#e74c3c'
    );
  }

  /**
   * Create a rotation matrix (3D, Y-axis).
   */
  createRotationY(angle: number): Matrix3x3 {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return createMatrix3x3(
      cos, 0, sin,
      0, 1, 0,
      -sin, 0, cos,
      'Ry(θ)', '#e74c3c'
    );
  }

  /**
   * Create a rotation matrix (3D, Z-axis).
   */
  createRotationZ(angle: number): Matrix3x3 {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return createMatrix3x3(
      cos, -sin, 0,
      sin, cos, 0,
      0, 0, 1,
      'Rz(θ)', '#e74c3c'
    );
  }

  /**
   * Create a scale matrix (2D).
   */
  createScale2D(scaleX: number, scaleY: number): Mat2x2 {
    return createMatrix2x2(
      scaleX, 0,
      0, scaleY,
      'S', '#3498db'
    );
  }

  /**
   * Create a scale matrix (3D).
   */
  createScale3D(scaleX: number, scaleY: number, scaleZ: number): Matrix3x3 {
    return createMatrix3x3(
      scaleX, 0, 0,
      0, scaleY, 0,
      0, 0, scaleZ,
      'S', '#3498db'
    );
  }

  /**
   * Create a shear matrix (2D, horizontal).
   */
  createShearX(factor: number): Mat2x2 {
    return createMatrix2x2(
      1, factor,
      0, 1,
      'H', '#10b981'
    );
  }

  /**
   * Create a shear matrix (2D, vertical).
   */
  createShearY(factor: number): Mat2x2 {
    return createMatrix2x2(
      1, 0,
      factor, 1,
      'V', '#10b981'
    );
  }

  /**
   * Add a custom preset.
   */
  addCustomPreset(
    name: string,
    description: string,
    matrix: Mat2x2 | Matrix3x3,
    category: string = 'custom',
    tags: string[] = []
  ): string {
    const id = generateId();
    const is3x3 = 'm00' in matrix;

    const preset: TransformationPreset = {
      id,
      name,
      description,
      type: 'custom',
      category: category as any,
      tags,
      ...(is3x3 ? { matrix3x3: matrix as Matrix3x3 } : { matrix2x2: matrix as Mat2x2 }),
    };

    this.customPresets.set(id, preset);
    return id;
  }

  /**
   * Remove a custom preset.
   */
  removeCustomPreset(id: string): boolean {
    return this.customPresets.delete(id);
  }

  /**
   * Get all custom presets.
   */
  getCustomPresets(): TransformationPreset[] {
    return [...this.customPresets.values()];
  }

  /**
   * Clear all custom presets.
   */
  clearCustomPresets(): void {
    this.customPresets.clear();
  }

  /**
   * Apply parameters to a preset type.
   */
  applyParams(type: TransformationType, params: TransformationParams): Mat2x2 | Matrix3x3 | null {
    switch (type) {
      case 'rotate2d':
        return params.angle !== undefined ? this.createRotation2D(params.angle) : null;
      case 'rotateX':
        return params.angle !== undefined ? this.createRotationX(params.angle) : null;
      case 'rotateY':
        return params.angle !== undefined ? this.createRotationY(params.angle) : null;
      case 'rotateZ':
        return params.angle !== undefined ? this.createRotationZ(params.angle) : null;
      case 'scale2x2':
        return this.createScale2D(params.scaleX ?? 1, params.scaleY ?? 1);
      case 'scale3x3':
        return this.createScale3D(params.scaleX ?? 1, params.scaleY ?? 1, params.scaleZ ?? 1);
      case 'shearX':
        return this.createShearX(params.shearFactor ?? 0);
      case 'shearY':
        return this.createShearY(params.shearFactor ?? 0);
      default:
        return null;
    }
  }
}

/**
 * Create TransformationPresets instance.
 */
export function createTransformationPresets(): TransformationPresets {
  return new TransformationPresets();
}
