/**
 * Tests for MatrixSliders - Draggable Matrix Element Sliders
 * @jest-environment jsdom
 */
import {
  MatrixSliders,
  createMatrixSliders,
  MatrixSliderConfig,
  SliderChange,
} from '../../../src/features/interactions/MatrixSliders';

describe('MatrixSliders', () => {
  let container: HTMLElement;
  let sliders: MatrixSliders;

  beforeEach(() => {
    container = document.createElement('div');
    sliders = new MatrixSliders(container);
  });

  test('should create instance', () => {
    expect(sliders).toBeInstanceOf(MatrixSliders);
  });

  test('should create via factory function', () => {
    const factorySliders = createMatrixSliders(container);
    expect(factorySliders).toBeInstanceOf(MatrixSliders);
  });

  test('should handle null container', () => {
    expect(() => new MatrixSliders(null)).not.toThrow();
  });
});

describe('setMatrix', () => {
  let container: HTMLElement;
  let sliders: MatrixSliders;

  beforeEach(() => {
    container = document.createElement('div');
    sliders = new MatrixSliders(container);
  });

  test('should set 2x2 matrix', () => {
    const matrix = {
      id: 'test',
      name: 'A',
      a: 1,
      b: 2,
      c: 3,
      d: 4,
      color: '#3498db',
    };

    sliders.setMatrix(matrix, false);
    const result = sliders.getMatrix();

    expect(result).toBeDefined();
    if (result && 'a' in result) {
      expect(result.a).toBe(1);
      expect(result.b).toBe(2);
      expect(result.c).toBe(3);
      expect(result.d).toBe(4);
    }
  });

  test('should set 3x3 matrix', () => {
    const matrix = {
      id: 'test',
      name: 'M',
      m00: 1,
      m01: 2,
      m02: 3,
      m10: 4,
      m11: 5,
      m12: 6,
      m20: 7,
      m21: 8,
      m22: 9,
      color: '#e74c3c',
    };

    sliders.setMatrix(matrix, false);
    const result = sliders.getMatrix();

    expect(result).toBeDefined();
    if (result && 'm00' in result) {
      expect(result.m00).toBe(1);
      expect(result.m22).toBe(9);
    }
  });
});

describe('setElement', () => {
  let container: HTMLElement;
  let sliders: MatrixSliders;

  beforeEach(() => {
    container = document.createElement('div');
    sliders = new MatrixSliders(container);
    sliders.setMatrix(
      {
        id: 'test',
        name: 'A',
        a: 1,
        b: 0,
        c: 0,
        d: 1,
        color: '#3498db',
      },
      false
    );
  });

  test('should update element value', () => {
    sliders.setElement('a', 5);
    expect(sliders.getElement('a')).toBe(5);
  });

  test('should update multiple elements', () => {
    sliders.setElement('a', 2);
    sliders.setElement('b', 3);
    sliders.setElement('c', 4);
    sliders.setElement('d', 5);

    expect(sliders.getElement('a')).toBe(2);
    expect(sliders.getElement('b')).toBe(3);
    expect(sliders.getElement('c')).toBe(4);
    expect(sliders.getElement('d')).toBe(5);
  });

  test('should trigger onChange callback', () => {
    const onChange = jest.fn();
    sliders = new MatrixSliders(container, undefined, onChange);
    sliders.setMatrix(
      {
        id: 'test',
        name: 'A',
        a: 1,
        b: 0,
        c: 0,
        d: 1,
        color: '#3498db',
      },
      false
    );

    sliders.setElement('a', 5);

    expect(onChange).toHaveBeenCalledWith({
      element: 'a',
      oldValue: 1,
      newValue: 5,
    });
  });
});

