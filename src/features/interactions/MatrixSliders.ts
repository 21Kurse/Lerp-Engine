/**
 * MatrixSliders - Draggable Matrix Element Sliders
 *
 * Provides interactive sliders for modifying matrix elements:
 * - 2x2 matrix sliders (a, b, c, d)
 * - 3x3 matrix sliders (9 elements)
 * - Real-time value updates
 * - Min/max bounds with configurable range
 * - Step precision control
 */

import type { Mat2x2 } from "../../lib/math/types";
import type { Matrix3x3 } from "../../types/index";
import { nextMatrixName, MATRIX_COLORS } from "../../types/index";

export interface MatrixSliderConfig {
  showLabels: boolean;
  showValue: boolean;
  showGrid: boolean;
  min: number;
  max: number;
  step: number;
  orientation: "horizontal" | "vertical";
  color: string;
}

export interface MatrixSliderState {
  matrix: Mat2x2 | Matrix3x3;
  type: "2x2" | "3x3";
}

export interface SliderChange {
  element: string;
  oldValue: number;
  newValue: number;
}

export type SliderCallback = (change: SliderChange) => void;

/**
 * MatrixSliders class for interactive matrix manipulation.
 */
export class MatrixSliders {
  private container: HTMLElement | null;
  private sliders: Map<string, HTMLInputElement>;
  private labels: Map<string, HTMLElement>;
  private config: Required<MatrixSliderConfig>;
  private onChange: SliderCallback | null;
  private matrix: Mat2x2 | Matrix3x3 | null;
  private matrixType: "2x2" | "3x3";

  constructor(
    container: HTMLElement | null,
    config?: Partial<MatrixSliderConfig>,
    onChange?: SliderCallback,
  ) {
    this.container = container ?? null;
    this.sliders = new Map();
    this.labels = new Map();
    this.onChange = onChange ?? null;
    this.matrix = null;
    this.matrixType = "2x2";

    this.config = {
      showLabels: config?.showLabels ?? true,
      showValue: config?.showValue ?? true,
      showGrid: config?.showGrid ?? true,
      min: config?.min ?? -5,
      max: config?.max ?? 5,
      step: config?.step ?? 0.1,
      orientation: config?.orientation ?? "horizontal",
      color: config?.color ?? "#3498db",
    };
  }

  /**
   * Set the matrix to edit.
   */
  setMatrix(matrix: Mat2x2 | Matrix3x3, autoRender: boolean = true): void {
    this.matrix = matrix;
    this.matrixType = "m00" in matrix ? "3x3" : "2x2";
    if (autoRender) {
      this.render();
    }
  }

  /**
   * Get the current matrix.
   */
  getMatrix(): Mat2x2 | Matrix3x3 | null {
    return this.matrix;
  }

  /**
   * Update a single element value.
   */
  setElement(element: string, value: number): void {
    if (!this.matrix) return;

    const oldValue = this.matrix[element as keyof typeof this.matrix];
    (this.matrix as any)[element] = value;

    // Update slider UI
    const slider = this.sliders.get(element);
    if (slider) {
      slider.value = String(value);
    }

    // Trigger callback
    if (this.onChange && oldValue !== value) {
      this.onChange({ element, oldValue, newValue: value });
    }
  }

  /**
   * Get element value.
   */
  getElement(element: string): number | undefined {
    if (!this.matrix) return undefined;
    return (this.matrix as any)[element];
  }

  /**
   * Reset all sliders to identity matrix values.
   */
  reset(): void {
    if (this.matrixType === "2x2") {
      this.matrix = {
        id: "identity-2x2",
        name: "I",
        a: 1,
        b: 0,
        c: 0,
        d: 1,
        color: this.config.color,
      };
    } else {
      this.matrix = {
        id: "identity-3x3",
        name: "I",
        m00: 1,
        m01: 0,
        m02: 0,
        m10: 0,
        m11: 1,
        m12: 0,
        m20: 0,
        m21: 0,
        m22: 1,
        color: this.config.color,
      };
    }
    this.render();
  }

  /**
   * Render sliders.
   */
  render(): void {
    if (!this.container || !this.matrix) return;

    this.container.innerHTML = "";
    this.sliders.clear();
    this.labels.clear();

    const wrapper = document.createElement("div");
    wrapper.className = "matrix-sliders";
    wrapper.style.display = "grid";
    wrapper.style.gap = "12px";
    wrapper.style.padding = "16px";
    wrapper.style.backgroundColor = "#f8f9fa";
    wrapper.style.borderRadius = "8px";

    if (this.matrixType === "2x2") {
      this.render2x2Sliders(wrapper);
    } else {
      this.render3x3Sliders(wrapper);
    }

    this.container.appendChild(wrapper);
  }

