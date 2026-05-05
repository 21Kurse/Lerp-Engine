/**
 * ExportCode - Code Export for Linear Algebra Visualizations
 *
 * Provides code export functionality in multiple formats:
 * - Python/NumPy for numerical computing
 * - GLSL for shader programs
 * - Complete scripts with visualization
 */

export interface Vector2D {
  id: string;
  name?: string;
  x: number;
  y: number;
  color?: string;
}

export interface Vector3D {
  id: string;
  name?: string;
  x: number;
  y: number;
  z: number;
  color?: string;
}

export interface Matrix3x3 {
  id: string;
  name?: string;
  m00: number;
  m01: number;
  m02: number;
  m10: number;
  m11: number;
  m12: number;
  m20: number;
  m21: number;
  m22: number;
  color?: string;
}

export interface Transformation {
  id: string;
  name?: string;
  type: string;
  params: Record<string, number>;
}

export type CodeLanguage = 'python' | 'glsl';
export type PythonFormat = 'numpy' | 'sympy' | 'plain';

export interface ExportCodeConfig {
  language: CodeLanguage;
  pythonFormat: PythonFormat;
  precision: number;
  includeComments: boolean;
  includeVisualization: boolean;
  glslPrecision: 'lowp' | 'mediump' | 'highp';
}

export interface CodeExportResult {
  code: string;
  language: CodeLanguage;
  dependencies: string[];
  description: string;
}

export class ExportCode {
  private config: Required<ExportCodeConfig>;

  constructor(config?: Partial<ExportCodeConfig>) {
    this.config = {
      language: config?.language ?? 'python',
      pythonFormat: config?.pythonFormat ?? 'numpy',
      precision: config?.precision ?? 4,
      includeComments: config?.includeComments ?? true,
      includeVisualization: config?.includeVisualization ?? false,
      glslPrecision: config?.glslPrecision ?? 'highp',
    };
  }

  exportVectors(vectors: (Vector2D | Vector3D)[]): CodeExportResult {
    if (this.config.language === 'python') {
      return this.exportVectorsPython(vectors);
    } else {
      return this.exportVectorsGLSL(vectors);
    }
  }

  exportMatrices(matrices: Matrix3x3[]): CodeExportResult {
    if (this.config.language === 'python') {
      return this.exportMatricesPython(matrices);
    } else {
      return this.exportMatricesGLSL(matrices);
    }
  }

  exportTransformations(transformations: Transformation[]): CodeExportResult {
    if (this.config.language === 'python') {
      return this.exportTransformationsPython(transformations);
    } else {
      return this.exportTransformationsGLSL(transformations);
    }
  }

  exportAll(options?: {
    vectors?: (Vector2D | Vector3D)[];
    matrices?: Matrix3x3[];
    transformations?: Transformation[];
  }): CodeExportResult {
    if (this.config.language === 'python') {
      return this.exportAllPython(options);
    } else {
      return this.exportAllGLSL(options);
    }
  }

  // ==================== Python Exports ====================

  private exportVectorsPython(vectors: (Vector2D | Vector3D)[]): CodeExportResult {
    const lines: string[] = [];
    const dependencies = ['numpy'];

    if (this.config.pythonFormat === 'numpy') {
      lines.push('import numpy as np');
      lines.push('');

      if (this.config.includeComments) {
        lines.push('# Vectors');
      }

      for (const vector of vectors) {
        const x = this.formatNumber(vector.x);
        const y = this.formatNumber(vector.y);
        const is3D = 'z' in vector && vector.z !== undefined;
        const comment = this.config.includeComments ? ` # ${vector.name || vector.id}` : '';
        const varName = this.getValidIdentifier(vector.name, vector.id, 'vec');
        if (is3D) {
          const z = this.formatNumber((vector as Vector3D).z);
          lines.push(`${varName} = np.array([${x}, ${y}, ${z}])${comment}`);
        } else {
          lines.push(`${varName} = np.array([${x}, ${y}])${comment}`);
        }
      }
    } else if (this.config.pythonFormat === 'sympy') {
      lines.push('from sympy import Matrix');
      lines.push('');

      if (this.config.includeComments) {
        lines.push('# Vectors');
      }

      for (const vector of vectors) {
        const x = this.formatNumber(vector.x);
        const y = this.formatNumber(vector.y);
        const is3D = 'z' in vector && vector.z !== undefined;
        const comment = this.config.includeComments ? ` # ${vector.name || vector.id}` : '';
        const varName = this.getValidIdentifier(vector.name, vector.id, 'vec');
        if (is3D) {
          const z = this.formatNumber((vector as Vector3D).z);
          lines.push(`${varName} = Matrix([${x}, ${y}, ${z}])${comment}`);
        } else {
          lines.push(`${varName} = Matrix([${x}, ${y}])${comment}`);
        }
      }
    } else {
      if (this.config.includeComments) {
        lines.push('# Vectors');
      }

      for (const vector of vectors) {
        const x = this.formatNumber(vector.x);
        const y = this.formatNumber(vector.y);
        const is3D = 'z' in vector && vector.z !== undefined;
        const comment = this.config.includeComments ? ` # ${vector.name || vector.id}` : '';
        const varName = this.getValidIdentifier(vector.name, vector.id, 'vec');
        if (is3D) {
          const z = this.formatNumber((vector as Vector3D).z);
          lines.push(`${varName} = [${x}, ${y}, ${z}]${comment}`);
        } else {
          lines.push(`${varName} = [${x}, ${y}]${comment}`);
        }
      }
    }

    return {
      code: lines.join('\n'),
      language: 'python',
      dependencies,
      description: 'Python export of vectors',
    };
  }