describe('getElement', () => {
  let container: HTMLElement;
  let sliders: MatrixSliders;

  beforeEach(() => {
    container = document.createElement('div');
    sliders = new MatrixSliders(container);
  });

  test('should return undefined for unset matrix', () => {
    expect(sliders.getElement('a')).toBeUndefined();
  });

  test('should return element value', () => {
    sliders.setMatrix(
      {
        id: 'test',
        name: 'A',
        a: 1,
        b: 2,
        c: 3,
        d: 4,
        color: '#3498db',
      },
      false
    );

    expect(sliders.getElement('a')).toBe(1);
    expect(sliders.getElement('b')).toBe(2);
    expect(sliders.getElement('c')).toBe(3);
    expect(sliders.getElement('d')).toBe(4);
  });
});

describe('reset', () => {
  let container: HTMLElement;
  let sliders: MatrixSliders;

  beforeEach(() => {
    container = document.createElement('div');
    sliders = new MatrixSliders(container);
  });

  test('should reset 2x2 to identity', () => {
    sliders.setMatrix(
      {
        id: 'test',
        name: 'A',
        a: 5,
        b: 3,
        c: 2,
        d: 4,
        color: '#3498db',
      },
      false
    );

    sliders.reset();
    const matrix = sliders.getMatrix();

    if (matrix && 'a' in matrix) {
      expect(matrix.a).toBe(1);
      expect(matrix.b).toBe(0);
      expect(matrix.c).toBe(0);
      expect(matrix.d).toBe(1);
    }
  });

  test('should reset 3x3 to identity', () => {
    sliders.setMatrix(
      {
        id: 'test',
        name: 'M',
        m00: 5,
        m01: 3,
        m02: 2,
        m10: 4,
        m11: 1,
        m12: 0,
        m20: 1,
        m21: 2,
        m22: 3,
        color: '#e74c3c',
      },
      false
    );

    sliders.reset();
    const matrix = sliders.getMatrix();

    if (matrix && 'm00' in matrix) {
      expect(matrix.m00).toBe(1);
      expect(matrix.m11).toBe(1);
      expect(matrix.m22).toBe(1);
      expect(matrix.m01).toBe(0);
      expect(matrix.m12).toBe(0);
    }
  });
});

describe('setConfig', () => {
  let container: HTMLElement;
  let sliders: MatrixSliders;

  beforeEach(() => {
    container = document.createElement('div');
    sliders = new MatrixSliders(container);
  });

  test('should update configuration', () => {
    sliders.setConfig({
      showLabels: false,
      showValue: false,
      min: -10,
      max: 10,
      step: 0.01,
      orientation: 'vertical',
      color: '#ff0000',
    });

    const config = sliders.getConfig();
    expect(config.showLabels).toBe(false);
    expect(config.showValue).toBe(false);
    expect(config.min).toBe(-10);
    expect(config.max).toBe(10);
    expect(config.step).toBe(0.01);
    expect(config.orientation).toBe('vertical');
    expect(config.color).toBe('#ff0000');
  });

  test('should partial update configuration', () => {
    sliders.setConfig({ step: 0.5 });
    expect(sliders.getConfig().step).toBe(0.5);
  });
});

describe('getConfig', () => {
  let container: HTMLElement;
  let sliders: MatrixSliders;

  beforeEach(() => {
    container = document.createElement('div');
    sliders = new MatrixSliders(container);
  });

  test('should return current configuration', () => {
    const config = sliders.getConfig();

    expect(config).toHaveProperty('showLabels');
    expect(config).toHaveProperty('showValue');
    expect(config).toHaveProperty('showGrid');
    expect(config).toHaveProperty('min');
    expect(config).toHaveProperty('max');
    expect(config).toHaveProperty('step');
    expect(config).toHaveProperty('orientation');
    expect(config).toHaveProperty('color');
  });

  test('should return default configuration', () => {
    const config = sliders.getConfig();

    expect(config.showLabels).toBe(true);
    expect(config.showValue).toBe(true);
    expect(config.showGrid).toBe(true);
    expect(config.min).toBe(-5);
    expect(config.max).toBe(5);
    expect(config.step).toBe(0.1);
    expect(config.orientation).toBe('horizontal');
  });
});

