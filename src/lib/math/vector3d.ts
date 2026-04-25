// ── Pure 3D vector math utilities ──────────────────────────
// All functions accept and return plain objects for composability.

type Vec3 = { x: number; y: number; z: number };

export function magnitude(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scalarMul(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function normalize(v: Vec3): Vec3 {
  const m = magnitude(v);
  if (m === 0) return { x: 0, y: 0, z: 0 };
  return { x: v.x / m, y: v.y / m, z: v.z / m };
}

// ── Spherical angles (degrees) ─────────────────────────────
export function sphericalAngles(v: Vec3): { azimuth: number; elevation: number } {
  const az = Math.atan2(v.y, v.x) * (180 / Math.PI);
  const el = Math.atan2(v.z, Math.sqrt(v.x * v.x + v.y * v.y)) * (180 / Math.PI);
  return { azimuth: ((az % 360) + 360) % 360, elevation: el };
}
