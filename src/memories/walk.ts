import { Player, type Box, type Ramp } from '../player/physics.ts'
import type { Actor } from './actorStyle'

export type WalkPlan = {
  bounds: number[]
  boxes: Box[]
  ramps: Ramp[]
  spawn: { x: number; z: number; yaw: number; pitch: number; y?: number }
  people: Actor[]
}

// Approximate animated silhouettes independently of their geometry and bone count.
// Leave clearance over a bent knee but prevent walking through a held lunge.
export function solids(plan: WalkPlan) {
  const boxes = plan.boxes.slice()
  for (const actor of plan.people) {
    const { x, z, y = 0, action, yaw } = actor
    const h = action === 'sing' ? 1.38 : 1.82
    const w = action === 'stretch' ? 0.4 : 0.46
    boxes.push({ x, z, y: y + h / 2, w, h, d: action === 'meal' ? 0.43 : 0.4 })
    if (action === 'stretch')
      for (const side of [-1, 1]) {
        const reach = side < 0 ? -0.43 : 0.52
        boxes.push({
          x: x + reach * Math.sin(yaw),
          z: z + reach * Math.cos(yaw),
          y: y + 0.31,
          w: 0.36,
          d: 0.38,
          h: 0.62,
        })
      }
  }
  return boxes
}

export function walker(plan: WalkPlan) {
  const player = new Player(solids(plan), plan.ramps, plan.bounds, 0.2)
  const { x, z, y } = plan.spawn
  player.teleport(x, z, y)
  return player
}
