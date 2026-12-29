import * as T from 'three'
import { Pattern, type Pt, type Sample, blend, mix, gauss, smooth } from '../atelier/outfitMesh'
import { section } from '../atelier/lowerMesh'
import { trainer } from '../atelier/lowerShoes'

const { sin, cos, PI, abs, max } = Math

// From ankle to waist in mm. A slightly forward leg balances the shoulders.
const legs = [
  [108, 34, 35, 0],
  [118, 36, 37, 0],
  [141, 37, 39, 0],
  [184, 38, 40, 0],
  [241, 42, 45, -2],
  [335, 55, 58, -8],
  [390, 57, 60, -1],
  [462, 52, 57, 13],
  [481, 53, 59, 14],
  [538, 57, 65, 13],
  [602, 64, 72, 10],
  [676, 72, 81, 4],
  [735, 78, 89, -1],
  [780, 82, 95, -4],
  [816, 84, 100, -5],
]
const hip = [
  [816, 168, 100, -5],
  [842, 168, 103, -5],
  [879, 161, 101, -4],
  [934, 145, 93, 0],
  [985, 132, 85, 2],
]
const heights = [
  108,
  110,
  113,
  121,
  134,
  141,
  143,
  146,
  ...Array.from({ length: 12 }, (_, i) => 151 + i * 6),
  236,
  260,
  301,
  327,
  350,
  373,
  395,
  ...Array.from({ length: 23 }, (_, i) => 407 + i * 7),
  575,
  602,
  636,
  661,
  687,
  ...Array.from({ length: 18 }, (_, i) => 704 + i * 7),
  832,
  838,
  847,
  855,
  863,
  871,
  879,
  896,
  914,
  938,
  952,
  979,
  985,
]

function jacquard() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 1024
  const g = c.getContext('2d')!
  g.fillStyle = 'white'
  g.fillRect(0, 0, 512, 1024)
  for (let i = -512; i < 1024; i += 3) {
    g.fillStyle = i % 2 ? '#5340780c' : '#3934560d'
    g.beginPath()
    g.moveTo(0, i)
    g.lineTo(512, i + 512)
    g.lineTo(512, i + 513.4)
    g.lineTo(0, i + 1.4)
    g.fill()
  }
  // Topstitching on both outseams, symmetrical across the centre of the UV.
  for (const x of [253, 259]) {
    g.fillStyle = '#2a244b52'
    g.fillRect(x - 1.5, 0, 3, 1024)
    g.fillStyle = '#ffdcc0b5'
    for (let y = 2; y < 1024; y += 7) g.fillRect(x - 0.85, y, 1.7, 4.6)
  }
  return c
}
function jeans(side: number, dark: boolean) {
  const footX = side < 0 ? 77 : 78
  const footZ = side < 0 ? -40 : 36
  const base = dark ? 0x38354b : 0x436695
  const faded = dark ? 0x504960 : 0x739cc6
  const surface = (u: number, y: number, off = 0): Pt => {
    const [w, d, z] = section(y > 816 ? hip : legs, y)
    const rise = smooth(816, 883, y)
    const join = smooth(816, 540, y)
    const angle = (u - 0.5) * PI * (2 - rise)
    const out = cos(angle),
      front = -sin(angle)
    const r = y > 816 ? w / (1 + cos((rise * PI) / 2)) : w
    const cx = y > 816 ? w - r : mix(84, footX, join)
    const lift = gauss(y - 455, 58)
    const knee =
      lift * (2.35 * sin(y * 0.26 + out * 3) + 2.1 * cos(0.19 * y + out * 6 - side)) * (0.89 - 0.42 * front)
    const calf = gauss(y - 171, 37) * (sin(y * 0.24 - 2 * front) + 0.43 * sin(0.38 * y - 5 * out))
    const thigh = gauss(y - 756, 47) * sin(y * 0.147 + out * 4) * max(0, front)
    const rolled = !dark && y <= 143 ? 3.5 : 0
    const fold = knee + calf * 2.15 + thigh * 2.5 + rolled + off
    // Tuck excess fabric under the shirt to leave clearance for the pleats.
    const tuck = 1 - (dark ? 0.018 : 0.115) * smooth(679, 780, y) * smooth(968, 896, y)
    return [
      tuck * side * (u === 0 || u === 1 ? (y >= 816 ? 0 : cx - r - fold) : cx + (r + fold) * out),
      y + 2.3 * lift * sin(angle * 3 + side) * max(0, -front),
      z + tuck * (d + fold) * front + footZ * join,
    ]
  }
  const sample: Sample = (u, v) => {
    const y = heights[Math.round((heights.length - 1) * v)]
    const [x, h, z] = surface(u, y)
    const a = (u - 0.5) * PI * 2
    const out = cos(a),
      front = -sin(a)
    const knee = gauss(y - 455, 58)
    const value = 0.41 * gauss(y - 635, 147) + 0.23 * gauss(y - 323, 88) + 0.19 * knee
    let shade = 1 + 0.17 * max(0, front) - 0.17 * max(0, -front) - 0.31 * max(0, -out)
    shade +=
      knee * (0.25 * sin(y * 0.26 + out * 3) + 0.21 * cos(0.19 * y + out * 6 - side)) * (0.89 - 0.42 * front)
    shade += gauss(y - 171, 37) * 0.24 * sin(y * 0.24 - 2 * front)
    shade += gauss(y - 756, 47) * 0.25 * sin(y * 0.147 + out * 4) * max(0, front)
    shade -= 0.24 * gauss(y - 830, 115)
    shade += 0.11 * sin(11 * a + y * 0.02) * gauss(y - 529, 390)
    let tint = blend(base, faded, value * max(0, front) + 0.12 * max(0, out))
    if (!dark && y <= 143) {
      tint = blend(faded, 0xb6d9eb, 0.24)
      shade *= y === 143 || y === 108 ? 0.54 : y === 110 || y === 141 ? 0.87 : 1
    }
    return [x, h, z, tint, shade]
  }
  return { sample, surface }
}

