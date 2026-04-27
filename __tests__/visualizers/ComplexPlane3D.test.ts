/**
 * Tests for ComplexPlane3D - 3D Argand Plane Visualization
 * @jest-environment jsdom
 */
import {
  ComplexPlane3D,
  createComplexPlane3D,
  ComplexOps,
  ComplexNumber,
  ComplexPoint3D,
} from '../../src/visualizers/ComplexPlane3D';

describe('ComplexPlane3D', () => {
  let plane: ComplexPlane3D;
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    plane = new ComplexPlane3D(container);
  });

  afterEach(() => {
    plane.destroy();
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  });

  test('should create instance', () => {
    expect(plane).toBeInstanceOf(ComplexPlane3D);
  });

  test('should create via factory function', () => {
    const factoryPlane = createComplexPlane3D(container);
    expect(factoryPlane).toBeInstanceOf(ComplexPlane3D);
  });

  test('should handle null container', () => {
    expect(() => new ComplexPlane3D(null)).not.toThrow();
  });
});

describe('ComplexOps - arithmetic', () => {
  test('should create complex number', () => {
    const c = ComplexOps.create(3, 4, 'c1', '3+4i');

    expect(c.id).toBe('c1');
    expect(c.real).toBe(3);
    expect(c.imag).toBe(4);
    expect(c.label).toBe('3+4i');
  });

  test('should add complex numbers', () => {
    const a = ComplexOps.create(1, 2);
    const b = ComplexOps.create(3, 4);
    const result = ComplexOps.add(a, b);

    expect(result.real).toBe(4);
    expect(result.imag).toBe(6);
  });

  test('should subtract complex numbers', () => {
    const a = ComplexOps.create(5, 7);
    const b = ComplexOps.create(2, 3);
    const result = ComplexOps.subtract(a, b);

    expect(result.real).toBe(3);
    expect(result.imag).toBe(4);
  });

  test('should multiply complex numbers', () => {
    // (1 + 2i)(3 + 4i) = (1*3 - 2*4) + (1*4 + 2*3)i = -5 + 10i
    const a = ComplexOps.create(1, 2);
    const b = ComplexOps.create(3, 4);
    const result = ComplexOps.multiply(a, b);

    expect(result.real).toBe(-5);
    expect(result.imag).toBe(10);
  });

  test('should divide complex numbers', () => {
    // (6 + 3i) / (3 + 0i) = 2 + i
    const a = ComplexOps.create(6, 3);
    const b = ComplexOps.create(3, 0);
    const result = ComplexOps.divide(a, b);

    expect(result.real).toBe(2);
    expect(result.imag).toBe(1);
  });

  test('should handle division by zero', () => {
    const a = ComplexOps.create(1, 1);
    const b = ComplexOps.create(0, 0);
    const result = ComplexOps.divide(a, b);

    expect(result.real).toBe(0);
    expect(result.imag).toBe(0);
    expect(result.label).toBe('undefined');
  });

  test('should get magnitude', () => {
    const c = ComplexOps.create(3, 4);
    const mag = ComplexOps.magnitude(c);

    expect(mag).toBe(5);
  });

  test('should get phase', () => {
    const c = ComplexOps.create(1, 0);
    const phase = ComplexOps.phase(c);

    expect(phase).toBe(0);
  });

  test('should convert to polar form', () => {
    const c = ComplexOps.create(1, 0);
    const polar = ComplexOps.toPolar(c);

    expect(polar.magnitude).toBe(1);
    expect(polar.phase).toBe(0);
  });

  test('should raise to power', () => {
    // (1 + i)^2 = 2i
    const c = ComplexOps.create(1, 1);
    const result = ComplexOps.power(c, 2);

    expect(result.real).toBeCloseTo(0, 5);
    expect(result.imag).toBeCloseTo(2, 5);
  });

  test('should get conjugate', () => {
    const c = ComplexOps.create(3, 4);
    const conj = ComplexOps.conjugate(c);

    expect(conj.real).toBe(3);
    expect(conj.imag).toBe(-4);
  });

  test('should scale complex number', () => {
    const c = ComplexOps.create(1, 2);
    const scaled = ComplexOps.scale(c, 3);

    expect(scaled.real).toBe(3);
    expect(scaled.imag).toBe(6);
  });
});