describe('onChange callback', () => {
  let container: HTMLElement;
  let sliders: MatrixSliders;
  let changeData: SliderChange | null;

  beforeEach(() => {
    container = document.createElement('div');
    changeData = null;

    sliders = new MatrixSliders(container, undefined, (change) => {
      changeData = change;
    });

    sliders.setMatrix(
      {
        id: 'test',
        name: 'A',
        a: 1,
        b: 0,
        c: 0,
        d: 1,
        color: '#3498db',
      },
      false
    );
  });

  test('should call onChange when element changes', () => {
    sliders.setElement('a', 5);

    expect(changeData).not.toBeNull();
    if (changeData) {
      expect(changeData.element).toBe('a');
      expect(changeData.oldValue).toBe(1);
      expect(changeData.newValue).toBe(5);
    }
  });

  test('should setOnChange to update callback', () => {
    const newCallback = jest.fn();
    sliders.setOnChange(newCallback);
    sliders.setElement('b', 3);

    expect(newCallback).toHaveBeenCalled();
  });

  test('should allow setting null callback', () => {
    sliders.setOnChange(null);
    expect(() => sliders.setElement('c', 2)).not.toThrow();
  });
});

describe('MatrixSliderConfig interface', () => {
  test('should support all configuration options', () => {
    const config: MatrixSliderConfig = {
      showLabels: true,
      showValue: true,
      showGrid: true,
      min: -10,
      max: 10,
      step: 0.01,
      orientation: 'vertical',
      color: '#e74c3c',
    };

    expect(config.showLabels).toBe(true);
    expect(config.min).toBe(-10);
    expect(config.orientation).toBe('vertical');
  });
});

describe('SliderChange interface', () => {
  test('should contain all required properties', () => {
    const change: SliderChange = {
      element: 'a',
      oldValue: 1,
      newValue: 5,
    };

    expect(change.element).toBe('a');
    expect(change.oldValue).toBe(1);
    expect(change.newValue).toBe(5);
  });
});

describe('render', () => {
  let container: HTMLElement;
  let sliders: MatrixSliders;

  beforeEach(() => {
    container = document.createElement('div');
    sliders = new MatrixSliders(container);
  });

  test('should not render without matrix', () => {
    expect(() => sliders.render()).not.toThrow();
    expect(container.innerHTML).toBe('');
  });

  test('should render 2x2 sliders', () => {
    sliders.setMatrix(
      {
        id: 'test',
        name: 'A',
        a: 1,
        b: 2,
        c: 3,
        d: 4,
        color: '#3498db',
      },
      false
    );

    expect(() => sliders.render()).not.toThrow();
  });

  test('should render 3x3 sliders', () => {
    sliders.setMatrix(
      {
        id: 'test',
        name: 'M',
        m00: 1,
        m01: 2,
        m02: 3,
        m10: 4,
        m11: 5,
        m12: 6,
        m20: 7,
        m21: 8,
        m22: 9,
        color: '#e74c3c',
      },
      false
    );

    expect(() => sliders.render()).not.toThrow();
  });
});

describe('destroy', () => {
  let container: HTMLElement;
  let sliders: MatrixSliders;

  beforeEach(() => {
    container = document.createElement('div');
    sliders = new MatrixSliders(container);
    sliders.setMatrix(
      {
        id: 'test',
        name: 'A',
        a: 1,
        b: 0,
        c: 0,
        d: 1,
        color: '#3498db',
      },
      false
    );
  });

  test('should clear container', () => {
    sliders.destroy();
    expect(container.innerHTML).toBe('');
  });

  test('should clear sliders map', () => {
    sliders.destroy();
    // After destroy, internal state should be cleared
    expect(sliders.getMatrix()).toBeNull();
  });
});
