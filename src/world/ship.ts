import * as T from 'three'
import config from '../../data/ship.json'
import { canvasMap, rng } from '../engine/assets'
import { Batch, type Point } from './outdoorsGeometry'
import type { Box } from '../player/physics'
import { layoutShip, station } from './shipPlan'

const iron = 0x374455,
  ivory = 0xf1e7d0,
  post = 0xd0d2cf,
  timber = 0x865339,
  amber = 0xd29b57
const c = config
const { x, z, w, d, deckY, entryX, walkWidth, landingZ, shoreZ } = c
type Ship = ReturnType<typeof layoutShip>

function rope(batch: Batch, a: Point, b: Point, sag: number, diameter = 0.033, col = ivory, n = 6) {
  const at = (t: number): Point => [
    a[0] + t * (b[0] - a[0]),
    a[1] + t * (b[1] - a[1]) - 4 * sag * t * (1 - t),
    a[2] + t * (b[2] - a[2]),
  ]
  for (let i = 0; i < n; i++) batch.beam(col, at(i / n), at((i + 1) / n), diameter, 4)
  return at
}

/** Hand-drawn timber atlas. The ink follows the bow curvature with the boards. */
function woodMap() {
  const rnd = rng(208)
  const map = canvasMap(1024, 512, (g) => {
    const board = (i: number, y: number, h: number, color: string) => {
      g.fillStyle = color
      g.fillRect(0, y, 1024, h)
      g.fillStyle = h > 22 ? '#5f402a' : '#915a3c'
      g.fillRect(0, y, 1024, h > 22 ? 2 : 1)
      g.fillStyle = h > 22 ? '#f8dda3' : '#e5ab75'
      g.fillRect(0, y + h - 1, 1024, 1)
      for (let j = 0; j < 71; j++) {
        const u = rnd() * 1030 - 60,
          v = y + 3 + rnd() * (h - 6)
        g.beginPath()
        g.moveTo(u, v)
        g.bezierCurveTo(u + 13, v + 1.5, u + 24, v - 2, u + rnd() * 105, v + 1)
        g.lineWidth = 0.5 + rnd() * 0.9
        g.strokeStyle = rnd() < 0.51 ? '#5b291e24' : '#fdf0b84f'
        g.stroke()
      }
      const seam = (i % 3) * 90 + 36
      for (let u = seam; u < 1024; u += 301) {
        g.fillStyle = '#6f4c3766'
        g.fillRect(u, y, 1, h)
        for (const a of [-4, 4]) for (const b of [0.2, 0.8]) g.fillRect(u + a, y + h * b, 1.8, 1.8)
      }
    }
    for (let i = 0; i < 8; i++) board(i, i * 40, 40, ['#dab385', '#c59a6c', '#d1a97a', '#caa475'][i % 4])
    for (let i = 0; i < 16; i++) board(i, 320 + i * 12, 12, ['#be8853', '#d6985d', '#c68557'][i % 3])
  })
  return map
}

