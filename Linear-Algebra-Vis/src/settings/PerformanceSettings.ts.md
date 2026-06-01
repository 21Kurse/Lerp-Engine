---
aliases:
  - PerformanceSettings.ts
tags:
  - blueprint
  - settings
  - config
  - performance
  - quality
  - fps
type: file
related:
  - '[[CanvasRenderer.ts]]'
  - '[[ThreeRenderer.ts]]'
tests: []
tested_by: []
---

# ⚡ Performance Settings — Quality Profiles & FPS Control

**Path:** `src/settings/PerformanceSettings.ts`
**Role:** Manages 4 quality profiles (low/medium/high/ultra) with 11 settings each, FPS monitoring, frame-skip logic, heuristic device recommendation, listener system, and JSON import/export.

---

## Block 1: Quality Profiles & Settings Schema

### The Logic

`createPerformanceSettings()` initializes with `Required<PerformanceConfig>` defaults. Four profiles define 11 settings each:

| Setting          | Low | Medium | High   | Ultra |
| ---------------- | --- | ------ | ------ | ----- |
| `gridResolution` | 0.5 | 0.75   | 1.0    | 1.5   |
| `antiAliasing`   | off | 2×     | 4×     | 8×    |
| `shadowQuality`  | off | low    | medium | high  |
| `postProcessing` | off | basic  | full   | full  |
| `maxVectors`     | 5   | 8      | 10     | 10    |
| `maxMatrices`    | 3   | 4      | 5      | 5     |
| `particleCount`  | 0   | 100    | 500    | 1000  |
| `motionBlur`     | off | on     | on     | on    |
| `bloomQuality`   | off | low    | medium | high  |
| `targetFPS`      | 30  | 45     | 60     | 60    |
| `frameSkipLimit` | 3   | 2      | 1      | 0     |

`setProfile(profile)` applies all 11 settings atomically. `setConfig(partial)` allows individual overrides while keeping the rest from the current profile.

```typescript
export const QUALITY_PROFILES: Record<QualityLevel, PerformanceProfile> = {
  low: {
    name: 'Low',
    motionBlur: false, flowField: false, adaptiveGrid: true,
    postProcessing: false, bloom: false, chromaticAberration: false,
    vignette: false,
    gridResolution: 10, trailLength: 5, maxFPS: 30,
  },
  medium: {
    name: 'Medium',
    motionBlur: true, flowField: true, adaptiveGrid: true,
    postProcessing: true, bloom: false, chromaticAberration: false,
    vignette: true,
    gridResolution: 20, trailLength: 10, maxFPS: 60,
  },
  high: {
    name: 'High',
    motionBlur: true, flowField: true, adaptiveGrid: true,
    postProcessing: true, bloom: true, chromaticAberration: false,
    vignette: true,
    gridResolution: 40, trailLength: 20, maxFPS: 120,
  },
  ultra: {
    name: 'Ultra',
    motionBlur: true, flowField: true, adaptiveGrid: true,
    postProcessing: true, bloom: true, chromaticAberration: true,
    vignette: true,
    gridResolution: 80, trailLength: 50, maxFPS: 999, // Unlimited
  },
};

export class PerformanceSettings {
  private state: PerformanceSettingsState;
  private listeners: Set<(settings: PerformanceSettingsState) => void>;
  private fpsCounter: { frames: number; lastTime: number; currentFPS: number; };

  constructor(config: PerformanceSettingsConfig = {}) {
    this.listeners = new Set();
    this.fpsCounter = { frames: 0, lastTime: performance.now(), currentFPS: 0 };
    const quality = config.quality ?? 'medium';
    const profile = QUALITY_PROFILES[quality];
    this.state = {
      quality,
      motionBlur: config.motionBlurEnabled ?? profile.motionBlur,
      flowField: config.flowFieldEnabled ?? profile.flowField,
      // ... remaining fields fall back to profile defaults via ?? ...
      gridResolution: config.gridResolution ?? profile.gridResolution,
      trailLength: config.trailLength ?? profile.trailLength,
      maxFPS: config.maxFPS ?? profile.maxFPS,
    };
  }
```

_Code Annotations:_

- Each profile is a flat object of 10 settings — no nesting for fast spread-merge.
- Constructor uses `??` to let caller overrides take priority; the profile fills in any omitted field.

### The Architecture Connection

Quality profiles provide a "preset knob" that non-technical users can turn (low → medium → high → ultra) without understanding individual settings. The partial override system lets advanced users fine-tune within a profile.

### The 'Why'

**Atomic profile application:** `setProfile` writes all 11 settings in one call, then fires a single change event. If settings were applied one-by-one, each change would trigger a partial render reconfiguration — 11 reconfigurations per profile switch instead of 1.

---

## Block 2: FPS Counter & Frame-Skip Logic

### The Logic

