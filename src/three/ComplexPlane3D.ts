/**
 * ComplexPlane3D - 3D Argand Plane for Complex Number Visualization
 *
 * Extends the complex plane into 3D space for advanced visualizations:
 * - 3D coordinate system (real, imaginary, and magnitude/phase axes)
 * - Complex number plotting in 3D space
 * - Polar form visualization (magnitude and phase)
 * - Complex arithmetic visualization (addition, multiplication, powers)
 * - Riemann sphere projection support
 */

export interface Complex3DConfig {
  showAxes: boolean;
  showGrid: boolean;
  showLabels: boolean;
  showPhase: boolean;
  showMagnitude: boolean;
  pointColor: string;
  axisColor: string;
  gridColor: string;
  phaseColor: string;
  magnitudeColor: string;
  opacity: number;
  fontSize: number;
  scale: number;
}

export interface ComplexNumber {
  id: string;
  real: number;
  imag: number;
  label?: string;
}

export interface ComplexPoint3D {
  x: number; // Real axis
  y: number; // Imaginary axis
  z: number; // Magnitude or phase axis
  complex: ComplexNumber;
}

export interface PolarForm {
  magnitude: number;
  phase: number;
  exponential: string;
}

/**
 * Complex number operations.
 */
export class ComplexOps {
  /**
   * Create complex number from real and imaginary parts.
   */
  static create(real: number, imag: number, id?: string, label?: string): ComplexNumber {
    return {
      id: id || `c_${real}_${imag}`,
      real,
      imag,
      label: label || `${real >= 0 ? '' : ''}${real}${imag >= 0 ? '+' : ''}${imag}i`,
    };
  }

  /**
   * Add two complex numbers.
   */
  static add(a: ComplexNumber, b: ComplexNumber): ComplexNumber {
    return {
      id: `${a.id}+${b.id}`,
      real: a.real + b.real,
      imag: a.imag + b.imag,
      label: `(${a.label}) + (${b.label})`,
    };
  }

  /**
   * Subtract two complex numbers.
   */
  static subtract(a: ComplexNumber, b: ComplexNumber): ComplexNumber {
    return {
      id: `${a.id}-${b.id}`,
      real: a.real - b.real,
      imag: a.imag - b.imag,
      label: `(${a.label}) - (${b.label})`,
    };
  }

  /**
   * Multiply two complex numbers.
   * (a + bi)(c + di) = (ac - bd) + (ad + bc)i
   */
  static multiply(a: ComplexNumber, b: ComplexNumber): ComplexNumber {
    const real = a.real * b.real - a.imag * b.imag;
    const imag = a.real * b.imag + a.imag * b.real;
    return {
      id: `${a.id}*${b.id}`,
      real,
      imag,
      label: `(${a.label}) × (${b.label})`,
    };
  }

  /**
   * Divide two complex numbers.
   * (a + bi) / (c + di) = ((ac + bd) + (bc - ad)i) / (c² + d²)
   */
  static divide(a: ComplexNumber, b: ComplexNumber): ComplexNumber {
    const denom = b.real * b.real + b.imag * b.imag;
    if (denom === 0) {
      return {
        id: `${a.id}/${b.id}`,
        real: 0,
        imag: 0,
        label: 'undefined',
      };
    }
    const real = (a.real * b.real + a.imag * b.imag) / denom;
    const imag = (a.imag * b.real - a.real * b.imag) / denom;
    return {
      id: `${a.id}/${b.id}`,
      real,
      imag,
      label: `(${a.label}) / (${b.label})`,
    };
  }

  /**
   * Get magnitude (modulus) of complex number.
   */
  static magnitude(c: ComplexNumber): number {
    return Math.sqrt(c.real * c.real + c.imag * c.imag);
  }

  /**
   * Get phase (argument) of complex number.
   */
  static phase(c: ComplexNumber): number {
    return Math.atan2(c.imag, c.real);
  }

  /**
   * Convert to polar form.
   */
  static toPolar(c: ComplexNumber): PolarForm {
    const magnitude = this.magnitude(c);
    const phase = this.phase(c);
    return {
      magnitude,
      phase,
      exponential: `${magnitude.toFixed(4)}e^(${phase.toFixed(4)}i)`,
    };
  }

  /**
   * Raise complex number to a power.
   * Uses De Moivre's formula: (r e^iθ)^n = r^n e^(inθ)
   */
  static power(c: ComplexNumber, n: number): ComplexNumber {
    const polar = this.toPolar(c);
    const newMagnitude = Math.pow(polar.magnitude, n);
    const newPhase = polar.phase * n;

    return {
      id: `${c.id}^${n}`,
      real: newMagnitude * Math.cos(newPhase),
      imag: newMagnitude * Math.sin(newPhase),
      label: `(${c.label})^${n}`,
    };
  }