function hull(body: Batch, surface: Batch, letters: Batch, plan: Ship) {
  const bottom = -0.89
  const point = (t: number, h: number, s: number): Point => {
    const { radius, rail, z: q } = station(c, t)
    const bow = Math.pow(Math.max(0, (t - 0.65) / 0.35), 2)
    return [x + s * radius * (0.65 + 0.35 * h), bottom + (rail - bottom) * h, q - (1 - h) * bow * 1.9]
  }
  const sections = plan.stations.length - 1
  for (let k = 0; k < sections; k++) {
    const t = k / sections,
      u = (k + 1) / sections
    const a = plan.stations[k],
      b = plan.stations[k + 1]
    const ra = a.radius * (0.65 + (0.35 * (deckY - bottom)) / (a.rail - bottom))
    const rb = b.radius * (0.65 + (0.35 * (deckY - bottom)) / (b.rail - bottom))
    const uv = (r: number) => 0.188 + (0.36 * r) / w
    surface.quad(
      0xffecce,
      [x - ra, deckY, a.z],
      [x + ra, deckY, a.z],
      [x + rb, deckY, b.z],
      [x - rb, deckY, b.z],
      [t, uv(-ra), t, uv(ra), u, uv(rb), u, uv(-rb)]
    )
    for (const s of [-1, 1]) {
      const open = s === -1 && Math.abs((a.z + b.z) * 0.5 - landingZ) < walkWidth / 2
      const capA = Math.min(1, (deckY - bottom) / (a.rail - bottom)),
        capB = Math.min(1, (deckY - bottom) / (b.rail - bottom))
      const maxA = open ? capA : 1,
        maxB = open ? capB : 1
      surface.quad(0xfff5e7, point(t, 0, s), point(u, 0, s), point(u, maxB, s), point(t, maxA, s), [
        t,
        0.376,
        u,
        0.376,
        u,
        0.376 + 0.623 * maxB,
        t,
        0.376 + 0.623 * maxA,
      ])
      if (!open) {
        body.beam(timber, point(t, 1, s), point(u, 1, s), 0.122, 0)
        body.beam(amber, point(t, 0.922, s), point(u, 0.922, s), 0.074, 0)
        for (const h of [0.785, 0.635]) {
          const a = point(t, h, s),
            b = point(u, h, s)
          a[0] += 0.012 * s
          b[0] += 0.012 * s
          body.beam(0xbe9567, a, b, 0.028, 0)
        }
      }
      const left = 0.726,
        right = 0.957
      if (t < right && u > left) {
        const v = Math.max(t, left),
          r = Math.min(u, right)
        const ink = (t: number, h: number): Point => {
          const p = point(t, h, s)
          p[0] += 0.043 * s
          p[2] += 0.029
          return p
        }
        const col = (f: number) => (s < 0 ? (f - left) / (right - left) : 1 - (f - left) / (right - left))
        letters.quad(0xffffff, ink(v, 0.444), ink(r, 0.444), ink(r, 0.772), ink(v, 0.772), [
          col(v),
          0,
          col(r),
          0,
          col(r),
          1,
          col(v),
          1,
        ])
      }
    }
  }
  for (const k of [0, 1]) {
    surface.quad(
      0xdaae8b,
      point(k, 0, -1),
      point(k, 0, 1),
      point(k, 1, 1),
      point(k, 1, -1),
      [0, 0.376, 0.5, 0.376, 0.5, 0.998, 0, 0.998]
    )
    body.beam(timber, point(k, 1, -1), point(k, 1, 1), 0.16, 0)
  }
  const bow = station(c, 1)
  body.box(0x845236, [x, bow.rail + 0.075, bow.z - 0.08], [1.28, 0.112, 0.35])
  for (const s of [-1, 1]) {
    let last: Point | undefined
    for (const t of [0, 0.098, 0.196, 0.294, 0.4, 0.5, 0.585, 0.722, 0.817, 0.901]) {
      const { z: sz, radius, rail } = station(c, t)
      const x0 = x + s * (radius - 0.067)
      const top = Math.max(deckY + 1.1, rail + 0.42)
      const now: Point = [x0, top - 0.15, sz]
      const bottom = Math.max(deckY, rail - 0.04)
      body.box(post, [x0, (top + bottom) / 2, sz], [0.17, top - bottom, 0.18])
      body.box(iron, [x0, top - 0.15, sz], [0.188, 0.059, 0.066])
      if (last && !(s === -1 && t === 0.722)) rope(body, last, now, 0.112, 0.043)
      last = now
    }
  }
  // Axial stanchions and a raised stern rail, kept clear of the gangway.
  const stern = station(c, 0)
  body.beam(
    iron,
    [x - stern.radius, stern.rail + 0.38, stern.z],
    [x + stern.radius, stern.rail + 0.38, stern.z],
    0.064
  )
  for (let i = -2; i <= 2; i++) {
    const px = x + (i * stern.radius) / 2
    body.beam(iron, [px, stern.rail, stern.z], [px, stern.rail + 0.38, stern.z], 0.05)
  }
  for (const [i, mast] of plan.masts.entries()) {
    const y = deckY + mast.h
    body.add(new T.CylinderGeometry(mast.r * 0.51, mast.r, mast.h, 10), 0xc8b999, [
      x,
      deckY + mast.h * 0.5,
      mast.z,
    ])
    body.add(new T.CylinderGeometry(0.216, 0.264, 0.32, 10), 0x755239, [x, deckY + 0.16, mast.z])
    for (const cy of [0.24, mast.h - 0.44, mast.h - 0.12]) {
      body.add(
        new T.CylinderGeometry(cy < 0.3 ? 0.21 : mast.r * 0.81, cy < 0.3 ? 0.21 : mast.r * 0.81, 0.083, 10),
        iron,
        [x, deckY + cy, mast.z]
      )
    }
    body.add(new T.SphereGeometry(0.112, 8, 5), amber, [x, y + 0.03, mast.z])
    if (i === 1 || i === 2) {
      for (const side of [-1, 1]) {
        const q = station(c, i === 1 ? 0.196 : 0.817)
        rope(
          body,
          [x, y - 0.42, mast.z],
          [x + side * (q.radius - 0.067), deckY + 0.95, q.z],
          0.11,
          0.029,
          0x62513c
        )
      }
    }
  }
  // Coiled hawsers and low cleats sit outside the boarding path.
  for (const side of [-1, 1]) {
    const q = z - d * 0.356
    const px = x + side * w * 0.295
    body.box(iron, [px, deckY + 0.061, q], [0.19, 0.122, 0.53])
    body.box(0x455566, [px, deckY + 0.158, q], [0.21, 0.068, 0.83])
    for (let k = 0; k < 4; k++) {
      const coil = new T.TorusGeometry(0.193 + k * 0.05, 0.031, 5, 17).rotateX(-Math.PI / 2)
      body.add(coil, k % 2 ? 0xf5d299 : 0xcd9b65, [px, deckY + 0.031, q + 0.98], [1, 1, 1])
      coil.dispose()
    }
  }
  const high: Point[] = [
    [x, stern.rail + 0.44, stern.z],
    ...plan.masts.map(({ z, h }): Point => [x, deckY + h - 0.16, z]),
    [x, bow.rail + 0.11, bow.z - 0.14],
  ]
  const colors = [0xf56d57, 0xffde62, 0xf7fbf3, 0x51bcb3, 0x5795c3]
  for (let i = 1; i < high.length; i++) {
    const a = high[i - 1],
      b = high[i]
    const at = rope(body, a, b, 0.31, 0.029, 0xe7dbc1)
    if (!c.showPennants) continue
    const n = Math.round(Math.hypot(b[1] - a[1], b[2] - a[2]) / 0.59)
    for (let j = 0; j < n; j++) {
      const u = at((j + 0.19) / n),
        v = at((j + 0.86) / n),
        m = at((j + 0.51) / n)
      m[0] += 0.21 + 0.11 * Math.cos(j * 1.92)
      m[1] -= 0.45
      const m2: Point = [m[0] * 0.91 + u[0] * 0.09, m[1] + 0.05, m[2] - 0.02]
      body.quad(colors[(j + i) % 5], u, v, m, m2)
    }
  }
}

