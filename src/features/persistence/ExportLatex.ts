/**
 * ExportLatex - LaTeX Export for Linear Algebra Visualizations
 *
 * Provides LaTeX export functionality for mathematical objects:
 * - Vectors as column/row vectors
 * - Matrices as pmatrix/bmatrix environments
 * - Transformations as mathematical equations
 * - Full document or snippet export
 * - Customizable formatting options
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

export interface ExportLatexConfig {
  /** Use pmatrix instead of bmatrix */
  usePmatrix: boolean;
  /** Number of decimal places for rounding */
  precision: number;
  /** Use column vector format (default) or row format */
  vectorFormat: 'column' | 'row';
  /** Include comments in LaTeX output */
  includeComments: boolean;
  /** Math environment to use */
  mathEnv: 'equation' | 'align' | 'gather' | 'inline';
}

export interface LatexExportResult {
  latex: string;
  preamble: string[];
  packages: string[];
}

/**
 * ExportLatex class for generating LaTeX output from workspace state.
 */
export class ExportLatex {
  private config: Required<ExportLatexConfig>;

  constructor(config?: Partial<ExportLatexConfig>) {
    this.config = {
      usePmatrix: config?.usePmatrix ?? true,
      precision: config?.precision ?? 4,
      vectorFormat: config?.vectorFormat ?? 'column',
      includeComments: config?.includeComments ?? true,
      mathEnv: config?.mathEnv ?? 'equation',
    };
  }

  /**
   * Export vectors as LaTeX.
   */
  exportVectors(vectors: (Vector2D | Vector3D)[]): LatexExportResult {
    if (!vectors || vectors.length === 0) {
      return { latex: '', preamble: [], packages: ['amsmath'] };
    }

    const lines: string[] = [];
    const packages = ['amsmath'];

    if (this.config.includeComments) {
      lines.push('% Vectors');
    }

    const matrixEnv = this.config.usePmatrix ? 'pmatrix' : 'bmatrix';

    for (const vector of vectors) {
      const x = this.formatNumber(vector.x);
      const y = this.formatNumber(vector.y);
      const is3D = 'z' in vector && vector.z !== undefined;
      const z = is3D ? this.formatNumber((vector as Vector3D).z) : '';
      const comment = this.config.includeComments
        ? `\\quad \\text{// } ${vector.name || vector.id}`
        : '';
      const varName = this.getValidIdentifier(vector.name, vector.id, 'v', true);

      if (this.config.vectorFormat === 'column') {
        if (is3D) {
          lines.push(
            `\\vec{${varName}} = \\begin{${matrixEnv}} ${x} \\\\ ${y} \\\\ ${z} \\end{${matrixEnv}}${comment}`
          );
        } else {
          lines.push(
            `\\vec{${varName}} = \\begin{${matrixEnv}} ${x} \\\\ ${y} \\end{${matrixEnv}}${comment}`
          );
        }
      } else {
        if (is3D) {
          lines.push(
            `\\vec{${varName}} = \\begin{${matrixEnv}} ${x} & ${y} & ${z} \\end{${matrixEnv}}${comment}`
          );
        } else {
          lines.push(
            `\\vec{${varName}} = \\begin{${matrixEnv}} ${x} & ${y} \\end{${matrixEnv}}${comment}`
          );
        }
      }
    }

    return {
      latex: this.wrapMath(lines.join('\n')),
      preamble: this.getPreamble('Vectors', vectors.length),
      packages,
    };
  }

  /**
   * Export matrices as LaTeX.
   */
  exportMatrices(matrices: Matrix3x3[]): LatexExportResult {
    if (!matrices || matrices.length === 0) {
      return { latex: '', preamble: [], packages: ['amsmath'] };
    }

    const lines: string[] = [];
    const packages = ['amsmath'];

    if (this.config.includeComments) {
      lines.push('% Matrices');
    }

    const matrixEnv = this.config.usePmatrix ? 'pmatrix' : 'bmatrix';

    for (const matrix of matrices) {
      const comment = this.config.includeComments
        ? `\\quad \\text{// } ${matrix.name || matrix.id}`
        : '';
      const varName = this.getValidIdentifier(matrix.name, matrix.id, 'M', true);
      const m = this.formatMatrix(matrix);

      lines.push(
        `${varName} = \\begin{${matrixEnv}}
  ${m[0][0]} & ${m[0][1]} & ${m[0][2]} \\\\
  ${m[1][0]} & ${m[1][1]} & ${m[1][2]} \\\\
  ${m[2][0]} & ${m[2][1]} & ${m[2][2]}
\\end{${matrixEnv}}${comment}`
      );
    }

    return {
      latex: this.wrapMath(lines.join('\n')),
      preamble: this.getPreamble('Matrices', matrices.length),
      packages,
    };
  }

