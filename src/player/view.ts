import * as T from 'three'
import { student, type BallGesture } from './avatar'
import { playerGender } from '../online/client'
import { StepFollower, type seatedPose } from './camera'
import type { Box, Player } from './physics'

type Seated = ReturnType<typeof seatedPose>

export function observer(scene: T.Scene, boxes: Box[]) {
  let model: ReturnType<typeof student> | undefined
  const ray = new T.Vector3()
  const elevation = new StepFollower()
  let boom = 0,
    lastSeat: Seated | undefined
  return (
    camera: T.Camera,
    p: Player,
    yaw: number,
    pitch: number,
    third: boolean,
    dt: number,
    gesture?: BallGesture,
    seated?: Seated
  ) => {
    const seat = seated?.seat
    const floor = elevation.update(p, seated ? 0 : dt)
    const reset = !model?.root.visible || seated !== lastSeat || dt <= 0
    lastSeat = seated
    // Clear the back of the next row in the tiered gym seating.
    camera.rotation.set(seat && third ? Math.max(-1.43, pitch - 0.35) : pitch, yaw, 0, 'YXZ')
    if (seat) camera.position.set(seat.x, seat.y + 0.77, seat.z)
    else camera.position.set(p.x, floor + 1.61, p.z)
    if (model) model.root.visible = false
    if (!third) return
    // Stop the boom at the closest expanded collision box, including low ceilings.
    camera.getWorldDirection(ray).negate()
    const clearance = seat ? 0.93 : camera.position.y - p.y - 0.28
    let len = ray.y < 0 ? Math.min(3.6, clearance / -ray.y) : 3.6
    for (const b of boxes) {
      // Water blocks footsteps, but the boom can hang over the lake.
      if (b.water) continue
      const x = b.x - camera.position.x,
        y = b.y - camera.position.y,
        z = b.z - camera.position.z
      if (Math.abs(x) > b.w * 0.5 + 4 || Math.abs(z) > b.d * 0.5 + 4) continue
      const w = b.w * 0.5 + 0.13,
        h = b.h * 0.5 + 0.13,
        d = b.d * 0.5 + 0.13
      const a = (x - w) / (ray.x || 1e-9),
        c = (x + w) / (ray.x || 1e-9),
        e = (y - h) / (ray.y || 1e-9),
        f = (y + h) / (ray.y || 1e-9),
        g = (z - d) / (ray.z || 1e-9),
        k = (z + d) / (ray.z || 1e-9)
      const near = Math.max(0, Math.min(a, c), Math.min(e, f), Math.min(g, k))
      if (near <= Math.min(Math.max(a, c), Math.max(e, f), Math.max(g, k))) len = Math.min(len, near)
    }
    if (len < 0.65) return
    // Retract immediately at obstacles but ease back out as each riser clears.
    boom = reset || len < boom ? len : len - (len - boom) * Math.exp(-dt * 10)
    camera.position.addScaledVector(ray, boom)
    const gender = playerGender()
    if (model?.gender !== gender) {
      const next = student(gender)
      model?.dispose()
      model = next
      scene.add(model.root)
    }
    const avatar = model.root
    avatar.visible = true
    const anchor = seated ?? p
    avatar.position.set(anchor.x, anchor.y, anchor.z)
    avatar.rotation.y = seated?.yaw ?? yaw
    if (seated) model.move(0, true, dt, 0, 1)
    else model.move(Math.hypot(p.vx, p.vz), p.grounded, dt, 0, 0, gesture, p)
    return avatar.position
  }
}
