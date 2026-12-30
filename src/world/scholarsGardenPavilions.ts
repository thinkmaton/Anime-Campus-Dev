import * as T from 'three'
import { Batch, paint, type Point } from './outdoorsGeometry'
import type { Garden } from './scholarsGarden'

const jade = 0x247660,
  red = 0xb72c24,
  gold = 0xe3aa52,
  ivory = 0xffe2a0
const directions = [-1, 1]

function tiles() {
  return paint(192, 192, (c) => {
    for (let i = 0; i < 6; i++) {
      const x = i * 32
      const tone = c.createLinearGradient(x, 0, x + 32, 0)
      for (const [pos, ink] of [
        [0, '#16493d'],
        [0.25, '#39796a'],
        [0.63, '#2d695b'],
        [0.7, '#235346'],
        [0.8, '#639c82'],
        [0.9, '#337858'],
        [1, '#143d3c'],
      ] as const)
        tone.addColorStop(pos, ink)
      c.fillStyle = tone
      c.fillRect(x, 0, 32, 192)
      c.fillStyle = '#1b5144'
      for (let j = 0; j < 4; j++) c.fillRect(x, j * 48, 32, 1.6)
    }
  })
}

function lintel() {
  return paint(384, 64, (c) => {
    c.fillStyle = '#214960'
    c.fillRect(0, 0, 384, 64)
    c.lineWidth = 2
    c.strokeStyle = '#ebd192'
    c.fillStyle = '#295e51'
    for (const x of [0, 384]) {
      c.save()
      c.translate(x, 0)
      if (x) c.scale(-1, 1)
      c.strokeRect(4, 4, 44, 56)
      c.beginPath()
      for (let i = 0; i <= 8; i++) {
        const a = (i * Math.PI) / 4,
          r = i % 2 ? 10 : 18
        c.lineTo(26 + r * Math.cos(a), 32 + r * Math.sin(a))
      }
      c.fill()
      c.stroke()
      for (const y of [8, 56]) {
        const s = y === 8 ? 1 : -1
        c.beginPath()
        c.moveTo(53, y)
        for (const offset of [0, 22, 44]) {
          c.lineTo(71 + offset, y)
          c.lineTo(82 + offset, y + s * 12)
          c.lineTo(93 + offset, y)
        }
        c.lineTo(192, y)
        c.stroke()
      }
      c.restore()
    }
    c.beginPath()
    for (const [x, y] of [
      [123, 32],
      [143, 14],
      [241, 14],
      [261, 32],
      [241, 50],
      [143, 50],
    ])
      c.lineTo(x, y)
    c.closePath()
    c.fill()
    c.stroke()
  })
}