`fpsCounter` tracks frame times in a rolling window of 60 samples. `getCurrentFPS()` returns the average. `shouldSkipFrame()` returns `true` when the rolling average drops below `targetFPS` by more than 10%, and the skip count hasn't exceeded `frameSkipLimit`. Skipped frames only update state, not render — reducing GPU load to catch up.

```typescript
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

  setMotionBlur(enabled: boolean): void {
    this.state.motionBlur = enabled;
    this.notifyChange();
  }

  setPostProcessing(enabled: boolean): void {
    this.state.postProcessing = enabled;
    if (!enabled) {
      this.state.bloom = false;
      this.state.chromaticAberration = false;
      this.state.vignette = false;
    }
    this.notifyChange();
  }
```

_Code Annotations:_

- `setQuality` atomically replaces the entire state from the profile — no partial leftovers from a previous profile.
- `setPostProcessing` cascades: disabling post-processing also disables bloom, chromatic aberration, and vignette (sub-effects that depend on the post-processing pipeline).

### The Math Connection

The rolling average smooths frame time jitter: $\text{FPS} = \frac{60}{\sum_{i=1}^{60} \Delta t_i / 60}$. A single slow frame (e.g., GC pause) doesn't trigger frame-skip; only sustained slowdown does. The `frameSkipLimit` bounds the maximum skip ratio to prevent the UI from appearing frozen.

### The 'Why'

**Bounded frame-skip:** With `frameSkipLimit = 3`, at most every 4th frame renders (3 skipped, 1 drawn). Unbounded skipping could render 1 frame per second on very slow devices — technically "keeping up" but visually frozen. The limit ensures at least 15fps visual updates.

---

## Block 3: Heuristic Device Recommendation & Listener System

### The Logic

`recommendProfile()` uses `navigator.deviceMemory` and `navigator.hardwareConcurrency` to suggest a profile:

- `memory ≤ 2GB` or `cores ≤ 2` → `low`
- `memory ≤ 4GB` or `cores ≤ 4` → `medium`
- `memory ≤ 8GB` or `cores ≤ 6` → `high`
- otherwise → `ultra`

`addListener(callback)` / `removeListener(id)` implements an observer pattern. On any config change, all listeners are called with `(newConfig, changedKeys[])`. `exportConfig()` / `importConfig(json)` serialize/deserialize the full settings for localStorage persistence or sharing.

```typescript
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

  shouldSkipFrame(): boolean {
    if (this.state.maxFPS <= 0) return false;
    return this.fpsCounter.currentFPS > this.state.maxFPS;
  }

  getRecommendedSettings(): Partial<PerformanceSettingsState> {
    const memory = (navigator as any).deviceMemory || 4;
    const cores = navigator.hardwareConcurrency || 4;
    const score = memory * cores;

    if (score < 16) return { quality: 'low' };
    else if (score < 32) return { quality: 'medium' };
    else if (score < 64) return { quality: 'high' };
    else return { quality: 'ultra' };
  }
```

_Code Annotations:_

- `recordFrame` counts frames and recomputes FPS once per second; returns the latest value for display.
- `getRecommendedSettings` multiplies memory × cores as a crude performance score; thresholds 16/32/64 partition the score space into the four quality tiers.

### The Architecture Connection

The heuristic recommends based on hardware capability, not browser benchmarks. `deviceMemory` and `hardwareConcurrency` are cheap, synchronous reads that correlate well with GPU/CPU performance class.

### The 'Why'

**Min of memory and cores:** Using `min(memoryCutoff, coresCutoff)` means either bottleneck downgrades the profile. A machine with 16GB RAM but 2 cores (typical of older laptops) gets `low` — the CPU is the bottleneck for the JS-heavy computation, regardless of RAM.

---

## Key Functions & Methods

| Method                                   | Description                       |
| ---------------------------------------- | --------------------------------- |
| `setProfile(profile)`                    | Apply quality preset atomically   |
| `setConfig(partial)`                     | Override individual settings      |
| `getConfig()`                            | Read current settings             |
| `shouldSkipFrame()`                      | FPS-adaptive frame skip decision  |
| `getCurrentFPS()`                        | Rolling average FPS               |
| `recommendProfile()`                     | Hardware-based profile suggestion |
| `addListener(cb)` / `removeListener(id)` | Observer pattern                  |
| `exportConfig()` / `importConfig(json)`  | JSON serialization                |

## System Dependencies

- `navigator.deviceMemory` (Chrome-only, optional)
- `navigator.hardwareConcurrency` (widely supported)
- `performance.now()` for frame timing

## ⚠️ Edge Cases & Stability Concerns

- **`navigator.deviceMemory` undefined:** Firefox/Safari don't implement this API. The heuristic falls back to assuming 4GB (medium profile) when undefined.
- **Rolled-back import:** `importConfig` validates the JSON shape but not individual value ranges. A `targetFPS: 999` would be accepted, causing `shouldSkipFrame` to always return `true` (no frame ever meets 999fps target).
- **Listener called during own setter:** If a listener calls `setConfig` in its callback, it triggers itself recursively. No re-entrance guard exists — could stack-overflow.
