/**
 * Tests for PerformanceSettings - Toggle System
 */
import {
  PerformanceSettings,
  createPerformanceSettings,
  QUALITY_PROFILES,
  QualityLevel,
  PerformanceSettingsState,
} from '../../src/settings/PerformanceSettings';

describe('PerformanceSettings', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should create instance', () => {
    expect(settings).toBeInstanceOf(PerformanceSettings);
  });

  test('should create via factory function', () => {
    const factorySettings = createPerformanceSettings();
    expect(factorySettings).toBeInstanceOf(PerformanceSettings);
  });

  test('should initialize with medium quality by default', () => {
    const state = settings.getState();
    expect(state.quality).toBe('medium');
  });

  test('should initialize with custom quality', () => {
    settings = new PerformanceSettings({ quality: 'high' });
    expect(settings.getState().quality).toBe('high');
  });
});

describe('setQuality', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should set low quality profile', () => {
    settings.setQuality('low');
    const state = settings.getState();

    expect(state.quality).toBe('low');
    expect(state.motionBlur).toBe(false);
    expect(state.maxFPS).toBe(30);
  });

  test('should set high quality profile', () => {
    settings.setQuality('high');
    const state = settings.getState();

    expect(state.quality).toBe('high');
    expect(state.motionBlur).toBe(true);
    expect(state.bloom).toBe(true);
  });

  test('should set ultra quality profile', () => {
    settings.setQuality('ultra');
    const state = settings.getState();

    expect(state.quality).toBe('ultra');
    expect(state.chromaticAberration).toBe(true);
    expect(state.trailLength).toBe(50);
  });
});

describe('toggle methods', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should toggle motion blur', () => {
    settings.setMotionBlur(true);
    expect(settings.getState().motionBlur).toBe(true);

    settings.setMotionBlur(false);
    expect(settings.getState().motionBlur).toBe(false);
  });

  test('should toggle flow field', () => {
    settings.setFlowField(true);
    expect(settings.getState().flowField).toBe(true);
  });

  test('should toggle adaptive grid', () => {
    settings.setAdaptiveGrid(false);
    expect(settings.getState().adaptiveGrid).toBe(false);
  });

  test('should toggle post processing', () => {
    settings.setPostProcessing(true);
    expect(settings.getState().postProcessing).toBe(true);
  });

  test('should toggle bloom', () => {
    settings.setBloom(true);
    expect(settings.getState().bloom).toBe(true);
  });

  test('should toggle chromatic aberration', () => {
    settings.setChromaticAberration(true);
    expect(settings.getState().chromaticAberration).toBe(true);
  });

  test('should toggle vignette', () => {
    settings.setVignette(true);
    expect(settings.getState().vignette).toBe(true);
  });
});

describe('setPostProcessing', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should disable all post-processing effects when turned off', () => {
    settings.setBloom(true);
    settings.setChromaticAberration(true);
    settings.setVignette(true);

    settings.setPostProcessing(false);

    const state = settings.getState();
    expect(state.bloom).toBe(false);
    expect(state.chromaticAberration).toBe(false);
    expect(state.vignette).toBe(false);
  });
});

describe('setGridResolution', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should set grid resolution', () => {
    settings.setGridResolution(50);
    expect(settings.getState().gridResolution).toBe(50);
  });

  test('should clamp to minimum', () => {
    settings.setGridResolution(-10);
    expect(settings.getState().gridResolution).toBe(1);
  });

  test('should clamp to maximum', () => {
    settings.setGridResolution(200);
    expect(settings.getState().gridResolution).toBe(100);
  });
});

describe('setTrailLength', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should set trail length', () => {
    settings.setTrailLength(30);
    expect(settings.getState().trailLength).toBe(30);
  });

  test('should clamp to minimum', () => {
    settings.setTrailLength(-5);
    expect(settings.getState().trailLength).toBe(1);
  });

  test('should clamp to maximum', () => {
    settings.setTrailLength(200);
    expect(settings.getState().trailLength).toBe(100);
  });
});

describe('setMaxFPS', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should set max FPS', () => {
    settings.setMaxFPS(144);
    expect(settings.getState().maxFPS).toBe(144);
  });

  test('should clamp to minimum 30', () => {
    settings.setMaxFPS(10);
    expect(settings.getState().maxFPS).toBe(30);
  });
});

