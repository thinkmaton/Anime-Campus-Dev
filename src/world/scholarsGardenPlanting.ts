import * as T from 'three'
import type { Garden } from './scholarsGarden'
import { Batch, paint, randomSequence, type Point } from './outdoorsGeometry'

// One small cut-out sheet carries the crowns, azaleas and trailing willow leaves.
function foliage() {
  return paint(512, 256, (c) => {
    const rand = randomSequence(657)
    const leaf = (x: number, y: number, r: number, h: number, color: string) => {
      c.beginPath()
      c.fillStyle = color
      c.ellipse(x, y, r, h, rand() * 2 - 1, 0, Math.PI * 2)
      c.fill()
    }
    leaf(128, 128, 77, 82, '#397346')
    for (let i = 0; i < 670; i++) {
      const a = rand() * Math.PI * 2,
        d = Math.sqrt(rand()) * 105,
        x = 128 + Math.cos(a) * d,
        y = 128 + Math.sin(a) * d
      const n = Math.floor((240 - y) * 0.013 + rand() * 1.9)
      leaf(x, y, 4 + rand() * 11, 2 + rand() * 7, ['#255448', '#3b7944', '#5b943f', '#92ba52', '#c9df69'][n])
    }
    for (let i = 0; i < 460; i++) {
      const x = 268 + rand() * 231,
        y = 24 + rand() * 92
      leaf(x, y, 4 + rand() * 7, 6 + rand() * 9, y < 68 ? '#90b84a' : '#407637')
      if (i % 4 === 0) leaf(x, 11 + rand() * 49, 6, 7, ['#f58293', '#ffe9cc', '#ef4550'][i % 3])
    }
    for (let i = 0; i < 14; i++) {
      const x = 263 + i * 18,
        y = 176 + rand() * 74
      c.fillStyle = '#648e43'
      c.fillRect(x, 128, 2, y - 129)
      for (let j = 133; j < y - 6; j += 6) leaf(x, j, 2, 6, j < 150 ? '#578541' : '#94c969')
    }
  })
}

export function planting(g: Garden) {
  const b = g.solid,
    leaves = new Batch(),
    rand = randomSequence(598)
  function spray([x, y, z]: Point, w: number, h: number, type = 0) {
    const u = type ? 0.501 : 0,
      v = type === 1 ? 0.502 : 0
    const uv = [u, v, u + 0.497, v, u + 0.497, type === 2 ? 0.496 : 1, u, type === 2 ? 0.496 : 1]
    const random = rand() * 2
    for (let i = 0; i < 3; i++) {
      const dx = (w * Math.cos(random + (i * Math.PI) / 3)) / 2,
        dz = (w * Math.sin(random + (i * Math.PI) / 3)) / 2
      leaves.quad(
        0xffffff,
        [x - dx, y - h / 2, z - dz],
        [x + dx, y - h / 2, z + dz],
        [x + dx, y + h / 2, z + dz],
        [x - dx, y + h / 2, z - dz],
        uv
      )
    }
  }
  for (const [x, z, h] of [
    [-24, 6.6, 8],
    [-13.65, 6.88, 8.5],
    [-24, -13.5, 8.2],
    [-8, -18.68, 7.3],
    [8, -18.68, 7.8],
    [22, -9, 9],
    [22, 10, 8.6],
    [6.6, 15.52, 6.25],
    [12.35, 4.83, 7.6],
    [-12.4, 14.4, 7.7],
  ]) {
    g.block(x, z, 0.46, 0.46, h * 0.52)
    b.beam(0x70503f, [x, 0, z], [x + 0.17, h * 0.67, z], 0.42, 6)
    for (let i = 0; i < 7; i++) {
      const a = i * 2.41,
        d = (1 - i / 7) * h * 0.266
      const p: Point = [
        Math.max(-24.45, x + Math.cos(a) * d),
        h * (0.61 + i * 0.054),
        Math.max(-17.45, z + Math.sin(a) * d),
      ]
      b.beam(0x654e3e, [x + 0.14, h * 0.45, z], p, 0.144, 5)
      spray(p, 4.05 + rand(), 3.42 + rand())
      if (z < 0 || x === 12.35) spray([p[0], p[1] - 2.13, p[2]], 2.52, 2.9, 2)
    }
    if (x < -13 && z > 0) {
      b.box(0xd4c4ac, [x, 0.234, z], [2.5, 0.468, 2.46])
      b.box(0x7f9c44, [x, 0.469, z], [2.2, 0.05, 2.16])
      g.block(x, z, 2.5, 2.46, 0.49)
    }
  }
  for (const [x, z] of [
    [0, 16.8],
    [-19, 15.7],
  ]) {
    for (const s of [-1, 1])
      for (let j = 0; j < 8; j++) spray([x + s * (1.53 + j * 0.398), 0.456, z + 0.53], 0.612, 0.367, 1)
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 12; j++) spray([side * (2 + j * 0.92), 0.395, -13.38], 1.27, 0.85)
    for (let j = 0; j < 19; j++) {
      const x = side * (3.6 + rand() * 8.43),
        z = -0.51 - rand() * 11.82
      const r = 0.11 + rand() * 0.15
      b.beam(0x628845, [x, 0.11, z], [x, 0.126, z], 2 * r, 7)
      if (j % 4 === 0) b.beam(0xff96a9, [x, 0.129, z], [x, 0.238, z], 0.129, 6)
    }
  }
  const mat = new T.MeshBasicMaterial({ map: foliage(), alphaTest: 0.48, side: T.DoubleSide })
  g.mesh('GardenPlanting', leaves.finish(), mat, true)
}
