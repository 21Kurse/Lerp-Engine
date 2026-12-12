/**
 * Global canvas stub for jsdom.
 *
 * jsdom does not implement the Canvas 2D API: `getContext('2d')` returns null,
 * so any code that draws immediately throws. This installs one stub context per
 * canvas on the prototype, which covers canvases created inside the code under
 * test as well as those created by the test files.
 */
import { createMockContext2D } from './mockCanvas';

const contexts = new WeakMap<HTMLCanvasElement, CanvasRenderingContext2D>();

HTMLCanvasElement.prototype.getContext = function (
  this: HTMLCanvasElement,
  contextId: string
): CanvasRenderingContext2D | null {
  if (contextId !== '2d') return null;

  let ctx = contexts.get(this);
  if (!ctx) {
    ctx = createMockContext2D(this);
    contexts.set(this, ctx);
  }
  return ctx;
} as unknown as HTMLCanvasElement['getContext'];
