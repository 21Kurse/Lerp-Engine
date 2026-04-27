/**
 * Tests for TransformationPresets - Standard Transformation Library
 */
import {
  TransformationPresets,
  createTransformationPresets,
  TransformationPreset,
  TransformationParams,
} from '../../../src/features/interactions/TransformationPresets';

describe('TransformationPresets', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should create instance', () => {
    expect(presets).toBeInstanceOf(TransformationPresets);
  });

  test('should create via factory function', () => {
    const factoryPresets = createTransformationPresets();
    expect(factoryPresets).toBeInstanceOf(TransformationPresets);
  });
});

describe('getPreset', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should return identity2x2 preset', () => {
    const preset = presets.getPreset('identity2x2');
    expect(preset).toBeDefined();
    expect(preset?.name).toBe('Identity (2x2)');
  });

  test('should return identity3x3 preset', () => {
    const preset = presets.getPreset('identity3x3');
    expect(preset).toBeDefined();
    expect(preset?.name).toBe('Identity (3x3)');
  });

  test('should return undefined for non-existent preset', () => {
    const preset = presets.getPreset('non-existent');
    expect(preset).toBeUndefined();
  });
});

describe('getAllPresets', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should return all presets', () => {
    const all = presets.getAllPresets();
    expect(all.length).toBeGreaterThan(10);
  });

  test('should include identity matrices', () => {
    const all = presets.getAllPresets();
    const identities = all.filter(p => p.type.includes('identity'));
    expect(identities.length).toBeGreaterThanOrEqual(2);
  });
});

describe('getByCategory', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should return rotation presets', () => {
    const rotations = presets.getByCategory('rotation');
    expect(rotations.length).toBeGreaterThan(0);
    rotations.forEach(r => expect(r.category).toBe('rotation'));
  });

  test('should return reflection presets', () => {
    const reflections = presets.getByCategory('reflection');
    expect(reflections.length).toBeGreaterThan(0);
  });

  test('should return scaling presets', () => {
    const scaling = presets.getByCategory('scaling');
    expect(scaling.length).toBeGreaterThan(0);
  });

  test('should return shear presets', () => {
    const shears = presets.getByCategory('shear');
    expect(shears.length).toBeGreaterThan(0);
  });

  test('should return projection presets', () => {
    const projections = presets.getByCategory('projection');
    expect(projections.length).toBeGreaterThan(0);
  });
});

describe('search', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should search by name', () => {
    const results = presets.search('identity');
    expect(results.length).toBeGreaterThan(0);
    results.forEach(r => {
      expect(r.name.toLowerCase()).toContain('identity');
    });
  });

  test('should search by description', () => {
    const results = presets.search('rotation');
    expect(results.length).toBeGreaterThan(0);
  });

  test('should search by tag', () => {
    const results = presets.search('3d');
    expect(results.length).toBeGreaterThan(0);
  });

  test('should return empty array for no matches', () => {
    const results = presets.search('xyz-nonexistent');
    expect(results.length).toBe(0);
  });
});

describe('createRotation2D', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should create rotation matrix for 0 radians', () => {
    const matrix = presets.createRotation2D(0);
    expect(matrix.a).toBeCloseTo(1);
    expect(matrix.b).toBeCloseTo(0);
    expect(matrix.c).toBeCloseTo(0);
    expect(matrix.d).toBeCloseTo(1);
  });

  test('should create rotation matrix for 90 degrees', () => {
    const matrix = presets.createRotation2D(Math.PI / 2);
    expect(matrix.a).toBeCloseTo(0);
    expect(matrix.b).toBeCloseTo(-1);
    expect(matrix.c).toBeCloseTo(1);
    expect(matrix.d).toBeCloseTo(0);
  });

  test('should create rotation matrix for 180 degrees', () => {
    const matrix = presets.createRotation2D(Math.PI);
    expect(matrix.a).toBeCloseTo(-1);
    expect(matrix.b).toBeCloseTo(0);
    expect(matrix.c).toBeCloseTo(0);
    expect(matrix.d).toBeCloseTo(-1);
  });
});

