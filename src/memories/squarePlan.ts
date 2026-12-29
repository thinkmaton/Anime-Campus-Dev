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
export const tiers = Array.from({ length: 4 }, (_, i) => ({
  x: stage.x,
  z: stage.z - i * 0.31,
  y: 0.077 + i * 0.21,
  w: 13 - i * 0.42,
  h: 0.22,
  d: 4 - 0.26 * i,
}))
export const trees = [
  [-14.45, -13.7, 13],
  [-19.1, -11.4, 13],
  [-19.1, -5, 11],
  [-19.1, 4.5, 10],
  [-19.1, 9, 12],
  [-18, 15.63, 12],
  [5.9, -16.4, 14],
  [10.2, -18.1, 11.5],
  [12.15, -12.42, 12],
  [11.15, 17.88, 12],
  [-14, 16.14, 10],
  [-7, 16.14, 12],
  [3, 16.14, 13],
  [8.6, 16.14, 14],
]
export const shrubs = Array.from({ length: 7 }, (_, j) => ({
  x: -16,
  z: 11 - j * 3.76,
  bench: j % 2 === 0,
})).filter((b) => Math.abs(b.z) > 3.9)

export function squarePlan(people: Actor[]): WalkPlan {
  const boxes: Box[] = []
  function solid(x: number, z: number, w: number, h: number, d: number, base = 0) {
    boxes.push({ x, z, w, h, d, y: base + h / 2 })
  }
  const d = dining
  for (const local of d.beds) solid(d.x - 4.49, d.z + local, 4.84, 0.83, 2.14)
  for (const local of d.pillars) solid(d.x - 4.68, d.z + local, 2.02, 6.13, 2.03)
  // Screen, steel end frames and adjoining motto wall. Each riser also
  // supports a side approach: the stage narrows as it rises.
  boxes.push(...tiers)
  solid(stage.x, stage.z - 1, 11.2, 6.8, 0.54)
  for (const s of [-1, 1]) solid(stage.x + 6.03 * s, stage.z - 1, 0.69, 7.9, 0.12)
  solid(-15, -15.65, 9, 5.1, 1.03)
  for (const [x, z] of trees) {
    solid(x, z, 2.62, 0.735, 2.52)
    solid(x, z, 0.56, 3.8, 0.56)
  }
  for (const { x, z, bench } of shrubs) {
    solid(x, z, 2.75, 3.5, 3.76)
    if (bench) solid(-13.895, z, 0.52, 0.637, 2.6)
  }
  return {
    people,
    boxes,
    ramps: [],
    bounds: [-court.w / 2, court.w / 2, -court.d / 2, court.d / 2],
    spawn: { x: -6.7, z: 6.66, yaw: -1, pitch: -0.028 },
  }
}
