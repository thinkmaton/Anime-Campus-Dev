import * as T from 'three'
import { Batch, paint, type Point } from '../world/outdoorsGeometry'
import { trees, shrubs, hedge } from './squarePlan'
import { rng } from '../engine/assets'

// Clusters of painted leaves in crossed sprays, with no per-leaf meshes.
function spray() {
  const random = rng(110)
  return paint(512, 512, (c) => {
    const dot = (x: number, y: number, w: number, h: number, ink: string, turn = 0) => {
      c.fillStyle = ink
      c.beginPath()
      c.ellipse(x, y, w, h, turn, 0, 2 * Math.PI)
      c.fill()
    }
    dot(256, 256, 125, 97, '#396f56')
    for (let i = 0; i < 150; i++) {
      const a = random() * Math.PI * 2,
        d = Math.sqrt(random()) * 176
      const x = 256 + Math.cos(a) * d,
        y = 256 + Math.sin(a) * d
      const bright = (512 - y) * 0.007 + random() * 1.55
      const palette = ['#154d52', '#245c54', '#39754c', '#609344', '#94b84a', '#bcd970', '#def282']
      dot(x, y, 29 + random() * 25, 23 + random() * 20, palette[Math.floor(bright)])
      for (let j = 0; j < 43; j++) {
        const angle = a + random() * 4 - 2,
          r = random() * 65
        dot(
          x + Math.cos(angle) * r,
          y + Math.sin(angle) * r,
          9 + random() * 8,
          4 + random() * 5,
          palette[Math.floor(bright + random() * 1.2)],
          angle
        )
      }
    }
  })
}

export function greenery(scene: T.Group, low: boolean) {
  const plant = new Batch(),
    leaves = new Batch(),
    rand = rng(75)

  const cloud = (x: number, y: number, z: number, r: number, tint: number, spread = 1) => {
    const n = low ? 3 : 5
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI) / n + rand() * 0.3
      const w = Math.cos(a) * r * spread,
        d = Math.sin(a) * r
      const h = r * (0.49 + rand() * 0.22)
      const lx = x + (rand() - 0.5) * 0.42 * r * spread,
        lz = z + (rand() - 0.5) * 0.42 * r
      leaves.quad(
        tint,
        [lx - w, y - h, lz - d],
        [lx + w, y - h, lz + d],
        [lx + w, y + h, lz + d],
        [lx - w, y + h, lz - d]
      )
    }
  }
  for (const [x, z, h] of trees) {
    // Keep the crowns along the southern edge clear of the building behind.
    const spread = x < -12 ? 0.4 : 1
    const foot: Point = [x, 1, z],
      joint: Point = [x + 0.16, h * 0.35, z + 0.3]
    plant.box(0xd9c8b3, [x, 0.32, z], [2.5, 0.64, 2.4])
    plant.box(0xffeed8, [x, 0.65, z], [2.62, 0.12, 2.52])
    plant.box(0x849743, [x, 0.7, z], [2.36, 0.07, 2.27])
    plant.beam(0xe5d5b8, [x, 0.71, z], [x, 1.81, z], 0.56)
    plant.beam(0x75534a, [foot[0], 1.81, foot[2]], joint, 0.5)
    plant.beam(0x78544b, joint, [x - 0.32, h * 0.77, z + 0.15], 0.27)
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4,
        d = (0.26 + rand() * 0.12) * h * (1 - i * 0.1)
      const top: Point = [
        x + Math.cos(a) * d * spread,
        h * (0.59 + i * 0.037 + rand() * 0.07),
        z + Math.sin(a) * d,
      ]
      const mid: Point = [(top[0] + x) / 2, top[1] - h * 0.21, (top[2] + z) / 2]
      plant.beam(0x704d46, joint, mid, 0.22 - i * 0.01, 6)
      plant.beam(0x72534a, mid, top, 0.12, 5)
      cloud(...top, h * (0.23 + 0.13 * rand()), i < 4 ? 0xabbcaa : i < 7 ? 0xcee4c6 : 0xfffee0, spread)
    }
  }
  for (const [j, { x, z, benchX }] of shrubs.entries()) {
    plant.box(0xc0b7ac, [x, 0.27, z], [2.6, 0.54, 3.76])
    plant.box(0xefe1ce, [x, 0.55, z], [2.75, 0.12, 3.76])
    plant.beam(0x805443, [x, 0.6, z], [x, 2.5, z], 0.16)
    for (let i = 0; i < 3; i++)
      cloud(x + 0.21 * Math.sin(i + j), 1.15 + i * 0.73, z, 1.43 - i * 0.21, 0xbed1ab)
    for (let i = 0; i < 4; i++) plant.box(0xa6643b, [benchX + (i - 1.5) * 0.13, 0.47, z], [0.113, 0.073, 2.6])
    for (const k of [-1, 1]) plant.box(0x8a8681, [benchX, 0.215, z + k], [0.42, 0.43, 0.19])
  }
  const { x, z, w, d } = hedge
  plant.box(0xb8a897, [x, 0.145, z], [w - 0.06, 0.29, d - 0.06])
  plant.box(0xf3e1cd, [x, 0.335, z], [w, 0.09, d])
  plant.box(0x51844d, [x, 0.47, z], [w - 0.24, 0.21, d - 0.24])
  const count = Math.ceil(d / 0.46)
  for (let i = 0; i < count; i++)
    cloud(x, 0.6, z + (i + 0.5 - count / 2) * ((d - 0.5) / count), 0.48, i % 3 ? 0xd7e7b3 : 0xbcca83)
  const canopy = new T.MeshBasicMaterial({
    map: spray(),
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.42,
  })
  const breeze = { value: 0 }
  canopy.onBeforeCompile = (shader) => {
    shader.uniforms.veer = breeze
    shader.vertexShader =
      'uniform float veer;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.x+=.008*position.y*uv.y*sin(veer+position.z*.3);'
      )
  }
  scene.add(
    new T.Mesh(plant.finish(), new T.MeshLambertMaterial({ vertexColors: true })),
    new T.Mesh(leaves.finish(), canopy)
  )
  return (t: number) => {
    breeze.value = (t * Math.PI * 4) / 9.54
  }
}
