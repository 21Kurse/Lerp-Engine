/**
 * Comprehensive tests for complex number arithmetic.
 */
import {
  create,
  add,
  subtract,
  multiply,
  divide,
  magnitude,
  argument,
  exp,
  polarToCartesian,
  conjugate,
  toRotationMatrix,
  toPolar,
  power,
  Complex,
} from '../../../src/lib/math/complex';

describe('create', () => {
  test('should create complex number from real and imaginary parts', () => {
    const z = create(3, 4);
    expect(z.re).toBe(3);
    expect(z.im).toBe(4);
  });

  test('should handle negative parts', () => {
    const z = create(-3, -4);
    expect(z.re).toBe(-3);
    expect(z.im).toBe(-4);
  });
});

describe('add', () => {
  test('should add two complex numbers', () => {
    const a = create(1, 2);
    const b = create(3, 4);
    const result = add(a, b);
    expect(result.re).toBe(4);
    expect(result.im).toBe(6);
  });

  test('should handle negative components', () => {
    const a = create(-1, -2);
    const b = create(3, -4);
    const result = add(a, b);
    expect(result.re).toBe(2);
    expect(result.im).toBe(-6);
  });
});

describe('subtract', () => {
  test('should subtract two complex numbers', () => {
    const a = create(5, 7);
    const b = create(2, 3);
    const result = subtract(a, b);
    expect(result.re).toBe(3);
    expect(result.im).toBe(4);
  });
});

describe('multiply', () => {
  test('should multiply (1+i) * (1+i) = 2i', () => {
    const a = create(1, 1);
    const b = create(1, 1);
    const result = multiply(a, b);
    expect(result.re).toBeCloseTo(0);
    expect(result.im).toBeCloseTo(2);
  });

  test('should multiply (2+3i) * (1+4i) = -10+11i', () => {
    const a = create(2, 3);
    const b = create(1, 4);
    const result = multiply(a, b);
    expect(result.re).toBeCloseTo(-10);
    expect(result.im).toBeCloseTo(11);
  });

  test('should multiply real numbers correctly', () => {
    const a = create(3, 0);
    const b = create(4, 0);
    const result = multiply(a, b);
    expect(result.re).toBe(12);
    expect(result.im).toBe(0);
  });
});

describe('divide', () => {
  test('should divide complex numbers', () => {
    // (6 + 3i) / (1 + 2i) = (6+3i)(1-2i)/(1+4) = (6-12i+3i+6)/5 = (12-9i)/5
    const a = create(6, 3);
    const b = create(1, 2);
    const result = divide(a, b);
    expect(result.re).toBeCloseTo(12 / 5);
    expect(result.im).toBeCloseTo(-9 / 5);
  });

  test('should throw on division by zero', () => {
    const a = create(1, 1);
    const b = create(0, 0);
    expect(() => divide(a, b)).toThrow('Division by zero');
  });
});

describe('magnitude', () => {
  test('should calculate magnitude of 3+4i as 5', () => {
    const z = create(3, 4);
    expect(magnitude(z)).toBe(5);
  });

  test('should calculate magnitude of 1+i as sqrt(2)', () => {
    const z = create(1, 1);
    expect(magnitude(z)).toBeCloseTo(Math.sqrt(2));
  });

  test('should handle pure real numbers', () => {
    const z = create(5, 0);
    expect(magnitude(z)).toBe(5);
  });

  test('should handle pure imaginary numbers', () => {
    const z = create(0, 3);
    expect(magnitude(z)).toBe(3);
  });
});

describe('argument', () => {
  test('should calculate argument of 1+i as pi/4', () => {
    const z = create(1, 1);
    expect(argument(z)).toBeCloseTo(Math.PI / 4);
  });

  test('should calculate argument of i as pi/2', () => {
    const z = create(0, 1);
    expect(argument(z)).toBeCloseTo(Math.PI / 2);
  });

  test('should calculate argument of -1 as pi', () => {
    const z = create(-1, 0);
    expect(argument(z)).toBeCloseTo(Math.PI);
  });
});