describe('isEnabled', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should return true for enabled features', () => {
    settings.setMotionBlur(true);
    expect(settings.isEnabled('motionBlur')).toBe(true);
  });

  test('should return false for disabled features', () => {
    settings.setMotionBlur(false);
    expect(settings.isEnabled('motionBlur')).toBe(false);
  });
});

describe('getValue', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should return numeric values', () => {
    settings.setGridResolution(60);
    expect(settings.getValue('gridResolution')).toBe(60);
  });

  test('should return boolean values', () => {
    settings.setMotionBlur(true);
    expect(settings.getValue('motionBlur')).toBe(true);
  });
});

describe('onChange listener', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should notify on settings change', () => {
    const callback = jest.fn();
    settings.onChange(callback);

    settings.setMotionBlur(true);

    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({
        motionBlur: true,
      })
    );
  });

  test('should return unsubscribe function', () => {
    const callback = jest.fn();
    const unsubscribe = settings.onChange(callback);

    settings.setMotionBlur(true);
    expect(callback).toHaveBeenCalledTimes(1);

    unsubscribe();

    settings.setMotionBlur(false);
    expect(callback).toHaveBeenCalledTimes(1); // Should not be called again
  });
});

describe('recordFrame and FPS', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should record frame and update FPS', () => {
    const fps = settings.recordFrame();
    expect(typeof fps).toBe('number');
  });

  test('should return current FPS', () => {
    settings.recordFrame();
    const fps = settings.getFPS();
    expect(typeof fps).toBe('number');
  });
});

describe('shouldSkipFrame', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should not skip frame when under cap', () => {
    settings.setMaxFPS(60);
    // Initial FPS is 0, so should not skip
    expect(settings.shouldSkipFrame()).toBe(false);
  });
});

describe('reset', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should reset to medium quality', () => {
    settings.setQuality('ultra');
    settings.reset();

    expect(settings.getState().quality).toBe('medium');
  });
});

describe('toJSON and fromJSON', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should export settings as JSON', () => {
    settings.setQuality('high');
    const json = settings.toJSON();

    expect(json).toContain('"quality": "high"');
    expect(json).toContain('"motionBlur": true');
  });

  test('should import settings from JSON', () => {
    const json = JSON.stringify({
      quality: 'ultra',
      motionBlur: false,
      trailLength: 25,
    });

    settings.fromJSON(json);

    expect(settings.getState().quality).toBe('ultra');
    expect(settings.getState().motionBlur).toBe(false);
    expect(settings.getState().trailLength).toBe(25);
  });

  test('should handle invalid JSON gracefully', () => {
    expect(() => settings.fromJSON('invalid json')).not.toThrow();
  });
});

describe('QUALITY_PROFILES', () => {
  test('should contain all quality levels', () => {
    expect(QUALITY_PROFILES.low).toBeDefined();
    expect(QUALITY_PROFILES.medium).toBeDefined();
    expect(QUALITY_PROFILES.high).toBeDefined();
    expect(QUALITY_PROFILES.ultra).toBeDefined();
  });

  test('low profile should have minimal effects', () => {
    const low = QUALITY_PROFILES.low;
    expect(low.motionBlur).toBe(false);
    expect(low.bloom).toBe(false);
    expect(low.maxFPS).toBe(30);
  });

  test('ultra profile should have all effects', () => {
    const ultra = QUALITY_PROFILES.ultra;
    expect(ultra.motionBlur).toBe(true);
    expect(ultra.bloom).toBe(true);
    expect(ultra.chromaticAberration).toBe(true);
  });
});

describe('getRecommendedSettings', () => {
  let settings: PerformanceSettings;

  beforeEach(() => {
    settings = new PerformanceSettings();
  });

  test('should return recommended settings', () => {
    const recommended = settings.getRecommendedSettings();
    expect(recommended).toHaveProperty('quality');
  });
});

describe('PerformanceSettingsState interface', () => {
  test('should contain all state properties', () => {
    const state: PerformanceSettingsState = {
      quality: 'high',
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
    };

    expect(state.quality).toBe('high');
    expect(state.motionBlur).toBe(true);
    expect(state.gridResolution).toBe(40);
  });
});
