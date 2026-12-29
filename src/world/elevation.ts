import spec from '../../data/terrace.json' with { type: 'json' }
import type { Box, Ramp } from '../player/physics'

export const terrace = spec
export function grade(x: number, z: number) {
  return x >= spec.minX && x <= spec.maxX && z >= spec.minZ && z <= spec.maxZ ? spec.height : 0
}

// Horizontal landings share their datum with building origins, paving, plants and props.
export function terraceCollision() {
  const { minX, maxX, minZ, maxZ, height, monumentZ } = spec
  const base = {
    x: (minX + maxX) / 2,
    z: (minZ + maxZ) / 2,
    y: height / 2,
    w: maxX - minX,
    d: maxZ - minZ,
    h: height,
  }
  const boxes: Box[] = [base, { x: 0, z: monumentZ, y: height + 1.7, w: 2.74, h: 3.4, d: 2.74 }]
  const ramps: Ramp[] = [],
    stairs = []
  for (const flight of spec.flights) {
    const { edge, run, width, offset } = flight
    const dx = edge === 'west' ? -1 : edge === 'east' ? 1 : 0
    const dz = edge === 'north' ? -1 : edge === 'south' ? 1 : 0
    const startX = dx ? (dx > 0 ? maxX : minX) : offset
    const startZ = dz ? (dz > 0 ? maxZ : minZ) : offset
    const x = startX + (dx * run) / 2,
      z = startZ + (dz * run) / 2
    ramps.push({
      x,
      z,
      w: dx ? run : width,
      d: dz ? run : width,
      axis: dx ? 'x' : 'z',
      from: dx + dz > 0 ? height : 0,
      to: dx + dz > 0 ? 0 : height,
    })
    stairs.push({ ...flight, startX, startZ, dx, dz })
    // Short cheek walls prevent entering the high end of a flight from the side.
    for (const side of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const v = side * (width / 2 + 0.09),
          t = (k + 0.5) / 6,
          h = height * (1 - t) + 0.35
        boxes.push({
          x: startX + dx * run * t + dz * v,
          z: startZ + dz * run * t + dx * v,
          w: dx ? run / 6 : 0.27,
          d: dz ? run / 6 : 0.27,
          y: h / 2,
          h,
        })
      }
    }
  }
  return { boxes, ramps, stairs, base }
}

export function groundHeight(x: number, z: number, ramps: Ramp[]) {
  let y = grade(x, z)
  for (const r of ramps) {
    if (Math.abs(x - r.x) > r.w / 2 || Math.abs(z - r.z) > r.d / 2) continue
    const t = 0.5 + (r.axis === 'z' ? (z - r.z) / r.d : (x - r.x) / r.w)
    y = Math.max(y, r.from + t * (r.to - r.from))
  }
  return y
}
