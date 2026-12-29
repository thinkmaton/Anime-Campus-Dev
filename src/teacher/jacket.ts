import type * as T from 'three'
import { Pattern, type Pt, type Sample, blend, mix, gauss, smooth } from '../atelier/outfitMesh'
import { section } from '../atelier/lowerMesh'
import { sleeves, hold } from './jacketSleeves'
import { badges, planner } from './jacketDetails'

const { PI, abs, max, sin, cos } = Math
const navy = 0x27283b,
  ink = 0x1c1d31,
  milk = 0xf4f5f9
// y, half-width, half-depth, centre of the front and back sections.
const shape = [
  [865, 184, 125, -2],
  [872, 183, 123, -2],
  [905, 169, 117, -1],
  [911, 166, 117, -2],
  [919, 170, 116, -2],
  [938, 169, 114, -1],
  [970, 162, 106, -1],
  [1008, 158, 99, -1],
  [1045, 157, 96, 0],
  [1080, 160, 99, 2],
  [1117, 165, 104, 4],
  [1158, 167, 108, 6],
  [1191, 169, 105, 5],
  [1225, 174, 97, 2],
  [1254, 177, 93, -2],
  [1277, 174, 89, -6],
  [1290, 160, 85, -8],
  [1306, 121, 80, -9],
  [1316, 86, 77, -10],
  [1322, 67, 71, -10],
]
const foldHeight = (y: number, a: number) => {
  const f = smooth(912, 928, y) * smooth(1270, 1190, y)
  const d = abs(sin(a)),
    front = cos(a)
  const slant = y - 54 * d + 8 * sin(4 * a - 0.007 * y)
  const join = gauss(sin(a), 0.16) * max(0, front)
  return (
    f *
    (1 - 0.9 * join) *
    (2.9 * sin(7 * a - y * 0.008) +
      1.48 * sin(14 * a + 0.026 * y) +
      sin(23 * a + y * 0.012) +
      gauss(slant - 930, 48) * (4.6 * sin(slant * 0.11) + 2.1 * sin(slant * 0.175)) -
      9.4 * gauss(y - 1180 + 96 * d, 9) * d * max(0, front) +
      3.7 * gauss(y - 1162 + 96 * d, 10) * d +
      gauss(y - 951, 21) * 3.9 * sin(a * 21))
  )
}
function body(a: number, y: number, off = 0): Pt {
  const [w, d, z] = section(shape, y)
  const sa = sin(a),
    ca = cos(a)
  const bulge = foldHeight(y, a) + off
  const upper = smooth(1182, 1322, y)
  const back = smooth(1240, 1316, y)
  const neck = upper * max(0, ca) ** 3
  const waist = smooth(941, 900, y)
  const height =
    y - 37 * neck - 10 * back * abs(sa) + waist * (3 * sin(3 * a + 0.37) + 1.8 * cos(7 * a - 0.1))
  return [(w + bulge) * sa, height, z + (d + bulge) * ca]
}