describe('createRotationX', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should create X-axis rotation matrix', () => {
    const matrix = presets.createRotationX(0);
    expect(matrix.m00).toBe(1);
    expect(matrix.m11).toBeCloseTo(1);
    expect(matrix.m22).toBeCloseTo(1);
  });
});

describe('createRotationY', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should create Y-axis rotation matrix', () => {
    const matrix = presets.createRotationY(0);
    expect(matrix.m00).toBeCloseTo(1);
    expect(matrix.m11).toBe(1);
    expect(matrix.m22).toBeCloseTo(1);
  });
});

describe('createRotationZ', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should create Z-axis rotation matrix', () => {
    const matrix = presets.createRotationZ(0);
    expect(matrix.m00).toBeCloseTo(1);
    expect(matrix.m11).toBeCloseTo(1);
    expect(matrix.m22).toBe(1);
  });
});

describe('createScale2D', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should create uniform scale matrix', () => {
    const matrix = presets.createScale2D(2, 2);
    expect(matrix.a).toBe(2);
    expect(matrix.d).toBe(2);
    expect(matrix.b).toBe(0);
    expect(matrix.c).toBe(0);
  });

  test('should create non-uniform scale matrix', () => {
    const matrix = presets.createScale2D(3, 0.5);
    expect(matrix.a).toBe(3);
    expect(matrix.d).toBe(0.5);
  });
});

describe('createScale3D', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should create 3D scale matrix', () => {
    const matrix = presets.createScale3D(2, 3, 4);
    expect(matrix.m00).toBe(2);
    expect(matrix.m11).toBe(3);
    expect(matrix.m22).toBe(4);
  });
});

describe('createShearX', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should create horizontal shear matrix', () => {
    const matrix = presets.createShearX(0.5);
    expect(matrix.a).toBe(1);
    expect(matrix.b).toBe(0.5);
    expect(matrix.c).toBe(0);
    expect(matrix.d).toBe(1);
  });
});

describe('createShearY', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should create vertical shear matrix', () => {
    const matrix = presets.createShearY(0.5);
    expect(matrix.a).toBe(1);
    expect(matrix.b).toBe(0);
    expect(matrix.c).toBe(0.5);
    expect(matrix.d).toBe(1);
  });
});

describe('custom presets', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should add custom preset', () => {
    const matrix = presets.createScale2D(2, 2);
    const id = presets.addCustomPreset(
      'Double Scale',
      'Scales by factor of 2',
      matrix,
      'scaling',
      ['double', 'scale']
    );

    expect(id).toBeDefined();
    const preset = presets.getPreset(id);
    expect(preset).toBeDefined();
    expect(preset?.name).toBe('Double Scale');
  });

  test('should remove custom preset', () => {
    const matrix = presets.createScale2D(2, 2);
    const id = presets.addCustomPreset('Test', 'Test preset', matrix);

    const removed = presets.removeCustomPreset(id);
    expect(removed).toBe(true);
    expect(presets.getPreset(id)).toBeUndefined();
  });

  test('should get custom presets', () => {
    const matrix = presets.createScale2D(2, 2);
    presets.addCustomPreset('Test1', 'Test', matrix);
    presets.addCustomPreset('Test2', 'Test', matrix);

    const customs = presets.getCustomPresets();
    expect(customs.length).toBe(2);
  });

  test('should clear custom presets', () => {
    const matrix = presets.createScale2D(2, 2);
    presets.addCustomPreset('Test1', 'Test', matrix);
    presets.addCustomPreset('Test2', 'Test', matrix);

    presets.clearCustomPresets();
    expect(presets.getCustomPresets().length).toBe(0);
  });
});

