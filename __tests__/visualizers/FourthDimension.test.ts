/**
 * Tests for FourthDimension - 4D Vector Projection
 * @jest-environment jsdom
 */
import {
  FourthDimension,
  createFourthDimension,
  Vector4D,
  Rotation4D,
  TesseractVertex,
} from '../../src/visualizers/FourthDimension';

describe('FourthDimension', () => {
  let projector: FourthDimension;
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    projector = new FourthDimension(container);
  });

  afterEach(() => {
    projector.destroy();
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  });

  test('should create instance', () => {
    expect(projector).toBeInstanceOf(FourthDimension);
  });

  test('should create via factory function', () => {
    const factoryProjector = createFourthDimension(container);
    expect(factoryProjector).toBeInstanceOf(FourthDimension);
  });

  test('should handle null container', () => {
    expect(() => new FourthDimension(null)).not.toThrow();
  });

  test('should handle undefined container', () => {
    expect(() => new FourthDimension(undefined)).not.toThrow();
  });
});

describe('project4Dto3D', () => {
  let projector: FourthDimension;

  beforeEach(() => {
    projector = new FourthDimension();
  });

  test('should project 4D point to 3D', () => {
    const point4D: Vector4D = { id: 'v1', x: 1, y: 2, z: 3, w: 1 };
    const point3D = projector.project4Dto3D(point4D);

    expect(point3D).toHaveProperty('x');
    expect(point3D).toHaveProperty('y');
    expect(point3D).toHaveProperty('z');
  });

  test('should scale by w coordinate in perspective mode', () => {
    const projectorPerspective = new FourthDimension(null, { perspective: true, distance4D: 2 });
    const point1: Vector4D = { id: 'v1', x: 2, y: 2, z: 2, w: 0 };
    const point2: Vector4D = { id: 'v2', x: 2, y: 2, z: 2, w: 1 };

    const proj1 = projectorPerspective.project4Dto3D(point1);
    const proj2 = projectorPerspective.project4Dto3D(point2);

    // Point with higher w should be scaled differently
    expect(proj1.x).not.toBe(proj2.x);
  });

  test('should preserve coordinates in orthographic mode', () => {
    const projectorOrtho = new FourthDimension(null, { perspective: false });
    const point: Vector4D = { id: 'v1', x: 1, y: 2, z: 3, w: 5 };
    const projected = projectorOrtho.project4Dto3D(point);

    expect(projected.x).toBe(1);
    expect(projected.y).toBe(2);
    expect(projected.z).toBe(3);
  });

  test('should handle negative w values', () => {
    const point: Vector4D = { id: 'v1', x: 1, y: 2, z: 3, w: -1 };
    const projected = projector.project4Dto3D(point);

    expect(projected).toBeTruthy();
  });

  test('should handle w = 0', () => {
    const point: Vector4D = { id: 'v1', x: 1, y: 2, z: 3, w: 0 };
    const projected = projector.project4Dto3D(point);

    expect(projected).toBeTruthy();
  });
});

describe('project3Dto2D', () => {
  let projector: FourthDimension;

  beforeEach(() => {
    projector = new FourthDimension();
  });

  test('should project 3D point to 2D', () => {
    const point3D = { x: 1, y: 2, z: 3 };
    const point2D = projector.project3Dto2D(point3D);

    expect(point2D).toHaveProperty('x');
    expect(point2D).toHaveProperty('y');
    expect(point2D).toHaveProperty('z');
    expect(point2D).toHaveProperty('scale');
  });

  test('should include scale factor', () => {
    const point3D = { x: 1, y: 2, z: 3 };
    const point2D = projector.project3Dto2D(point3D);

    expect(point2D.scale).toBeGreaterThan(0);
  });

  test('should apply center offset', () => {
    const projectorCentered = new FourthDimension(null, {
      centerX: 100,
      centerY: 100,
      scale2D: 50,
    });

    const point3D = { x: 0, y: 0, z: 0 };
    const point2D = projectorCentered.project3Dto2D(point3D);

    expect(point2D.x).toBe(100);
    expect(point2D.y).toBe(100);
  });

  test('should scale output', () => {
    const projectorScaled = new FourthDimension(null, { scale2D: 2 });
    const point3D = { x: 1, y: 1, z: 0 };
    const point2D = projectorScaled.project3Dto2D(point3D);

    expect(point2D.x).toBeGreaterThan(1);
    expect(point2D.y).toBeGreaterThan(1);
  });
});

