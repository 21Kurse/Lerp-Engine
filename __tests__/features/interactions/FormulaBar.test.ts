/**
 * Tests for FormulaBar - Mathematical Expression Parser
 */
import {
  FormulaBar,
  createFormulaBar,
  FormulaBarConfig,
  FormulaResult,
} from '../../../src/features/interactions/FormulaBar';

describe('FormulaBar', () => {
  let formulaBar: FormulaBar;

  beforeEach(() => {
    formulaBar = new FormulaBar();
  });

  test('should create instance', () => {
    expect(formulaBar).toBeInstanceOf(FormulaBar);
  });

  test('should create via factory function', () => {
    const factoryFormulaBar = createFormulaBar();
    expect(factoryFormulaBar).toBeInstanceOf(FormulaBar);
  });
});

describe('evaluate - basic expressions', () => {
  let formulaBar: FormulaBar;

  beforeEach(() => {
    formulaBar = new FormulaBar();
  });

  test('should evaluate simple addition', () => {
    const result = formulaBar.evaluate('2 + 3');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(5);
    }
  });

  test('should evaluate simple subtraction', () => {
    const result = formulaBar.evaluate('10 - 4');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(6);
    }
  });

  test('should evaluate multiplication', () => {
    const result = formulaBar.evaluate('3 * 4');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(12);
    }
  });

  test('should evaluate division', () => {
    const result = formulaBar.evaluate('15 / 3');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(5);
    }
  });

  test('should handle decimal numbers', () => {
    const result = formulaBar.evaluate('2.5 + 3.5');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBeCloseTo(6);
    }
  });

  test('should handle negative numbers', () => {
    const result = formulaBar.evaluate('-5 + 3');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(-2);
    }
  });
});

describe('evaluate - order of operations', () => {
  let formulaBar: FormulaBar;

  beforeEach(() => {
    formulaBar = new FormulaBar();
  });

  test('should respect PEMDAS', () => {
    const result = formulaBar.evaluate('2 + 3 * 4');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(14); // Not 20
    }
  });

  test('should handle parentheses', () => {
    const result = formulaBar.evaluate('(2 + 3) * 4');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(20);
    }
  });

  test('should handle nested parentheses', () => {
    const result = formulaBar.evaluate('((2 + 3) * (4 - 1))');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(15);
    }
  });
});

describe('evaluate - vector operations', () => {
  let formulaBar: FormulaBar;

  beforeEach(() => {
    formulaBar = new FormulaBar();
    formulaBar.setVectors({
      a: { x: 1, y: 2 },
      b: { x: 3, y: 4 },
      c: { x: 1, y: 1, z: 1 },
      d: { x: 2, y: 2, z: 2 },
    });
  });

  test('should add 2D vectors', () => {
    const result = formulaBar.evaluate('a + b');
    expect(result.type).toBe('vector2');
    if (result.type === 'vector2') {
      expect(result.value.x).toBe(4);
      expect(result.value.y).toBe(6);
    }
  });

  test('should subtract 2D vectors', () => {
    const result = formulaBar.evaluate('b - a');
    expect(result.type).toBe('vector2');
    if (result.type === 'vector2') {
      expect(result.value.x).toBe(2);
      expect(result.value.y).toBe(2);
    }
  });

  test('should multiply vector by scalar', () => {
    const result = formulaBar.evaluate('2 * a');
    expect(result.type).toBe('vector2');
    if (result.type === 'vector2') {
      expect(result.value.x).toBe(2);
      expect(result.value.y).toBe(4);
    }
  });

  test('should add 3D vectors', () => {
    const result = formulaBar.evaluate('c + d');
    expect(result.type).toBe('vector3');
    if (result.type === 'vector3') {
      expect(result.value.x).toBe(3);
      expect(result.value.y).toBe(3);
      expect(result.value.z).toBe(3);
    }
  });

  test('should subtract 3D vectors', () => {
    const result = formulaBar.evaluate('d - c');
    expect(result.type).toBe('vector3');
    if (result.type === 'vector3') {
      expect(result.value.x).toBe(1);
      expect(result.value.y).toBe(1);
      expect(result.value.z).toBe(1);
    }
  });
});

describe('evaluate - dot product', () => {
  let formulaBar: FormulaBar;

  beforeEach(() => {
    formulaBar = new FormulaBar();
    formulaBar.setVectors({
      a: { x: 1, y: 2 },
      b: { x: 3, y: 4 },
      c: { x: 1, y: 0, z: 0 },
      d: { x: 0, y: 1, z: 0 },
    });
  });

  test('should compute dot product of 2D vectors', () => {
    const result = formulaBar.evaluate('a · b');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(11); // 1*3 + 2*4 = 3 + 8 = 11
    }
  });

  test('should compute dot product using dot function', () => {
    const result = formulaBar.evaluate('dot(a, b)');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(11);
    }
  });

  test('should compute dot product of 3D vectors', () => {
    const result = formulaBar.evaluate('c · d');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(0); // orthogonal
    }
  });
});