function coat(m: Pattern) {
  const n = 64
  m.patch(
    n,
    52,
    (u, v) => {
      const y = mix(905, 1322, v),
        a = (u - 0.5) * PI * 2
      const [x, h, z] = body(a, y)
      const shade = 0.92 + 0.025 * sin(11 * a + 0.8) + 0.11 * cos(a) + 0.041 * foldHeight(y, a)
      const shadow = gauss(x - 5, 110) * gauss(y - 1034, 117) * smooth(0, 58, z)
      const under = gauss(abs(x) - 99, 51) * gauss(y - 1253, 75)
      return [
        x,
        h,
        z,
        blend(navy, 0x34344a, smooth(1160, 1285, y)),
        max(0.36, shade - 0.22 * under - 0.32 * shadow),
      ]
    },
    false,
    true
  )
  // The ribbed edge sits around a separately modelled, layered undershirt.
  const ribs = [865, 867, 870, 875, 876, 884, 885, 893, 894, 902, 903, 908, 910, 913, 915]
  m.patch(
    64,
    ribs.length - 1,
    (u, v) => {
      const a = PI * (2 * u - 1),
        y = ribs[Math.round(v * (ribs.length - 1))]
      const c = (y >= 876 && y <= 884) || (y >= 894 && y <= 902) ? milk : ink
      return [
        ...body(a, y, y === 915 ? -0.5 : y === 865 ? -1 : 1.95),
        c,
        (y >= 910 ? 0.72 : 0.97) + 0.05 * sin(31 * a),
      ]
    },
    false,
    true
  )
  // Piping and zip highlights on the two inset pockets.
  for (const s of [-1, 1]) {
    const opening = (u: number, v: number, d: number) =>
      body(s * mix(0.63, 1.036, v) + (0.5 - u) * 0.145, 937 + v * 114 + 5 * s * u, d)
    m.patch(4, 20, (u, v) => [...opening(u, v, 4 + sin(PI * u)), u > 0.4 ? ink : navy])
    m.patch(3, 20, (u, v) => [...opening(mix(0.36, 0.54, u), v, 6), milk])
    for (const i of [0.12, 0.89]) {
      const pts = Array.from({ length: 16 }, (_, k) => opening(i, k / 15, 5.1))
      m.line(pts, 0.85, 0x515266, 5)
    }
    const [x, y, z] = opening(0.45, 0.07, 6)
    m.bead([x, y, z], [3.6, 3, 3.4], 0xc29c73, 8)
  }
  // Slightly raised front fastening with pearl metal press-studs.
  const strip = (x: number, y: number, z: number) =>
    body((x + 2) / section(shape, y)[0], y, z + smooth(1280, 1310, y) * 14)
  m.patch(8, 52, (u, v) => [
    ...strip((u - 0.5) * 34, mix(864, 1321, v), 3.5 + 1.4 * sin(PI * u)),
    ink,
    0.86 + 0.14 * sin(PI * u),
  ])
  for (const x of [-14, 14]) {
    const pts = Array.from({ length: 36 }, (_, i) => strip(x, mix(865, 1320, i / 35), 4.5))
    m.line(pts, 0.52, 0x44445b, 4)
  }
  for (const h of [883, 950, 1017, 1084, 1151, 1218, 1286]) {
    const [x, y, z] = strip(0, h, 5)
    m.bead([x, y, z], [8.5, 8.5, 2.1], 0x121829, 12)
    m.bead([x, y, z + 2.1], [7.54, 7.54, 2], 0xa38d7d, 12)
    m.bead([x, y, z + 3.7], [6.22, 6.22, 1.15], 0x716466, 12)
    m.bead([x - 2.3, y + 3.17, z + 4.6], [2.8, 0.89, 0.6], 0xffe7b6, 7)
  }
  // Ribbed baseball collar. Each side tapers down into the placket.
  const rows = [
    [74, 62, 1306],
    [80, 68, 1310],
    [75, 64, 1327],
    [70, 58, 1345],
    [67, 56, 1347],
    [55, 43, 1344],
    [57, 43, 1315],
  ]
  m.patch(
    52,
    rows.length - 1,
    (u, v) => {
      const [w, d, h] = rows[Math.round(v * (rows.length - 1))]
      const a = (u - 0.5) * 2 * PI
      const front = max(0, cos(a))
      const drop = front ** 2 * (24 + 17 * gauss(a, 0.51)) + 3 * abs(sin(a))
      return [
        w * sin(a),
        h - drop,
        -10 + d * cos(a) + front ** 2 * 25,
        ink,
        0.92 + 0.12 * cos(a * 26) + 0.12 * v,
      ]
    },
    false,
    true
  )
  m.patch(
    64,
    1,
    (u, v) => {
      const a = (u - 0.5) * 2 * PI,
        front = max(0, cos(a))
      const drop = front ** 2 * (24 + 17 * gauss(a, 0.51)) + 3 * abs(sin(a))
      return [
        (75.6 - v) * sin(a),
        1327 + 4 * v - drop,
        -10 + (64.5 - v * 0.5) * cos(a) + front ** 2 * 25,
        0xb0b9d1,
      ]
    },
    false,
    true
  )
}

function layers(root: T.Group) {
  const ruffles = new Pattern()
  const linen = document.createElement('canvas')
  linen.width = 1024
  linen.height = 256
  const g = linen.getContext('2d')!
  g.fillStyle = '#fffcf8'
  g.fillRect(0, 0, 1024, 256)
  for (let i = 0; i < 1024; i += 6) {
    g.fillStyle = '#6155861f'
    g.fillRect(i, 0, 1.8, 256)
    g.fillStyle = '#c99aa118'
    g.fillRect(i + 3, 0, 1.25, 256)
  }
  g.strokeStyle = '#82739966'
  g.lineWidth = 1.3
  g.beginPath()
  g.moveTo(0, 244)
  g.lineTo(1024, 244)
  g.stroke()
  g.setLineDash([3, 3])
  g.beginPath()
  g.moveTo(0, 239)
  g.lineTo(1024, 239)
  g.stroke()
  const tier =
    (top: boolean): Sample =>
    (u, v) => {
      const a = 2 * PI * u
      const r = sin(21 * a + 0.7 * sin(5 * a) + v * 1.5) + 0.27 * sin(37 * a + 0.5 * v)
      const lift = 5.6 * sin(a * 5 + 0.2) + 2.7 * cos(a * 12 + 1.4)
      const y = mix((top ? 769 : 730) + lift + (top ? -17 : 32) * sin(a) + 8 * sin(9 * a), 892, v)
      const w = mix(top ? 201 : 187, 174, smooth(760, 872, y)),
        d = mix(top ? 142 : 130, 114, smooth(760, 872, y))
      const out = (top ? 5.5 : 4.7) * (1 - 0.55 * v) * r
      const k = 1 - 0.28 * smooth(823, 890, y) - 0.12 * Number(!top)
      return [
        (w + out) * sin(a),
        y,
        -4 + (d + out) * cos(a),
        top ? 0xfff6f2 : 0xe0e9f6,
        k * (0.94 + 0.069 * r + 0.019 * cos(a * 35)),
      ]
    }
  ruffles.patch(128, 9, tier(true), false, true)
  ruffles.patch(128, 8, tier(false), false, true)
  ruffles.put(root, 'Tiered_pleats', linen)
}

export function jacket(root: T.Group) {
  const m = new Pattern()
  coat(m)
  sleeves(m)
  m.put(root, 'Varsity_ink')
  badges(root, body)
  layers(root)
  planner(root)
  hold(root)
}