export function pavilions(g: Garden) {
  const b = g.solid,
    roof = new Batch(),
    art = new Batch()
  function pavilion(x: number, z: number, w: number, d: number, link = false) {
    const a = w / 2,
      bz = d / 2,
      r = link ? 0.45 : 0.8
    const eaves = link ? 2.72 : 3.5,
      crown = link ? 3.45 : 5.32
    const rx = Math.max(0.02, a - bz),
      rz = Math.max(0.02, bz - a)
    // Four curved roof slopes. The projecting eave flares at each corner,
    // while the ridge narrows to a finial on square pavilions.
    for (let edge = 0; edge < 4; edge++) {
      const front = edge % 2 === 0,
        s = edge < 2 ? 1 : -1
      const run = front ? a : bz
      function at(u: number, v: number, dy = 0): Point {
        const px = rx + (a - rx) * v,
          pz = rz + (bz - rz) * v
        const y = eaves + (crown - eaves) * (1 - v) ** 1.65 + (link ? 0.12 : 0.535) * u ** 4 * v ** 2 + dy
        return [x + (front ? -u : 1) * px * s, y, z + (front ? 1 : u) * pz * s]
      }
      const count = link ? 4 : 8
      const repeat = run * 1.6
      for (let j = 0; j < count; j++) {
        const l = (2 * j) / count - 1,
          h = (2 * (j + 1)) / count - 1
        for (let i = 0; i < 4; i++) {
          const u = i / 4,
            v = (i + 1) / 4
          const a0 = (j / count) * repeat,
            a1 = ((j + 1) / count) * repeat
          roof.quad(0xffffff, at(l, u), at(h, u), at(h, v), at(l, v), [
            a0,
            1 - u,
            a1,
            1 - u,
            a1,
            1 - v,
            a0,
            1 - v,
          ])
        }
        b.quad(ivory, at(l, 1), at(h, 1), at(h, 1, -0.236), at(l, 1, -0.236))
        b.quad(gold, at(l, 1, -0.236), at(h, 1, -0.236), at(h, 0.78, -0.33), at(l, 0.78, -0.33))
      }
      for (let i = 0; i < 4; i++) b.beam(jade, at(1, i / 4, 0.04), at(1, (i + 1) / 4, 0.04), 0.109, 0)
      if (!link) {
        const p = at(1, 1)
        b.beam(jade, p, [p[0], p[1] + 0.34, p[2]], 0.122, 0)
      }
      const off = front ? bz - r : a - r
      const rail = (u: number, h: number): Point => [x + (front ? u : off) * s, h, z + (front ? off : u) * s]
      const span = run - r
      const hi = eaves - 0.235,
        lo = hi - 0.372
      b.beam(0x193954, rail(-span, lo + 0.19), rail(span, lo + 0.19), 0.371, 0)
      const p = (u: number, h: number): Point => {
        const pt = rail(u, h)
        pt[front ? 2 : 0] += s * 0.191
        return pt
      }
      art.quad(0xffffff, p(-span, lo), p(span, lo), p(span, hi), p(-span, hi), [0, 0, 2, 0, 2, 1, 0, 1])
    }
    b.box(ivory, [x, eaves - 0.194, z], [w - 0.34, 0.135, d - 0.34])
    b.box(jade, [x, crown + 0.047, z], [rx * 2 + 0.116, 0.145, rz * 2 + 0.116])
    if (!link) {
      b.beam(0x185649, [x, crown, z], [x, crown + 0.416, z], 0.172)
      b.beam(gold, [x, crown + 0.21, z], [x, crown + 0.284, z], 0.24)
    }
    b.box(0xe4d9c2, [x, 0.09, z], [w - 2 * r + 0.81, 0.18, d - 2 * r + 0.81])
    g.block(x, z, w - 2 * r + 0.81, d - 2 * r + 0.81, 0.18)
    for (const i of directions)
      for (const k of directions) {
        const px = x + i * (a - r),
          pz = z + k * (bz - r)
        b.beam(red, [px, 0.19, pz], [px, eaves - 0.202, pz], link ? 0.24 : 0.319, 8)
        b.box(0xd2c4ac, [px, 0.34, pz], [0.405, 0.32, 0.405])
        b.box(gold, [px, eaves - 0.682, pz], [0.484, 0.167, 0.484])
        g.block(px, pz, 0.403, 0.403, eaves)
      }
  }
  pavilion(-8.53, 15.96, 5.55, 5.53)
  pavilion(-19.4, -0.7, 7.26, 5.76)
  pavilion(-16.5, -11.86, 5.76, 5.76)
  pavilion(-16.5, -6.46, 3.67, 6.55, true)
  pavilion(16.5, -11.86, 5.76, 5.76)
  pavilion(16.5, -1.07, 5.76, 5.76)
  pavilion(16.5, -6.46, 3.67, 6.55, true)
  // Keep every pavilion's centreline open for an uninterrupted walk.
  for (const [x, z] of [
    [-10.505, 15.96],
    [-22.23, -0.7],
    [-18.58, -11.86],
    [18.58, -11.86],
    [18.58, -1.07],
  ]) {
    for (const u of [-1.18, 1.18]) b.box(0xc7bfaf, [x, 0.387, z + u], [0.32, 0.414, 0.19])
    b.box(0xffedd7, [x, 0.611, z], [0.443, 0.106, 3.42])
    g.block(x, z, 0.443, 3.42, 0.67)
    for (const u of [-1, 0, 1]) g.seat(x, 0.665, z + u, (Math.sign(x) * Math.PI) / 2)
  }
  for (const side of directions) {
    const x = side * 15.118
    for (let i = -3; i <= 3; i++) {
      const z = -6.46 + i * 0.724
      b.beam(red, [x, 0.317, z - 0.35], [x, 1.161, z + 0.35], 0.062, 0)
      b.beam(red, [x, 0.317, z + 0.35], [x, 1.161, z - 0.35], 0.062, 0)
    }
    for (const y of [0.32, 1.17]) b.box(0x893129, [x, y, -6.46], [0.094, 0.094, 5.57])
    g.block(x, -6.46, 0.11, 5.54, 1.2)
  }
  g.mesh('JadeRoofs', roof.finish(), new T.MeshLambertMaterial({ map: tiles(), side: T.DoubleSide }), true)
  g.mesh('DecoratedLintels', art.finish(), new T.MeshBasicMaterial({ map: lintel(), side: T.DoubleSide }))
}