describe('applyParams', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should apply angle to rotate2d', () => {
    const matrix = presets.applyParams('rotate2d', { angle: Math.PI / 2 });
    expect(matrix).toBeDefined();
    if (matrix && 'a' in matrix) {
      expect(matrix.a).toBeCloseTo(0);
    }
  });

  test('should apply scale factors to scale2x2', () => {
    const matrix = presets.applyParams('scale2x2', { scaleX: 3, scaleY: 4 });
    expect(matrix).toBeDefined();
    if (matrix && 'a' in matrix) {
      expect(matrix.a).toBe(3);
      expect(matrix.d).toBe(4);
    }
  });

  test('should apply scale factors to scale3x3', () => {
    const matrix = presets.applyParams('scale3x3', { scaleX: 2, scaleY: 3, scaleZ: 4 });
    expect(matrix).toBeDefined();
    if (matrix && 'm00' in matrix) {
      expect(matrix.m00).toBe(2);
      expect(matrix.m11).toBe(3);
      expect(matrix.m22).toBe(4);
    }
  });

  test('should apply shear factor to shearX', () => {
    const matrix = presets.applyParams('shearX', { shearFactor: 0.5 });
    expect(matrix).toBeDefined();
    if (matrix && 'b' in matrix) {
      expect(matrix.b).toBe(0.5);
    }
  });

  test('should apply shear factor to shearY', () => {
    const matrix = presets.applyParams('shearY', { shearFactor: 0.5 });
    expect(matrix).toBeDefined();
    if (matrix && 'c' in matrix) {
      expect(matrix.c).toBe(0.5);
    }
  });

  test('should return null for identity types', () => {
    const matrix = presets.applyParams('identity2x2', {});
    expect(matrix).toBeNull();
  });
});

describe('preset structure', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should have correct preset structure', () => {
    const preset = presets.getPreset('identity2x2');
    expect(preset).toBeDefined();
    if (preset) {
      expect(preset).toHaveProperty('id');
      expect(preset).toHaveProperty('name');
      expect(preset).toHaveProperty('description');
      expect(preset).toHaveProperty('type');
      expect(preset).toHaveProperty('category');
      expect(preset).toHaveProperty('tags');
    }
  });

  test('should have matrix data for 2x2 preset', () => {
    const preset = presets.getPreset('identity2x2');
    expect(preset?.matrix2x2).toBeDefined();
    if (preset?.matrix2x2) {
      expect(preset.matrix2x2.a).toBe(1);
      expect(preset.matrix2x2.d).toBe(1);
    }
  });

  test('should have matrix data for 3x3 preset', () => {
    const preset = presets.getPreset('identity3x3');
    expect(preset?.matrix3x3).toBeDefined();
    if (preset?.matrix3x3) {
      expect(preset.matrix3x3.m00).toBe(1);
      expect(preset.matrix3x3.m22).toBe(1);
    }
  });
});

describe('specific presets', () => {
  let presets: TransformationPresets;

  beforeEach(() => {
    presets = new TransformationPresets();
  });

  test('should have reflectX preset', () => {
    const preset = presets.getPreset('reflectX');
    expect(preset).toBeDefined();
    expect(preset?.matrix2x2?.a).toBe(-1);
  });

  test('should have reflectY preset', () => {
    const preset = presets.getPreset('reflectY');
    expect(preset).toBeDefined();
    expect(preset?.matrix2x2?.d).toBe(-1);
  });

  test('should have reflectOrigin preset', () => {
    const preset = presets.getPreset('reflectOrigin');
    expect(preset).toBeDefined();
    expect(preset?.matrix2x2?.a).toBe(-1);
    expect(preset?.matrix2x2?.d).toBe(-1);
  });

  test('should have projectX preset', () => {
    const preset = presets.getPreset('projectX');
    expect(preset).toBeDefined();
    expect(preset?.matrix2x2?.a).toBe(1);
    expect(preset?.matrix2x2?.d).toBe(0);
  });

  test('should have projectY preset', () => {
    const preset = presets.getPreset('projectY');
    expect(preset).toBeDefined();
    expect(preset?.matrix2x2?.a).toBe(0);
    expect(preset?.matrix2x2?.d).toBe(1);
  });
});
