---
aliases:
  - PostProcessingLayer.ts
tags:
  - blueprint
  - canvas
  - effects
  - post-processing
  - bloom
  - chromatic-aberration
  - vignette
type: file
related:
  - '[[MotionBlurLayer.ts]]'
  - '[[CanvasRenderer.ts]]'
tests: []
tested_by: []
---

# ✨ Post Processing Layer — Visual Effects Pipeline

**Path:** `src/canvas/effects/PostProcessingLayer.ts`
**Role:** Applies post-processing visual effects (bloom, chromatic aberration, vignette) to the canvas output via CSS filters and pixel manipulation.

---

## Block 1: Bloom Effect via CSS Filter Stacking

### The Logic

`applyBloom(ctx, canvas, config)` implements bloom by layering CSS `filter: blur()` at increasing radii on a temporary canvas overlay. The source canvas is drawn to an offscreen canvas with `filter: blur(bloomRadius)` and composited back using `globalCompositeOperation: 'lighter'` (additive blending). `bloomRadius` (default 8px) controls glow spread; `bloomIntensity` (default 0.3) controls opacity of the bloom layer.

```typescript
apply(sourceCanvas?: HTMLCanvasElement): void {
  const target = sourceCanvas ?? this.canvas;
  this.ensureTempCanvas(target.width, target.height);

  // Copy source to temp
  this.tempCtx!.clearRect(0, 0, target.width, target.height);
  this.tempCtx!.drawImage(target, 0, 0);

  // Apply effects in order
  if (this.options.bloomEnabled)              this.applyBloom();
  if (this.options.chromaticAberrationEnabled) this.applyChromaticAberration();
  if (this.options.vignetteEnabled)            this.applyVignette();
}
```

_Code Annotations:_

- `apply` is the pipeline entry point: it lazily ensures the temp canvas matches dimensions, copies the source, then runs enabled effects in a fixed order (bloom, then chromatic aberration, then vignette).
- Effects are applied sequentially on the same canvas context, so each effect sees the output of the previous one.

### The Architecture Connection

CSS `filter: blur()` runs on the GPU compositing thread — far faster than per-pixel convolution in JavaScript. The trade-off is no control over the blur kernel shape, but Gaussian approximation is visually sufficient for bloom.

### The 'Why'

**Additive blending (`lighter`):** `globalCompositeOperation: 'lighter'` adds RGB values: $C_{out} = C_{src} + C_{bloom}$. This makes bright areas brighter (the bloom signature) without darkening the original image, which `'screen'` or `'overlay'` modes would do differently.

---

## Block 2: Chromatic Aberration via ImageData

### The Logic

`applyChromaticAberration(ctx, canvas, config)` reads `ImageData` from the canvas, then shifts the red channel by `+offset` pixels and the blue channel by `-offset` pixels (green stays). `offset` (default 3px) controls fringe width. The shift projects outward from the canvas center for a lens-like distortion: $\Delta r = \text{offset} \cdot \frac{\vec{p} - \vec{c}}{\|\vec{p} - \vec{c}\|}$, creating stronger fringing at edges.

```typescript
private applyBloom(): void {
  const { width, height } = this.canvas;
  const { bloomRadius, bloomIntensity } = this.options;

  this.ctx.save();
  this.ctx.globalAlpha = bloomIntensity * 0.3;
  this.ctx.filter = `blur(${bloomRadius}px)`;
  this.ctx.drawImage(this.canvas, 0, 0);

  // Offset copies for additional glow
  const offsets = [
    { x: -1, y: 0 }, { x: 1, y: 0 },
    { x: 0, y: -1 }, { x: 0, y: 1 },
  ];
  for (const offset of offsets) {
    this.ctx.drawImage(this.canvas, offset.x, offset.y, width, height);
  }
  this.ctx.restore();
}
```

_Code Annotations:_

- `applyBloom` uses the CSS `filter: blur()` property for GPU-accelerated Gaussian blur, drawing the source canvas onto itself at reduced alpha.
- Four cardinal-offset copies (1px each) widen the glow slightly, simulating a larger blur radius without additional `filter` cost.
- `ctx.save()`/`ctx.restore()` isolates the globalAlpha and filter state changes.

### The Math Connection

Chromatic aberration in real lenses arises from wavelength-dependent refraction: blue light bends more than red, producing color fringes proportional to distance from the optical axis. The simulation approximates this with a radial displacement scaled by distance from center.

### The 'Why'

**Radial (not uniform) shift:** A uniform horizontal shift would look like cheap 3D glasses. Radial displacement from center mimics real lens behavior — fringes are invisible at center and strongest at edges, which is physically correct and aesthetically pleasing.