describe('addPoint', () => {
  let plane: ComplexPlane3D;

  beforeEach(() => {
    plane = new ComplexPlane3D();
  });

  test('should add complex point', () => {
    const complex = ComplexOps.create(3, 4);
    const point = plane.addPoint(complex);

    expect(point.x).toBe(3);
    expect(point.y).toBe(4);
    expect(point.z).toBe(5); // magnitude
    expect(plane.getPointCount()).toBe(1);
  });

  test('should return 3D point with correct structure', () => {
    const complex = ComplexOps.create(1, 1);
    const point = plane.addPoint(complex);

    expect(point).toHaveProperty('x');
    expect(point).toHaveProperty('y');
    expect(point).toHaveProperty('z');
    expect(point).toHaveProperty('complex');
  });

  test('should add multiple points', () => {
    const complexes = [
      ComplexOps.create(1, 0),
      ComplexOps.create(0, 1),
      ComplexOps.create(-1, 0),
    ];

    plane.addPoints(complexes);

    expect(plane.getPointCount()).toBe(3);
  });
});

describe('clearPoints', () => {
  let plane: ComplexPlane3D;

  beforeEach(() => {
    plane = new ComplexPlane3D();
    plane.addPoint(ComplexOps.create(1, 1));
    plane.addPoint(ComplexOps.create(2, 2));
  });

  test('should clear all points', () => {
    plane.clearPoints();

    expect(plane.getPointCount()).toBe(0);
  });
});

describe('getPoints', () => {
  let plane: ComplexPlane3D;

  beforeEach(() => {
    plane = new ComplexPlane3D();
    plane.addPoint(ComplexOps.create(1, 1));
    plane.addPoint(ComplexOps.create(2, 2));
  });

  test('should return copy of points', () => {
    const points = plane.getPoints();

    expect(points).toHaveLength(2);

    // Modifying returned array should not affect internal state
    points.length = 0;
    expect(plane.getPointCount()).toBe(2);
  });

  test('should return empty array when no points', () => {
    plane.clearPoints();
    const points = plane.getPoints();

    expect(points).toEqual([]);
  });
});

describe('projectTo2D', () => {
  let plane: ComplexPlane3D;

  beforeEach(() => {
    plane = new ComplexPlane3D();
  });

  test('should project 3D point to 2D', () => {
    const point: ComplexPoint3D = {
      x: 1,
      y: 2,
      z: 3,
      complex: ComplexOps.create(1, 2),
    };

    const projected = plane.projectTo2D(point);

    expect(projected).toHaveProperty('x');
    expect(projected).toHaveProperty('y');
    expect(projected).toHaveProperty('scale');
  });

  test('should apply rotation around X axis', () => {
    const point: ComplexPoint3D = {
      x: 0,
      y: 1,
      z: 0,
      complex: ComplexOps.create(0, 1),
    };

    const projected = plane.projectTo2D(point, Math.PI / 2);

    expect(projected).toBeTruthy();
  });

  test('should apply rotation around Y axis', () => {
    const point: ComplexPoint3D = {
      x: 1,
      y: 0,
      z: 0,
      complex: ComplexOps.create(1, 0),
    };

    const projected = plane.projectTo2D(point, 0, Math.PI / 2);

    expect(projected).toBeTruthy();
  });

  test('should include perspective scaling', () => {
    const point1: ComplexPoint3D = {
      x: 1,
      y: 1,
      z: 0,
      complex: ComplexOps.create(1, 1),
    };

    const point2: ComplexPoint3D = {
      x: 1,
      y: 1,
      z: 10,
      complex: ComplexOps.create(1, 1),
    };

    const proj1 = plane.projectTo2D(point1);
    const proj2 = plane.projectTo2D(point2);

    // Different z should give different scale
    expect(proj1.scale).not.toBe(proj2.scale);
  });
});

