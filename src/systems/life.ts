import * as T from 'three'
import { rng } from '../engine/assets'
import { prefs } from '../ui/view'
import { clouds, wind, ripple } from '../shaders/materials'

export function animate(scene: T.Scene) {
  const random = rng(938)
  const geo = new T.BufferGeometry()
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.11, 0, 0, 0, 0.013, 0.043, 0.11, 0, 0, 0, 0.025, -0.043], 3)
  )
  geo.setIndex([0, 1, 2, 0, 2, 3])
  const flakes = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide }), 62)
  const drops = Array.from({ length: flakes.count }, (_, i) => {
    flakes.setColorAt(i, new T.Color(['#b1d048', '#ffdf66', '#93c44c', '#ffe3d0'][i % 4]))
    return { x: random() * 42, y: random() * 17, z: random() * 42 }
  })
  const flock = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(9 * 6 * 3), 3)
  flock.setAttribute('position', positions)
  const birds = new T.Mesh(flock, new T.MeshBasicMaterial({ color: '#405f7b', side: T.DoubleSide }))
  flakes.frustumCulled = birds.frustumCulled = false
  scene.add(flakes, birds)
  const mt = new T.Matrix4(),
    rot = new T.Euler()
  let t = 0
  const wrap = (value: number, size: number) => ((value % size) + size) % size
  return (dt: number, cam: T.Camera, inside: boolean) => {
    t += dt
    if (prefs.clouds) clouds.value += dt
    if (prefs.wind) wind.value += dt
    if (prefs.ripple) ripple.value += dt
    const { x, z } = cam.position
    flakes.visible = prefs.petals && !inside
    if (flakes.visible) {
      for (let i = 0; i < drops.length; i++) {
        const p = drops[i]
        const y = wrap(p.y - t * (0.4 + (i % 4) * 0.08), 16)
        mt.makeRotationFromEuler(rot.set(t * 1.9 + i, i + t, Math.sin(t + i) * 0.8))
        mt.setPosition(
          x + wrap(p.x - x + t * 1.42 + Math.cos(t + i), 42) - 21,
          y,
          z + wrap(p.z - z + Math.sin(t + i), 42) - 21
        )
        flakes.setMatrixAt(i, mt)
      }
      flakes.instanceMatrix.needsUpdate = true
    }
    birds.visible = prefs.birds
    if (prefs.birds) {
      for (let i = 0; i < 9; i++) {
        const xx = x + wrap(3 * t + 73, 210) - 105 + i * 2.2
        const yy = 32 + Math.cos(0.7 * t + i) * 1.3 + Math.abs(4 - i) * 1.4
        const zz = z - 87 + Math.cos(i * 42) * 12
        const dy = 0.42 * Math.sin(t * 5.3 + i * 9) + 0.26
        for (let j = 0; j < 2; j++) {
          const k = i * 6 + j * 3
          positions.setXYZ(k, xx, yy, zz)
          positions.setXYZ(k + 1, xx + (j ? 1 : -1) * 0.82, yy + dy, zz + 0.18)
          positions.setXYZ(k + 2, xx - 0.08, yy + 0.14, zz - 0.24)
        }
      }
      positions.needsUpdate = true
    }
  }
}
