/**
 * Tests for formatGridLabel function
 */
import { formatGridLabel, toSuperscript } from '../../../../src/lib/renderer/grid/formatGridLabel';

describe('formatGridLabel', () => {
  describe('zero handling', () => {
    test('should return "0" for zero', () => {
      expect(formatGridLabel(0)).toBe('0');
      expect(formatGridLabel(-0)).toBe('0');
    });
  });

  describe('compact decimal format', () => {
    test('should format simple integers', () => {
      expect(formatGridLabel(1)).toBe('1');
      expect(formatGridLabel(2)).toBe('2');
      expect(formatGridLabel(-5)).toBe('-5');
    });

    test('should format decimals without trailing zeros', () => {
      expect(formatGridLabel(0.5)).toBe('0.5');
      expect(formatGridLabel(-0.5)).toBe('-0.5');
      expect(formatGridLabel(1.25)).toBe('1.25');
    });

    test('should handle numbers in normal range', () => {
      expect(formatGridLabel(100)).toBe('100');
      expect(formatGridLabel(-250)).toBe('-250');
      expect(formatGridLabel(999)).toBe('999');
    });

    test('should handle small decimals', () => {
      // 0.001 >= 1e-4, so should be compact decimal
      expect(formatGridLabel(0.001)).toBe('0.001');
      expect(formatGridLabel(0.0001)).toBe('0.0001');
    });
  });

  describe('scientific notation for large numbers', () => {
    test('should use scientific notation for |value| >= 1e6', () => {
      expect(formatGridLabel(1000000)).toBe('1e+6');
      expect(formatGridLabel(-1000000)).toBe('-1e+6');
    });

    test('should format large numbers with mantissa', () => {
      // 1.5e6 = 1500000
      expect(formatGridLabel(1500000)).toBe('1.5e+6');
    });

    test('should handle very large numbers', () => {
      // 1e9 = 1000000000
      expect(formatGridLabel(1000000000)).toBe('1e+9');
    });
  });

  describe('scientific notation for small numbers', () => {
    test('should use scientific notation for |value| < 1e-4', () => {
      expect(formatGridLabel(0.00001)).toBe('1e-5');
      expect(formatGridLabel(-0.00001)).toBe('-1e-5');
    });

    test('should handle very small numbers', () => {
      // 1e-10
      expect(formatGridLabel(0.0000000001)).toBe('1e-10');
    });
  });

  describe('boundary cases', () => {
    test('should use compact format at boundary (1e6 - 1)', () => {
      // 999999 < 1e6, should be compact
      expect(formatGridLabel(999999)).toBe('999999');
    });

    test('should use scientific at exactly 1e6', () => {
      expect(formatGridLabel(1000000)).toBe('1e+6');
    });

    test('should use compact at 1e-4', () => {
      expect(formatGridLabel(0.0001)).toBe('0.0001');
    });

    test('should use scientific just below 1e-4', () => {
      // 0.000099 < 1e-4
      expect(formatGridLabel(0.000099)).toBe('9.9e-5');
    });
  });

  describe('negative numbers', () => {
    test('should preserve negative sign in compact format', () => {
      expect(formatGridLabel(-42)).toBe('-42');
      expect(formatGridLabel(-3.14)).toBe('-3.14');
    });

    test('should preserve negative sign in scientific notation', () => {
      expect(formatGridLabel(-1000000)).toBe('-1e+6');
      expect(formatGridLabel(-0.00001)).toBe('-1e-5');
    });
  });
});

describe('toSuperscript', () => {
  test('should convert positive exponents', () => {
    expect(toSuperscript(0)).toBe('⁰');
    expect(toSuperscript(1)).toBe('¹');
    expect(toSuperscript(2)).toBe('²');
    expect(toSuperscript(3)).toBe('³');
    expect(toSuperscript(10)).toBe('¹⁰');
    expect(toSuperscript(23)).toBe('²³');
  });

  test('should convert negative exponents', () => {
    expect(toSuperscript(-1)).toBe('⁻¹');
    expect(toSuperscript(-5)).toBe('⁻⁵');
    expect(toSuperscript(-10)).toBe('⁻¹⁰');
  });

  test('should handle multi-digit numbers', () => {
    expect(toSuperscript(100)).toBe('¹⁰⁰');
    expect(toSuperscript(999)).toBe('⁹⁹⁹');
  });
});