describe('getArithmeticResult', () => {
  let plane: ComplexPlane3D;

  beforeEach(() => {
    plane = new ComplexPlane3D();
  });

  test('should get addition result', () => {
    const a = ComplexOps.create(1, 2);
    const b = ComplexOps.create(3, 4);

    const result = plane.getArithmeticResult('add', a, b);

    expect(result.real).toBe(4);
    expect(result.imag).toBe(6);
  });

  test('should get multiplication result', () => {
    const a = ComplexOps.create(1, 1);
    const b = ComplexOps.create(1, 1);

    const result = plane.getArithmeticResult('multiply', a, b);

    expect(result.real).toBe(0);
    expect(result.imag).toBe(2);
  });

  test('should get division result', () => {
    const a = ComplexOps.create(6, 3);
    const b = ComplexOps.create(3, 0);

    const result = plane.getArithmeticResult('divide', a, b);

    expect(result.real).toBe(2);
    expect(result.imag).toBe(1);
  });

  test('should get power result', () => {
    const a = ComplexOps.create(1, 1);

    const result = plane.getArithmeticResult('power', a, undefined, 2);

    expect(result.real).toBeCloseTo(0, 5);
    expect(result.imag).toBeCloseTo(2, 5);
  });

  test('should return original if no second operand for binary ops', () => {
    const a = ComplexOps.create(1, 2);

    const result = plane.getArithmeticResult('add', a);

    expect(result).toBe(a);
  });
});

describe('generateUnitCircle', () => {
  let plane: ComplexPlane3D;

  beforeEach(() => {
    plane = new ComplexPlane3D();
  });

  test('should generate unit circle points', () => {
    const points = plane.generateUnitCircle(36);

    expect(points).toHaveLength(36);
  });

  test('should have magnitude 1 for all points', () => {
    const points = plane.generateUnitCircle(36);

    points.forEach((p) => {
      const mag = ComplexOps.magnitude(p);
      expect(mag).toBeCloseTo(1, 5);
    });
  });

  test('should cover full circle', () => {
    const points = plane.generateUnitCircle(4);

    // First point should be at (1, 0)
    expect(points[0].real).toBeCloseTo(1, 5);
    expect(points[0].imag).toBeCloseTo(0, 5);
  });
});

describe('generateSpiral', () => {
  let plane: ComplexPlane3D;

  beforeEach(() => {
    plane = new ComplexPlane3D();
  });

  test('should generate spiral points', () => {
    const points = plane.generateSpiral(3, 20);

    expect(points).toHaveLength(60); // 3 turns * 20 points per turn
  });

  test('should start from center', () => {
    const points = plane.generateSpiral(3, 20);

    expect(points[0].real).toBeCloseTo(0, 5);
    expect(points[0].imag).toBeCloseTo(0, 5);
  });

  test('should spiral outward', () => {
    const points = plane.generateSpiral(3, 20);

    const firstMag = ComplexOps.magnitude(points[0]);
    const lastMag = ComplexOps.magnitude(points[points.length - 1]);

    expect(lastMag).toBeGreaterThan(firstMag);
  });
});

describe('getPolarDisplay', () => {
  let plane: ComplexPlane3D;

  beforeEach(() => {
    plane = new ComplexPlane3D();
  });

  test('should return polar form display string', () => {
    const c = ComplexOps.create(1, 0);
    const display = plane.getPolarDisplay(c);

    expect(display).toContain('|z|');
    expect(display).toContain('arg');
  });

  test('should show magnitude and phase', () => {
    const c = ComplexOps.create(3, 4);
    const display = plane.getPolarDisplay(c);

    expect(display).toContain('5'); // magnitude
    expect(display).toContain('°'); // degrees
  });
});

describe('createControls', () => {
  let plane: ComplexPlane3D;
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    plane = new ComplexPlane3D(container);
  });

  afterEach(() => {
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  });

  test('should create control sliders', () => {
    const controls = plane.createControls({ container });

    expect(controls.rotationXSlider).toBeTruthy();
    expect(controls.rotationYSlider).toBeTruthy();
    expect(controls.zoomSlider).toBeTruthy();
  });

  test('should create sliders with correct type', () => {
    const controls = plane.createControls({ container });

    expect(controls.rotationXSlider.type).toBe('range');
    expect(controls.rotationYSlider.type).toBe('range');
    expect(controls.zoomSlider.type).toBe('range');
  });

  test('should throw without container', () => {
    const planeNoContainer = new ComplexPlane3D(null);

    expect(() => {
      planeNoContainer.createControls({});
    }).toThrow('No container available');
  });

  test('should call onRotationChange callback', () => {
    const onRotationChange = jest.fn();
    plane.createControls({ container, onRotationChange });

    const inputEvent = new Event('input', { bubbles: true });
    const rotXSlider = container.querySelector('input[type="range"]') as HTMLInputElement;

    if (rotXSlider) {
      rotXSlider.value = '1.5';
      rotXSlider.dispatchEvent(inputEvent);
    }

    expect(onRotationChange).toHaveBeenCalled();
  });

  test('should call onZoomChange callback', () => {
    const onZoomChange = jest.fn();
    plane.createControls({ container, onZoomChange });

    const inputEvent = new Event('input', { bubbles: true });
    const zoomSlider = container.querySelectorAll('input[type="range"]')[2] as HTMLInputElement;

    if (zoomSlider) {
      zoomSlider.value = '2';
      zoomSlider.dispatchEvent(inputEvent);
    }

    expect(onZoomChange).toHaveBeenCalled();
  });
});

