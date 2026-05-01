/**
 * Tests for hexToVec4 function
 */
import { hexToVec4 } from '../../../../src/lib/renderer/grid/hexToVec4';

describe('hexToVec4', () => {
  describe('hex color formats', () => {
    describe('6-digit hex (#RRGGBB)', () => {
      test('should convert pure red', () => {
        const result = hexToVec4('#FF0000');
        expect(result[0]).toBeCloseTo(1, 10);
        expect(result[1]).toBeCloseTo(0, 10);
        expect(result[2]).toBeCloseTo(0, 10);
        expect(result[3]).toBe(1);
      });

      test('should convert pure green', () => {
        const result = hexToVec4('#00FF00');
        expect(result[0]).toBeCloseTo(0, 10);
        expect(result[1]).toBeCloseTo(1, 10);
        expect(result[2]).toBeCloseTo(0, 10);
        expect(result[3]).toBe(1);
      });

      test('should convert pure blue', () => {
        const result = hexToVec4('#0000FF');
        expect(result[0]).toBeCloseTo(0, 10);
        expect(result[1]).toBeCloseTo(0, 10);
        expect(result[2]).toBeCloseTo(1, 10);
        expect(result[3]).toBe(1);
      });

      test('should convert white', () => {
        const result = hexToVec4('#FFFFFF');
        expect(result[0]).toBeCloseTo(1, 10);
        expect(result[1]).toBeCloseTo(1, 10);
        expect(result[2]).toBeCloseTo(1, 10);
        expect(result[3]).toBe(1);
      });

      test('should convert black', () => {
        const result = hexToVec4('#000000');
        expect(result[0]).toBeCloseTo(0, 10);
        expect(result[1]).toBeCloseTo(0, 10);
        expect(result[2]).toBeCloseTo(0, 10);
        expect(result[3]).toBe(1);
      });

      test('should convert gray (#808080)', () => {
        const result = hexToVec4('#808080');
        expect(result[0]).toBeCloseTo(0.502, 2);
        expect(result[1]).toBeCloseTo(0.502, 2);
        expect(result[2]).toBeCloseTo(0.502, 2);
        expect(result[3]).toBe(1);
      });
    });

    describe('3-digit hex (#RGB)', () => {
      test('should convert red shorthand', () => {
        const result = hexToVec4('#F00');
        expect(result[0]).toBeCloseTo(1, 10);
        expect(result[1]).toBeCloseTo(0, 10);
        expect(result[2]).toBeCloseTo(0, 10);
        expect(result[3]).toBe(1);
      });

      test('should convert green shorthand', () => {
        const result = hexToVec4('#0F0');
        expect(result[0]).toBeCloseTo(0, 10);
        expect(result[1]).toBeCloseTo(1, 10);
        expect(result[2]).toBeCloseTo(0, 10);
        expect(result[3]).toBe(1);
      });

      test('should convert blue shorthand', () => {
        const result = hexToVec4('#00F');
        expect(result[0]).toBeCloseTo(0, 10);
        expect(result[1]).toBeCloseTo(0, 10);
        expect(result[2]).toBeCloseTo(1, 10);
        expect(result[3]).toBe(1);
      });

      test('should convert white shorthand', () => {
        const result = hexToVec4('#FFF');
        expect(result[0]).toBeCloseTo(1, 10);
        expect(result[1]).toBeCloseTo(1, 10);
        expect(result[2]).toBeCloseTo(1, 10);
        expect(result[3]).toBe(1);
      });

      test('should convert black shorthand', () => {
        const result = hexToVec4('#000');
        expect(result[0]).toBeCloseTo(0, 10);
        expect(result[1]).toBeCloseTo(0, 10);
        expect(result[2]).toBeCloseTo(0, 10);
        expect(result[3]).toBe(1);
      });
    });

    describe('8-digit hex (#RRGGBBAA)', () => {
      test('should convert red with full alpha', () => {
        const result = hexToVec4('#FF0000FF');
        expect(result[0]).toBeCloseTo(1, 10);
        expect(result[1]).toBeCloseTo(0, 10);
        expect(result[2]).toBeCloseTo(0, 10);
        expect(result[3]).toBe(1);
      });

      test('should convert with half alpha', () => {
        const result = hexToVec4('#FF000080');
        expect(result[0]).toBeCloseTo(1, 10);
        expect(result[1]).toBeCloseTo(0, 10);
        expect(result[2]).toBeCloseTo(0, 10);
        expect(result[3]).toBeCloseTo(0.502, 2);
      });

      test('should convert with zero alpha', () => {
        const result = hexToVec4('#FF000000');
        expect(result[0]).toBeCloseTo(1, 10);
        expect(result[1]).toBeCloseTo(0, 10);
        expect(result[2]).toBeCloseTo(0, 10);
        expect(result[3]).toBe(0);
      });
    });

    describe('without hash prefix', () => {
      test('should convert 6-digit hex without hash', () => {
        const result = hexToVec4('FF0000');
        expect(result[0]).toBeCloseTo(1, 10);
        expect(result[1]).toBeCloseTo(0, 10);
        expect(result[2]).toBeCloseTo(0, 10);
        expect(result[3]).toBe(1);
      });

      test('should convert 3-digit hex without hash', () => {
        const result = hexToVec4('F00');
        expect(result[0]).toBeCloseTo(1, 10);
        expect(result[1]).toBeCloseTo(0, 10);
        expect(result[2]).toBeCloseTo(0, 10);
        expect(result[3]).toBe(1);
      });
    });

    describe('invalid input handling', () => {
      test('should return white for invalid hex', () => {
        const result = hexToVec4('#GGGGGG');
        expect(result[0]).toBe(1);
        expect(result[1]).toBe(1);
        expect(result[2]).toBe(1);
        expect(result[3]).toBe(1);
      });

      test('should return white for empty string', () => {
        const result = hexToVec4('');
        expect(result[0]).toBe(1);
        expect(result[1]).toBe(1);
        expect(result[2]).toBe(1);
        expect(result[3]).toBe(1);
      });

      test('should return white for invalid length', () => {
        const result = hexToVec4('#12345');
        expect(result[0]).toBe(1);
        expect(result[1]).toBe(1);
        expect(result[2]).toBe(1);
        expect(result[3]).toBe(1);
      });
    });
  });

  describe('alpha channel defaults', () => {
    test('should default to opaque (alpha=1) for 6-digit hex', () => {
      const result = hexToVec4('#FFFFFF');
      expect(result[3]).toBe(1);
    });

    test('should default to opaque (alpha=1) for 3-digit hex', () => {
      const result = hexToVec4('#FFF');
      expect(result[3]).toBe(1);
    });
  });
});