describe('project4Dto2D', () => {
  let projector: FourthDimension;

  beforeEach(() => {
    projector = new FourthDimension();
  });

  test('should project 4D point to 2D', () => {
    const point4D: Vector4D = { id: 'v1', x: 1, y: 2, z: 3, w: 4 };
    const point2D = projector.project4Dto2D(point4D);

    expect(point2D).toHaveProperty('x');
    expect(point2D).toHaveProperty('y');
    expect(point2D).toHaveProperty('original');
    expect(point2D.original).toBe(point4D);
  });

  test('should preserve original 4D point', () => {
    const point4D: Vector4D = { id: 'v1', x: 1, y: 2, z: 3, w: 4 };
    const point2D = projector.project4Dto2D(point4D);

    expect(point2D.original.x).toBe(1);
    expect(point2D.original.y).toBe(2);
    expect(point2D.original.z).toBe(3);
    expect(point2D.original.w).toBe(4);
  });
});

describe('rotate4D', () => {
  let projector: FourthDimension;

  beforeEach(() => {
    projector = new FourthDimension();
  });

  test('should rotate in XY plane', () => {
    const point: Vector4D = { id: 'v1', x: 1, y: 0, z: 0, w: 0 };
    const rotation: Rotation4D = { plane: 'xy', angle: Math.PI / 2 };

    const rotated = projector.rotate4D(point, [rotation]);

    expect(rotated.x).toBeCloseTo(0, 5);
    expect(rotated.y).toBeCloseTo(1, 5);
  });

  test('should rotate in XZ plane', () => {
    const point: Vector4D = { id: 'v1', x: 1, y: 0, z: 0, w: 0 };
    const rotation: Rotation4D = { plane: 'xz', angle: Math.PI / 2 };

    const rotated = projector.rotate4D(point, [rotation]);

    expect(rotated.x).toBeCloseTo(0, 5);
    expect(rotated.z).toBeCloseTo(1, 5);
  });

  test('should rotate in XW plane', () => {
    const point: Vector4D = { id: 'v1', x: 1, y: 0, z: 0, w: 0 };
    const rotation: Rotation4D = { plane: 'xw', angle: Math.PI / 2 };

    const rotated = projector.rotate4D(point, [rotation]);

    expect(rotated.x).toBeCloseTo(0, 5);
    expect(rotated.w).toBeCloseTo(1, 5);
  });

  test('should rotate in YZ plane', () => {
    const point: Vector4D = { id: 'v1', x: 0, y: 1, z: 0, w: 0 };
    const rotation: Rotation4D = { plane: 'yz', angle: Math.PI / 2 };

    const rotated = projector.rotate4D(point, [rotation]);

    expect(rotated.y).toBeCloseTo(0, 5);
    expect(rotated.z).toBeCloseTo(1, 5);
  });

  test('should rotate in YW plane', () => {
    const point: Vector4D = { id: 'v1', x: 0, y: 1, z: 0, w: 0 };
    const rotation: Rotation4D = { plane: 'yw', angle: Math.PI / 2 };

    const rotated = projector.rotate4D(point, [rotation]);

    expect(rotated.y).toBeCloseTo(0, 5);
    expect(rotated.w).toBeCloseTo(1, 5);
  });

  test('should rotate in ZW plane', () => {
    const point: Vector4D = { id: 'v1', x: 0, y: 0, z: 1, w: 0 };
    const rotation: Rotation4D = { plane: 'zw', angle: Math.PI / 2 };

    const rotated = projector.rotate4D(point, [rotation]);

    expect(rotated.z).toBeCloseTo(0, 5);
    expect(rotated.w).toBeCloseTo(1, 5);
  });

  test('should apply multiple rotations', () => {
    const point: Vector4D = { id: 'v1', x: 1, y: 0, z: 0, w: 0 };
    const rotations: Rotation4D[] = [
      { plane: 'xy', angle: Math.PI / 2 },
      { plane: 'zw', angle: Math.PI / 4 },
    ];

    const rotated = projector.rotate4D(point, rotations);

    expect(rotated).toBeTruthy();
    expect(rotated.x).toBeCloseTo(0, 5);
    expect(rotated.y).toBeCloseTo(1, 5);
  });

  test('should return original point with no rotations', () => {
    const point: Vector4D = { id: 'v1', x: 1, y: 2, z: 3, w: 4 };
    const rotated = projector.rotate4D(point, []);

    expect(rotated).toEqual(point);
  });

  test('should use instance rotations if no rotations provided', () => {
    const point: Vector4D = { id: 'v1', x: 1, y: 0, z: 0, w: 0 };
    const rotation: Rotation4D = { plane: 'xy', angle: Math.PI / 2 };
    projector.addRotation(rotation);

    const rotated = projector.rotate4D(point);

    expect(rotated.x).toBeCloseTo(0, 5);
    expect(rotated.y).toBeCloseTo(1, 5);
  });
});

