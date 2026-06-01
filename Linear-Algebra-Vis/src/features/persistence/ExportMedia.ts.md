---
aliases:
  - ExportMedia.ts
tags:
  - blueprint
  - feature
  - persistence
  - export
  - media
  - png
  - jpeg
  - webp
  - gif
  - screenshot
type: file
related:
  - '[[CanvasRenderer.ts]]'
  - '[[ThreeRenderer.ts]]'
tests: []
tested_by: []
---

# 🖼️ Export Media — Image & Animation Capture

**Path:** `src/features/persistence/ExportMedia.ts`
**Role:** Captures canvas frames as PNG/JPEG/WebP images and assembles multi-frame GIF animations, with contact-sheet and GIF encoder configuration.

---

## Block 1: Single-Frame Capture

### The Logic

`createExportMedia()` returns an `ExportMedia` instance. `captureFrame(canvas, format?, quality?)` calls `canvas.toDataURL(mime)` with format `'png' | 'jpeg' | 'webp'` (default PNG). JPEG/WebP accept `quality` 0–1 (default 0.92). `downloadFrame(dataUrl, filename)` creates a temporary `<a>` element, sets `href` and `download` attribute, clicks it programmatically, then removes the element.

```typescript
exportToPng(canvas: HTMLCanvasElement, options?: { scale?: number }): MediaExportResult {
  const scale = options?.scale ?? this.config.scale;
  const width = canvas.width * scale;
  const height = canvas.height * scale;

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = width;
  tempCanvas.height = height;
  const ctx = tempCanvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = this.config.backgroundColor;
    ctx.fillRect(0, 0, width, height);
    ctx.scale(scale, scale);
    ctx.drawImage(canvas, 0, 0);
  }

  const dataUrl = tempCanvas.toDataURL('image/png');
  return { dataUrl, format: 'png', width, height, size: this.calculateSize(dataUrl) };
}

exportToJpeg(canvas: HTMLCanvasElement, options?: { quality?: number; scale?: number }): MediaExportResult {
  const scale = options?.scale ?? this.config.scale;
  const quality = options?.quality ?? this.config.quality;
  const width = canvas.width * scale;
  const height = canvas.height * scale;

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = width;
  tempCanvas.height = height;
  const ctx = tempCanvas.getContext('2d');

  if (ctx) {
    // Fill background (JPEG doesn't support transparency)
    ctx.fillStyle = this.config.backgroundColor;
    ctx.fillRect(0, 0, width, height);
    ctx.scale(scale, scale);
    ctx.drawImage(canvas, 0, 0);
  }

  const dataUrl = tempCanvas.toDataURL('image/jpeg', quality);
  return { dataUrl, format: 'jpeg', width, height, size: this.calculateSize(dataUrl) };
}
```

_Code Annotations:_

- `exportToPng` creates a temporary offscreen canvas for scaling — the source canvas is drawn scaled onto the temp canvas, avoiding mutation of the rendering surface.
- `exportToJpeg` explicitly fills `backgroundColor` before drawing because JPEG has no alpha channel; transparent regions would otherwise render as black.
- Both methods use `calculateSize` to estimate byte size from the Base64 portion of the data URL.

### The Architecture Connection

The Canvas API's `toDataURL` is the browser-native frame capture method. PNG is lossless, JPEG adds compression artifacts but smaller files, and WebP offers modern compression. The temporary anchor-click pattern is the standard browser-side download trigger.

### The 'Why'

**Temporary anchor pattern:** `document.createElement('a')` → click → remove avoids any DOM pollution or UI artifacts. The `download` attribute overrides the default navigation behavior with a file save.

---

## Block 2: Multi-Frame Capture & GIF Encoding

### The Logic

`captureAnimation(renderFn, frameCount, durationMs)` drives a frame-by-frame capture loop: for each frame, `renderFn(t)` draws the frame at progress `t = i / (frameCount - 1)`, then `captureFrame` grabs the canvas. Frames accumulate in a `Uint8Array[]` buffer. `buildGif(frames, config?)` feeds frames to the GIF encoder with configurable `delay` (ms per frame), `quality` (1–20, lower = better), and `repeat` (0 = infinite loop).

```typescript
captureFrame(canvas: HTMLCanvasElement, id?: string): FrameCapture {
  const frameId = id ?? `frame-${this.capturedFrames.length}`;
  const dataUrl = canvas.toDataURL(this.getMimeType());
  const width = canvas.width;
  const height = canvas.height;

  const frame: FrameCapture = {
    id: frameId,
    dataUrl,
    timestamp: Date.now(),
    width,
    height,
  };

  this.capturedFrames.push(frame);
  return frame;
}

clearFrames(): void {
  this.capturedFrames = [];
}

getFrames(): FrameCapture[] {
  return [...this.capturedFrames];
}
```

_Code Annotations:_