  /**
   * Export transformations as LaTeX equations.
   */
  exportTransformations(transformations: Transformation[]): LatexExportResult {
    if (!transformations || transformations.length === 0) {
      return { latex: '', preamble: [], packages: ['amsmath'] };
    }

    const lines: string[] = [];
    const packages = ['amsmath', 'amssymb'];

    if (this.config.includeComments) {
      lines.push('% Transformations');
    }

    for (const t of transformations) {
      const comment = this.config.includeComments ? `\\quad \\text{// } ${t.id}` : '';
      const equation = this.transformationToEquation(t);
      lines.push(`${equation}${comment}`);
    }

    return {
      latex: this.wrapMath(lines.join('\n')),
      preamble: this.getPreamble('Transformations', transformations.length),
      packages,
    };
  }

  /**
   * Export complete workspace state as LaTeX document section.
   */
  exportAll(options?: {
    vectors?: (Vector2D | Vector3D)[];
    matrices?: Matrix3x3[];
    transformations?: Transformation[];
    title?: string;
  }): LatexExportResult {
    const lines: string[] = [];
    const packages = new Set(['amsmath', 'amssymb']);

    const title = options?.title ?? 'Linear Algebra Workspace';

    if (this.config.includeComments) {
      lines.push('% ' + '='.repeat(50));
      lines.push(`% ${title}`);
      lines.push('% ' + '='.repeat(50));
      lines.push('');
    }

    if (options?.vectors && options.vectors.length > 0) {
      const vectorExport = this.exportVectors(options.vectors);
      lines.push(vectorExport.latex);
      vectorExport.packages.forEach((pkg) => packages.add(pkg));
    }

    if (options?.matrices && options.matrices.length > 0) {
      const matrixExport = this.exportMatrices(options.matrices);
      lines.push(matrixExport.latex);
      matrixExport.packages.forEach((pkg) => packages.add(pkg));
    }

    if (options?.transformations && options.transformations.length > 0) {
      const transformExport = this.exportTransformations(options.transformations);
      lines.push(transformExport.latex);
      transformExport.packages.forEach((pkg) => packages.add(pkg));
    }

    return {
      latex: lines.join('\n\n'),
      preamble: this.getFullPreamble(title),
      packages: Array.from(packages),
    };
  }

  /**
   * Generate a complete LaTeX document.
   */
  toDocument(content: LatexExportResult, options?: { title?: string; author?: string }): string {
    const title = options?.title ?? 'Linear Algebra Export';
    const author = options?.author ?? '';

    return `\\documentclass{article}
${content.preamble.join('\n')}

\\title{${title}}
${author ? `\\author{${author}}` : ''}

\\begin{document}

\\maketitle

${content.latex}

\\end{document}`;
  }

  /**
   * Convert transformation to LaTeX equation.
   */
  private transformationToEquation(t: Transformation): string {
    switch (t.type.toLowerCase()) {
      case 'rotate': {
        const angle = t.params.angle ?? 0;
        const theta = this.formatNumber(angle);
        const displayAngle = this.formatNumber((angle * 180) / Math.PI, 1) + '^\\circ';
        const varName = this.getValidIdentifier(t.name, t.id, 'T');
        return `${varName} = \\text{Rotate}(${displayAngle})`;
      }
      case 'scale': {
        const sx = this.formatNumber(t.params.sx ?? 1);
        const sy = this.formatNumber(t.params.sy ?? 1);
        const varName = this.getValidIdentifier(t.name, t.id, 'T');
        return `${varName} = \\text{Scale}(${sx}, ${sy})`;
      }
      case 'translate': {
        const tx = this.formatNumber(t.params.tx ?? 0);
        const ty = this.formatNumber(t.params.ty ?? 0);
        const varName = this.getValidIdentifier(t.name, t.id, 'T');
        return `${varName} = \\text{Translate}(${tx}, ${ty})`;
      }
      case 'shear': {
        const shx = this.formatNumber(t.params.shx ?? 0);
        const shy = this.formatNumber(t.params.shy ?? 0);
        const varName = this.getValidIdentifier(t.name, t.id, 'T');
        return `${varName} = \\text{Shear}(${shx}, ${shy})`;
      }
      case 'reflect': {
        const axis = t.params.axis ?? 0;
        const varName = this.getValidIdentifier(t.name, t.id, 'T');
        return `${varName} = \\text{Reflect}(\\text{axis}: ${axis})`;
      }
      default: {
        const varName = this.getValidIdentifier(t.name, t.id, 'T');
        return `${varName} = \\text{Unknown}(${t.type})`;
      }
    }
  }

