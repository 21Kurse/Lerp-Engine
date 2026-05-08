/**
 * Shared mock canvas for test files
 * Creates a real HTMLCanvasElement via jsdom
 */

export const createMockCanvas = (): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 600;
  return canvas;
};