  private exportMatricesPython(matrices: Matrix3x3[]): CodeExportResult {
    const lines: string[] = [];
    const dependencies = ['numpy'];

    if (this.config.pythonFormat === 'numpy') {
      lines.push('import numpy as np');
      lines.push('');

      if (this.config.includeComments) {
        lines.push('# Matrices (3x3 transformation matrices)');
      }

      for (const matrix of matrices) {
        const comment = this.config.includeComments ? ` # ${matrix.name || matrix.id}` : '';
        const varName = this.getValidIdentifier(matrix.name, matrix.id, 'mat');
        const m = this.formatMatrix(matrix);
        lines.push(`${varName} = np.array([`);
        lines.push(`  [${m[0][0]}, ${m[0][1]}, ${m[0][2]}],`);
        lines.push(`  [${m[1][0]}, ${m[1][1]}, ${m[1][2]}],`);
        lines.push(`  [${m[2][0]}, ${m[2][1]}, ${m[2][2]}]`);
        lines.push(`])${comment}`);
      }
    } else if (this.config.pythonFormat === 'sympy') {
      lines.push('from sympy import Matrix');
      lines.push('');

      if (this.config.includeComments) {
        lines.push('# Matrices');
      }

      for (const matrix of matrices) {
        const comment = this.config.includeComments ? ` # ${matrix.name || matrix.id}` : '';
        const varName = this.getValidIdentifier(matrix.name, matrix.id, 'mat');
        const m = this.formatMatrix(matrix);
        lines.push(`${varName} = Matrix([`);
        lines.push(`  [${m[0][0]}, ${m[0][1]}, ${m[0][2]}],`);
        lines.push(`  [${m[1][0]}, ${m[1][1]}, ${m[1][2]}],`);
        lines.push(`  [${m[2][0]}, ${m[2][1]}, ${m[2][2]}]`);
        lines.push(`])${comment}`);
      }
    } else {
      if (this.config.includeComments) {
        lines.push('# Matrices');
      }

      for (const matrix of matrices) {
        const comment = this.config.includeComments ? ` # ${matrix.name || matrix.id}` : '';
        const varName = this.getValidIdentifier(matrix.name, matrix.id, 'mat');
        const m = this.formatMatrix(matrix);
        lines.push(`${varName} = [`);
        lines.push(`  [${m[0][0]}, ${m[0][1]}, ${m[0][2]}],`);
        lines.push(`  [${m[1][0]}, ${m[1][1]}, ${m[1][2]}],`);
        lines.push(`  [${m[2][0]}, ${m[2][1]}, ${m[2][2]}]`);
        lines.push(`]${comment}`);
      }
    }

    return {
      code: lines.join('\n'),
      language: 'python',
      dependencies,
      description: 'Python export of 3x3 matrices',
    };
  }

