/**
 * Tests for ExportCode - Python/NumPy and GLSL Code Export
 * @jest-environment jsdom
 */
import {
  ExportCode,
  createExportCode,
  Vector2D,
  Matrix3x3,
  Transformation,
} from '../../../src/features/persistence/ExportCode';

describe('ExportCode', () => {
  let exporter: ExportCode;

  beforeEach(() => {
    exporter = new ExportCode();
  });

  test('should create instance', () => {
    expect(exporter).toBeInstanceOf(ExportCode);
  });

  test('should create via factory function', () => {
    const factoryExporter = createExportCode();
    expect(factoryExporter).toBeInstanceOf(ExportCode);
  });

  test('should handle custom configuration', () => {
    const customExporter = new ExportCode({
      language: 'glsl',
      pythonFormat: 'sympy',
      precision: 6,
      includeComments: false,
      includeVisualization: true,
      glslPrecision: 'mediump',
    });

    const config = customExporter.getConfig();
    expect(config.language).toBe('glsl');
    expect(config.pythonFormat).toBe('sympy');
    expect(config.precision).toBe(6);
    expect(config.includeComments).toBe(false);
    expect(config.includeVisualization).toBe(true);
    expect(config.glslPrecision).toBe('mediump');
  });

  test('should default to Python language', () => {
    const config = exporter.getConfig();
    expect(config.language).toBe('python');
  });

  test('should default to numpy format', () => {
    const config = exporter.getConfig();
    expect(config.pythonFormat).toBe('numpy');
  });
});

