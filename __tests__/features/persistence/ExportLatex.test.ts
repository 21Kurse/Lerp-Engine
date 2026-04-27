/**
 * Tests for ExportLatex - LaTeX Export Functionality
 * @jest-environment jsdom
 */
import {
  ExportLatex,
  createExportLatex,
  Vector2D,
  Matrix3x3,
  Transformation,
} from '../../../src/features/persistence/ExportLatex';

describe('ExportLatex', () => {
  let exporter: ExportLatex;

  beforeEach(() => {
    exporter = new ExportLatex();
  });

  test('should create instance', () => {
    expect(exporter).toBeInstanceOf(ExportLatex);
  });

  test('should create via factory function', () => {
    const factoryExporter = createExportLatex();
    expect(factoryExporter).toBeInstanceOf(ExportLatex);
  });

  test('should handle custom configuration', () => {
    const customExporter = new ExportLatex({
      usePmatrix: false,
      precision: 6,
      vectorFormat: 'row',
      includeComments: false,
      mathEnv: 'align',
    });

    const config = customExporter.getConfig();
    expect(config.usePmatrix).toBe(false);
    expect(config.precision).toBe(6);
    expect(config.vectorFormat).toBe('row');
    expect(config.includeComments).toBe(false);
    expect(config.mathEnv).toBe('align');
  });
});

describe('exportVectors', () => {
  let exporter: ExportLatex;

  beforeEach(() => {
    exporter = new ExportLatex();
  });

  test('should export single vector', () => {
    const vectors: Vector2D[] = [{ id: 'v1', x: 3, y: 4 }];
    const result = exporter.exportVectors(vectors);

    expect(result.latex).toContain('\\vec{v1}');
    expect(result.latex).toContain('pmatrix');
    expect(result.latex).toContain('3');
    expect(result.latex).toContain('4');
    expect(result.packages).toContain('amsmath');
  });

  test('should export multiple vectors', () => {
    const vectors: Vector2D[] = [
      { id: 'v1', x: 1, y: 2 },
      { id: 'v2', x: 3, y: 4 },
    ];
    const result = exporter.exportVectors(vectors);

    expect(result.latex).toContain('\\vec{v1}');
    expect(result.latex).toContain('\\vec{v2}');
  });

  test('should use bmatrix when usePmatrix is false', () => {
    const bmatrixExporter = new ExportLatex({ usePmatrix: false });
    const vectors: Vector2D[] = [{ id: 'v1', x: 1, y: 2 }];
    const result = bmatrixExporter.exportVectors(vectors);

    expect(result.latex).toContain('bmatrix');
    expect(result.latex).not.toContain('pmatrix');
  });

  test('should export as row vectors when configured', () => {
    const rowExporter = new ExportLatex({ vectorFormat: 'row' });
    const vectors: Vector2D[] = [{ id: 'v1', x: 1, y: 2 }];
    const result = rowExporter.exportVectors(vectors);

    // Row format uses & separator instead of \\\\
    expect(result.latex).toContain('&');
    expect(result.latex).not.toContain('\\\\');
  });

  test('should include comments when enabled', () => {
    const result = exporter.exportVectors([{ id: 'v1', x: 1, y: 2 }]);

    expect(result.latex).toContain('%');
    expect(result.latex).toContain('Vectors');
  });

  test('should not include comments when disabled', () => {
    const noCommentExporter = new ExportLatex({ includeComments: false });
    const result = noCommentExporter.exportVectors([{ id: 'v1', x: 1, y: 2 }]);

    expect(result.latex).not.toContain('% Vectors');
  });

  test('should return empty result for empty array', () => {
    const result = exporter.exportVectors([]);

    expect(result.latex).toBe('');
    expect(result.packages).toContain('amsmath');
  });

  test('should handle decimal values with configured precision', () => {
    const precisionExporter = new ExportLatex({ precision: 2 });
    const vectors: Vector2D[] = [{ id: 'v1', x: 1.23456, y: 2.78901 }];
    const result = precisionExporter.exportVectors(vectors);

    expect(result.latex).toContain('1.23');
    expect(result.latex).toContain('2.79');
  });

  test('should use equation environment by default', () => {
    const result = exporter.exportVectors([{ id: 'v1', x: 1, y: 2 }]);

    expect(result.latex).toContain('\\begin{equation}');
    expect(result.latex).toContain('\\end{equation}');
  });

  test('should use align environment when configured', () => {
    const alignExporter = new ExportLatex({ mathEnv: 'align' });
    const result = alignExporter.exportVectors([{ id: 'v1', x: 1, y: 2 }]);

    expect(result.latex).toContain('\\begin{align}');
    expect(result.latex).toContain('\\end{align}');
  });

  test('should use gather environment when configured', () => {
    const gatherExporter = new ExportLatex({ mathEnv: 'gather' });
    const result = gatherExporter.exportVectors([{ id: 'v1', x: 1, y: 2 }]);

    expect(result.latex).toContain('\\begin{gather}');
    expect(result.latex).toContain('\\end{gather}');
  });

  test('should use inline format when configured', () => {
    const inlineExporter = new ExportLatex({ mathEnv: 'inline' });
    const result = inlineExporter.exportVectors([{ id: 'v1', x: 1, y: 2 }]);

    // Should start and end with $ for inline math
    expect(result.latex).toMatch(/\$.*\$/s);
  });
});

