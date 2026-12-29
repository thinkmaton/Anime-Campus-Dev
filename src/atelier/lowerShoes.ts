import * as T from 'three'
import { Pattern, mix, smooth, V, point, type Pt } from './outfitMesh'
import { section } from './lowerMesh'

const { sin, cos, PI, max, pow } = Math
const ink = 0x27385d,
  blue = 0x496fa6,
  ice = 0x9bdced,
  paper = 0xfafcff,
  pearl = 0xe3eaf6
// Heel to toe in mm. Each cross section gives the last width (half),
// highest point of the upper, outsole lift and midsole thickness.
export const last = [
  [-69, 0.2, 32, 3, 29],
  [-67, 14, 68, 2, 30],
  [-62, 26, 91, 1, 31],
  [-53, 35, 101, 0, 32],
  [-40, 40, 102, 0, 32],
  [-25, 42, 97, 0, 32],
  [-6, 42, 94, 0, 31],
  [9, 41, 100, 1, 29],
  [25, 41, 114, 4, 25],
  [36, 41, 111, 5, 23],
  [47, 42, 106, 4, 23],
  [64, 44, 94, 1, 25],
  [86, 48, 78, 0, 25],
  [108, 50, 68, 0, 24],
  [127, 51, 64, 0, 24],
  [149, 49, 61, 1, 24],
  [164, 44, 59, 3, 24],
  [176, 36, 55, 6, 24],
  [185, 25, 51, 10, 24],
  [190, 15, 46, 13, 23],
  [193, 6, 42, 16, 22],
  [194, 0.2, 38, 17, 21],
]

// Quarter, vamp and tongue appliqués use the same parameterization as
// the upper. Extra thickness is measured along the curved cross section.
export function upper(a: number, z: number, off = 0): Pt {
  const [width, top, lift, thickness] = section(last, z)
  const seam = max(0, lift) + thickness
  return [
    (width * 0.943 + off) * sin(a),
    seam - 0.5 + (max(seam + 0.05, top) - seam + off + 0.5) * pow(max(0, cos(a)), 0.69),
    z,
  ]
}

const toeLine = (a: number) => 151 - 46 * smooth(0.2, 1.6, Math.abs(a))
function sole(m: Pattern) {
  const welt = [
    [0.9, 0.89, ink, 0.82],
    [2, 0.963, ink, 1],
    [5, 0.991, ink, 0.94],
    [6, 1, pearl, 0.8],
    [8, 1, paper, 1],
    [9, 0.993, pearl, 0.81],
    [11, 1, paper, 1],
    [23, 1, paper, 1],
    [25, 0.984, pearl, 0.85],
    [26, 0.966, pearl, 1],
    [27, 0.944, pearl, 0.79],
    [27, 0.921, pearl, 0.8],
  ]
  // Sampling more closely around the two ends keeps the rubber toe spring round.
  const count = last.length - 1
  const half = (v: number) => {
    const i = Math.min(count - 1, Math.floor(v * count))
    return mix(last[i][0], last[i + 1][0], v * count - i)
  }
  for (const side of [-1, 1]) {
    m.patch(
      count,
      welt.length - 1,
      (u, v) => {
        const z = half(u)
        const [w, , lift, h] = section(last, z)
        const [y, r, c, light] = welt[Math.round(v * (welt.length - 1))]
        return [w * r * side, max(0, lift) + (h * y) / 27, z, c, light]
      },
      side > 0
    )
    // Colored heel stabilizer.
    m.patch(
      18,
      3,
      (u, v) => {
        const z = mix(-53, 23, u)
        const [w, , lift, h] = section(last, z)
        const k = 0.03 + 0.97 * sin(PI * u)
        return [side * (w + 0.7), lift + h * (0.54 + 0.09 * u + 0.29 * k * v), z, v < 0.5 ? blue : ice]
      },
      side > 0
    )
  }
  for (const end of [-1, 1]) {
    const z = half(end > 0 ? 1 : 0)
    const [w, , lift, h] = section(last, z)
    m.patch(
      1,
      welt.length - 2,
      (u, v) => {
        const [y, r, c, k] = welt[Math.round(v * (welt.length - 2))]
        return [(2 * u - 1) * w * r, lift + (h * y) / 27, z, c, k]
      },
      end < 0
    )
  }
  // Shallow herringbone tread. The flat ends of the bars sit on the floor.
  m.patch(1, count, (u, v) => {
    const z = half(v)
    const [w, , lift, h] = section(last, z)
    return [(2 * u - 1) * w * 0.89, max(0, lift) + (0.9 * h) / 27, z, ink]
  })
  for (let j = 0; j < 17; j++) {
    m.patch(4, 3, (u, v) => {
      const z = -53 + j * 13 + v * 10 + (1 - Math.abs(2 * u - 1)) * 5
      const [w, , lift] = section(last, z)
      const k = v === 0 || v === 1 ? 1.4 : 0
      return [(2 * u - 1) * w * 0.83, max(0, lift) + k, z, j < 4 || j > 12 ? blue : 0x384568]
    })
  }
  // The upper edge sits just inside the raised collar of the midsole.
  m.patch(
    20,
    2 * count,
    (u, v) => {
      const z = half(v),
        a = (u - 0.5) * PI
      const canvas = z > toeLine(a) || z < -28 ? pearl : paper
      return [...upper(a, z), canvas, 0.8 + 0.2 * cos(a)]
    },
    true
  )
}