function boardwalk(body: Batch, surface: Batch, plan: Ship) {
  const landing = plan.landing
  for (const [i, step] of plan.stairs.entries()) {
    const width = step.w
    body.box(0x885535, [step.x, step.h - 0.093, step.z], [width, 0.186, step.d])
    if (i % 3 === 0)
      for (const s of [-1, 1]) {
        body.box(
          0x6c4634,
          [step.x + s * (width * 0.5 - 0.07), (step.h - 0.176 - 0.85) * 0.5, step.z],
          [0.125, step.h - 0.176 + 0.85, 0.125]
        )
      }
    body.box(0xe9b879, [step.x, step.h - 0.013, step.z + step.d / 2 - 0.016], [width + 0.016, 0.038, 0.056])
    if (i % 3 === 0)
      for (const s of [-1, 1]) {
        body.box(0xc89d65, [step.x + s * (width * 0.5 - 0.05), step.h + 0.46, step.z], [0.115, 1.04, 0.115])
      }
  }
  const end = landingZ + walkWidth * 0.5
  for (const s of [-1, 1]) {
    const px = entryX + s * (walkWidth * 0.5 - 0.05)
    body.beam(0x784c35, [px, 1.024, shoreZ], [px, deckY + 1.024, end], 0.106, 0)
    body.beam(0x79543a, [px, -0.165, shoreZ], [px, deckY - 0.165, end], 0.252, 0)
    body.beam(0xc4af82, [px, 0.642, shoreZ], [px, deckY + 0.642, end], 0.044, 0)
  }
  const l = landing.x - landing.w * 0.5,
    r = x - w * 0.41
  const n = landingZ - landing.d / 2
  body.box(timber, [(l + r) / 2, deckY - 0.116, landingZ], [r - l, 0.224, landing.d])
  surface.ground(0xffeee1, l, n, r, end, deckY + 0.002, [0.0, 0.002, 0.5, 0.002, 0.5, 0.37, 0, 0.37])
  for (const px of [l, r - 0.26])
    for (const sz of [n + 0.05, end - 0.05]) {
      const top = deckY + 1.025,
        low = -0.81
      body.box(timber, [px, (top + low) / 2, sz], [0.13, top - low, 0.13])
    }
  for (const [start, finish, sz] of [
    [l, r, n],
    [entryX + walkWidth * 0.5, r, end],
  ]) {
    body.beam(timber, [start, deckY + 1.024, sz], [finish, deckY + 1.024, sz], 0.106, 0)
    body.beam(0xbc986a, [start, deckY + 0.622, sz], [finish, deckY + 0.622, sz], 0.046, 0)
  }
  body.beam(timber, [l, deckY + 1.024, n], [l, deckY + 1.024, end], 0.105, 0)
  const granite = new T.CylinderGeometry(0.145, 0.162, 0.69, 10)
  const cap = new T.CylinderGeometry(0.147, 0.19, 0.12, 10)
  for (const [l, r] of plan.shoreChains) {
    const count = Math.ceil((r - l) / 1.53)
    for (let i = 0; i <= count; i++) {
      const px = l + ((r - l) * i) / count
      body.add(granite, 0xcfc7af, [px, 0.382, shoreZ + 0.29])
      body.add(cap, 0xefdec2, [px, 0.752, shoreZ + 0.29])
      if (i)
        for (const h of [0.34, 0.61])
          rope(body, [px - (r - l) / count, h, shoreZ + 0.29], [px, h, shoreZ + 0.29], 0.135, 0.043, iron, 5)
    }
  }
  // A support pile every few metres under the cantilever.
  for (const s of [-1, 1]) {
    const sz = landingZ + s * (walkWidth / 2 - 0.121)
    body.beam(0x76513a, [l + 0.12, -0.2, sz], [r - 0.05, deckY - 0.276, sz], 0.135, 0)
  }
  // Terracotta apron and the shore edge from the photograph.
  body.ground(0xc89772, x - 9.3, shoreZ + 0.13, x + 8, shoreZ + 5.32, 0.042)
  for (let i = 0; i < 7; i++) {
    body.ground(0xb68969, x - 9.3, shoreZ + 0.14 + 0.73 * i, x + 8, shoreZ + 0.166 + 0.73 * i, 0.045)
  }
  for (let i = 0; i < 14; i++) {
    body.ground(0xb68969, x - 9.25 + i * 1.25, shoreZ + 0.132, x - 9.23 + i * 1.25, shoreZ + 5.32, 0.046)
  }
}

