/**
 * Pure 2D vector math utilities.
 * All functions accept and return plain { x: number, y: number } objects for composability.
 */

type Vec2 = { x: number; y: number };

const PI = Math.PI;

export function magnitude(v: Vec2): number {
  if (v.x === 0 && v.y === 0) return 0;
  return Math.sqrt(v.x * v.x + v.y * v.y);
}

export function angleDeg(v: Vec2): number {
  let deg = (Math.atan2(v.y, v.x) * 180) / PI;
  if (deg < 0) deg += 360;
  return deg;
}

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scalarMul(v: Vec2, s: number): Vec2 {
  return { x: v.x * s, y: v.y * s };
}

export function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

export function cross(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x;
}

export function normalize(v: Vec2): Vec2 {
  const m = magnitude(v);
  if (m === 0) return { x: 0, y: 0 };
  return { x: v.x / m, y: v.y / m };
}
