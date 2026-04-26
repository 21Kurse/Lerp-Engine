/**
 * Performance Settings - Toggle System for Expensive Effects
 *
 * Provides a centralized system for managing performance-related settings,
 * allowing users to enable/disable expensive visual effects based on their
 * hardware capabilities and preferences.
 */

export type QualityLevel = 'low' | 'medium' | 'high' | 'ultra';

export interface PerformanceProfile {
  name: string;
  motionBlur: boolean;
  flowField: boolean;
  adaptiveGrid: boolean;
  postProcessing: boolean;
  bloom: boolean;
  chromaticAberration: boolean;
  vignette: boolean;
  gridResolution: number;
  trailLength: number;
  maxFPS: number;
}

export interface PerformanceSettingsConfig {
  quality?: QualityLevel;
  motionBlurEnabled?: boolean;
  flowFieldEnabled?: boolean;
  adaptiveGridEnabled?: boolean;
  postProcessingEnabled?: boolean;
  bloomEnabled?: boolean;
  chromaticAberrationEnabled?: boolean;
  vignetteEnabled?: boolean;
  gridResolution?: number;
  trailLength?: number;
  maxFPS?: number;
  onSettingsChange?: (settings: PerformanceSettingsState) => void;
}

export interface PerformanceSettingsState {
  quality: QualityLevel;
  motionBlur: boolean;
  flowField: boolean;
  adaptiveGrid: boolean;
  postProcessing: boolean;
  bloom: boolean;
  chromaticAberration: boolean;
  vignette: boolean;
  gridResolution: number;
  trailLength: number;
  maxFPS: number;
}

// Predefined quality profiles
export const QUALITY_PROFILES: Record<QualityLevel, PerformanceProfile> = {
  low: {
    name: 'Low',
    motionBlur: false,
    flowField: false,
    adaptiveGrid: true,
    postProcessing: false,
    bloom: false,
    chromaticAberration: false,
    vignette: false,
    gridResolution: 10,
    trailLength: 5,
    maxFPS: 30,
  },
  medium: {
    name: 'Medium',
    motionBlur: true,
    flowField: true,
    adaptiveGrid: true,
    postProcessing: true,
    bloom: false,
    chromaticAberration: false,
    vignette: true,
    gridResolution: 20,
    trailLength: 10,
    maxFPS: 60,
  },
  high: {
    name: 'High',
    motionBlur: true,
    flowField: true,
    adaptiveGrid: true,
    postProcessing: true,
    bloom: true,
    chromaticAberration: false,
    vignette: true,
    gridResolution: 40,
    trailLength: 20,
    maxFPS: 120,
  },
  ultra: {
    name: 'Ultra',
    motionBlur: true,
    flowField: true,
    adaptiveGrid: true,
    postProcessing: true,
    bloom: true,
    chromaticAberration: true,
    vignette: true,
    gridResolution: 80,
    trailLength: 50,
    maxFPS: 999, // Unlimited
  },
};

/**
 * Performance settings manager.
 */
export class PerformanceSettings {
  private state: PerformanceSettingsState;
  private listeners: Set<(settings: PerformanceSettingsState) => void>;
  private fpsCounter: {
    frames: number;
    lastTime: number;
    currentFPS: number;
  };

  constructor(config: PerformanceSettingsConfig = {}) {
    this.listeners = new Set();
    this.fpsCounter = {
      frames: 0,
      lastTime: performance.now(),
      currentFPS: 0,
    };

    // Initialize with profile or custom settings
    const quality = config.quality ?? 'medium';
    const profile = QUALITY_PROFILES[quality];

    this.state = {
      quality,
      motionBlur: config.motionBlurEnabled ?? profile.motionBlur,
      flowField: config.flowFieldEnabled ?? profile.flowField,
      adaptiveGrid: config.adaptiveGridEnabled ?? profile.adaptiveGrid,
      postProcessing: config.postProcessingEnabled ?? profile.postProcessing,
      bloom: config.bloomEnabled ?? profile.bloom,
      chromaticAberration: config.chromaticAberrationEnabled ?? profile.chromaticAberration,
      vignette: config.vignetteEnabled ?? profile.vignette,
      gridResolution: config.gridResolution ?? profile.gridResolution,
      trailLength: config.trailLength ?? profile.trailLength,
      maxFPS: config.maxFPS ?? profile.maxFPS,
    };
  }

  /**
   * Get current settings state.
   */
  getState(): PerformanceSettingsState {
    return { ...this.state };
  }

  /**
   * Set quality preset and update all related settings.
   */
  setQuality(quality: QualityLevel): void {
    const profile = QUALITY_PROFILES[quality];
    this.state = {
      quality,
      motionBlur: profile.motionBlur,
      flowField: profile.flowField,
      adaptiveGrid: profile.adaptiveGrid,
      postProcessing: profile.postProcessing,
      bloom: profile.bloom,
      chromaticAberration: profile.chromaticAberration,
      vignette: profile.vignette,
      gridResolution: profile.gridResolution,
      trailLength: profile.trailLength,
      maxFPS: profile.maxFPS,
    };
    this.notifyChange();
  }