describe('wSlice', () => {
  let projector: FourthDimension;

  beforeEach(() => {
    projector = new FourthDimension();
  });

  test('should set w-slice position', () => {
    projector.setWSlice(0.5);
    expect(projector.getWSlice()).toBe(0.5);
  });

  test('should filter points by w-slice', () => {
    const points: Vector4D[] = [
      { id: 'v1', x: 1, y: 1, z: 1, w: 0 },
      { id: 'v2', x: 2, y: 2, z: 2, w: 0.05 },
      { id: 'v3', x: 3, y: 3, z: 3, w: 0.5 },
      { id: 'v4', x: 4, y: 4, z: 4, w: 1 },
    ];

    projector.setWSlice(0);
    const filtered = projector.filterByWSlice(points, 0.1);

    expect(filtered).toHaveLength(2);
    expect(filtered.map((p) => p.id)).toEqual(expect.arrayContaining(['v1', 'v2']));
  });

  test('should handle negative w-slice', () => {
    projector.setWSlice(-0.5);
    expect(projector.getWSlice()).toBe(-0.5);
  });
});

describe('tesseract', () => {
  let projector: FourthDimension;

  beforeEach(() => {
    projector = new FourthDimension();
  });

  test('should create tesseract vertices', () => {
    const vertices = projector.createTesseract(1);

    expect(vertices).toHaveLength(16);
  });

  test('should create vertices with correct coordinates', () => {
    const vertices = projector.createTesseract(1);

    // Check that all vertices have valid coordinates
    vertices.forEach((v: TesseractVertex) => {
      expect(Math.abs(v.x)).toBe(1);
      expect(Math.abs(v.y)).toBe(1);
      expect(Math.abs(v.z)).toBe(1);
      expect(Math.abs(v.w)).toBe(1);
    });
  });

  test('should create tesseract edges', () => {
    const edges = projector.createTesseractEdges();

    // A tesseract has 32 edges
    expect(edges).toHaveLength(32);
  });

  test('should get wireframe data', () => {
    const wireframe = projector.getTesseractWireframe(1);

    expect(wireframe.vertices).toHaveLength(16);
    expect(wireframe.edges).toHaveLength(32);
  });

  test('should project tesseract to 2D', () => {
    const { projectedVertices, edges } = projector.projectTesseract(1);

    expect(projectedVertices).toHaveLength(16);
    expect(edges).toHaveLength(32);

    projectedVertices.forEach((p) => {
      expect(p).toHaveProperty('x');
      expect(p).toHaveProperty('y');
      expect(p).toHaveProperty('original');
    });
  });

  test('should handle size parameter', () => {
    const vertices = projector.createTesseract(2);

    vertices.forEach((v: TesseractVertex) => {
      expect(Math.abs(v.x)).toBe(2);
      expect(Math.abs(v.y)).toBe(2);
      expect(Math.abs(v.z)).toBe(2);
      expect(Math.abs(v.w)).toBe(2);
    });
  });
});

describe('rotation management', () => {
  let projector: FourthDimension;

  beforeEach(() => {
    projector = new FourthDimension();
  });

  test('should add rotation', () => {
    projector.addRotation({ plane: 'xy', angle: Math.PI / 4 });

    const rotations = projector.getRotations();
    expect(rotations).toHaveLength(1);
    expect(rotations[0].plane).toBe('xy');
  });

  test('should remove rotation by plane', () => {
    projector.addRotation({ plane: 'xy', angle: Math.PI / 4 });
    projector.addRotation({ plane: 'zw', angle: Math.PI / 4 });

    projector.removeRotation('xy');

    const rotations = projector.getRotations();
    expect(rotations).toHaveLength(1);
    expect(rotations[0].plane).toBe('zw');
  });

  test('should clear all rotations', () => {
    projector.addRotation({ plane: 'xy', angle: Math.PI / 4 });
    projector.addRotation({ plane: 'zw', angle: Math.PI / 4 });

    projector.clearRotations();

    const rotations = projector.getRotations();
    expect(rotations).toHaveLength(0);
  });

  test('should replace existing rotation for same plane', () => {
    projector.addRotation({ plane: 'xy', angle: Math.PI / 4 });
    projector.addRotation({ plane: 'xy', angle: Math.PI / 2 });

    const rotations = projector.getRotations();
    expect(rotations).toHaveLength(1);
    expect(rotations[0].angle).toBe(Math.PI / 2);
  });
});