describe('evaluate - cross product', () => {
  let formulaBar: FormulaBar;

  beforeEach(() => {
    formulaBar = new FormulaBar();
    formulaBar.setVectors({
      i: { x: 1, y: 0, z: 0 },
      j: { x: 0, y: 1, z: 0 },
      k: { x: 0, y: 0, z: 1 },
      a: { x: 1, y: 2, z: 3 },
      b: { x: 4, y: 5, z: 6 },
    });
  });

  test('should compute cross product i × j = k', () => {
    const result = formulaBar.evaluate('i × j');
    expect(result.type).toBe('vector3');
    if (result.type === 'vector3') {
      expect(result.value.x).toBeCloseTo(0);
      expect(result.value.y).toBeCloseTo(0);
      expect(result.value.z).toBeCloseTo(1);
    }
  });

  test('should compute cross product using cross function', () => {
    const result = formulaBar.evaluate('cross(i, j)');
    expect(result.type).toBe('vector3');
    if (result.type === 'vector3') {
      expect(result.value.x).toBeCloseTo(0);
      expect(result.value.y).toBeCloseTo(0);
      expect(result.value.z).toBeCloseTo(1);
    }
  });

  test('should compute cross product of arbitrary vectors', () => {
    const result = formulaBar.evaluate('a × b');
    expect(result.type).toBe('vector3');
    if (result.type === 'vector3') {
      // Cross product: (2*6 - 3*5, 3*4 - 1*6, 1*5 - 2*4) = (-3, 6, -3)
      expect(result.value.x).toBe(-3);
      expect(result.value.y).toBe(6);
      expect(result.value.z).toBe(-3);
    }
  });
});

describe('evaluate - norm/length', () => {
  let formulaBar: FormulaBar;

  beforeEach(() => {
    formulaBar = new FormulaBar();
    formulaBar.setVectors({
      a: { x: 3, y: 4 },
      b: { x: 1, y: 2, z: 2 },
    });
  });

  test('should compute norm of 2D vector', () => {
    const result = formulaBar.evaluate('norm(a)');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(5); // sqrt(9 + 16)
    }
  });

  test('should compute norm using length function', () => {
    const result = formulaBar.evaluate('length(a)');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(5);
    }
  });

  test('should compute norm of 3D vector', () => {
    const result = formulaBar.evaluate('norm(b)');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(3); // sqrt(1 + 4 + 4)
    }
  });
});

describe('evaluate - constants', () => {
  let formulaBar: FormulaBar;

  beforeEach(() => {
    formulaBar = new FormulaBar();
  });

  test('should recognize pi constant', () => {
    const result = formulaBar.evaluate('pi');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBeCloseTo(Math.PI);
    }
  });

  test('should recognize e constant', () => {
    const result = formulaBar.evaluate('e');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBeCloseTo(Math.E);
    }
  });
});

describe('evaluate - error handling', () => {
  let formulaBar: FormulaBar;

  beforeEach(() => {
    formulaBar = new FormulaBar();
  });

  test('should handle unknown identifier', () => {
    const result = formulaBar.evaluate('xyz');
    expect(result.type).toBe('error');
  });

  test('should handle division by zero', () => {
    const result = formulaBar.evaluate('1 / 0');
    expect(result.type).toBe('error');
  });

  test('should handle type mismatch', () => {
    formulaBar.setVectors({ a: { x: 1, y: 2 } });
    const result = formulaBar.evaluate('a + 5');
    expect(result.type).toBe('error');
  });

  test('should handle empty expression', () => {
    const result = formulaBar.evaluate('');
    expect(result.type).toBe('error');
  });
});

describe('history', () => {
  let formulaBar: FormulaBar;

  beforeEach(() => {
    formulaBar = new FormulaBar({ maxHistory: 5 });
  });

  test('should track expression history', () => {
    formulaBar.evaluate('2 + 3');
    formulaBar.evaluate('4 * 5');

    const history = formulaBar.getHistory();
    expect(history).toHaveLength(2);
    expect(history[0]).toBe('2 + 3');
    expect(history[1]).toBe('4 * 5');
  });

  test('should limit history size', () => {
    formulaBar.evaluate('1');
    formulaBar.evaluate('2');
    formulaBar.evaluate('3');
    formulaBar.evaluate('4');
    formulaBar.evaluate('5');
    formulaBar.evaluate('6');

    const history = formulaBar.getHistory();
    expect(history).toHaveLength(5);
    expect(history[0]).toBe('2');
  });

  test('should clear history', () => {
    formulaBar.evaluate('1 + 2');
    formulaBar.clearHistory();

    expect(formulaBar.getHistory()).toHaveLength(0);
  });
});

describe('suggestions', () => {
  let formulaBar: FormulaBar;

  beforeEach(() => {
    formulaBar = new FormulaBar();
  });

  test('should provide suggestions', () => {
    const suggestions = formulaBar.getSuggestions();
    expect(suggestions.length).toBeGreaterThan(0);
  });
});

describe('setConfig', () => {
  let formulaBar: FormulaBar;

  beforeEach(() => {
    formulaBar = new FormulaBar();
  });

  test('should update configuration', () => {
    formulaBar.setConfig({
      showHistory: false,
      showSuggestions: false,
      maxHistory: 100,
    });

    const config = formulaBar.getConfig();
    expect(config.showHistory).toBe(false);
    expect(config.showSuggestions).toBe(false);
    expect(config.maxHistory).toBe(100);
  });

  test('should partial update configuration', () => {
    formulaBar.setConfig({ maxHistory: 25 });
    expect(formulaBar.getConfig().maxHistory).toBe(25);
  });
});

describe('custom functions', () => {
  let formulaBar: FormulaBar;

  beforeEach(() => {
    formulaBar = new FormulaBar();
    formulaBar.addFunction('square', (x: number) => x * x);
  });

  test('should evaluate custom function', () => {
    const result = formulaBar.evaluate('square(5)');
    expect(result.type).toBe('scalar');
    if (result.type === 'scalar') {
      expect(result.value).toBe(25);
    }
  });
});
