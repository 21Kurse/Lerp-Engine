# Matrix × Vector Transform, Color Picker, and Drag Circle Resize

## Overview

Add four related enhancements to the vector visualizer:
1. Matrix × Vector transformation operation in the OperationsPanel
2. Per-vector color change via native color picker
3. Increase 2D drag circle radius from 4px to 8px with proportional hit area increase
4. Add visible drag sphere at 3D vector tips

## Feature 1: Matrix × Vector Transformation

### What
A new "Transform" section in the `OperationsPanel` (between operation buttons and scalar multiply) that lets users select a matrix and a vector, then compute M·v as a result vector displayed on canvas/3D scene.

### UI
- Two dropdowns: "Matrix" selector and "Vector" selector
- One button: "M · v" labeled apply button
- Result appears in computed results list with label like `A · a = (x, y)` or `A · a = (x, y, z)` for 3D

### Behavior
- Uses existing `transformPoint()` from `matrix3x3.ts` for 3D and equivalent 2D math from `matrix2x2.ts`
- Result vector gets a blended color (matrix color + vector color mix)
- Stored as `ComputedResult3D` with operation type `'matMulVec3d'` (already in types)
- For 2D, use existing `transformPoint` from `matrix2x2.ts`

### Placement
Between the operation buttons row (+/−/·/×) and scalar multiply section in `OperationsPanel`.

## Feature 2: Color Change per Vector

### What
Each vector card (both 2D and 3D) gets a small color swatch next to the vector name. Clicking opens the browser's native color picker.

### UI
- Small circular swatch (12px diameter) showing current color, placed between vector name and delete button in the header row
- `<input type="color">` hidden, triggered by clicking the swatch
- Color change updates the vector immediately via `onUpdateColor` callback

### Changes
- Add `onUpdateColor: (id: string, color: string) => void` prop to VectorCard and VectorCard3D
- Handler in `VectorVisualizer` calls `setVectors`/`setVectors3D` with updated color
- Canvas/Three.js renderers react automatically since they read from state

## Feature 3: Drag Circle → 8px (2D)

### What
Increase the visible drag ring at vector tips from 4px to 8px radius, and increase the hit testing area proportionally.

### Changes
- `layers.ts` line 391: change arc radius from `4` to `8`
- `CanvasRenderer.tsx` line 29: change `HIT_RADIUS` from `4` to `12` (larger hit area compensates for the bigger visual target)

## Feature 4: Drag Sphere at 3D Vector Tips

### What
Add a small interactive sphere at each vector arrow tip in 3D mode for visual consistency with 2D.

### Changes
- In `threejs-scene-objects.ts`, after creating each vector arrow, add a small sphere (radius ~0.15 world units) at the arrow head position
- Sphere color matches vector color with slight transparency
- Helps raycasting hit detection in 3D mode

## Files Modified

| File | Change |
|------|--------|
| `src/components/Sidebar/OperationsPanel.tsx` | Add matrix×vector transform section, matrix dropdown |
| `src/types/index.ts` | Add 2D `matMulVec` operation type |
| `src/components/Sidebar/VectorCard.tsx` | Add color picker swatch |
| `src/components/Sidebar/VectorCard3D.tsx` | Add color picker swatch |
| `src/lib/renderer/layers.ts` | Circle radius 4→8, hit area update |
| `src/components/CanvasRenderer.tsx` | HIT_RADIUS 4→12 |
| `src/lib/renderer/threejs-scene-objects.ts` | Add tip spheres for vectors |
| `src/components/VectorVisualizer.tsx` | Add handlers: `onMatrixMultiplyVector`, `onUpdateVectorColor`, 3D equivalents |
| `src/components/Sidebar/Sidebar.tsx` | Pass new props through to OperationsPanel and VectorCards |

## Out of Scope

- Matrix × Matrix multiplication (not requested)
- Animated transformation visualization
- Keyboard shortcuts for operations