describe('exp', () => {
  test('should calculate e^(i*pi/2) ≈ i', () => {
    const result = exp(Math.PI / 2);
    expect(result.re).toBeCloseTo(0, 10);
    expect(result.im).toBeCloseTo(1, 10);
  });

  test('should calculate e^(i*pi) ≈ -1', () => {
    const result = exp(Math.PI);
    expect(result.re).toBeCloseTo(-1, 10);
    expect(result.im).toBeCloseTo(0, 10);
  });

  test('should calculate e^(i*0) = 1', () => {
    const result = exp(0);
    expect(result.re).toBe(1);
    expect(result.im).toBe(0);
  });

  test('should calculate e^(i*2pi) = 1', () => {
    const result = exp(2 * Math.PI);
    expect(result.re).toBeCloseTo(1, 10);
    expect(result.im).toBeCloseTo(0, 10);
  });
});

describe('polarToCartesian', () => {
  test('should convert polar to cartesian', () => {
    const result = polarToCartesian(1, Math.PI / 2);
    expect(result.re).toBeCloseTo(0, 10);
    expect(result.im).toBeCloseTo(1, 10);
  });

  test('should convert polar (2, pi/4) to cartesian', () => {
    const result = polarToCartesian(2, Math.PI / 4);
    expect(result.re).toBeCloseTo(2 * Math.cos(Math.PI / 4));
    expect(result.im).toBeCloseTo(2 * Math.sin(Math.PI / 4));
  });
});

describe('conjugate', () => {
  test('should conjugate 3+4i to 3-4i', () => {
    const z = create(3, 4);
    const result = conjugate(z);
    expect(result.re).toBe(3);
    expect(result.im).toBe(-4);
  });

  test('should conjugate 1-i to 1+i', () => {
    const z = create(1, -1);
    const result = conjugate(z);
    expect(result.re).toBe(1);
    expect(result.im).toBe(1);
  });
});

describe('toRotationMatrix', () => {
  test('should create rotation matrix for 90 degrees', () => {
    const matrix = toRotationMatrix(Math.PI / 2);
    expect(matrix.a).toBeCloseTo(0);
    expect(matrix.b).toBeCloseTo(-1);
    expect(matrix.c).toBeCloseTo(1);
    expect(matrix.d).toBeCloseTo(0);
  });

  test('should create rotation matrix for 0 degrees (identity)', () => {
    const matrix = toRotationMatrix(0);
    expect(matrix.a).toBe(1);
    expect(matrix.b).toBeCloseTo(0);
    expect(matrix.c).toBeCloseTo(0);
    expect(matrix.d).toBe(1);
  });

  test('should create rotation matrix for 45 degrees', () => {
    const matrix = toRotationMatrix(Math.PI / 4);
    expect(matrix.a).toBeCloseTo(Math.cos(Math.PI / 4));
    expect(matrix.b).toBeCloseTo(-Math.sin(Math.PI / 4));
    expect(matrix.c).toBeCloseTo(Math.sin(Math.PI / 4));
    expect(matrix.d).toBeCloseTo(Math.cos(Math.PI / 4));
  });
});

describe('toPolar', () => {
  test('should convert 1+i to polar [sqrt(2), pi/4]', () => {
    const z = create(1, 1);
    const [r, theta] = toPolar(z);
    expect(r).toBeCloseTo(Math.sqrt(2));
    expect(theta).toBeCloseTo(Math.PI / 4);
  });

  test('should convert 3+4i to polar [5, atan2(4,3)]', () => {
    const z = create(3, 4);
    const [r, theta] = toPolar(z);
    expect(r).toBe(5);
    expect(theta).toBeCloseTo(Math.atan2(4, 3));
  });
});

describe('power', () => {
  test('should square 1+i to 2i', () => {
    const z = create(1, 1);
    const result = power(z, 2);
    expect(result.re).toBeCloseTo(0, 10);
    expect(result.im).toBeCloseTo(2, 10);
  });

  test('should cube i to -i', () => {
    const z = create(0, 1);
    const result = power(z, 3);
    expect(result.re).toBeCloseTo(0, 10);
    expect(result.im).toBeCloseTo(-1, 10);
  });

  test('should raise 2 to power 3', () => {
    const z = create(2, 0);
    const result = power(z, 3);
    expect(result.re).toBe(8);
    expect(result.im).toBe(0);
  });
});