  /**
   * Render 2x2 matrix sliders.
   */
  private render2x2Sliders(container: HTMLElement): void {
    const matrix = this.matrix as Mat2x2;
    const elements = ["a", "b", "c", "d"] as const;
    const labels = ["a (0,0)", "b (0,1)", "c (1,0)", "d (1,1)"];

    container.style.gridTemplateColumns = "repeat(2, 1fr)";

    elements.forEach((elem, index) => {
      const value = matrix[elem] as number;
      const sliderGroup = this.createSliderGroup(
        elem,
        labels[index],
        value,
        container,
      );
      container.appendChild(sliderGroup);
    });
  }

  /**
   * Render 3x3 matrix sliders.
   */
  private render3x3Sliders(container: HTMLElement): void {
    const matrix = this.matrix as Matrix3x3;
    const elements: Array<keyof Matrix3x3> = [
      "m00",
      "m01",
      "m02",
      "m10",
      "m11",
      "m12",
      "m20",
      "m21",
      "m22",
    ];
    const labels = [
      "m₀₀ (0,0)",
      "m₀₁ (0,1)",
      "m₀₂ (0,2)",
      "m₁₀ (1,0)",
      "m₁₁ (1,1)",
      "m₁₂ (1,2)",
      "m₂₀ (2,0)",
      "m₂₁ (2,1)",
      "m₂₂ (2,2)",
    ];

    container.style.gridTemplateColumns = "repeat(3, 1fr)";

    elements.forEach((elem, index) => {
      const value = matrix[elem] as number;
      const sliderGroup = this.createSliderGroup(
        elem,
        labels[index],
        value,
        container,
      );
      container.appendChild(sliderGroup);
    });
  }

  /**
   * Create a slider group (label + slider + value).
   */
  private createSliderGroup(
    element: string,
    label: string,
    value: number,
    container: HTMLElement,
  ): HTMLElement {
    const group = document.createElement("div");
    group.style.display = "flex";
    group.style.flexDirection = "column";
    group.style.gap = "4px";
    group.style.padding = "8px";
    group.style.backgroundColor = "#fff";
    group.style.borderRadius = "4px";
    group.style.boxShadow = "0 1px 3px rgba(0,0,0,0.1)";

    // Label
    if (this.config.showLabels) {
      const labelEl = document.createElement("span");
      labelEl.textContent = label;
      labelEl.style.fontSize = "12px";
      labelEl.style.color = "#666";
      labelEl.style.fontWeight = "500";
      group.appendChild(labelEl);
    }

    // Slider
    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = String(this.config.min);
    slider.max = String(this.config.max);
    slider.step = String(this.config.step);
    slider.value = String(value);
    slider.style.width = "100%";
    slider.style.accentColor = this.config.color;

    slider.addEventListener("input", (e) => {
      const newValue = parseFloat((e.target as HTMLInputElement).value);
      this.setElement(element, newValue);
    });

    this.sliders.set(element, slider);
    group.appendChild(slider);

    // Value display
    if (this.config.showValue) {
      const valueEl = document.createElement("span");
      valueEl.textContent = value.toFixed(2);
      valueEl.style.fontSize = "14px";
      valueEl.style.color = "#333";
      valueEl.style.fontFamily = "monospace";
      valueEl.style.textAlign = "center";
      this.labels.set(element, valueEl);
      group.appendChild(valueEl);

      // Update value display on change
      slider.addEventListener("input", (e) => {
        valueEl.textContent = parseFloat(
          (e.target as HTMLInputElement).value,
        ).toFixed(2);
      });
    }

    return group;
  }

  /**
   * Get configuration.
   */
  getConfig(): Required<MatrixSliderConfig> {
    return { ...this.config };
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<MatrixSliderConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Set change callback.
   */
  setOnChange(callback: SliderCallback | null): void {
    this.onChange = callback;
  }

  /**
   * Destroy sliders and clean up.
   */
  destroy(): void {
    if (this.container) {
      this.container.innerHTML = "";
    }
    this.sliders.clear();
    this.labels.clear();
    this.onChange = null;
    this.matrix = null;
  }
}

/**
 * Create MatrixSliders instance.
 */
export function createMatrixSliders(
  container: HTMLElement | null,
  config?: Partial<MatrixSliderConfig>,
  onChange?: SliderCallback,
): MatrixSliders {
  return new MatrixSliders(container, config, onChange);
}