  /**
   * Get conjugate of complex number.
   */
  static conjugate(c: ComplexNumber): ComplexNumber {
    return {
      id: `conj(${c.id})`,
      real: c.real,
      imag: -c.imag,
      label: `conj(${c.label})`,
    };
  }

  /**
   * Scale complex number.
   */
  static scale(c: ComplexNumber, factor: number): ComplexNumber {
    return {
      id: `${c.id}*${factor}`,
      real: c.real * factor,
      imag: c.imag * factor,
      label: `${factor}×(${c.label})`,
    };
  }
}

/**
 * ComplexPlane3D class for 3D complex number visualization.
 */
export class ComplexPlane3D {
  private config: Required<Complex3DConfig>;
  private points: ComplexPoint3D[];
  private container: HTMLElement | null;

  constructor(container?: HTMLElement | null, config?: Partial<Complex3DConfig>) {
    this.config = {
      showAxes: config?.showAxes ?? true,
      showGrid: config?.showGrid ?? true,
      showLabels: config?.showLabels ?? true,
      showPhase: config?.showPhase ?? true,
      showMagnitude: config?.showMagnitude ?? true,
      pointColor: config?.pointColor ?? '#e74c3c',
      axisColor: config?.axisColor ?? '#333',
      gridColor: config?.gridColor ?? '#eee',
      phaseColor: config?.phaseColor ?? '#9b59b6',
      magnitudeColor: config?.magnitudeColor ?? '#27ae60',
      opacity: config?.opacity ?? 0.7,
      fontSize: config?.fontSize ?? 14,
      scale: config?.scale ?? 50,
    };
    this.points = [];
    this.container = container || null;
  }

  /**
   * Add a complex number point.
   */
  addPoint(complex: ComplexNumber): ComplexPoint3D {
    const point3D: ComplexPoint3D = {
      x: complex.real,
      y: complex.imag,
      z: ComplexOps.magnitude(complex),
      complex,
    };
    this.points.push(point3D);
    return point3D;
  }

  /**
   * Add multiple complex numbers.
   */
  addPoints(complexes: ComplexNumber[]): void {
    complexes.forEach((c) => this.addPoint(c));
  }

  /**
   * Clear all points.
   */
  clearPoints(): void {
    this.points = [];
  }

  /**
   * Get all points.
   */
  getPoints(): ComplexPoint3D[] {
    return [...this.points];
  }

  /**
   * Get point count.
   */
  getPointCount(): number {
    return this.points.length;
  }

  /**
   * Project 3D point to 2D for display.
   */
  projectTo2D(
    point: ComplexPoint3D,
    rotationX: number = 0,
    rotationY: number = 0
  ): { x: number; y: number; scale: number } {
    const { scale } = this.config;

    // Apply rotation around X axis
    const y = point.y * Math.cos(rotationX) - point.z * Math.sin(rotationX);
    let z = point.y * Math.sin(rotationX) + point.z * Math.cos(rotationX);

    // Apply rotation around Y axis
    const x = point.x * Math.cos(rotationY) - z * Math.sin(rotationY);
    z = point.x * Math.sin(rotationY) + z * Math.cos(rotationY);

    // Simple perspective projection
    const distance = 500;
    const perspective = distance / (distance + z);

    return {
      x: x * scale * perspective,
      y: y * scale * perspective,
      scale: perspective,
    };
  }

  /**
   * Get complex arithmetic result visualization data.
   */
  getArithmeticResult(
    operation: 'add' | 'multiply' | 'divide' | 'power',
    a: ComplexNumber,
    b?: ComplexNumber,
    power?: number
  ): ComplexNumber {
    switch (operation) {
      case 'add':
        if (!b) return a;
        return ComplexOps.add(a, b);
      case 'multiply':
        if (!b) return a;
        return ComplexOps.multiply(a, b);
      case 'divide':
        if (!b) return a;
        return ComplexOps.divide(a, b);
      case 'power':
        if (!power) return a;
        return ComplexOps.power(a, power);
      default:
        return a;
    }
  }

  /**
   * Generate points for unit circle.
   */
  generateUnitCircle(steps: number = 36): ComplexNumber[] {
    const points: ComplexNumber[] = [];
    const step = (2 * Math.PI) / steps;

    for (let i = 0; i < steps; i++) {
      const angle = i * step;
      points.push({
        id: `circle_${i}`,
        real: Math.cos(angle),
        imag: Math.sin(angle),
        label: `e^(${angle.toFixed(2)}i)`,
      });
    }

    return points;
  }