// Compact low heel in wine leather. The welt, instep, tongue and shaft
// share a continuous cross section so the jeans can tuck into the boots.
function boot(root: T.Group) {
  const rows = [
    // height, half width, length radius, z centre, tint, ambient light
    [4.5, 38, 105, 55, 0x30202d, 0.72],
    [6, 44, 114, 55, 0x352535, 0.78],
    [15, 46, 117, 55, 0x4c3541, 1],
    [17, 46, 117, 55, 0x251e2b, 0.88],
    [19, 45, 116, 55, 0x503542, 0.86],
    [21, 44, 116, 55, 0x8a4b54, 0.8],
    [33, 44, 116, 55, 0x82404d, 1],
    [48, 44, 114, 53, 0x904350, 1],
    [58, 44, 106, 47, 0x813d4c, 1],
    [65, 44, 90, 33, 0x783944, 1],
    [72, 44, 72, 17, 0x703445, 0.94],
    [84, 44, 60, 6, 0x743643, 1],
    [95, 44, 55, 2, 0x753748, 0.92],
    [108, 44, 53, 0, 0x894451, 1],
    [121, 43, 48, 0, 0x763644, 0.92],
    [139, 43, 47, 0, 0x7f3c4d, 1],
    [163, 45, 49, 0, 0x804050, 0.95],
    [181, 46, 50, 0, 0x743647, 1],
    [184, 46, 50, 0, 0x632d40, 0.77],
    [190, 47, 51, 0, 0x864351, 1],
    [193, 47, 51, 0, 0x663446, 0.92],
    [193, 41, 45, 0, 0x4a293d, 0.88],
    [173, 36, 40, 0, 0x30202d, 0.5],
  ]
  const m = new Pattern()
  const power = (x: number, p: number) => Math.sign(x) * abs(x) ** p
  const heel = (z: number) => smooth(75, -20, z) * 22 + smooth(128, 175, z) * 8
  const face = (a: number, row: number, off = 0): Pt => {
    const [y, w, d, z] = rows[row]
    const arch = smooth(96, 19, y)
    const dx = power(sin(a), 0.95 - 0.18 * arch)
    const dz = power(cos(a), 0.98 - 0.18 * arch)
    const p = z + dz * (d + off)
    return [dx * (w + off) * (1 + arch * (0.03 * dz - 0.14 * gauss(p - 19, 31))), y + arch * heel(p), p]
  }
  m.patch(
    44,
    rows.length - 1,
    (u, v) => {
      const a = u * 2 * PI,
        i = Math.round(v * (rows.length - 1))
      const gloss = 0.22 * gauss(cos(a) - 0.45, 0.19) + 0.08 * gauss(cos(a) + 0.64, 0.15)
      return [...face(a, i), rows[i][4], rows[i][5] * (1 + gloss)]
    },
    false,
    true
  )
  // Underside and rounded block heel.
  m.patch(
    44,
    1,
    (u, v) => {
      const [x, , z] = face(u * 2 * PI, 0)
      const p = mix(z, 55, 0.992 * v)
      return [x * (1 - 0.992 * v), 4.5 + heel(p), p, 0x352535]
    },
    false,
    true
  )
  m.patch(
    28,
    3,
    (u, v) => {
      const a = u * 2 * PI,
        i = Math.round(v * 3)
      const w = [0.01, 0.9, 0.91, 1][i]
      return [
        35 * w * power(sin(a), 0.48),
        [0, 0, 4, 32][i],
        -24 + 33 * w * power(cos(a), 0.48),
        i < 2 ? 0x3b2a37 : 0x532f3d,
      ]
    },
    false,
    true
  )
  // Side stay and brass pull.
  for (const s of [-1, 1]) {
    for (const a of [0.33, 0.435]) {
      const pts = rows.slice(6, 21).map((_, k) => face(s * (0.5 + a) * PI, 6 + k, 1))
      m.line(pts, 0.75, 0x502738, 5)
    }
  }
  m.patch(
    36,
    2,
    (u, v) => {
      const a = u * PI * 2
      return [...face(a, 15 + Math.round(v * 2), v === 0.5 ? 2.4 : 1.7), v === 0.5 ? 0x6b3041 : 0x562134]
    },
    false,
    true
  )
  for (const s of [-1, 1]) {
    const x = s * 46.3
    m.line(
      [
        [x, 149, -12],
        [x, 171, -12],
        [x, 171, 12],
        [x, 149, 12],
        [x, 149, -12],
      ],
      1.55,
      0xe7b183
    )
    m.line(
      [
        [x, 160, -10],
        [x, 160, 5],
      ],
      1.1,
      0xf7c78b
    )
  }
  return m.put(root, 'Boot_Wine_R')
}