describe('exportMatrices', () => {
  let exporter: ExportLatex;

  beforeEach(() => {
    exporter = new ExportLatex();
  });

  test('should export single matrix', () => {
    const matrices: Matrix3x3[] = [
      {
        id: 'M1',
        m00: 1,
        m01: 0,
        m02: 0,
        m10: 0,
        m11: 1,
        m12: 0,
        m20: 0,
        m21: 0,
        m22: 1,
      },
    ];
    const result = exporter.exportMatrices(matrices);

    expect(result.latex).toContain('M1');
    expect(result.latex).toContain('pmatrix');
    expect(result.packages).toContain('amsmath');
  });

  test('should export 3x3 matrix with correct format', () => {
    const matrices: Matrix3x3[] = [
      {
        id: 'A',
        m00: 1,
        m01: 2,
        m02: 3,
        m10: 4,
        m11: 5,
        m12: 6,
        m20: 7,
        m21: 8,
        m22: 9,
      },
    ];
    const result = exporter.exportMatrices(matrices);

    // Check matrix structure
    expect(result.latex).toContain('1 & 2 & 3');
    expect(result.latex).toContain('4 & 5 & 6');
    expect(result.latex).toContain('7 & 8 & 9');
  });

  test('should handle decimal values', () => {
    const precisionExporter = new ExportLatex({ precision: 2 });
    const matrices: Matrix3x3[] = [
      {
        id: 'M1',
        m00: 1.234,
        m01: 5.678,
        m02: 0,
        m10: 0,
        m11: 1,
        m12: 0,
        m20: 0,
        m21: 0,
        m22: 1,
      },
    ];
    const result = precisionExporter.exportMatrices(matrices);

    expect(result.latex).toContain('1.23');
    expect(result.latex).toContain('5.68');
  });

  test('should return empty result for empty array', () => {
    const result = exporter.exportMatrices([]);

    expect(result.latex).toBe('');
  });

  test('should include multiple matrices', () => {
    const matrices: Matrix3x3[] = [
      {
        id: 'A',
        m00: 1,
        m01: 0,
        m02: 0,
        m10: 0,
        m11: 1,
        m12: 0,
        m20: 0,
        m21: 0,
        m22: 1,
      },
      {
        id: 'B',
        m00: 2,
        m01: 0,
        m02: 0,
        m10: 0,
        m11: 2,
        m12: 0,
        m20: 0,
        m21: 0,
        m22: 2,
      },
    ];
    const result = exporter.exportMatrices(matrices);

    expect(result.latex).toContain('A');
    expect(result.latex).toContain('B');
  });
});