  private exportTransformationsPython(transformations: Transformation[]): CodeExportResult {
    const lines: string[] = [];
    const dependencies = ['numpy'];

    lines.push('import numpy as np');
    lines.push('');

    if (this.config.includeComments) {
      lines.push('# Transformation functions');
      lines.push('');
    }

    for (const t of transformations) {
      const comment = this.config.includeComments ? ` # ${t.id}` : '';

      switch (t.type.toLowerCase()) {
        case 'rotate': {
          const angle = t.params.angle ?? 0;
          const formattedAngle = this.formatNumber(angle);
          lines.push(`def ${t.type}_${t.id}(v):`);
          lines.push(`  """Rotation by ${formattedAngle} radians"""${comment}`);
          lines.push(`  angle = ${formattedAngle}`);
          lines.push('  c, s = np.cos(angle), np.sin(angle)');
          lines.push('  return np.array([c * v[0] - s * v[1], s * v[0] + c * v[1]])');
          break;
        }
        case 'scale': {
          const sx = this.formatNumber(t.params.sx ?? 1);
          const sy = this.formatNumber(t.params.sy ?? 1);
          lines.push(`def ${t.type}_${t.id}(v):`);
          lines.push(`  """Scale by (${sx}, ${sy})"""${comment}`);
          lines.push(`  return np.array([${sx} * v[0], ${sy} * v[1]])`);
          break;
        }
        case 'translate': {
          const tx = this.formatNumber(t.params.tx ?? 0);
          const ty = this.formatNumber(t.params.ty ?? 0);
          lines.push(`def ${t.type}_${t.id}(v):`);
          lines.push(`  """Translate by (${tx}, ${ty})"""${comment}`);
          lines.push(`  return np.array([v[0] + ${tx}, v[1] + ${ty}])`);
          break;
        }
        case 'shear': {
          const shx = this.formatNumber(t.params.shx ?? 0);
          const shy = this.formatNumber(t.params.shy ?? 0);
          lines.push(`def ${t.type}_${t.id}(v):`);
          lines.push(`  """Shear by (${shx}, ${shy})"""${comment}`);
          lines.push(`  return np.array([v[0] + ${shx} * v[1], v[1] + ${shy} * v[0]])`);
          break;
        }
        case 'reflect': {
          lines.push(`def ${t.type}_${t.id}(v):`);
          lines.push(`  """Reflection"""${comment}`);
          lines.push('  return np.array([-v[0], -v[1]])');
          break;
        }
      }
      lines.push('');
    }

    return {
      code: lines.join('\n'),
      language: 'python',
      dependencies,
      description: 'Python transformation functions',
    };
  }

  private exportAllPython(options?: {
    vectors?: (Vector2D | Vector3D)[];
    matrices?: Matrix3x3[];
    transformations?: Transformation[];
  }): CodeExportResult {
    const lines: string[] = [];
    const dependencies = new Set<string>();
    const title = 'Linear Algebra Export';

    lines.push('# ' + '='.repeat(50));
    lines.push(`# ${title}`);
    lines.push('# ' + '='.repeat(50));
    lines.push('');

    if (options?.vectors && options.vectors.length > 0) {
      const vectorExport = this.exportVectorsPython(options.vectors);
      lines.push(vectorExport.code);
      lines.push('');
      vectorExport.dependencies.forEach((dep) => dependencies.add(dep));
    }

    if (options?.matrices && options.matrices.length > 0) {
      const matrixExport = this.exportMatricesPython(options.matrices);
      lines.push(matrixExport.code);
      lines.push('');
      matrixExport.dependencies.forEach((dep) => dependencies.add(dep));
    }

    if (options?.transformations && options.transformations.length > 0) {
      const transformExport = this.exportTransformationsPython(options.transformations);
      lines.push(transformExport.code);
    }

    if (this.config.includeVisualization && options?.vectors) {
      lines.push('');
      lines.push('# Visualization');
      lines.push('import matplotlib.pyplot as plt');
      lines.push('');
      lines.push('def plot_vectors(vectors, is3D=False):');
      lines.push('  """Plot vectors as arrows"""');
      lines.push('  if is3D:');
      lines.push('    from mpl_toolkits.mplot3d import Axes3D');
      lines.push('    fig = plt.figure()');
      lines.push('    ax = fig.add_subplot(111, projection="3d")');
      lines.push('    for name, vec in vectors.items():');
      lines.push('      ax.quiver(0, 0, 0, vec[0], vec[1], vec[2], label=name)');
      lines.push('    ax.set_xlabel("X")');
      lines.push('    ax.set_ylabel("Y")');
      lines.push('    ax.set_zlabel("Z")');
      lines.push('  else:');
      lines.push('    fig, ax = plt.subplots()');
      lines.push('    ax.axhline(0, color="black", linewidth=1)');
      lines.push('    ax.axvline(0, color="black", linewidth=1)');
      lines.push('    for name, vec in vectors.items():');
      lines.push('      ax.arrow(0, 0, vec[0], vec[1], head_width=0.1,');
      lines.push('               length_includes_head=True, label=name)');
      lines.push('    ax.set_aspect("equal")');
      lines.push('  ax.grid(True, alpha=0.3)');
      lines.push('  ax.legend()');
      lines.push('  plt.show()');
      lines.push('');
      lines.push('# Example usage:');
      lines.push('# plot_vectors({ "v1": v1, "v2": v2 })');
      dependencies.add('matplotlib');
    }

    return {
      code: lines.join('\n'),
      language: 'python',
      dependencies: Array.from(dependencies),
      description: 'Complete Python export',
    };
  }

