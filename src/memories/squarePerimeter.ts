import * as T from 'three'
import { Batch, paint } from '../world/outdoorsGeometry'
import { dining } from './squarePlan'
import { rng } from '../engine/assets'

function blossom(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  rand: () => number
) {
  const step = (Math.PI * 2) / 7
  for (let i = 0; i < 7; i++) {
    const a = i * step
    c.fillStyle = color
    c.beginPath()
    c.ellipse(
      x + Math.sin(a) * r * 0.49,
      y + Math.cos(a) * r * 0.49,
      r * 0.316,
      r * (0.4 + rand() * 0.13),
      -a,
      0,
      Math.PI * 2
    )
    c.fill()
  }
  c.fillStyle = '#f7a051'
  c.beginPath()
  c.arc(x, y, r * 0.285, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#fffabe'
  c.beginPath()
  c.arc(x - 1, y - 1, r * 0.153, 0, Math.PI * 2)
  c.fill()
}

// Hand-painted sprays, crossed twice along a bed instead of individual petals.
function flowerAtlas() {
  const rand = rng(768)
  return paint(512, 256, (c) => {
    for (let k = 0; k < 2; k++) {
      c.save()
      c.translate(k * 256, 0)
      for (let j = 0; j < 240; j++) {
        const x = 16 + rand() * 224
        const y = 75 + rand() * 151
        c.fillStyle = ['#427d4e', '#478559', '#6d9341', '#8ab554', '#97c560'][j % 5]
        c.beginPath()
        c.ellipse(x, y, 5 + rand() * 8, 12 + rand() * 11, rand() * 3, 0, Math.PI * 2)
        c.fill()
      }
      for (let j = 0; j < 52; j++) {
        const x = 24 + rand() * 208
        const y = 28 + rand() * 143 + (20 * Math.abs(x - 128)) / 128
        const a = k
          ? ['#f0a130', '#ffcd4a', '#ffe671', '#fff2a6']
          : ['#ef5d72', '#fc91a2', '#fcb8ce', '#fff4e1']
        blossom(c, x, y, 8 + rand() * 14, a[j % 4], rand)
      }
      c.restore()
    }
  })
}

export function flowers(scene: T.Group, low: boolean) {
  const b = new Batch()
  const rand = rng(415)
  function sprays(x: number, y: number, z: number, w: number, h: number, kind: number) {
    const u = kind * 0.5
    const inset = 0.005
    const uv = [u + inset, 0.003, u + 0.5 - inset, 0.003, u + 0.5 - inset, 0.997, u + inset, 0.997]
    const start = rand() * Math.PI
    const n = low ? 2 : 3
    for (let i = 0; i < n; i++) {
      const a = start + (Math.PI * i) / n
      const dx = Math.cos(a) * w * 0.5,
        dz = Math.sin(a) * w * 0.5
      b.quad(
        0xffffff,
        [x - dx, y, z - dz],
        [x + dx, y, z + dz],
        [x + dx, y + h, z + dz],
        [x - dx, y + h, z - dz],
        uv
      )
    }
  }
  for (const offset of dining.beds) {
    const kind = Math.abs(offset) === 10 ? 0 : 1
    for (let i = 0; i < 11; i++) {
      const x = dining.x - 2.48 - i * 0.392
      const y = 0.604
      for (let k = -1; k <= 1; k++) {
        sprays(
          x + 0.05 * (rand() - 0.5),
          y - 0.025,
          dining.z + offset + k * 0.52,
          0.65,
          0.43 + rand() * 0.1,
          kind
        )
      }
    }
  }
  const mesh = new T.Mesh(
    b.finish(),
    new T.MeshBasicMaterial({ map: flowerAtlas(), vertexColors: true, alphaTest: 0.48, side: T.DoubleSide })
  )
  scene.add(mesh)
}

// Recessed entrances use their own small paint atlas. Closed doors frame the
// edge of this scene, with blue tree reflections and a hint of light behind.
