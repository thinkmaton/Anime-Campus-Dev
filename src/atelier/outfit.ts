import * as T from 'three'
import { crest } from '../memories/crest'
import { Pattern, V, point, type Pt, type Sample, blend, gauss, interp, mix, sat, smooth } from './outfitMesh'
import { arms } from './outfitArms'
import { journal } from './outfitJournal'

const { PI, cos, sin, abs, max, min } = Math
const navy = 0x233960
const cloth = 0x93dfef
export const shirtRows = [0, 2.5, 4, 5.5, 7, 8, 9.5, 11, 12, 13, 14, 15, 16.2, 17.4, 19]
const shirt = [
  [931, 181, 119, 119],
  [934, 182, 120, 120],
  [943, 182, 120, 121],
  [947, 180, 119, 119],
  [954, 181, 120, 121],
  [977, 170, 114, 112],
  [1000, 171, 112, 109],
  [1015, 161, 107, 103],
  [1042, 152, 102, 101],
  [1086, 149, 104, 99],
  [1138, 151, 111, 99],
  [1184, 154, 116, 103],
  [1218, 161, 115, 104],
  [1254, 164, 107, 102],
  [1292, 171, 89, 89],
  [1318, 171, 77, 79],
  [1336, 144, 69, 74],
  [1348, 112, 62, 71],
  [1357, 81, 54, 65],
  [1364, 57, 46, 61],
]
/** Vertical folds radiate from the sleeve seam. The waistband gives the
 * fabric a second set of broader oblique tension folds at the hip. */
export function folds(a: number, y: number) {
  const side = abs(sin(a)),
    rise = y - 1010
  const angle = rise + 54 * sin(a * 2 + 0.64) + 17 * sin(a * 3)
  const b = gauss(angle, 70)
  const hip = gauss(y - 980, 78)
  const seam = gauss(y - 1203, 118) * smooth(0.41, 1, side)
  const diagonal = sin(17 * a + rise * 0.039) + 0.44 * sin(23 * a + rise * 0.075)
  return (
    (5.5 * gauss(angle, 12) - 4 * gauss(angle - 13, 8) + 4.2 * gauss(angle + 23, 12)) * b +
    (4.1 * sin(8 * a + rise * 0.034) + 2.8 * sin(15 * a - rise * 0.016) + 1.7 * sin(19 * a + rise * 0.083)) *
      hip +
    (4.8 * diagonal + 1.8 * sin(10 * a - rise * 0.085)) * seam +
    1.6 * sin(a * 11 + rise * 0.017) * gauss(y - 1118, 125)
  )
}
const notch = (a: number) => max(0, 1 - abs(a) / 1.24)
export function panel(a: number, v: number): Pt {
  const [h, w, f, b] = interp(shirt, v)
  const c = cos(a),
    s = sin(a)
  const bias = notch(a)
  const seam = smooth(1204, 1367, h)
  const top = gauss(h - 1364, 89)
  const y =
    h -
    bias * 89 * seam -
    3.2 * s * top +
    (1 - smooth(936, 1030, h)) * (6 * sin(a * 3 + 0.2) - 4 * cos(a * 4.0) + 3 * s)
  const dr = folds(a, h) * (1 - seam) * (1 - 0.91 * gauss(a - 0.59, 0.4) * gauss(y - 1221, 42))
  const power = 0.87 + seam * 0.13
  return [
    s * (w + dr) - 4 * smooth(972, 1106, h) * (1 - seam),
    y,
    Math.sign(c) *
      abs(c) ** power *
      (mix(c > 0 ? f : b, 115 - 0.4 * (y - 1218), smooth(0.14, 0.76, c) * smooth(1186, 1218, h)) + dr) -
      4,
  ]
}
// Reproject embroidery onto the actual curved shirt rather than placing flat badges.
export const project = (x: number, y: number, lift = 0): Pt => {
  let a = x / 174,
    v = 0.62
  for (let i = 0; i < 7; i++) {
    const q = panel(a, v)
    const forward = panel(a + 0.001, v),
      up = panel(a, v + 0.001)
    const ax = forward[0] - q[0],
      ay = forward[1] - q[1],
      vx = up[0] - q[0],
      vy = up[1] - q[1]
    const d = ax * vy - ay * vx
    a += (0.001 * ((x - q[0]) * vy - (y - q[1]) * vx)) / d
    v = min(0.998, sat(v + (0.001 * ((y - q[1]) * ax - (x - q[0]) * ay)) / d))
  }
  return [x, y, panel(a, v)[2] + lift]
}

