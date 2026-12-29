import * as T from 'three'
import { student } from './avatar'
import type { Box, Player } from './physics'

export function observer(scene: T.Scene, boxes: Box[]) {
  const { root: avatar, move } = student()
  scene.add(avatar)
  const ray = new T.Vector3()
  return (camera: T.Camera, p: Player, yaw: number, pitch: number, third: boolean, dt: number) => {
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    camera.position.set(p.x, p.y + 1.61, p.z)
    avatar.visible = false
    if (!third) return
    // Stop the boom at the closest expanded collision box, including low ceilings.
    camera.getWorldDirection(ray).negate()
    let len = ray.y < 0 ? Math.min(3.6, 1.33 / -ray.y) : 3.6
    for (const b of boxes) {
      const x = b.x - p.x,
        y = b.y - camera.position.y,
        z = b.z - p.z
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
    camera.position.addScaledVector(ray, len)
    avatar.visible = true
    avatar.position.set(p.x, p.y, p.z)
    avatar.rotation.y = yaw
    move(Math.hypot(p.vx, p.vz), p.grounded, dt)
  }
}