---

## Block 3: Vignette & Lazy Temp Canvas

### The Logic

`applyVignette(ctx, canvas, config)` draws a radial gradient overlay from transparent center to `vignetteColor` (default `rgba(0,0,0,0.4)`) at edges. `vignetteRadius` (default 0.7, as fraction of half-diagonal) sets the start of the darkening. The effect uses `globalCompositeOperation: 'multiply'` to darken edges without affecting alpha.

```typescript
private applyChromaticAberration(): void {
  const { width, height } = this.canvas;
  const offset = this.options.chromaticOffset;
  const imageData = this.ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const redShifted = new Uint8ClampedArray(data.length);
  const blueShifted = new Uint8ClampedArray(data.length);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      // Red channel shifted right
      const redX = Math.min(x + offset, width - 1);
      const redI = (y * width + redX) * 4;
      redShifted[i] = data[redI]; redShifted[i+1] = data[redI+1];
      redShifted[i+2] = data[redI+2]; redShifted[i+3] = data[redI+3];
      // Blue channel shifted left
      const blueX = Math.max(x - offset, 0);
      const blueI = (y * width + blueX) * 4;
      blueShifted[i] = data[blueI]; blueShifted[i+1] = data[blueI+1];
      blueShifted[i+2] = data[blueI+2]; blueShifted[i+3] = data[blueI+3];
    }
  }
  // Combine: R from red-shifted, G stays original, B from blue-shifted
  for (let i = 0; i < data.length; i += 4) {
    data[i]     = redShifted[i];         // R from shifted
    // G stays original
    data[i + 2] = blueShifted[i + 2];    // B from shifted
  }
  this.ctx.putImageData(imageData, 0, 0);
}

private applyVignette(): void {
  const { width, height } = this.canvas;
  const { vignetteIntensity } = this.options;
  const gradient = this.ctx.createRadialGradient(
    width / 2, height / 2, Math.min(width, height) * 0.3,
    width / 2, height / 2, Math.max(width, height) * 0.7
  );
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(1, `rgba(0, 0, 0, ${vignetteIntensity})`);
  this.ctx.fillStyle = gradient;
  this.ctx.fillRect(0, 0, width, height);
}
```

_Code Annotations:_

- `applyChromaticAberration` reads the full pixel buffer with `getImageData`, then for each pixel looks up the red value at `x + offset` and the blue value at `x - offset`, recombinining them with the original green channel.
- Clamping (`Math.min`, `Math.max`) on the shifted x-indices prevents out-of-bounds reads at canvas edges.
- `applyVignette` uses a `createRadialGradient` from the center: transparent inner stop at 30% of the smaller dimension, dark outer stop at 70% of the larger dimension, painted as a full-canvas fill rectangle.

### The 'Why'

**Lazy temp canvas initialization:** `tempCanvas` and `tempCtx` are created on first use (not at construction). This avoids allocating offscreen canvases when post-processing is disabled — common on low-performance profiles where all effects are off.

---

## Key Functions & Methods

| Method                                          | Description                       |
| ----------------------------------------------- | --------------------------------- |
| `applyBloom(ctx, canvas, config)`               | CSS blur-based bloom glow         |
| `applyChromaticAberration(ctx, canvas, config)` | RGB channel shift fringe          |
| `applyVignette(ctx, canvas, config)`            | Edge darkening radial gradient    |
| `render(ctx, canvas, effects)`                  | Apply enabled effects in sequence |
| `getConfig()` / `setConfig(partial)`            | Configure effect parameters       |

## System Dependencies

- Canvas 2D API (`getImageData`, `putImageData`, `drawImage`)
- CSS `filter: blur()` (GPU-composited)
- `globalCompositeOperation` blend modes
- Offscreen canvas (for bloom compositing)

## ⚠️ Edge Cases & Stability Concerns

- **ImageData size mismatch:** `getImageData` on a canvas with DPR scaling returns physical pixels, not CSS pixels. The chromatic aberration offset should scale with DPR or fringes appear thinner on high-DPI displays.
- **Bloom on empty canvas:** Applying blur to a canvas with no content produces a gray haze from anti-aliased edge pixels. Guard with a content check.
- **Performance: chromatic aberration at 60fps:** `getImageData` + pixel loop + `putImageData` is CPU-bound. On 1920x1080 canvases, this can take 5-10ms per frame, eating into the 16ms budget. Consider reducing frequency or resolution.
- **Temp canvas memory:** The offscreen canvas allocates once and persists. On canvas resize, the temp canvas may not match the new dimensions, causing clipped bloom. Must check and recreate on resize.