  // ==================== GLSL Exports ====================

  private exportVectorsGLSL(vectors: (Vector2D | Vector3D)[]): CodeExportResult {
    const lines: string[] = [];
    const dependencies: string[] = [];

    const precision = this.config.glslPrecision;

    if (this.config.includeComments) {
      lines.push('// Vectors');
    }

    for (const vector of vectors) {
      const x = this.formatNumber(vector.x);
      const y = this.formatNumber(vector.y);
      const is3D = 'z' in vector && vector.z !== undefined;
      const comment = this.config.includeComments ? ` // ${vector.id}` : '';
      if (is3D) {
        const z = this.formatNumber((vector as Vector3D).z);
        lines.push(`${precision} vec3 ${vector.id} = vec3(${x}, ${y}, ${z});${comment}`);
      } else {
        lines.push(`${precision} vec2 ${vector.id} = vec2(${x}, ${y});${comment}`);
      }
    }

    return {
      code: lines.join('\n'),
      language: 'glsl',
      dependencies,
      description: 'GLSL vector declarations',
    };
  }

  private exportMatricesGLSL(matrices: Matrix3x3[]): CodeExportResult {
    const lines: string[] = [];
    const dependencies: string[] = [];

    const precision = this.config.glslPrecision;

    if (this.config.includeComments) {
      lines.push('// Matrices (3x3 transformation matrices)');
    }

    for (const matrix of matrices) {
      const comment = this.config.includeComments ? ` // ${matrix.id}` : '';
      const m = this.formatMatrix(matrix);

      lines.push(`${precision} mat3 ${matrix.id} = mat3(`);
      lines.push(`  vec3(${m[0][0]}, ${m[1][0]}, ${m[2][0]}),`);
      lines.push(`  vec3(${m[0][1]}, ${m[1][1]}, ${m[2][1]}),`);
      lines.push(`  vec3(${m[0][2]}, ${m[1][2]}, ${m[2][2]})`);
      lines.push(`);${comment}`);
    }

    return {
      code: lines.join('\n'),
      language: 'glsl',
      dependencies,
      description: 'GLSL mat3 declarations',
    };
  }