describe('createWSlider', () => {
  let projector: FourthDimension;
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    projector = new FourthDimension(container);
  });

  afterEach(() => {
    projector.destroy();
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  });

  test('should create slider element', () => {
    const slider = projector.createWSlider({ container });

    expect(slider).toBeTruthy();
    expect(slider.tagName).toBe('INPUT');
  });

  test('should set min/max values', () => {
    const slider = projector.createWSlider({ min: -5, max: 5, container });

    expect(slider.min).toBe('-5');
    expect(slider.max).toBe('5');
  });

  test('should set step value', () => {
    const slider = projector.createWSlider({ step: 0.01, container });

    expect(slider.step).toBe('0.01');
  });

  test('should call onChange callback', () => {
    const onChange = jest.fn();
    projector.createWSlider({ onChange, container });

    const inputEvent = new Event('input', { bubbles: true });
    const slider = container.querySelector('input') as HTMLInputElement;
    slider.value = '0.5';
    slider.dispatchEvent(inputEvent);

    expect(onChange).toHaveBeenCalledWith(0.5);
  });

  test('should update w-slice on input', () => {
    projector.createWSlider({ container });

    const inputEvent = new Event('input', { bubbles: true });
    const slider = container.querySelector('input') as HTMLInputElement;
    slider.value = '0.75';
    slider.dispatchEvent(inputEvent);

    expect(projector.getWSlice()).toBe(0.75);
  });
});

describe('configuration', () => {
  let projector: FourthDimension;

  beforeEach(() => {
    projector = new FourthDimension();
  });

  test('should return default configuration', () => {
    const config = projector.getConfig();

    expect(config.distance4D).toBe(2);
    expect(config.distance3D).toBe(3);
    expect(config.wSlice).toBe(0);
    expect(config.perspective).toBe(true);
    expect(config.scale2D).toBe(100);
    expect(config.centerX).toBe(0);
    expect(config.centerY).toBe(0);
  });

  test('should update configuration', () => {
    projector.setConfig({
      distance4D: 5,
      distance3D: 4,
      wSlice: 0.5,
      perspective: false,
      scale2D: 200,
    });

    const config = projector.getConfig();
    expect(config.distance4D).toBe(5);
    expect(config.distance3D).toBe(4);
    expect(config.wSlice).toBe(0.5);
    expect(config.perspective).toBe(false);
    expect(config.scale2D).toBe(200);
  });

  test('should create copy with modified config', () => {
    const modified = projector.withConfig({ distance4D: 10, perspective: false });
    const originalConfig = projector.getConfig();
    const modifiedConfig = modified.getConfig();

    expect(originalConfig.distance4D).toBe(2);
    expect(modifiedConfig.distance4D).toBe(10);
    expect(modifiedConfig.perspective).toBe(false);
  });
});

describe('edge cases', () => {
  let projector: FourthDimension;

  beforeEach(() => {
    projector = new FourthDimension();
  });

  test('should handle very large coordinates', () => {
    const point: Vector4D = { id: 'v1', x: 1000, y: 1000, z: 1000, w: 1000 };
    const projected = projector.project4Dto2D(point);

    expect(projected).toBeTruthy();
  });

  test('should handle very small coordinates', () => {
    const point: Vector4D = { id: 'v1', x: 0.001, y: 0.001, z: 0.001, w: 0.001 };
    const projected = projector.project4Dto2D(point);

    expect(projected).toBeTruthy();
  });

  test('should handle negative coordinates', () => {
    const point: Vector4D = { id: 'v1', x: -1, y: -2, z: -3, w: -4 };
    const projected = projector.project4Dto2D(point);

    expect(projected).toBeTruthy();
  });

  test('should handle origin point', () => {
    const point: Vector4D = { id: 'v1', x: 0, y: 0, z: 0, w: 0 };
    const projected = projector.project4Dto2D(point);

    expect(projected).toBeTruthy();
  });
});

describe('destroy', () => {
  let projector: FourthDimension;
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    projector = new FourthDimension(container);
  });

  test('should cleanup on destroy', () => {
    expect(() => projector.destroy()).not.toThrow();
  });

  test('should clear rotations on destroy', () => {
    projector.addRotation({ plane: 'xy', angle: Math.PI / 4 });
    projector.destroy();

    expect(projector.getRotations()).toHaveLength(0);
  });
});