const rollStart = 1.13
export const roll: Sample = (u, v) => {
  const a = rollStart + u * (2 * PI - 2 * rollStart)
  const [w, d, y, z, light] = interp(
    [
      [77, 79, 1350, -1, 0.62],
      [75, 75, 1359, 0, 1],
      [69, 71, 1375, -3, 1.08],
      [48, 50, 1381, -9, 1.15],
      [43, 46, 1376, -11, 0.85],
      [42, 44, 1361, -11, 0.61],
      [51, 48, 1344, -11, 0.5],
    ],
    v
  )
  const bias = gauss(cos(a) - 0.82, 0.34)
  return [sin(a) * w, y - bias * 5 + 4 * sin(a), cos(a) * d + z, v < 0.18 ? navy : cloth, light]
}

// The fold starts in the band, arcs over the clavicle and lands on the upper chest.
export const collarFlap =
  (s: number) =>
  (u: number, v: number): Pt => {
    const edge = roll(s === 1 ? 0 : 1, 0.5 * (1 - u))
    const warp = 3 * sin(PI * u)
    const [x, y, z] = interp(
      [
        [10 + 72 * u, 1311 - 32 * u, 89 + 10 * u - 5 * u * u],
        [17 + 69 * u, 1327 - 20 * u, 76 + 7 * u],
        [26 + 60 * u, 1354 - 18 * u, 60 + 4 * u],
        [32 + 45 * u, 1368 - 21 * u, 46 + 2 * u],
        [abs(edge[0]), edge[1] - warp, edge[2] - (warp * 4) / 3 - 1],
      ],
      v
    )
    return [s * x, y + 3 * sin(PI * u), z + 4 * sin(PI * u) + 1 - 15 * u ** 2 * (1 - v)]
  }

