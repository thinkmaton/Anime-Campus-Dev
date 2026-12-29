// School's 2026 spring account: science-garden, science-parasol, reading-shelf and reading-hall.
// A local 12 x 9 m envelope, floor at y=0. Keep the full central 4 m approach clear.
import * as T from 'three'
import { Batch, paint, randomSequence, type Point } from './outdoorsGeometry'
import type { Box } from '../player/physics'

type Seat = { x: number; y: number; z: number; yaw: number }
type Kind = 'science' | 'arts'
const honey = 0xd4a36e,
  maple = 0xf1c990,
  brass = 0xb77b46,
  walnut = 0x92532b
const ink = 0x303c42,
  ivory = 0xfff6de,
  dark = 0x344941
const randLeaf = [0x42804a, 0x658e32, 0x8dbb42, 0x539f59, 0x34825d]

// Canvas artwork is authored here. No photography, names, or access codes are used.
function details(kind: Kind, boxes: Box[]) {
  return paint(1024, 512, (c) => {
    const rand = randomSequence(359)
    const fill = (v: string, x: number, y: number, w: number, h: number) => {
      c.fillStyle = v
      c.fillRect(x, y, w, h)
    }
    const title = kind === 'science' ? '花 影 流 年' : '香 山 书 房'
    fill('#aa7445', 0, 0, 512, 132)
    fill('#ffdb90', 4, 4, 504, 124)
    fill('#245352', 8, 8, 496, 116)
    c.fillStyle = '#ffefc8'
    c.textAlign = 'center'
    c.font = 'bold 61px "Kaiti SC",serif'
    c.fillText(title, 256, 80)
    c.fillStyle = '#ffda8a'
    c.font = '16px system-ui'
    c.fillText(kind === 'science' ? 'G A R D E N      T E R R A C E' : 'R E A D I N G      R O O M', 256, 109)
    // Book spines on the left, grass/plank floor at right, library screen below.
    fill('#70513e', 0, 132, 512, 215)
    let x = 0
    while (x < 503) {
      const h = 110 + rand() * 81,
        w = 20 + rand() * 21
      fill(
        ['#c06c58', '#758da1', '#ead6a3', '#466e77', '#a8c6bd', '#a79b7d', '#923e42'][Math.floor(rand() * 7)],
        x,
        344 - h,
        w - 2,
        h
      )
      fill('#f4e4bb', x + 1, 349 - h, w - 4, 6)
      fill('#80504266', x + 3, 356 - h, w - 7, 30)
      fill('#f7eede', x + 3, 328, w - 9, 10)
      x += w
    }
    fill('#214a5e', 0, 348, 512, 164)
    fill('#b1dacc', 9, 357, 494, 146)
    fill('#226366', 9, 357, 494, 42)
    c.fillStyle = '#fff9dd'
    c.font = 'bold 26px sans-serif'
    c.fillText('图书自助服务', 256, 386)
    for (let i = 0; i < 3; i++) {
      fill('#fff9ea', 24 + i * 158, 411, 143, 77)
      c.fillStyle = '#294450'
      c.fillText(['借书', '还书', '查询'][i], 95 + 158 * i, 456)
    }
    if (kind === 'science') {
      fill('#79b74a', 512, 0, 512, 512)
      for (let i = 0; i < 46000; i++) {
        fill(i % 2 ? '#bde0687d' : '#4985357a', 512 + rand() * 511, rand() * 510, 1, 2 + rand() * 3)
      }
    } else {
      for (let i = 0; i < 38; i++) {
        fill(['#d6a775', '#dba56f', '#e3b782', '#ddb37b'][i % 4], 512, i * 13.5, 512, 14)
        fill('#85573a5e', 512, i * 13.5, 512, 0.9)
        for (let j = -1; j < 5; j++) {
          const start = 512 + j * 117 + (i % 3) * 39
          fill('#90513066', Math.max(512, start), i * 13.5, 1, 13)
          for (let k = 0; k < 5; k++) {
            const at = start + rand() * 69
            if (at > 514) fill('#ffedce3d', at, i * 13.5 + rand() * 13, rand() * 45, 1)
          }
        }
      }
    }
    // Bake the contact shadows into the floor atlas, including when the sun is disabled.
    c.save()
    c.beginPath()
    c.rect(512, 0, 512, 512)
    c.clip()
    c.filter = 'blur(6px)'
    for (const box of boxes) {
      const X = 768 + box.x * 42.67,
        Z = 256 + box.z * 56.89
      const w = box.w * 42.67,
        d = box.d * 56.89
      fill('#342b414f', X - w / 2 - 3, Z - d / 2 - 4, w + 6, d + 8)
    }
    c.filter = 'none'
    for (let j = 1; j < 15; j++) {
      c.strokeStyle = '#2c3b4b05'
      c.lineWidth = 1 + j * 1.4
      c.strokeRect(512, 0, 512, 512)
    }
    c.restore()
  })
}
const uv = (l: number, t: number, r: number, b: number) => [
  l / 1024,
  1 - b / 512,
  r / 1024,
  1 - b / 512,
  r / 1024,
  1 - t / 512,
  l / 1024,
  1 - t / 512,
]
class Interior {
  solid = new Batch()
  printed = new Batch()
  boxes: Box[] = []
  seats: Seat[] = []
  random = randomSequence(415)
  flower = new T.IcosahedronGeometry(1, 0)
  blossom = new T.SphereGeometry(1, 6, 4)
  pot = new T.CylinderGeometry(0.206, 0.141, 0.38, 10)
  top = new T.CylinderGeometry(0.222, 0.221, 0.06, 10)
  block(x: number, z: number, w: number, d: number, h: number) {
    this.boxes.push({ x, y: h / 2, z, w, h, d })
  }
  plant(x: number, z: number, scale = 1, floor = 0, flowers = false) {
    const m = this.solid
    m.add(this.pot, flowers ? 0xc27a50 : ivory, [x, floor + 0.19 * scale, z], [scale, scale, scale])
    m.add(this.top, flowers ? 0xe39a65 : 0xe2d4b9, [x, floor + 0.354 * scale, z], [scale, scale, scale])
    for (let j = 0; j < 12; j++) {
      const a = j * 2.39996
      const u = Math.cos(a),
        v = Math.sin(a)
      const r = (0.29 + this.random() * 0.17) * scale,
        tip = (0.64 + this.random() * 0.41) * scale + floor
      const base: Point = [x, floor + 0.37 * scale, z]
      const point = (t: number, w: number): Point => {
        const y = base[1] + (tip - base[1]) * Math.sin(1.91 * t)
        return [x + u * r * t - v * w * scale, y - Math.abs(w) * scale * 0.44, z + v * r * t + u * w * scale]
      }
      const end = point(1, 0)
      const a1 = point(0.35, 0.074),
        b1 = point(0.35, -0.074),
        a2 = point(0.77, 0.08),
        b2 = point(0.77, -0.08)
      m.quad(randLeaf[j % 5], base, a1, a2, end)
      m.quad(randLeaf[(j + 1) % 5], base, end, b2, b1)
      if (j % 3 === 1 && flowers) {
        m.add(
          this.blossom,
          [0xda3656, 0xfa607a, 0xe64b49][((j - 1) / 3) % 3],
          [end[0], end[1] + 0.02 * scale, end[2]],
          [0.087 * scale, 0.06 * scale, 0.087 * scale]
        )
      }
    }
  }
}
function garden(q: Interior) {
  const m = q.solid
  // Trellis beside the courtyard rail. Its arch clears standing and jumping visitors.
  const x = -4.91
  const point = (a: number): Point => [x, 1.93 + 1.48 * Math.sin(a), 2.32 * Math.cos(a)]
  for (const s of [-1, 1]) {
    m.beam(dark, [x, 0.1, 2.32 * s], point(s === 1 ? 0 : Math.PI), 0.058, 7)
    m.box(0xfef8dd, [x, 0.23, 2.45 * s], [1.36, 0.44, 0.63])
    m.box(0x614137, [x, 0.448, 2.45 * s], [1.29, 0.022, 0.557])
    for (let i = 0; i < 4; i++) q.plant(x - 0.46 + 0.31 * i, 2.45 * s, 0.58, 0.32)
    q.block(x, 2.45 * s, 1.39, 0.7, 1.23)
  }
  for (let k = 0; k < 22; k++) {
    const a = (k * Math.PI) / 22,
      b = ((k + 1) * Math.PI) / 22
    m.beam(0x56785e, point(a), point(b), 0.059, 6)
    for (let i = 0; i < 3; i++) {
      const [u, y, z] = point(a + 0.047 * i)
      m.add(
        q.flower,
        i === 0 && k % 2 ? 0xffd7c3 : randLeaf[(i + k) % 5],
        [u + 0.17 * (q.random() - 0.5), y + 0.16 * (q.random() - 0.5), z + 0.16 * (q.random() - 0.5)],
        [0.14, 0.104, 0.095]
      )
    }
  }
  const px = -2.03,
    pz = -3.16
  // Parasol with radial seams, scalloped valance and supporting ribs.
  m.beam(walnut, [px, 0.02, pz], [px, 2.98, pz], 0.067, 8)
  const rim = (angle: number, r: number, y: number): Point => [
    px + r * Math.cos(angle),
    y,
    pz + r * Math.sin(angle),
  ]
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI * 0.2,
      b = (i + 1) * Math.PI * 0.2
    const c = i % 2 ? 0xca293f : 0xed4250
    m.quad(c, rim(a, 0.036, 2.9), rim(a, 0.48, 2.66), rim(b, 0.48, 2.66), rim(b, 0.036, 2.9))
    m.quad(c, rim(a, 0.48, 2.66), rim(a, 1.277, 2.47), rim(b, 1.277, 2.47), rim(b, 0.48, 2.66))
    m.quad(0xa72037, rim(a, 1.277, 2.47), rim(a, 1.277, 2.404), rim(b, 1.277, 2.404), rim(b, 1.277, 2.47))
    m.beam(0x763630, rim(a, 0.02, 2.86), rim(a, 0.48, 2.631), 0.021, 4)
    m.beam(0x763630, rim(a, 0.48, 2.631), rim(a, 1.252, 2.451), 0.021, 4)
    m.beam(0x8c4837, rim(a, 0.02, 2.205), rim(a, 0.672, 2.583), 0.021, 4)
  }
  m.add(new T.CylinderGeometry(0.633, 0.648, 0.083, 20), ivory, [px, 0.755, pz], [1, 1, 1])
  m.add(new T.CylinderGeometry(0.146, 0.244, 0.568, 12), honey, [px, 0.297, pz], [1, 1, 1])
  m.add(new T.CylinderGeometry(0.634, 0.663, 0.147, 20), 0xf2e2cd, [px, 0.645, pz], [1, 1, 1])
  q.plant(px - 0.216, pz + 0.169, 0.25, 0.796, true)
  q.block(px, pz, 1.3, 1.26, 0.83)
  for (const s of [-1, 1]) {
    const cx = px + s * 0.894
    const wire = 0x333b3d
    m.box(wire, [cx, 0.431, pz], [0.493, 0.068, 0.485])
    m.box(0xdec091, [cx, 0.472, pz], [0.437, 0.037, 0.44])
    for (const v of [-1, 1]) {
      m.beam(wire, [cx + 0.223 * s, 0.019, pz + v * 0.225], [cx + 0.232 * s, 0.827, pz + v * 0.217], 0.035, 5)
      m.beam(wire, [cx - 0.225 * s, 0.019, pz + v * 0.225], [cx - 0.199 * s, 0.598, pz + v * 0.22], 0.035, 5)
      m.beam(wire, [cx - 0.201 * s, 0.599, pz + v * 0.22], [cx + 0.223 * s, 0.638, pz + v * 0.22], 0.036, 5)
    }
    for (let k = 0; k < 6; k++) m.box(wire, [cx + s * 0.241, 0.541 + k * 0.055, pz], [0.04, 0.037, 0.434])
    q.seats.push({ x: cx, y: 0.49, z: pz, yaw: (Math.PI / 2 + 0.47) * s })
    q.block(cx, pz, 0.52, 0.51, 0.85)
  }
  // A small blue practice table and white net on the opposite side of the aisle.
  const tx = -1.51,
    tz = 3.2
  m.box(0x3f709f, [tx, 0.742, tz], [2.72, 0.07, 1.51])
  for (const sign of [-1, 1]) {
    m.box(ivory, [tx, 0.781, tz + sign * 0.733], [2.72, 0.008, 0.024])
    m.box(ivory, [tx + sign * 1.343, 0.781, tz], [0.023, 0.008, 1.51])
    for (const v of [-1, 1]) m.box(ink, [tx + sign * 1.13, 0.355, tz + v * 0.58], [0.055, 0.71, 0.055])
    m.box(ink, [tx, 0.848, tz + sign * 0.783], [0.042, 0.3, 0.043])
    const paddle = new T.CylinderGeometry(0.103, 0.103, 0.016, 12)
    m.add(paddle, sign === 1 ? ink : 0xd2342e, [tx + sign * 0.873, 0.8, tz - 0.32], [1, 1, 0.85])
    m.box(honey, [tx + sign * 1.023, 0.8, tz - 0.32], [0.151, 0.023, 0.043])
  }
  m.box(ivory, [tx, 0.782, tz], [2.718, 0.008, 0.013])
  for (let i = 0; i < 9; i++) m.box(ink, [tx, 0.794 + i * 0.021, tz], [0.022, 0.01, 1.56])
  m.box(ivory, [tx, 0.982, tz], [0.027, 0.026, 1.6])
  q.block(tx, tz, 2.79, 1.59, 1)
  // Potted border, bamboo grille and a wood seat beside the parapet.
  for (let k = 0; k < 9; k++) m.box(honey, [1.78 + k * 0.355, 0.93, 4.275], [0.045, 1.82, 0.055])
  for (let k = 0; k < 4; k++) m.box(honey, [3.2, 0.37 + k * 0.446, 4.24], [3.02, 0.046, 0.063])
  for (let i = 0; i < 10; i++) {
    const x = 1.01 + i * 0.486,
      z = 3.63 + 0.207 * Math.sin(i * 1.6)
    q.plant(x, z, 0.93 + Math.sin(i * 3.86) * 0.33, 0, i % 3 !== 0)
  }
  q.block(3.18, 3.65, 4.99, 1, 0.93)
  const bx = 2.51,
    bz = -3.55
  for (let i = 0; i < 4; i++) m.box(honey, [bx, 0.465, bz + (i - 1.5) * 0.139], [2.59, 0.065, 0.131])
  for (const v of [-1, 1]) m.box(walnut, [bx + v * 1.02, 0.22, bz], [0.1, 0.44, 0.434])
  for (let i = 0; i < 2; i++) m.box(maple, [bx, 0.723 + 0.175 * i, bz - 0.266], [2.59, 0.154, 0.055])
  q.seats.push({ x: bx, y: 0.49, z: bz, yaw: Math.PI })
  q.block(bx, bz, 2.6, 0.62, 0.97)
  for (const x of [1.034, 4.56]) {
    q.plant(x, -3.45, 1.44, 0, true)
    q.block(x, -3.45, 0.57, 0.62, 1.45)
  }
}