export function createShip(scene: T.Scene, waterBoxes: Box[]) {
  const plan = layoutShip(c, waterBoxes)
  waterBoxes.push(...plan.boxes)
  const group = new T.Group()
  group.name = 'ENV_JizhongShip'
  scene.add(group)
  const body = new Batch(),
    surface = new Batch(),
    letters = new Batch()
  hull(body, surface, letters, plan)
  boardwalk(body, surface, plan)
  const ink = canvasMap(1024, 256, (ctx) => {
    ctx.font = 'bold 198px "Kaiti SC", STKaiti, KaiTi, serif'
    ctx.fillStyle = '#211c26'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ;[...c.hullText].forEach((char, i) => ctx.fillText(char, 174 + 336 * i, 139))
  })
  const mesh = (geo: Batch, material: T.Material, cast: boolean) => {
    const m = new T.Mesh(geo.finish(), material)
    m.castShadow = cast
    m.receiveShadow = true
    group.add(m)
  }
  mesh(body, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), true)
  mesh(surface, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true, map: woodMap() }), true)
  mesh(letters, new T.MeshBasicMaterial({ side: T.DoubleSide, map: ink, alphaTest: 0.34 }), false)
  return {
    shore: plan.shore,
    contains: plan.contains,
    update(camera: T.Camera, low: boolean) {
      const p = camera.position
      group.visible = (p.x - x) ** 2 + (p.z - z) ** 2 < (low ? 103 : 161) ** 2
    },
  }
}