function garment(root: T.Group, game = false) {
  const fabric = new Pattern(game)
  fabric.patch(
    game ? 24 : 96,
    game ? 14 : 63,
    (u, v) => {
      const a = (u - 0.5) * 2 * PI
      if (game) v = shirtRows[Math.round(v * 14)] / 19
      const p = panel(a, v),
        [x, y, z] = p
      const side = abs(sin(a))
      const shadow = sat(
        gauss(y - 1294, 83) * smooth(0.62, 1, side) * 0.33 +
          (0.45 * gauss(x, 95) * gauss(y - 1121, 132) + 0.72 * gauss(x - 48, 50) * gauss(y - 1318, 42)) *
            smooth(0, 65, z) +
          0.44 * gauss(x + 48, 55) * gauss(y - 1318, 44) * smooth(0, 65, z)
      )
      const collarShade =
        gauss(abs(x) - 48, 44) * gauss(y - 1292 + 0.34 * (abs(x) - 48), 13) * smooth(40, 78, z)
      const shade = blend(cloth, 0x528eb8, shadow * 0.81 + collarShade * 0.47)
      const fold = folds(a, y)
      const l = 1 + max(-0.22, fold * 0.017) + 0.035 * cos(6 * a + 0.81)
      return [...p, shade, l]
    },
    false,
    true,
    'body'
  )
  if (!game) {
    // Twin cover stitches follow the rippling lower hem.
    for (const v of [0.042, 0.055]) {
      fabric.patch(
        116,
        1,
        (u, t) => {
          const a = (u - 0.5) * 2 * PI
          const [x, y, z] = panel(a, v + t * 0.004)
          return [x + 0.7 * sin(a), y, z + 0.7 * cos(a), v > 0.05 ? 0xb5f5fc : 0x759fc2]
        },
        false,
        true
      )
    }
    for (const s of [-1, 1]) {
      const path = Array.from({ length: 33 }, (_, j) => {
        const a = s * PI * 0.5 + 0.034 * sin(j * 0.243)
        const [x, y, z] = panel(a, j / 46)
        return [x + s * 0.48, y, z] as Pt
      })
      fabric.line(path, 0.71, 0x85bed7)
    }
  }
  // Double welt around the V opening, then two narrow offset lapel edges.
  for (const s of [-1, 1]) {
    const tape: Sample = (u, v) => {
      const a = s * u * 1.26
      const [x, y, z] = panel(a, 1)
      const t = v * (1 - 0.92 * smooth(0.76, 1, u))
      return [
        x + s * t * 3.4 * smooth(0, 0.15, u),
        y - 8 * t,
        z + 2.2 + 3.2 * t,
        game ? 0xffffff : v < 0.65 ? navy : v > 0.9 ? 0x6087a3 : 0xf6ffff,
      ]
    }
    fabric.patch(game ? 6 : 26, game ? 1 : 9, tape, s > 0, false, 'neck')
  }
  // A small button placket disappears behind the book.
  fabric.patch(
    game ? 2 : 6,
    game ? 4 : 18,
    (u, v) => [
      ...project((u - 0.5) * 19, 1198 + v * 74, 1.7 + 1.5 * sin(u * PI)),
      game ? 0xffffff : u < 0.1 ? 0x6699bb : 0x92d9ec,
    ],
    false,
    false,
    'facing'
  )
  if (!game)
    for (const y of [1257, 1229, 1201]) {
      const at = project(0, y, 4.1)
      fabric.bead(at, [5.3, 5.3, 1.6], 0x6592ab, 16)
      fabric.bead([0, y + 0.9, at[2] + 0.7], [4.8, 4.8, 2], 0xe7ffff, 16)
      for (const d of [-1, 1]) fabric.bead([d * 1.48, y + 0.9, at[2] + 2.54], [0.72, 0.82, 0.36], 0x6892a7, 8)
    }
  // Neck edge and the upper opening share a boundary all around the collar.
  const neck = new Pattern(game)
  neck.patch(
    game ? 24 : 96,
    game ? 6 : 16,
    (u, v) => {
      const a = (u - 0.5) * 2 * PI
      const p = panel(a, 1),
        c = cos(a),
        s = sin(a)
      const hollow = gauss(a, 0.24)
      const [y, w, d, z, l] = interp(
        [
          [p[1], 57, 52, 0, 0.75],
          [p[1] + (1365 - p[1]) * 0.42, 49, 43, 0, 0.94],
          [1366 - 16 * max(0, c) ** 3 - 3 * hollow, 46, 39, -8, 1],
          [1387, 35, 34.6, -12, 1],
          [1408, 33, 34, -11, 0.97],
          [1433, 37, 38, -11, 0.92],
          [1464, 40, 40, -10, 0.85],
          [1481, 33, 32, -9, 0.77],
        ],
        v
      )
      const edge = smooth(0, 0.28, v)
      const t = sat((y - 1290) / 78)
      const blush = blend(
        0xffe3d0,
        0xe49587,
        smooth(1370, 1405, y - 6 * s) * 0.88 + 0.36 * gauss(y - 1359, 28) * s * s
      )
      const hollowY = 1326 + 9 * abs(s)
      const clavicle = 0.065 * gauss(y - hollowY - 4, 4) - 0.06 * gauss(y - hollowY + 3, 4)
      blush.multiplyScalar(1 + clavicle * gauss(a, 0.7) * (1 - hollow))
      const x = mix(p[0], w * s, edge)
      return [
        x,
        y,
        mix(p[2], z + d * c, edge),
        blush,
        l * (1 - 0.081 * hollow * gauss(y - 1346, 12) + 0.045 * gauss(abs(x) - 28, 14) * t),
      ]
    },
    false,
    true
  )
  neck.put(root, 'Skin_Neck')
  fabric.patch(game ? 14 : 46, game ? 5 : 13, roll)
  for (const s of [-1, 1]) {
    const lapel = collarFlap(s)
    fabric.patch(
      game ? 5 : 18,
      game ? 6 : 16,
      (u, v) => {
        const p = lapel(u, v)
        return [
          ...p,
          game ? 0xffffff : blend(0xb8f1f9, 0x68b4d5, v * 0.47 + u * 0.29),
          0.99 + 0.07 * sin(PI * u) - 0.22 * v * v,
        ]
      },
      s < 0,
      false,
      'lapel'
    )
    // Inside of the collar returns to the V. It is visible from the side
    // when looking across the shoulder, just behind the navy binding.
    fabric.patch(
      game ? 1 : 4,
      game ? 6 : 16,
      (u, v) => {
        const [x, y, z] = lapel(0, v)
        const inner = panel(s * (0.562 + 0.54 * v), 1)
        return [
          mix(x, inner[0], u),
          mix(y, inner[1], u) - 1.4 * sin(PI * u),
          mix(z, inner[2] - 3, u) - 2.5 * sin(PI * u),
          blend(navy, 0x79b7d3, u ** 0.43),
        ]
      },
      s > 0
    )
    fabric.patch(
      game ? 1 : 6,
      game ? 6 : 16,
      (u, v) => {
        const [x, y, z] = lapel(1, v)
        const d = 1 - 0.94 * smooth(0.55, 1, v)
        return [x - 11 * d * s * u, y + 3 * d * u, z - 19 * d * u, blend(0x5e92b3, navy, u)]
      },
      s < 0
    )
    fabric.patch(
      game ? 5 : 18,
      game ? 1 : 4,
      (u, v) => {
        const [x, y, z] = lapel(u, 0)
        const f = 0.32 + 0.68 * smooth(0, 0.66, u)
        return [x - v * s * 11 * u, y + v * 3, z - 19 * v * f, blend(0x80c6dc, navy, v)]
      },
      s < 0
    )
    if (game) continue
    const border: Pt[] = []
    for (let j = 16; j > 0; j--) border.push(lapel(0, j / 16))
    for (let j = 0; j < 17; j++) border.push(lapel(j / 17, 0))
    for (let j = 0; j <= 16; j++) border.push(lapel(1, j / 16))
    for (const j of [16, 33]) {
      const bend = V(border[j]).multiplyScalar(0.54)
      bend.addScaledVector(V(border[j - 1]), 0.23).addScaledVector(V(border[j + 1]), 0.23)
      border[j] = point(bend)
    }
    fabric.line(border, 2.19, navy, 8)
    const stitch: Pt[] = []
    for (let j = 14; j > 0; j--) stitch.push(lapel(0.067, j / 16))
    for (let j = 0; j < 15; j++) stitch.push(lapel(0.067 + (0.86 * j) / 15, 0.059))
    for (let j = 0; j <= 13; j++) stitch.push(lapel(0.93, 0.059 + j / 16))
    fabric.line(
      stitch.map(([x, y, z]) => [x, y, z + 0.64]),
      0.6,
      0xe7ffff,
      5
    )
  }
  fabric.put(root, 'Polo_SkyBlue')
  const emblem = new Pattern(game)
  const cx = 89,
    cy = 1222
  function relief(u: number, v: number, h: number): Pt {
    const a = u * 2 * PI
    return project(cx + 24.5 * v * sin(a), cy + 26 * v * cos(a), h + v * 0.68)
  }
  // Square mesh folded onto a disk with UVs covering the drawing's bounding box.
  emblem.patch(
    game ? 4 : 24,
    game ? 4 : 24,
    (u, v) => {
      const x = (u - 0.5) * 2,
        y = (v - 0.5) * 2
      return [...project(cx + 24.5 * x, cy + 26 * y, 2.27 + 0.57 * (x * x + y * y))]
    },
    false,
    false,
    'crest'
  )
  const badge = emblem.put(root, 'Polo_Emblem', game ? undefined : crest())
  if (game) return
  badge.material.alphaTest = 0.47
  const rim = new Pattern(game)
  rim.patch(
    54,
    5,
    (u, v) => [...relief(u, 1.05 - v * 0.12, 1 + 1.9 * sin(PI * v)), v > 0.4 ? 0xdbf7ff : navy],
    true,
    true
  )
  rim.put(root, 'Polo_Emblem_Welt')
}

export function outfit(root: T.Group, game = false) {
  garment(root, game)
  arms(root, game)
  journal(root, game)
}