describe('exportTransformations', () => {
  let exporter: ExportLatex;

  beforeEach(() => {
    exporter = new ExportLatex();
  });

  test('should export rotation transformation', () => {
    const transformations: Transformation[] = [
      { id: 't1', type: 'rotate', params: { angle: Math.PI / 2 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.latex).toContain('T_{t1}');
    expect(result.latex).toContain('Rotate');
    expect(result.packages).toContain('amssymb');
  });

  test('should export scale transformation', () => {
    const transformations: Transformation[] = [
      { id: 't1', type: 'scale', params: { sx: 2, sy: 3 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.latex).toContain('Scale');
    expect(result.latex).toContain('2');
    expect(result.latex).toContain('3');
  });

  test('should export translation transformation', () => {
    const transformations: Transformation[] = [
      { id: 't1', type: 'translate', params: { tx: 5, ty: 10 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.latex).toContain('Translate');
    expect(result.latex).toContain('5');
    expect(result.latex).toContain('10');
  });

  test('should export shear transformation', () => {
    const transformations: Transformation[] = [
      { id: 't1', type: 'shear', params: { shx: 0.5, shy: 0.5 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.latex).toContain('Shear');
  });

  test('should export reflection transformation', () => {
    const transformations: Transformation[] = [
      { id: 't1', type: 'reflect', params: { axis: 1 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.latex).toContain('Reflect');
  });

  test('should return empty result for empty array', () => {
    const result = exporter.exportTransformations([]);

    expect(result.latex).toBe('');
  });
});

describe('exportAll', () => {
  let exporter: ExportLatex;

  beforeEach(() => {
    exporter = new ExportLatex();
  });

  test('should export complete workspace', () => {
    const vectors: Vector2D[] = [{ id: 'v1', x: 1, y: 2 }];
    const matrices: Matrix3x3[] = [
      {
        id: 'M1',
        m00: 1,
        m01: 0,
        m02: 0,
        m10: 0,
        m11: 1,
        m12: 0,
        m20: 0,
        m21: 0,
        m22: 1,
      },
    ];
    const transformations: Transformation[] = [
      { id: 't1', type: 'rotate', params: { angle: Math.PI / 4 } },
    ];

    const result = exporter.exportAll({ vectors, matrices, transformations });

    expect(result.latex).toContain('\\vec{v1}');
    expect(result.latex).toContain('M1');
    expect(result.latex).toContain('T_{t1}');
  });

  test('should include title comment', () => {
    const result = exporter.exportAll({
      title: 'Test Export',
      vectors: [{ id: 'v1', x: 1, y: 2 }],
    });

    expect(result.latex).toContain('Test Export');
  });

  test('should handle partial state (vectors only)', () => {
    const vectors: Vector2D[] = [{ id: 'v1', x: 1, y: 2 }];
    const result = exporter.exportAll({ vectors });

    expect(result.latex).toContain('\\vec{v1}');
    expect(result.latex).not.toContain('M1');
  });

  test('should handle partial state (matrices only)', () => {
    const matrices: Matrix3x3[] = [
      {
        id: 'M1',
        m00: 1,
        m01: 0,
        m02: 0,
        m10: 0,
        m11: 1,
        m12: 0,
        m20: 0,
        m21: 0,
        m22: 1,
      },
    ];
    const result = exporter.exportAll({ matrices });

    expect(result.latex).toContain('M1');
    expect(result.latex).not.toContain('\\vec');
  });

  test('should handle empty state', () => {
    const result = exporter.exportAll({});

    // Empty state still includes header comment
    expect(result.latex).toBeTruthy();
  });
});

describe('toDocument', () => {
  let exporter: ExportLatex;

  beforeEach(() => {
    exporter = new ExportLatex();
  });

  test('should generate complete LaTeX document', () => {
    const content = exporter.exportVectors([{ id: 'v1', x: 1, y: 2 }]);
    const document = exporter.toDocument(content, { title: 'Test Document' });

    expect(document).toContain('\\documentclass{article}');
    expect(document).toContain('\\title{Test Document}');
    expect(document).toContain('\\begin{document}');
    expect(document).toContain('\\end{document}');
  });

  test('should include author when provided', () => {
    const content = exporter.exportVectors([{ id: 'v1', x: 1, y: 2 }]);
    const document = exporter.toDocument(content, {
      title: 'Test',
      author: 'Test Author',
    });

    expect(document).toContain('\\author{Test Author}');
  });

  test('should include packages', () => {
    const content = exporter.exportVectors([{ id: 'v1', x: 1, y: 2 }]);

    // Check packages array
    expect(content.packages).toContain('amsmath');
  });
});

describe('configuration', () => {
  let exporter: ExportLatex;

  beforeEach(() => {
    exporter = new ExportLatex();
  });

  test('should return default configuration', () => {
    const config = exporter.getConfig();

    expect(config.usePmatrix).toBe(true);
    expect(config.precision).toBe(4);
    expect(config.vectorFormat).toBe('column');
    expect(config.includeComments).toBe(true);
    expect(config.mathEnv).toBe('equation');
  });

  test('should update configuration', () => {
    exporter.setConfig({
      usePmatrix: false,
      precision: 6,
      vectorFormat: 'row',
      mathEnv: 'align',
    });

    const config = exporter.getConfig();
    expect(config.usePmatrix).toBe(false);
    expect(config.precision).toBe(6);
    expect(config.vectorFormat).toBe('row');
    expect(config.mathEnv).toBe('align');
  });

  test('should create copy with modified config', () => {
    const modified = exporter.withConfig({ precision: 6 });
    const originalConfig = exporter.getConfig();
    const modifiedConfig = modified.getConfig();

    expect(originalConfig.precision).toBe(4);
    expect(modifiedConfig.precision).toBe(6);
    expect(modified).toBeInstanceOf(ExportLatex);
  });
});

describe('special number formatting', () => {
  let exporter: ExportLatex;

  beforeEach(() => {
    exporter = new ExportLatex();
  });

  test('should format pi fractions', () => {
    const vectors: Vector2D[] = [{ id: 'v1', x: Math.PI / 2, y: Math.PI }];
    const result = exporter.exportVectors(vectors);

    expect(result.latex).toContain('\\frac{\\pi}{2}');
    expect(result.latex).toContain('\\pi');
  });

  test('should handle zero and one', () => {
    const vectors: Vector2D[] = [{ id: 'v1', x: 0, y: 1 }];
    const result = exporter.exportVectors(vectors);

    expect(result.latex).toContain('0');
    expect(result.latex).toContain('1');
  });
});

describe('edge cases', () => {
  let exporter: ExportLatex;

  beforeEach(() => {
    exporter = new ExportLatex();
  });

  test('should handle negative numbers', () => {
    const vectors: Vector2D[] = [{ id: 'v1', x: -5, y: -10 }];
    const result = exporter.exportVectors(vectors);

    expect(result.latex).toContain('-5');
    expect(result.latex).toContain('-10');
  });

  test('should handle very small numbers', () => {
    const vectors: Vector2D[] = [{ id: 'v1', x: 0.0001, y: 0.0002 }];
    const result = exporter.exportVectors(vectors);

    expect(result.latex).toBeTruthy();
  });

  test('should handle large numbers', () => {
    const vectors: Vector2D[] = [{ id: 'v1', x: 10000, y: 20000 }];
    const result = exporter.exportVectors(vectors);

    expect(result.latex).toContain('10000');
    expect(result.latex).toContain('20000');
  });

  test('should handle vectors with color property', () => {
    const vectors: Vector2D[] = [{ id: 'v1', x: 1, y: 2, color: '#ff0000' }];
    const result = exporter.exportVectors(vectors);

    // Color is metadata, should still export the vector
    expect(result.latex).toContain('\\vec{v1}');
  });

  test('should handle matrices with color property', () => {
    const matrices: Matrix3x3[] = [
      {
        id: 'M1',
        m00: 1,
        m01: 0,
        m02: 0,
        m10: 0,
        m11: 1,
        m12: 0,
        m20: 0,
        m21: 0,
        m22: 1,
        color: '#00ff00',
      },
    ];
    const result = exporter.exportMatrices(matrices);

    expect(result.latex).toContain('M1');
  });
});

describe('packages', () => {
  let exporter: ExportLatex;

  beforeEach(() => {
    exporter = new ExportLatex();
  });

  test('should include required packages for vectors', () => {
    const result = exporter.exportVectors([{ id: 'v1', x: 1, y: 2 }]);

    expect(result.packages).toContain('amsmath');
  });

  test('should include amssymb for transformations', () => {
    const transformations: Transformation[] = [
      { id: 't1', type: 'rotate', params: { angle: Math.PI / 2 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.packages).toContain('amssymb');
  });
});