function overlays(m: Pattern, s: number) {
  function band(
    from: number,
    to: number,
    angles: (t: number) => [number, number],
    ink: number,
    rise: number,
    n = 16
  ) {
    m.patch(
      3,
      n,
      (u, v) => {
        const [a, b] = angles(v)
        return [...upper(s * mix(a, b, u), mix(from, to, v), rise), ink, 0.94 + 0.06 * sin(PI * u)]
      },
      s > 0
    )
  }
  // Heel panel, cushioned rim and tongue piping.
  band(-46, 30, (v) => [0.36 + 0.94 * smooth(0, 1, v), 1.49], pearl, 1.6)
  band(-65, 19, (v) => [0.23 + 0.35 * v, 0.74 + 0.33 * v], blue, 2.35)
  band(-60, 25, (v) => [0.47 + 0.22 * v, 0.56 + 0.22 * v], ice, 3.0)
  band(10, 118, () => [0, 0.64], 0x85a0c1, 1.34)
  band(16, 115, () => [0, 0.49], 0xd3e4f4, 2)
  band(17, 113, (v) => [0.479, 0.78 - 0.06 * v], 0xbbcce6, 2.05)
  band(22, 113, (v) => [0.509, 0.75 - 0.07 * v], pearl, 2.55)
  band(22, 110, () => [0.718, 0.75], 0x88a5c7, 2.75)
  // A swept diamond motif cut into the side panel.
  for (const [at, w, col] of [
    [-9, 16, blue],
    [14, 12, ice],
    [29, 5.5, blue],
  ]) {
    m.patch(
      11,
      1,
      (u, v) => {
        const z = at + u * 51 + w * v * (0.09 + 0.91 * sin(PI * u))
        const a = 1.456 - 0.647 * u
        return [...upper(a * s, z, 2.1), col]
      },
      s < 0
    )
  }
  // The toe overlay bends around the front and has two inset stitch rows.
  for (const line of [0, 3]) {
    m.patch(
      18,
      1,
      (u, v) => {
        const a = u * 1.45
        return [...upper(a * s, toeLine(a) + line + v * 0.8, 1.45), line ? 0xffffff : 0xaebed8]
      },
      s > 0
    )
  }
  for (let i = 0; i < 6; i++) {
    const z = 35 + i * 13.4
    m.patch(
      8,
      2,
      (u, v) => {
        const a = u * PI * 2
        return [
          ...upper(s * (0.579 + (0.058 * v + 0.007) * sin(a)), z + cos(a) * (0.16 + v * 3.65), 3.57),
          v < 0.7 ? ink : blue,
        ]
      },
      s > 0
    )
  }
  // Short ventilation rows on either side of the top seam.
  for (let row = 0; row < 2; row++)
    for (let j = 0; j < 3; j++) {
      const z = 120 + row * 7 + 1.1 * j
      const a = 0.098 + j * 0.129 + 0.05 * row
      m.patch(
        6,
        1,
        (u, v) => {
          const k = PI * 2 * u
          return [
            ...upper(s * (a + sin(k) * (0.001 + v * 0.03)), z + cos(k) * (0.04 + v * 1.32), 0.88),
            0x8d9fba,
          ]
        },
        s > 0
      )
    }
}

