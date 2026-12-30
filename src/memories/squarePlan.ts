import type { Box } from '../player/physics'
import type { Actor } from './actors'
import type { WalkPlan } from './walk'

// The plaza faces the *existing* canteen entrance. The campus building owns its
// three real steps, porch and doors. Here +X points north and +Z points east.
export const court = { x: 0, z: 0, w: 38, d: 48 }
export const dining = {
  x: 20.6,
  z: 0,
  beds: [-20, -10, 10, 20],
  pillars: [-15, 15],
}
export const stage = { x: -4, z: -17 }
// The wall stands on the south edge of the square. Its long axis is local Z.
export const mottoWall = { x: -14.6, z: 0, width: 18.4, height: 5.8, depth: 0.84 }
export const hedge = {
  x: mottoWall.x + mottoWall.depth / 2 + 0.56,
  z: mottoWall.z,
  w: 1.12,
  d: mottoWall.width - 0.32,
  h: 0.87,
}
export const tiers = Array.from({ length: 4 }, (_, i) => ({
  x: stage.x,
  z: stage.z - i * 0.31,
  y: 0.077 + i * 0.21,
  w: 13 - i * 0.42,
  h: 0.22,
  d: 4 - 0.26 * i,
}))
export const trees = [
  [-13.35, -14.6, 13],
  [-13.35, 14.6, 13],
  [5.9, -16.4, 14],
  [10.2, -18.1, 11.5],
  [12.15, -12.42, 12],
  [11.15, 17.88, 12],
  [-7, 16.14, 12],
  [3, 16.14, 13],
  [8.6, 16.14, 14],
]
// Benches stay beside the flanking trees, clear of both passages around the wall.
export const shrubs = [-18.15, 18.15].map((z) => ({ x: -14.4, z, benchX: -12.3 }))

export function squarePlan(people: Actor[]): WalkPlan {
  const boxes: Box[] = []
  function solid(x: number, z: number, w: number, h: number, d: number, base = 0) {
    boxes.push({ x, z, w, h, d, y: base + h / 2 })
  }
  const d = dining
  for (const local of d.beds) solid(d.x - 4.49, d.z + local, 4.84, 0.83, 2.14)
  for (const local of d.pillars) solid(d.x - 4.68, d.z + local, 2.02, 6.13, 2.03)
  // Each riser also supports a side approach: the stage narrows as it rises.
  boxes.push(...tiers)
  solid(stage.x, stage.z - 1, 11.2, 6.8, 0.54)
  for (const s of [-1, 1]) solid(stage.x + 6.03 * s, stage.z - 1, 0.69, 7.9, 0.12)
  const m = mottoWall
  solid(m.x, m.z, m.depth, m.height, m.width)
  solid(hedge.x, hedge.z, hedge.w, hedge.h, hedge.d)
  for (const [x, z] of trees) {
    solid(x, z, 2.62, 0.735, 2.52)
    solid(x, z, 0.56, 3.8, 0.56)
  }
  for (const { x, z, benchX } of shrubs) {
    solid(x, z, 2.75, 3.5, 3.76)
    solid(benchX, z, 0.52, 0.51, 2.6)
  }
  return {
    people,
    boxes,
    ramps: [],
    bounds: [-court.w / 2, court.w / 2, -court.d / 2, court.d / 2],
    spawn: { x: -6.7, z: 6.66, yaw: -1, pitch: -0.028 },
  }
}