describe('Python - exportVectors', () => {
  test('should export vectors as numpy arrays', () => {
    const exporter = new ExportCode({ language: 'python', pythonFormat: 'numpy' });
    const vectors: Vector2D[] = [{ id: 'v1', x: 3, y: 4 }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toContain('import numpy as np');
    expect(result.code).toContain('v1 = np.array([3, 4])');
    expect(result.language).toBe('python');
    expect(result.dependencies).toContain('numpy');
  });

  test('should export vectors as sympy matrices', () => {
    const exporter = new ExportCode({ language: 'python', pythonFormat: 'sympy' });
    const vectors: Vector2D[] = [{ id: 'v1', x: 1, y: 2 }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toContain('from sympy import Matrix');
    expect(result.code).toContain('v1 = Matrix([1, 2])');
  });

  test('should export vectors as plain lists', () => {
    const exporter = new ExportCode({ language: 'python', pythonFormat: 'plain' });
    const vectors: Vector2D[] = [{ id: 'v1', x: 1, y: 2 }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toContain('v1 = [1, 2]');
    expect(result.code).not.toContain('numpy');
  });

  test('should include comments when enabled', () => {
    const exporter = new ExportCode({ language: 'python', includeComments: true });
    const vectors: Vector2D[] = [{ id: 'v1', x: 1, y: 2 }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toContain('#');
  });

  test('should not include comments when disabled', () => {
    const exporter = new ExportCode({ language: 'python', includeComments: false });
    const vectors: Vector2D[] = [{ id: 'v1', x: 1, y: 2 }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).not.toContain('# Vectors');
  });

  test('should handle empty array', () => {
    const exporter = new ExportCode({ language: 'python' });
    const result = exporter.exportVectors([]);

    expect(result.code).toBeTruthy();
    expect(result.language).toBe('python');
  });

  test('should handle decimal values with precision', () => {
    const exporter = new ExportCode({ language: 'python', precision: 2 });
    const vectors: Vector2D[] = [{ id: 'v1', x: 1.23456, y: 2.78901 }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toContain('1.23');
    expect(result.code).toContain('2.79');
  });
});

describe('Python - exportMatrices', () => {
  test('should export matrix as numpy array', () => {
    const exporter = new ExportCode({ language: 'python', pythonFormat: 'numpy' });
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

    expect(result.code).toContain('M1 = np.array');
    expect(result.code).toContain('[1, 0, 0]');
  });

  test('should export 3x3 matrix structure', () => {
    const exporter = new ExportCode({ language: 'python' });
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

    expect(result.code).toContain('1, 2, 3');
    expect(result.code).toContain('4, 5, 6');
    expect(result.code).toContain('7, 8, 9');
  });

  test('should handle empty matrices', () => {
    const exporter = new ExportCode({ language: 'python' });
    const result = exporter.exportMatrices([]);

    expect(result.language).toBe('python');
  });
});

describe('Python - exportTransformations', () => {
  test('should export rotation function', () => {
    const exporter = new ExportCode({ language: 'python' });
    const transformations: Transformation[] = [
      { id: 't1', type: 'rotate', params: { angle: Math.PI / 2 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.code).toContain('def rotate_t1');
    expect(result.code).toContain('np.cos');
    expect(result.code).toContain('np.sin');
  });

  test('should export scale function', () => {
    const exporter = new ExportCode({ language: 'python' });
    const transformations: Transformation[] = [
      { id: 't1', type: 'scale', params: { sx: 2, sy: 3 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.code).toContain('def scale_t1');
    expect(result.code).toContain('2');
    expect(result.code).toContain('3');
  });

  test('should export translation function', () => {
    const exporter = new ExportCode({ language: 'python' });
    const transformations: Transformation[] = [
      { id: 't1', type: 'translate', params: { tx: 5, ty: 10 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.code).toContain('def translate_t1');
    expect(result.code).toContain('5');
    expect(result.code).toContain('10');
  });

  test('should export shear function', () => {
    const exporter = new ExportCode({ language: 'python' });
    const transformations: Transformation[] = [
      { id: 't1', type: 'shear', params: { shx: 0.5, shy: 0.5 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.code).toContain('def shear_t1');
  });

  test('should export reflect function', () => {
    const exporter = new ExportCode({ language: 'python' });
    const transformations: Transformation[] = [{ id: 't1', type: 'reflect', params: {} }];
    const result = exporter.exportTransformations(transformations);

    expect(result.code).toContain('def reflect_t1');
  });
});

describe('Python - exportAll', () => {
  test('should export complete workspace', () => {
    const exporter = new ExportCode({ language: 'python' });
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

    expect(result.code).toContain('v1 =');
    expect(result.code).toContain('M1 =');
    expect(result.code).toContain('def rotate_t1');
  });

  test('should include header comment', () => {
    const exporter = new ExportCode({ language: 'python' });
    const result = exporter.exportAll({});

    expect(result.code).toContain('Linear Algebra Export');
  });

  test('should include visualization when enabled', () => {
    const exporter = new ExportCode({
      language: 'python',
      includeVisualization: true,
    });
    const vectors: Vector2D[] = [{ id: 'v1', x: 1, y: 2 }];
    const result = exporter.exportAll({ vectors });

    expect(result.code).toContain('matplotlib');
    expect(result.code).toContain('plot_vectors');
  });

  test('should not include visualization when disabled', () => {
    const exporter = new ExportCode({
      language: 'python',
      includeVisualization: false,
    });
    const result = exporter.exportAll({ vectors: [{ id: 'v1', x: 1, y: 2 }] });

    expect(result.code).not.toContain('matplotlib');
  });

  test('should list dependencies', () => {
    const exporter = new ExportCode({ language: 'python' });
    const result = exporter.exportAll({
      vectors: [{ id: 'v1', x: 1, y: 2 }],
      matrices: [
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
      ],
    });

    expect(result.dependencies).toContain('numpy');
  });
});

describe('GLSL - exportVectors', () => {
  test('should export vectors as GLSL vec2', () => {
    const exporter = new ExportCode({ language: 'glsl' });
    const vectors: Vector2D[] = [{ id: 'v1', x: 3, y: 4 }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toContain('highp vec2 v1 = vec2(3, 4)');
    expect(result.language).toBe('glsl');
  });

  test('should use configured precision', () => {
    const exporter = new ExportCode({ language: 'glsl', glslPrecision: 'mediump' });
    const vectors: Vector2D[] = [{ id: 'v1', x: 1, y: 2 }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toContain('mediump vec2');
  });

  test('should export multiple vectors', () => {
    const exporter = new ExportCode({ language: 'glsl' });
    const vectors: Vector2D[] = [
      { id: 'v1', x: 1, y: 2 },
      { id: 'v2', x: 3, y: 4 },
    ];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toContain('v1');
    expect(result.code).toContain('v2');
  });

  test('should handle decimal values', () => {
    const exporter = new ExportCode({ language: 'glsl', precision: 2 });
    const vectors: Vector2D[] = [{ id: 'v1', x: 1.234, y: 5.678 }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toContain('1.23');
    expect(result.code).toContain('5.68');
  });
});

describe('GLSL - exportMatrices', () => {
  test('should export matrix as GLSL mat3', () => {
    const exporter = new ExportCode({ language: 'glsl' });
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

    expect(result.code).toContain('highp mat3 M1');
    expect(result.code).toContain('vec3');
  });

  test('should export 3x3 matrix values', () => {
    const exporter = new ExportCode({ language: 'glsl' });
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

    expect(result.code).toContain('mat3');
  });
});

describe('GLSL - exportTransformations', () => {
  test('should export rotation function', () => {
    const exporter = new ExportCode({ language: 'glsl' });
    const transformations: Transformation[] = [
      { id: 't1', type: 'rotate', params: { angle: Math.PI / 2 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.code).toContain('rotate_t1');
    expect(result.code).toContain('mat2');
    expect(result.code).toContain('cos');
    expect(result.code).toContain('sin');
  });

  test('should export scale function', () => {
    const exporter = new ExportCode({ language: 'glsl' });
    const transformations: Transformation[] = [
      { id: 't1', type: 'scale', params: { sx: 2, sy: 3 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.code).toContain('scale_t1');
    expect(result.code).toContain('vec2(2, 3)');
  });

  test('should export translation function', () => {
    const exporter = new ExportCode({ language: 'glsl' });
    const transformations: Transformation[] = [
      { id: 't1', type: 'translate', params: { tx: 5, ty: 10 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.code).toContain('translate_t1');
    expect(result.code).toContain('vec2(5, 10)');
  });

  test('should export shear function', () => {
    const exporter = new ExportCode({ language: 'glsl' });
    const transformations: Transformation[] = [
      { id: 't1', type: 'shear', params: { shx: 0.5, shy: 0.5 } },
    ];
    const result = exporter.exportTransformations(transformations);

    expect(result.code).toContain('shear_t1');
  });

  test('should export reflect function', () => {
    const exporter = new ExportCode({ language: 'glsl' });
    const transformations: Transformation[] = [{ id: 't1', type: 'reflect', params: {} }];
    const result = exporter.exportTransformations(transformations);

    expect(result.code).toContain('reflect_t1');
    expect(result.code).toContain('-v');
  });
});

describe('GLSL - exportAll', () => {
  test('should export complete workspace', () => {
    const exporter = new ExportCode({ language: 'glsl' });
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

    expect(result.code).toContain('vec2 v1');
    expect(result.code).toContain('mat3 M1');
    expect(result.code).toContain('rotate_t1');
    expect(result.language).toBe('glsl');
  });

  test('should include header comment', () => {
    const exporter = new ExportCode({ language: 'glsl' });
    const result = exporter.exportAll({});

    expect(result.code).toContain('Linear Algebra Export');
  });
});

describe('configuration', () => {
  let exporter: ExportCode;

  beforeEach(() => {
    exporter = new ExportCode();
  });

  test('should return default configuration', () => {
    const config = exporter.getConfig();

    expect(config.language).toBe('python');
    expect(config.pythonFormat).toBe('numpy');
    expect(config.precision).toBe(4);
    expect(config.includeComments).toBe(true);
    expect(config.includeVisualization).toBe(false);
    expect(config.glslPrecision).toBe('highp');
  });

  test('should update configuration', () => {
    exporter.setConfig({
      language: 'glsl',
      precision: 6,
      includeComments: false,
    });

    const config = exporter.getConfig();
    expect(config.language).toBe('glsl');
    expect(config.precision).toBe(6);
    expect(config.includeComments).toBe(false);
  });

  test('should create copy with modified config', () => {
    const modified = exporter.withConfig({ precision: 6, language: 'glsl' });
    const originalConfig = exporter.getConfig();
    const modifiedConfig = modified.getConfig();

    expect(originalConfig.precision).toBe(4);
    expect(modifiedConfig.precision).toBe(6);
    expect(modifiedConfig.language).toBe('glsl');
  });
});

describe('edge cases', () => {
  test('should handle negative numbers', () => {
    const exporter = new ExportCode({ language: 'python' });
    const vectors: Vector2D[] = [{ id: 'v1', x: -5, y: -10 }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toContain('-5');
    expect(result.code).toContain('-10');
  });

  test('should handle zero values', () => {
    const exporter = new ExportCode({ language: 'python' });
    const vectors: Vector2D[] = [{ id: 'v1', x: 0, y: 0 }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toContain('0');
  });

  test('should handle large numbers', () => {
    const exporter = new ExportCode({ language: 'python' });
    const vectors: Vector2D[] = [{ id: 'v1', x: 10000, y: 20000 }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toContain('10000');
    expect(result.code).toContain('20000');
  });

  test('should handle very small numbers', () => {
    const exporter = new ExportCode({ language: 'python', precision: 6 });
    const vectors: Vector2D[] = [{ id: 'v1', x: 0.0001, y: 0.0002 }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toBeTruthy();
  });

  test('should handle vectors with color property', () => {
    const exporter = new ExportCode({ language: 'python' });
    const vectors: Vector2D[] = [{ id: 'v1', x: 1, y: 2, color: '#ff0000' }];
    const result = exporter.exportVectors(vectors);

    expect(result.code).toContain('v1');
  });

  test('should handle matrices with color property', () => {
    const exporter = new ExportCode({ language: 'python' });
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

    expect(result.code).toContain('M1');
  });
});

describe('language switching', () => {
  test('should switch between Python and GLSL', () => {
    const exporter = new ExportCode({ language: 'python' });
    const vectors: Vector2D[] = [{ id: 'v1', x: 1, y: 2 }];

    let result = exporter.exportVectors(vectors);
    expect(result.language).toBe('python');

    exporter.setConfig({ language: 'glsl' });
    result = exporter.exportVectors(vectors);
    expect(result.language).toBe('glsl');
  });
});