function reading(q: Interior) {
  const m = q.solid,
    printed = q.printed
  // Timber ceiling battens and inset strips of reading light.
  m.box(0x775a44, [0, 4.078, 0], [11.84, 0.05, 8.84])
  for (let i = 0; i < 46; i++)
    m.box(i % 3 === 0 ? honey : maple, [-5.74 + 0.255 * i, 4, 0], [0.149, 0.137, 8.84])
  for (const side of [-1, 1])
    for (let k = -1; k <= 1; k++) {
      const x = side * 2.77
      m.box(0xf5f5df, [x, 3.93, k * 2.82], [3.64, 0.085, 0.16])
      m.box(0xffffee, [x, 3.88, k * 2.82], [3.58, 0.025, 0.154])
    }
  const books = (x: number, y: number, z: number, side: number, w: number, h: number) => {
    const dx = (side * w) / 2
    printed.quad(
      0xffffff,
      [x - dx, y, z],
      [x + dx, y, z],
      [x + dx, y + h, z],
      [x - dx, y + h, z],
      uv(2, 136, 510, 345)
    )
  }
  // Double-sided banks of books. A single strip of illustrated spines per cubby.
  for (const side of [-1, 1]) {
    const x = 3.47,
      z = side * 3.91,
      w = 3.74,
      count = 5
    m.box(0xae7243, [x, 1.135, z + side * 0.23], [w, 2.27, 0.067])
    for (let j = 0; j <= count; j++) {
      m.box(maple, [x - w * 0.5 + (j * w) / count, 1.15, z], [0.055, 2.3, 0.555])
      m.box(maple, [x, 0.08 + j * 0.435, z], [w, 0.049, 0.555])
    }
    for (let i = 0; i < count; i++)
      for (let j = 0; j < count; j++) {
        const cx = x - w / 2 + ((i + 0.5) * w) / count,
          cy = 0.105 + j * 0.435
        if ((i + j * 3) % 9 === 4) {
          q.plant(cx, z, 0.357, cy, true)
        } else {
          books(cx, cy, z - side * 0.191, -side, 0.666, 0.375)
          m.box(0xe7d2a2, [cx, cy + 0.093, z], [0.629, 0.185, 0.317])
        }
      }
    m.box(brass, [x, 0.046, z], [w - 0.07, 0.085, 0.48])
    q.block(x, z, w + 0.07, 0.56, 2.3)
    q.plant(1.044, z, 0.965)
    q.block(1.044, z, 0.427, 0.43, 1)
  }
  // Long oak reading table with light rail, chairs, open pages and a bookmark.
  const x = -2.17,
    z = -3.454,
    w = 4.52
  m.box(honey, [x, 0.394, z - 0.147], [w - 0.17, 0.751, 0.659])
  m.box(0xe1b680, [x, 0.755, z], [w, 0.086, 1.12])
  for (const s of [-1, 1]) m.box(dark, [x + s * 1.97, 1.13, z - 0.15], [0.055, 0.71, 0.061])
  m.box(dark, [x, 1.482, z - 0.15], [4.04, 0.091, 0.163])
  m.box(ivory, [x, 1.434, z - 0.152], [3.94, 0.032, 0.129])
  q.block(x, z, w, 1.14, 1.51)
  for (let i = 0; i < 4; i++) {
    const px = x - 1.645 + i * 1.096,
      pz = -2.502
    m.box(honey, [px, 0.435, pz], [0.485, 0.06, 0.449])
    m.box(maple, [px, 0.751, pz + 0.161], [0.472, 0.329, 0.052])
    for (const v of [-1, 1])
      for (const j of [-1, 1]) {
        m.box(
          honey,
          [px + v * 0.179, j < 0 ? 0.214 : 0.422, pz + j * 0.16],
          [0.042, j < 0 ? 0.428 : 0.824, 0.046]
        )
      }
    m.box(0xebdfc9, [px, 0.813, z + 0.19], [0.487, 0.039, 0.343])
    m.box(0xfffaed, [px, 0.837, z + 0.19], [0.469, 0.013, 0.332])
    m.box(0xbc6152, [px, 0.85, z + 0.216], [0.02, 0.011, 0.389])
    for (let j = 0; j < 4; j++)
      m.box(0xbba48a, [px - 0.117, 0.847, z + 0.095 + j * 0.05], [0.154, 0.006, 0.011])
    q.seats.push({ x: px, y: 0.462, z: pz, yaw: 0 })
    q.block(px, pz, 0.49, 0.461, 0.916)
  }
  // Curved reading bench. The seat looks into the centre of the arc.
  const bx = -2.26,
    bz = 1.9,
    r = 1.68
  const at = (a: number, dist: number, y: number): Point => [
    bx + Math.sin(a) * dist,
    y,
    bz + Math.cos(a) * dist,
  ]
  for (let i = 0; i < 16; i++) {
    const a = (i - 8) * 0.136,
      b = a + 0.136
    for (const [y0, y1, c] of [
      [0.039, 0.354, honey],
      [0.354, 0.487, 0x90634b],
    ]) {
      const u = r - 0.325,
        v = r + 0.325
      m.quad(c, at(a, v, y0), at(b, v, y0), at(b, v, y1), at(a, v, y1))
      m.quad(c, at(b, u, y0), at(a, u, y0), at(a, u, y1), at(b, u, y1))
      if (y1 > 0.45) m.quad(c, at(a, v, y1), at(b, v, y1), at(b, u, y1), at(a, u, y1))
      if (i === 0) m.quad(c, at(a, u, y0), at(a, v, y0), at(a, v, y1), at(a, u, y1))
      if (i === 15) m.quad(c, at(b, u, y0), at(b, v, y0), at(b, v, y1), at(b, u, y1))
    }
    const [xx, yy, zz] = at((a + b) * 0.5, r, 0.487)
    q.block(xx, zz, 0.635, 0.63, yy)
    if (i % 4 === 2) q.seats.push({ x: xx, y: yy, z: zz, yaw: (a + b) * 0.5 })
  }
  // Low island of recommended books and a self-checkout terminal near the back.
  const shelfX = 3.355,
    shelfZ = 2.628
  m.box(honey, [shelfX, 0.51, shelfZ], [2.384, 0.974, 0.693])
  m.box(maple, [shelfX, 1.022, shelfZ], [2.451, 0.079, 0.734])
  for (let i = 0; i < 3; i++) {
    const t = shelfX + (i - 1) * 0.795
    for (let j = 0; j < 2; j++) books(t, 0.087 + j * 0.455, shelfZ - 0.353, -1, 0.715, 0.393)
  }
  books(shelfX - 0.32, 1.067, shelfZ - 0.076, -1, 1.37, 0.38)
  q.block(shelfX, shelfZ, 2.47, 0.739, 1.49)
  q.plant(shelfX + 0.848, shelfZ, 0.701, 1.057, true)
  const kioskX = 5.249,
    kioskZ = -2.618
  m.box(ink, [kioskX, 0.564, kioskZ], [0.744, 1.12, 0.699])
  m.box(0xe1d9c7, [kioskX, 1.186, kioskZ], [0.894, 0.129, 0.81])
  m.box(0x426371, [kioskX, 1.521, kioskZ - 0.163], [0.9, 0.534, 0.168])
  printed.quad(
    0xffffff,
    [kioskX - 0.415, 1.31, kioskZ - 0.075],
    [kioskX + 0.415, 1.31, kioskZ - 0.075],
    [kioskX + 0.415, 1.723, kioskZ - 0.075],
    [kioskX - 0.415, 1.723, kioskZ - 0.075],
    uv(1, 349, 511, 511)
  )
  q.block(kioskX, kioskZ, 0.91, 0.83, 1.8)
  for (const sign of [-1, 1]) {
    q.plant(-5.37, sign * 3.72, 1.19)
    q.block(-5.37, sign * 3.72, 0.56, 0.56, 1.31)
  }
}