- `captureFrame` calls `canvas.toDataURL` using the currently configured MIME type (from `getMimeType()`), auto-generates an ID from the frame index, and appends to the internal `capturedFrames` buffer.
- `clearFrames` resets the buffer to empty — used between animation takes to avoid mixing frames from different recording sessions.
- `getFrames` returns a shallow copy (`[...this.capturedFrames]`) to prevent external mutation of the internal buffer.
- The `FrameCapture` interface stores `timestamp` for temporal ordering and `width`/`height` for contact-sheet layout calculations.

### The Math Connection

Animation capture samples the continuous parameter $t \in [0, 1]$ at `frameCount` uniform points. This is equivalent to the Riemann sum partition of the parameter space — more frames gives smoother animation but larger file size.

### The 'Why'

**Individual frame rendering:** Rather than screen-record the live animation, each frame is rendered at an explicit `t` value. This guarantees deterministic output regardless of system frame rate or vsync timing.

---

## Block 3: Contact Sheet Generation

### The Logic

`buildContactSheet(frames, columns?, thumbSize?)` arranges captured frames in a grid on a temporary offscreen canvas. `columns` (default 4) controls layout. `thumbSize` (default 200px) sets each thumbnail's max dimension. The contact sheet is exported as a single PNG via `toDataURL`.

```typescript
batchExport(
  canvases: HTMLCanvasElement[],
  format?: 'png' | 'jpeg' | 'webp'
): MediaExportResult[] {
  return canvases.map((canvas) => this.export(canvas, format));
}

createContactSheet(options?: {
  columns?: number;
  backgroundColor?: string;
  padding?: number;
}): MediaExportResult {
  if (this.capturedFrames.length === 0) {
    throw new Error('No frames captured');
  }
  const columns = options?.columns ?? Math.ceil(Math.sqrt(this.capturedFrames.length));
  const padding = options?.padding ?? 10;
  const backgroundColor = options?.backgroundColor ?? this.config.backgroundColor;

  const frameWidth = this.capturedFrames[0].width;
  const frameHeight = this.capturedFrames[0].height;
  const rows = Math.ceil(this.capturedFrames.length / columns);
  const sheetWidth = columns * (frameWidth + padding) - padding;
  const sheetHeight = rows * (frameHeight + padding) - padding;

  const sheetCanvas = document.createElement('canvas');
  sheetCanvas.width = sheetWidth;
  sheetCanvas.height = sheetHeight;
  const ctx = sheetCanvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, sheetWidth, sheetHeight);

    this.capturedFrames.forEach((frame, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = col * (frameWidth + padding);
      const y = row * (frameHeight + padding);
      const img = new Image();
      img.src = frame.dataUrl;
      ctx.drawImage(img, x, y);
    });
  }

  const dataUrl = sheetCanvas.toDataURL('image/png');
  return { dataUrl, format: 'png', width: sheetWidth, height: sheetHeight,
           size: this.calculateSize(dataUrl) };
}
```

_Code Annotations:_

- `batchExport` is a simple map over multiple canvases, delegating to `this.export()` per canvas — useful for exporting several viewports simultaneously.
- `createContactSheet` auto-calculates column count as `ceil(sqrt(n))` for a roughly square layout when `columns` is not specified.
- The grid layout uses `(index % columns, floor(index / columns))` to place frames left-to-right, top-to-bottom with configurable `padding` gutters.
- Each frame's `dataUrl` is loaded into a temporary `Image` object and drawn via `ctx.drawImage` at its grid position.

### The 'Why'

**Offscreen canvas for layout:** A separate canvas avoids modifying the visible rendering surface. The contact sheet composites thumbnails with white gutters and frame-index labels for quick visual reference of the animation sequence.

---

## Key Functions & Methods

| Method                                            | Description                      |
| ------------------------------------------------- | -------------------------------- |
| `captureFrame(canvas, format?, quality?)`         | Capture single frame as data URL |
| `downloadFrame(dataUrl, filename)`                | Trigger browser download         |
| `captureAnimation(renderFn, frames, duration)`    | Capture multi-frame animation    |
| `buildGif(frames, config?)`                       | Encode frames into GIF           |
| `buildContactSheet(frames, columns?, thumbSize?)` | Arrange frames in grid           |
| `getConfig()` / `setConfig(partial)`              | Configuration access             |

## System Dependencies

- Canvas 2D API (`toDataURL`)
- HTMLCanvasElement (render source)
- GIF encoder library
- Web APIs: `URL.createObjectURL`, document anchor click

## ⚠️ Edge Cases & Stability Concerns

- **WebGL `preserveDrawingBuffer`:** Three.js canvases require `preserveDrawingBuffer: true` for `toDataURL` to return content instead of a blank image. Without this flag, the buffer is cleared before capture.
- **Large frame counts:** `captureAnimation` stores all frames in memory; 100 frames at 1920×1080 PNG can exceed 500MB. Consider streaming to encoder instead.
- **JPEG quality 1.0 on canvas with transparency:** JPEG has no alpha channel; transparent regions render as black. Use PNG or WebP for transparent canvases.