// A patinated bronze greeting the reader, modelled from rings of draped
// fabric, paired hanging sleeves, joined hands, beard, hair knot and cap.
export function bronze(g: Garden) {
  const x = -19,
    z = 5,
    b = g.solid
  const cloak = 0x534c40,
    dark = 0x393b34,
    edge = 0x73674f,
    skin = 0x836e52
  const ball = new T.SphereGeometry(1, 10, 6)
  const p = (u: number, y: number, v: number): Point => [x + u, y, z + v]
  b.box(0x5f584b, p(0, 0.15, 0), [2.07, 0.23, 1.51])
  b.box(dark, p(0, 0.312, 0), [1.85, 0.112, 1.29])
  g.block(x, z, 2.07, 1.51, 3.4)
  const profile = [
    [0.35, 1, 0.63],
    [0.5, 0.82, 0.512],
    [0.96, 0.62, 0.46],
    [1.73, 0.509, 0.39],
    [2.34, 0.61, 0.35],
    [2.54, 0.37, 0.301],
    [2.715, 0.186, 0.214],
  ]
  function point(i: number, j: number) {
    const [y, w, d] = profile[j],
      a = (i * Math.PI) / 12
    const k = i % 2 ? 0.927 : 1
    return p(Math.sin(a) * w * k, y, Math.cos(a) * d * k)
  }
  for (let i = 0; i < 24; i++)
    for (let j = 1; j < profile.length; j++)
      b.quad(i % 2 ? cloak : dark, point(i, j - 1), point(i + 1, j - 1), point(i + 1, j), point(i, j))
  for (const side of directions) {
    b.beam(cloak, p(side * 0.45, 2.31, 0), p(side * 0.59, 1.95, 0.28), 0.48)
    b.add(ball, cloak, p(side * 0.55, 1.75, 0.44), [0.291, 0.615, 0.319])
    b.beam(edge, p(side * 0.536, 1.957, 0.469), p(side * 0.184, 2.387, 0.597), 0.44)
    b.beam(dark, p(side * 0.208, 2.35, 0.58), p(side * 0.166, 2.397, 0.61), 0.503)
    b.add(ball, skin, p(side * 0.087, 2.436, 0.626), [0.123, 0.102, 0.128])
    b.beam(edge, p(side * 0.215, 2.605, 0.222), p(-side * 0.185, 2.184, 0.367), 0.055, 0)
    b.add(ball, dark, p(side * 0.336, 0.418, 0.592), [0.168, 0.106, 0.225])
  }
  b.add(ball, skin, p(0, 2.873, 0.045), [0.249, 0.326, 0.264])
  b.add(ball, dark, p(0, 3.051, -0.041), [0.268, 0.229, 0.288])
  b.add(ball, dark, p(0, 3.282, -0.11), [0.147, 0.12, 0.116])
  b.box(edge, p(0, 3.119, 0.025), [0.538, 0.057, 0.453])
  b.add(ball, dark, p(0, 2.618, 0.302), [0.143, 0.313, 0.132])
  b.add(ball, skin, p(0, 2.857, 0.296), [0.041, 0.079, 0.057])
  for (const s of directions) {
    b.beam(dark, p(s * 0.026, 2.966, 0.296), p(s * 0.151, 2.975, 0.242), 0.038, 0)
    b.beam(dark, p(s * 0.049, 2.912, 0.301), p(s * 0.117, 2.915, 0.275), 0.022, 0)
    b.beam(dark, p(s * 0.028, 2.791, 0.318), p(s * 0.139, 2.746, 0.287), 0.055, 0)
  }
  // Bronze bamboo slips, tied with two cords and curled at both ends.
  b.box(0xddd0b5, [x, 0.48, 9], [1.86, 0.854, 1.061])
  b.box(0xfce9ca, [x, 0.915, 9], [2.05, 0.113, 1.19])
  for (let i = -8; i <= 8; i++) {
    const u = i * 0.075
    b.box(edge, [x + u, 1 + u * u * 0.36, 9], [0.067, 0.051, 0.68])
  }
  for (const s of directions) {
    b.beam(dark, [x + s * 0.663, 1.155, 8.642], [x + s * 0.663, 1.155, 9.358], 0.236, 10)
    for (const i of [-1, 1])
      b.beam(0xad8e52, [x, 1.038, 9 + s * 0.226], [x + i * 0.633, 1.174, 9 + s * 0.226], 0.023, 0)
  }
  g.block(x, 9, 2.06, 1.19, 1.275)
}