  private exportTransformationsGLSL(transformations: Transformation[]): CodeExportResult {
    const lines: string[] = [];
    const dependencies: string[] = [];

    const precision = this.config.glslPrecision;

    if (this.config.includeComments) {
      lines.push('// Transformation functions');
      lines.push('');
    }

    for (const t of transformations) {
      switch (t.type.toLowerCase()) {
        case 'rotate': {
          const angle = t.params.angle ?? 0;
          const formattedAngle = this.formatNumber(angle);
          lines.push(`${precision} vec2 rotate_${t.id}(${precision} vec2 v) {`);
          if (this.config.includeComments) {
            lines.push(`  // Rotation by ${formattedAngle} radians`);
          }
          lines.push(`  ${precision} float angle = ${formattedAngle};`);
          lines.push(`  ${precision} float c = cos(angle);`);
          lines.push(`  ${precision} float s = sin(angle);`);
          lines.push(`  return ${precision} mat2(c, -s, s, c) * v;`);
          lines.push('}');
          break;
        }
        case 'scale': {
          const sx = this.formatNumber(t.params.sx ?? 1);
          const sy = this.formatNumber(t.params.sy ?? 1);
          lines.push(`${precision} vec2 scale_${t.id}(${precision} vec2 v) {`);
          if (this.config.includeComments) {
            lines.push(`  // Scale by (${sx}, ${sy})`);
          }
          lines.push(`  return v * ${precision} vec2(${sx}, ${sy});`);
          lines.push('}');
          break;
        }
        case 'translate': {
          const tx = this.formatNumber(t.params.tx ?? 0);
          const ty = this.formatNumber(t.params.ty ?? 0);
          lines.push(`${precision} vec2 translate_${t.id}(${precision} vec2 v) {`);
          if (this.config.includeComments) {
            lines.push(`  // Translate by (${tx}, ${ty})`);
          }
          lines.push(`  return v + ${precision} vec2(${tx}, ${ty});`);
          lines.push('}');
          break;
        }
        case 'shear': {
          const shx = this.formatNumber(t.params.shx ?? 0);
          const shy = this.formatNumber(t.params.shy ?? 0);
          lines.push(`${precision} vec2 shear_${t.id}(${precision} vec2 v) {`);
          if (this.config.includeComments) {
            lines.push(`  // Shear by (${shx}, ${shy})`);
          }
          lines.push(`  return ${precision} vec2(v.x + ${shx} * v.y, v.y + ${shy} * v.x);`);
          lines.push('}');
          break;
        }
        case 'reflect': {
          lines.push(`${precision} vec2 reflect_${t.id}(${precision} vec2 v) {`);
          if (this.config.includeComments) {
            lines.push('  // Reflection');
          }
          lines.push('  return -v;');
          lines.push('}');
          break;
        }
      }
      lines.push('');
    }

    return {
      code: lines.join('\n'),
      language: 'glsl',
      dependencies,
      description: 'GLSL transformation functions',
    };
  }

  private exportAllGLSL(options?: {
    vectors?: (Vector2D | Vector3D)[];
    matrices?: Matrix3x3[];
    transformations?: Transformation[];
  }): CodeExportResult {
    const lines: string[] = [];
    const dependencies: string[] = [];
    const title = 'Linear Algebra Export';

    lines.push('// ' + '='.repeat(50));
    lines.push(`// ${title}`);
    lines.push('// ' + '='.repeat(50));
    lines.push('');

    if (options?.vectors && options.vectors.length > 0) {
      const vectorExport = this.exportVectorsGLSL(options.vectors);
      lines.push(vectorExport.code);
      lines.push('');
    }

    if (options?.matrices && options.matrices.length > 0) {
      const matrixExport = this.exportMatricesGLSL(options.matrices);
      lines.push(matrixExport.code);
      lines.push('');
    }

    if (options?.transformations && options.transformations.length > 0) {
      const transformExport = this.exportTransformationsGLSL(options.transformations);
      lines.push(transformExport.code);
    }

    return {
      code: lines.join('\n'),
      language: 'glsl',
      dependencies,
      description: 'Complete GLSL export',
    };
  }

  // ==================== Helper Methods ====================

  private formatNumber(num: number): string {
    const rounded =
      Math.round(num * Math.pow(10, this.config.precision)) / Math.pow(10, this.config.precision);
    return rounded.toString();
  }

  private formatMatrix(m: Matrix3x3): number[][] {
    return [
      [this.round(m.m00), this.round(m.m01), this.round(m.m02)],
      [this.round(m.m10), this.round(m.m11), this.round(m.m12)],
      [this.round(m.m20), this.round(m.m21), this.round(m.m22)],
    ];
  }

  private getValidIdentifier(name: string | undefined, id: string, prefix: string): string {
    if (name) {
      // Replace non-alphanumeric characters with underscores
      let sanitized = name.replace(/[^a-zA-Z0-9_]/g, '_');
      // Ensure it doesn't start with a number
      if (/^[0-9]/.test(sanitized)) {
        sanitized = `${prefix}_${sanitized}`;
      }
      return sanitized;
    }
    // Fallback if name is not provided
    return `${prefix}_${id.replace(/[^a-zA-Z0-9_]/g, '_')}`;
  }

  private round(value: number): number {
    const multiplier = Math.pow(10, this.config.precision);
    return Math.round(value * multiplier) / multiplier;
  }

  getConfig(): Required<ExportCodeConfig> {
    return { ...this.config };
  }

  setConfig(config: Partial<ExportCodeConfig>): void {
    this.config = { ...this.config, ...config };
  }

  withConfig(config: Partial<ExportCodeConfig>): ExportCode {
    return new ExportCode({ ...this.config, ...config });
  }
}

export function createExportCode(config?: Partial<ExportCodeConfig>): ExportCode {
  return new ExportCode(config);
}