export function denim(root: T.Group, dark: boolean) {
  const cloth = new Pattern()
  const stitch = new Pattern()
  for (const side of [-1, 1]) {
    const { sample, surface } = jeans(side, dark)
    cloth.patch(32, heights.length - 1, sample, side < 0)
    // Flat-felled seam, five-sided rear pockets and curved front openings.
    const ink = dark ? 0x302b42 : 0x344e77,
      thread = dark ? 0x6d6073 : 0xa19487
    for (const line of [-1, 1]) {
      const coords = heights
        .filter((y) => y >= 145 && y <= 930)
        .map((y) => surface(0.5 + line * 0.009, y, 1.2))
      stitch.line(coords, 0.64, ink, 5)
    }
    const seam = (path: number[][]) => {
      const curve = new T.CatmullRomCurve3(path.map(([u, y]) => new T.Vector3(u, y, 0)))
      const pts = curve.getPoints(24).map(({ x, y }) => surface(x, y, 2.2))
      stitch.line(pts, 1.35, ink)
      stitch.line(
        pts.map(([x, y, z]) => [x, y - 2, z]),
        0.65,
        thread,
        5
      )
    }
    seam([
      [0.13, 950],
      [0.2, 929],
      [0.29, 912],
      [0.39, 892],
      [0.47, 879],
    ])
    seam([
      [0.56, 909],
      [0.61, 845],
      [0.76, 818],
      [0.893, 855],
      [0.903, 921],
    ])
    seam([
      [0.56, 909],
      [0.724, 912],
      [0.903, 921],
    ])
    const [x, y, z] = surface(0.445, 884, 2)
    stitch.bead([x, y, z], [3.4, 3.4, 3.4], 0xd2a378)
  }
  cloth.put(root, dark ? 'Denim_Graphite' : 'Denim_Indigo', jacquard())
  stitch.put(root, 'Denim_Stitching')
  const pair = dark ? boot(root) : trainer(root)
  const geo = pair.geometry
  if (!dark) {
    // The teacher wears the white canvas version, with a mint heel tab.
    pair.name = 'Sneaker_White_R'
    const colors = geo.getAttribute('color')
    for (let i = 0; i < colors.count; i++) {
      const r = colors.getX(i),
        b = colors.getZ(i)
      if (r < 0.34 && b > r * 1.38) {
        const k = b > 0.46 ? 0.84 : b > 0.18 ? 0.63 : 0.29
        colors.setXYZ(i, k * 0.79, k * 0.99, k)
      }
    }
    geo.scale(0.95, 0.96, 0.92)
  }
  geo.name = pair.name
  pair.material.name = pair.name + '_Mat'
  pair.position.set(-0.077, 0, -0.04)
  pair.rotation.y = -0.185
  const other = pair.clone()
  other.name = dark ? 'Boot_Wine_L' : 'Sneaker_White_L'
  other.position.set(0.078, 0, 0.036)
  other.rotation.y = 0.135
  root.add(other)
}