  /**
   * Toggle motion blur.
   */
  setMotionBlur(enabled: boolean): void {
    this.state.motionBlur = enabled;
    this.notifyChange();
  }

  /**
   * Toggle flow field visualization.
   */
  setFlowField(enabled: boolean): void {
    this.state.flowField = enabled;
    this.notifyChange();
  }

  /**
   * Toggle adaptive grid.
   */
  setAdaptiveGrid(enabled: boolean): void {
    this.state.adaptiveGrid = enabled;
    this.notifyChange();
  }

  /**
   * Toggle post-processing effects.
   */
  setPostProcessing(enabled: boolean): void {
    this.state.postProcessing = enabled;
    if (!enabled) {
      this.state.bloom = false;
      this.state.chromaticAberration = false;
      this.state.vignette = false;
    }
    this.notifyChange();
  }

  /**
   * Toggle bloom effect.
   */
  setBloom(enabled: boolean): void {
    this.state.bloom = enabled;
    this.notifyChange();
  }

  /**
   * Toggle chromatic aberration.
   */
  setChromaticAberration(enabled: boolean): void {
    this.state.chromaticAberration = enabled;
    this.notifyChange();
  }

  /**
   * Toggle vignette effect.
   */
  setVignette(enabled: boolean): void {
    this.state.vignette = enabled;
    this.notifyChange();
  }

  /**
   * Set grid resolution.
   */
  setGridResolution(resolution: number): void {
    this.state.gridResolution = Math.max(1, Math.min(100, resolution));
    this.notifyChange();
  }

  /**
   * Set trail length.
   */
  setTrailLength(length: number): void {
    this.state.trailLength = Math.max(1, Math.min(100, length));
    this.notifyChange();
  }

  /**
   * Set max FPS cap.
   */
  setMaxFPS(fps: number): void {
    this.state.maxFPS = Math.max(30, fps);
    this.notifyChange();
  }

  /**
   * Check if a feature is enabled.
   */
  isEnabled(feature: keyof PerformanceSettingsState): boolean {
    const value = this.state[feature];
    return typeof value === 'boolean' ? value : false;
  }

  /**
   * Get value for a setting.
   */
  getValue<K extends keyof PerformanceSettingsState>(setting: K): PerformanceSettingsState[K] {
    return this.state[setting];
  }

  /**
   * Add listener for settings changes.
   */
  onChange(callback: (settings: PerformanceSettingsState) => void): () => void {
    this.listeners.add(callback);
    // Return unsubscribe function
    return () => this.listeners.delete(callback);
  }

  /**
   * Notify listeners of changes.
   */
  private notifyChange(): void {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  /**
   * Record a frame for FPS counting.
   */
  recordFrame(): number {
    this.fpsCounter.frames++;
    const now = performance.now();
    const elapsed = now - this.fpsCounter.lastTime;

    // Update FPS every second
    if (elapsed >= 1000) {
      this.fpsCounter.currentFPS = Math.round(
        (this.fpsCounter.frames * 1000) / elapsed
      );
      this.fpsCounter.frames = 0;
      this.fpsCounter.lastTime = now;
    }

    return this.fpsCounter.currentFPS;
  }

  /**
   * Get current FPS.
   */
  getFPS(): number {
    return this.fpsCounter.currentFPS;
  }

  /**
   * Check if frame should be skipped based on FPS cap.
   */
  shouldSkipFrame(): boolean {
    if (this.state.maxFPS <= 0) return false;
    return this.fpsCounter.currentFPS > this.state.maxFPS;
  }

  /**
   * Get recommended settings based on performance.
   */
  getRecommendedSettings(): Partial<PerformanceSettingsState> {
    // Simple heuristic based on device memory and hardware concurrency
    const memory = (navigator as any).deviceMemory || 4;
    const cores = navigator.hardwareConcurrency || 4;

    const score = memory * cores;

    if (score < 16) {
      return { quality: 'low' };
    } else if (score < 32) {
      return { quality: 'medium' };
    } else if (score < 64) {
      return { quality: 'high' };
    } else {
      return { quality: 'ultra' };
    }
  }

  /**
   * Apply recommended settings.
   */
  applyRecommended(): void {
    const recommended = this.getRecommendedSettings();
    if (recommended.quality) {
      this.setQuality(recommended.quality);
    }
  }

  /**
   * Reset to default (medium) settings.
   */
  reset(): void {
    this.setQuality('medium');
  }

  /**
   * Export settings as JSON.
   */
  toJSON(): string {
    return JSON.stringify(this.state, null, 2);
  }

  /**
   * Import settings from JSON.
   */
  fromJSON(json: string): void {
    try {
      const imported = JSON.parse(json);
      this.state = { ...this.state, ...imported };
      this.notifyChange();
    } catch (e) {
      console.warn('Failed to import performance settings:', e);
    }
  }
}

/**
 * Create performance settings instance.
 */
export function createPerformanceSettings(
  config?: PerformanceSettingsConfig
): PerformanceSettings {
  return new PerformanceSettings(config);
}