export function quietCorner(kind: Kind) {
  const q = new Interior()
  const group = new T.Group()
  group.name = kind === 'science' ? 'ENV_BotanicalTerrace' : 'ENV_XiangshanReading'
  if (kind === 'science') garden(q)
  else reading(q)
  const y = kind === 'science' ? 3.45 : 2.08
  q.solid.box(walnut, [5.839, y, 0], [0.069, 0.671, 2.55])
  q.printed.quad(
    0xffffff,
    [5.8, y - 0.321, -1.251],
    [5.8, y - 0.321, 1.251],
    [5.8, y + 0.321, 1.251],
    [5.8, y + 0.321, -1.251],
    uv(1, 1, 510, 130)
  )
  q.printed.ground(0xffffff, -5.96, -4.46, 5.96, 4.46, 0.019, uv(514, 2, 1022, 510))
  const solid = new T.Mesh(
    q.solid.finish(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  )
  const printed = new T.Mesh(
    q.printed.finish(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, map: details(kind, q.boxes) })
  )
  solid.castShadow = true
  solid.receiveShadow = printed.receiveShadow = true
  group.add(solid, printed)
  q.flower.dispose()
  q.blossom.dispose()
  q.pot.dispose()
  q.top.dispose()
  return { group, boxes: q.boxes, seats: q.seats }
}