  /**
   * Wrap math content in appropriate environment.
   */
  private wrapMath(content: string): string {
    if (!content.trim()) return '';

    switch (this.config.mathEnv) {
      case 'inline':
        return `$${content}$`;
      case 'align':
        return `\\begin{align}\n${content}\n\\end{align}`;
      case 'gather':
        return `\\begin{gather}\n${content}\n\\end{gather}`;
      case 'equation':
      default:
        return `\\begin{equation}\n${content}\n\\end{equation}`;
    }
  }

  /**
   * Format number with configured precision.
   */
  private formatNumber(num: number, precision?: number): string {
    const digits = precision ?? this.config.precision;
    const rounded = Math.round(num * Math.pow(10, digits)) / Math.pow(10, digits);

    // Handle special values
    if (rounded === 0) return '0';
    if (rounded === 1) return '1';
    if (rounded === -1) return '-1';

    // Format pi fractions for common angles
    if (Math.abs(num - Math.PI / 2) < 0.0001) return '\\frac{\\pi}{2}';
    if (Math.abs(num - Math.PI) < 0.0001) return '\\pi';
    if (Math.abs(num - Math.PI / 4) < 0.0001) return '\\frac{\\pi}{4}';
    if (Math.abs(num - Math.PI / 3) < 0.0001) return '\\frac{\\pi}{3}';
    if (Math.abs(num - Math.PI / 6) < 0.0001) return '\\frac{\\pi}{6}';

    return rounded.toString();
  }

  /**
   * Format matrix values.
   */
  private formatMatrix(m: Matrix3x3): number[][] {
    return [
      [this.round(m.m00), this.round(m.m01), this.round(m.m02)],
      [this.round(m.m10), this.round(m.m11), this.round(m.m12)],
      [this.round(m.m20), this.round(m.m21), this.round(m.m22)],
    ];
  }

  /**
   * Round number to configured precision.
   */
  private round(value: number): number {
    const multiplier = Math.pow(10, this.config.precision);
    return Math.round(value * multiplier) / multiplier;
  }

  /**
   * Generates a valid LaTeX identifier.
   */
  private getValidIdentifier(
    name: string | undefined,
    id: string,
    prefix: string,
    preferRawId = false
  ): string {
    if (name) {
      // Replace non-alphanumeric characters with underscores
      let sanitized = name.replace(/[^a-zA-Z0-9_]/g, '_');
      // Ensure it doesn't start with a number
      if (/^[0-9]/.test(sanitized)) {
        sanitized = `${prefix}_{${sanitized}}`;
      }
      // If it's just a single letter, use it directly (e.g., A, v)
      if (sanitized.length === 1) {
        return sanitized;
      }
      return `\\text{${sanitized}}`;
    }
    // Fallback if name is not provided
    const sanitizedId = id.replace(/[^a-zA-Z0-9_]/g, '_');
    // Vectors and matrices read better with the id used directly (v1, M1)
    // instead of the doubled form (v_{v1}).
    if (preferRawId && /^[a-zA-Z][a-zA-Z0-9_]*$/.test(sanitizedId)) {
      return sanitizedId;
    }
    return `${prefix}_{${sanitizedId}}`;
  }

  /**
   * Get preamble comment for section.
   */
  private getPreamble(section: string, count: number): string[] {
    if (!this.config.includeComments) return [];
    return [`% ${section} (${count} items)`];
  }

  /**
   * Get full document preamble.
   */
  private getFullPreamble(title: string): string[] {
    return [
      '\\usepackage{amsmath}',
      '\\usepackage{amssymb}',
      '\\usepackage{amsfonts}',
      '\\usepackage{geometry}',
      '\\geometry{a4paper, margin=1in}',
    ];
  }

  /**
   * Get current configuration.
   */
  getConfig(): Required<ExportLatexConfig> {
    return { ...this.config };
  }

  /**
   * Update configuration.
   */
  setConfig(config: Partial<ExportLatexConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Create a copy with modified configuration.
   */
  withConfig(config: Partial<ExportLatexConfig>): ExportLatex {
    const copy = new ExportLatex({ ...this.config, ...config });
    return copy;
  }
}

/**
 * Create ExportLatex instance.
 */
export function createExportLatex(config?: Partial<ExportLatexConfig>): ExportLatex {
  return new ExportLatex(config);
}