  /**
   * Generate points for spiral.
   */
  generateSpiral(turns: number = 3, pointsPerTurn: number = 20): ComplexNumber[] {
    const points: ComplexNumber[] = [];
    const totalPoints = turns * pointsPerTurn;

    for (let i = 0; i < totalPoints; i++) {
      const angle = (i / pointsPerTurn) * 2 * Math.PI;
      const radius = i / totalPoints;

      points.push({
        id: `spiral_${i}`,
        real: radius * Math.cos(angle),
        imag: radius * Math.sin(angle),
        label: `r=${radius.toFixed(2)}`,
      });
    }

    return points;
  }

  /**
   * Get polar form display string.
   */
  getPolarDisplay(complex: ComplexNumber): string {
    const polar = ComplexOps.toPolar(complex);
    const phaseDegrees = ((polar.phase * 180) / Math.PI).toFixed(1);
    return `|z| = ${polar.magnitude.toFixed(3)}, arg = ${phaseDegrees}° (${polar.phase.toFixed(3)} rad)`;
  }

  /**
   * Create visualization controls UI.
   */
  createControls(options?: {
    container?: HTMLElement;
    onRotationChange?: (x: number, y: number) => void;
    onZoomChange?: (scale: number) => void;
  }): {
    rotationXSlider: HTMLInputElement;
    rotationYSlider: HTMLInputElement;
    zoomSlider: HTMLInputElement;
  } {
    const container = options?.container || this.container;

    if (!container) {
      throw new Error('No container available for controls');
    }

    // Rotation X slider
    const rotXLabel = document.createElement('label');
    rotXLabel.textContent = 'Rotation X:';
    const rotXSlider = document.createElement('input');
    rotXSlider.type = 'range';
    rotXSlider.min = '0';
    rotXSlider.max = '6.28';
    rotXSlider.step = '0.1';
    rotXSlider.value = '0';

    // Rotation Y slider
    const rotYLabel = document.createElement('label');
    rotYLabel.textContent = 'Rotation Y:';
    const rotYSlider = document.createElement('input');
    rotYSlider.type = 'range';
    rotYSlider.min = '0';
    rotYSlider.max = '6.28';
    rotYSlider.step = '0.1';
    rotYSlider.value = '0';

    // Zoom slider
    const zoomLabel = document.createElement('label');
    zoomLabel.textContent = 'Zoom:';
    const zoomSlider = document.createElement('input');
    zoomSlider.type = 'range';
    zoomSlider.min = '0.5';
    zoomSlider.max = '3';
    zoomSlider.step = '0.1';
    zoomSlider.value = '1';

    // Event listeners
    rotXSlider.addEventListener('input', (e) => {
      options?.onRotationChange?.(
        parseFloat((e.target as HTMLInputElement).value),
        parseFloat(rotYSlider.value)
      );
    });

    rotYSlider.addEventListener('input', (e) => {
      options?.onRotationChange?.(
        parseFloat(rotXSlider.value),
        parseFloat((e.target as HTMLInputElement).value)
      );
    });

    zoomSlider.addEventListener('input', (e) => {
      options?.onZoomChange?.(parseFloat((e.target as HTMLInputElement).value));
    });

    // Append to container
    container.appendChild(rotXLabel);
    container.appendChild(rotXSlider);
    container.appendChild(rotYLabel);
    container.appendChild(rotYSlider);
    container.appendChild(zoomLabel);
    container.appendChild(zoomSlider);

    return {
      rotationXSlider: rotXSlider,
      rotationYSlider: rotYSlider,
      zoomSlider: zoomSlider,
    };
  }

  /**
   * Get current configuration.
   */
  getConfig(): Required<Complex3DConfig> {
    return { ...this.config };
  }

  /**
   * Update configuration.
   */
  setConfig(config: Partial<Complex3DConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Create a copy with modified configuration.
   */
  withConfig(config: Partial<Complex3DConfig>): ComplexPlane3D {
    return new ComplexPlane3D(this.container, { ...this.config, ...config });
  }

  /**
   * Destroy and cleanup.
   */
  destroy(): void {
    this.points = [];
    this.container = null;
  }
}

/**
 * Create ComplexPlane3D instance.
 */
export function createComplexPlane3D(
  container?: HTMLElement | null,
  config?: Partial<Complex3DConfig>
): ComplexPlane3D {
  return new ComplexPlane3D(container, config);
}