function laces(m: Pattern) {
  // The bottom bar and woven strokes rise clear of the shoe tongue. An
  // elliptical cross section gives them the broad face of a cotton lace.
  function lace(z: number, d: number, off: number) {
    m.patch(
      6,
      8,
      (u, v) => {
        const a = PI * 2 * u
        const lift = 3.2 + off * pow(sin(v * PI), 0.48)
        const p = upper((v * 2 - 1) * 0.578, z + d * v, lift + 1.15 * cos(a))
        p[2] += sin(a) * 2.3
        return [...p, paper, 0.87 + 0.13 * cos(a)]
      },
      false,
      true
    )
  }
  lace(102, 0, 2.2)
  for (let i = 0; i < 5; i++) {
    lace(35 + i * 13.4, 13.4, 2.1)
    lace(48.4 + i * 13.4, -13.4, 4.35)
  }
  // Woven tongue tab, one sky border and two small embroidered bars.
  m.patch(8, 4, (u, v) => [...upper((u - 0.5) * 0.72, 20 + 10 * v, 3.1), v < 0.2 ? ice : blue], true)
  for (const s of [-1, 1]) {
    m.patch(
      2,
      2,
      (u, v) => [...upper((u - 0.5) * 0.17 + s * 0.127, 22 + 4 * v + 1.1 * u * s, 3.9), paper],
      true
    )
    const bow: Pt[] = [
      [s * 20, 105, 35],
      [s * 10, 113, 36],
      [0, 119, 37],
      [s * 14, 123, 31],
      [s * 28, 118, 34],
      [s * 34, 110, 40],
      [s * 24, 110, 44],
      [s * 12, 114, 42],
      [0, 118, 36],
      [s * 17, 114, 43],
      [s * 32, 99, 51],
      [s * 41, 82, 62],
      [s * 44, 66, 69],
    ]
    // Round the bow loops. Keep the two loose ends over the outer eyestay.
    // Each length runs into the knot. Avoid folding a single tube back
    // on itself at the sharp reversals hidden inside the bead.
    for (const path of [bow.slice(0, 3), bow.slice(2, 9), bow.slice(8)]) {
      m.line(new T.CatmullRomCurve3(path.map(V)).getPoints(3 * (path.length - 1)).map(point), 2.1, paper, 7)
    }
    m.line(
      [
        [s * 44, 67, 68],
        [s * 45, 59, 73],
      ],
      2.04,
      blue
    )
    m.bead([s * 45, 59, 73], [1.99, 1.99, 1.99], blue, 6)
  }
  m.bead([0, 118, 37], [7.8, 5.6, 6.1], paper, 10)
}
function sock(m: Pattern) {
  // Knit ankle and two muted stripes only show between the shoe and the cuff.
  const rows = [
    [78, 32, 34, pearl, 0.42],
    [98, 33, 35, pearl, 0.63],
    [105, 33, 35, paper, 0.97],
    [108, 33, 35, paper, 1],
    [109, 33, 35, blue, 1],
    [111, 33, 35, blue, 1],
    [112, 33, 35, paper, 1],
    [115, 33, 35, paper, 1],
    [116, 33, 35, ice, 1],
    [118, 33, 35, ice, 1],
    [119, 33, 35, paper, 1],
    [127, 34, 36, pearl, 0.71],
    [150, 37, 38, pearl, 0.48],
  ]
  m.patch(
    24,
    rows.length - 1,
    (u, v) => {
      const [y, w, d, col, k] = rows[Math.round(v * (rows.length - 1))]
      return [w * sin(u * 2 * PI), y, d * cos(u * 2 * PI) - 3, col, k]
    },
    false,
    true
  )
}
export function trainer(root: T.Group) {
  const m = new Pattern()
  sole(m)
  for (const side of [-1, 1]) overlays(m, side)
  // The rear quarter is bound in navy around the heel.
  m.patch(
    12,
    6,
    (u, v) => {
      const x = 2 * u - 1
      const y = 50 + 42 * v - 3 * x * x
      return [x * (12 + 3 * v), y, -70.1 + 3.1 * x * x + 8 * Math.pow(v, 4), v > 0.75 ? ice : blue]
    },
    true
  )
  for (const sign of [-1, 1]) {
    m.patch(
      1,
      8,
      (u, v) => {
        const x = (0.73 + 0.054 * u) * sign
        return [
          x * (12 + 3 * v),
          51 + 37 * v - 3 * x * x,
          -70.58 + 3.1 * x * x + 8 * Math.pow(v, 4),
          0x88b0de,
        ]
      },
      sign > 0
    )
  }
  laces(m)
  sock(m)
  return m.put(root, 'Uniform_Trainer_R')
}