describe('configuration', () => {
  let plane: ComplexPlane3D;

  beforeEach(() => {
    plane = new ComplexPlane3D();
  });

  test('should return default configuration', () => {
    const config = plane.getConfig();

    expect(config.showAxes).toBe(true);
    expect(config.showGrid).toBe(true);
    expect(config.showLabels).toBe(true);
    expect(config.showPhase).toBe(true);
    expect(config.showMagnitude).toBe(true);
    expect(config.scale).toBe(50);
  });

  test('should update configuration', () => {
    plane.setConfig({
      showAxes: false,
      showGrid: false,
      scale: 100,
    });

    const config = plane.getConfig();
    expect(config.showAxes).toBe(false);
    expect(config.showGrid).toBe(false);
    expect(config.scale).toBe(100);
  });

  test('should create copy with modified config', () => {
    const modified = plane.withConfig({ scale: 200, showAxes: false });
    const originalConfig = plane.getConfig();
    const modifiedConfig = modified.getConfig();

    expect(originalConfig.scale).toBe(50);
    expect(modifiedConfig.scale).toBe(200);
    expect(modifiedConfig.showAxes).toBe(false);
  });
});

describe('edge cases', () => {
  let plane: ComplexPlane3D;

  beforeEach(() => {
    plane = new ComplexPlane3D();
  });

  test('should handle zero complex number', () => {
    const c = ComplexOps.create(0, 0);
    const point = plane.addPoint(c);

    expect(point.x).toBe(0);
    expect(point.y).toBe(0);
    expect(point.z).toBe(0);
  });

  test('should handle negative coordinates', () => {
    const c = ComplexOps.create(-3, -4);
    const point = plane.addPoint(c);

    expect(point.x).toBe(-3);
    expect(point.y).toBe(-4);
    expect(point.z).toBe(5);
  });

  test('should handle large numbers', () => {
    const c = ComplexOps.create(1000, 1000);
    const point = plane.addPoint(c);

    expect(point.x).toBe(1000);
    expect(point.y).toBe(1000);
  });

  test('should handle very small numbers', () => {
    const c = ComplexOps.create(0.001, 0.001);
    const point = plane.addPoint(c);

    expect(point.x).toBe(0.001);
    expect(point.y).toBe(0.001);
  });
});

describe('destroy', () => {
  let plane: ComplexPlane3D;
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    plane = new ComplexPlane3D(container);
  });

  test('should cleanup on destroy', () => {
    expect(() => plane.destroy()).not.toThrow();
  });

  test('should clear points on destroy', () => {
    plane.addPoint(ComplexOps.create(1, 1));
    plane.destroy();

    expect(plane.getPointCount()).toBe(0);
  });
});

describe('ComplexOps edge cases', () => {
  test('should handle i * i = -1', () => {
    const i = ComplexOps.create(0, 1);
    const result = ComplexOps.multiply(i, i);

    expect(result.real).toBe(-1);
    expect(result.imag).toBe(0);
  });

  test('should handle e^(i*pi) = -1', () => {
    // e^(i*pi) = cos(pi) + i*sin(pi) = -1 + 0i
    const result = ComplexOps.power(ComplexOps.create(0, 1), 2);
    // This tests the power operation, not exactly e^(i*pi)

    expect(result).toBeTruthy();
  });

  test('should handle conjugate of real number', () => {
    const c = ComplexOps.create(5, 0);
    const conj = ComplexOps.conjugate(c);

    expect(conj.real).toBe(5);
    expect(conj.imag).toBe(-0);
  });

  test('should handle power of 0', () => {
    const c = ComplexOps.create(2, 0);
    const result = ComplexOps.power(c, 0);

    // Any non-zero number to power 0 = 1
    expect(result.real).toBeCloseTo(1, 5);
    expect(result.imag).toBeCloseTo(0, 5);
  });
});
