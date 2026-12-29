import type * as T from 'three'
import {
  Pattern,
  type Pt,
  type Station,
  V,
  point,
  blend,
  gauss,
  interp,
  mix,
  smooth,
} from '../atelier/outfitMesh'
const { sin, cos, PI, abs } = Math
const ink = 0x202238,
  skin = 0xffdecb
// Sleeve section centres from the shoulder cap to the knitted wrist.
export function sleeves(m: Pattern) {
  for (const side of [-1, 1]) {
    const left = side < 0
    const rows = [
      [110, 1268, -14, 16, 22],
      [144, 1262, -8, 41, 55],
      [166, 1244, -5, 55, 62],
      [182, 1214, -3, 58, 63],
      [193, 1160, 0, 57, 61],
      [204, 1101, 6, 55, 58],
      [211, 1066, 15, 54, 55],
      ...(left
        ? [
            [211, 1035, 37, 53, 54],
            [203, 1015, 71, 50, 54],
            [185, 1007, 105, 54, 54],
            [151, 1006, 138, 53, 50],
            [113, 1014, 160, 47, 46],
            [78, 1024, 171, 44, 42],
            [61, 1028, 176, 41, 40],
            [55, 1030, 177, 39, 39],
            [50, 1032, 177, 35, 36],
            [13, 1041, 176, 32, 36],
            [9, 1042, 176, 32, 35],
            [7, 1042, 176, 22, 19],
          ]
        : [
            [212, 1020, 24, 53, 56],
            [204, 988, 44, 52, 54],
            [190, 958, 68, 51, 51],
            [173, 932, 92, 49, 49],
            [146, 914, 113, 44, 47],
            [127, 908, 126, 43, 42],
            [118, 905, 131, 40, 39],
            [114, 904, 134, 38, 38],
            [110, 903, 136, 34, 36],
            [75, 900, 149, 32, 35],
            [71, 899, 150, 32, 35],
            [69, 899, 151, 21, 22],
          ]),
    ]
    // Anchor a ring on the shoulder seam. Parallel transport avoids twists
    // at the turn of each elbow, where the forearm runs toward the camera.
    const frames: { x: T.Vector3; z: T.Vector3; station: number[]; t: number }[] = []
    let prev = V([0, 0, 1])
    const ts = [
      0,
      0.5,
      0.8,
      1,
      1.25,
      1.5,
      1.75,
      1.82,
      1.86,
      2,
      2.25,
      2.5,
      2.6,
      2.64,
      ...Array.from({ length: 40 }, (_, j) => 2.7 + j * 0.3),
      14.6,
      14.85,
      15,
      15.1,
      15.13,
      15.32,
      15.35,
      15.55,
      15.58,
      15.77,
      15.8,
      16,
      17,
      18,
    ]
    for (const t of ts) {
      const v = t / 18
      const dir = V(interp(rows, v + 0.0005).slice(0, 3) as Pt).sub(
        V(interp(rows, v - 0.0005).slice(0, 3) as Pt)
      )
      dir.x *= side
      dir.normalize()
      const x = dir.clone().cross(prev).normalize()
      const z = x.clone().cross(dir).normalize()
      prev = z
      frames.push({ x, z, station: interp(rows, v), t })
    }
    m.patch(
      28,
      frames.length - 1,
      (u, v) => {
        const {
          x,
          z,
          t,
          station: [cx, y, cz, w, d],
        } = frames[Math.round(v * (frames.length - 1))]
        const a = u * PI * 2
        const f = gauss(t - 8, 1.78) * 0.57 + gauss(t - 12, 2.4)
        const cr = (4 * sin(t * 5 + 1.7 * sin(a)) + 1.65 * sin(8 * a - t * 2)) * f
        const arm = 2.1 * sin(7 * a + t * 0.33) + 1.55 * cos(a * 4 - t * 0.49)
        const r = cr + arm * smooth(2, 4, t) * smooth(15, 13, t)
        const p = V([side * cx, y, cz])
          .addScaledVector(x, (w + r) * sin(a))
          .addScaledVector(z, (d + r) * cos(a))
        const shoulder = t >= 1.86 && t <= 2.6
        const cuff = (t >= 15.13 && t <= 15.32) || (t >= 15.58 && t <= 15.77)
        let tint = shoulder || cuff ? 0xf9f8fc : t >= 15 ? ink : 0x292b41
        const light = 0.89 + 0.065 * r + 0.08 * cos(a) + 0.085 * abs(sin(a)) - 0.24 * gauss(t - 14.75, 0.32)
        return [...point(p), tint, light]
      },
      false,
      true
    )
  }
}

function finger(m: Pattern, rows: Station[], up: Pt) {
  m.sweep(rows, skin, 8, 2, up, (a, v) =>
    blend(0xffdac3, 0xe59a88, 0.2 * (1 - cos(a)) + 0.15 * gauss(v - 0.63, 0.19))
  )
  const n = rows.length
  const [x0, y0, z0, , d0] = rows[n - 3]
  const [x1, y1, z1, , d1] = rows[n - 2]
  const base = V([x0, y0, z0]),
    tip = V([x1, y1, z1])
  const tangent = tip.clone().sub(base).normalize()
  const side = tangent.clone().cross(V(up)).normalize()
  const out = side.clone().cross(tangent).normalize()
  m.patch(6, 4, (u, v) => {
    const a = (u - 0.5) * 1.3
    const t = 0.16 + 0.77 * v + 0.17 * (2 * u - 1) ** 2 * (0.5 - v)
    const radius = mix(d0, d1, t)
    const pos = base
      .clone()
      .lerp(tip, t)
      .addScaledVector(side, radius * sin(a))
      .addScaledVector(out, radius * cos(a) + 0.71)
    return [...point(pos), v === 1 ? 0xffecdb : blend(0xf1afa2, 0xffd7c7, 0.62 + 0.16 * sin(PI * v))]
  })
}
export function hold(root: T.Group) {
  const m = new Pattern()
  // Right fingers ride over the linen cover and curl around the page edge.
  m.sweep(
    [
      [-53, 1030, 176, 22, 16, 0.6],
      [-14, 1035, 176, 23, 16, 0.83],
      [7, 1039, 174, 31, 16],
      [34, 1041, 172, 33, 16],
      [50, 1046, 170, 30, 14],
      [59, 1047, 169, 26, 12],
      [65, 1047, 169, 15, 8],
      [68, 1048, 169, 4, 2],
    ],
    skin,
    18,
    2
  )
  for (let k = 0; k < 4; k++) {
    const y = 1066 - 14.4 * k
    const x = 89 + 1.5 * k
    const r = [7.5, 7.65, 7.25, 6.5][k]
    const h = [5, 3, 1, 1][k]
    const z = [126, 124, 129, 136][k]
    finger(
      m,
      [
        [30, y * 0.69 + 1046 * 0.31, 169, r * 0.8, r * 1.1],
        [55, y, 168, r * 1.07, r * 1.4],
        [x - 8, y + h * 0.8, 165, r, r * 1.08],
        [x + 5, y + h, 162, r, r],
        [x + 10, y + h - 1, 153, r * 0.97, r * 0.96],
        [x + 9, y + h - 1, z + 7, r * 0.81, r * 0.85],
        [x + 4, y + h, z, r * 0.69, r * 0.65],
        [x + 2, y + h, z - 2, 0.6, 0.6],
      ],
      [0.82, 0, 0.97]
    )
  }
  finger(
    m,
    [
      [3, 1050, 175, 12, 15],
      [9, 1066, 170, 12, 15],
      [22, 1080, 166, 11, 12],
      [36, 1090, 165, 9, 9],
      [45, 1093, 165, 7.7, 7.6],
      [50, 1096, 165, 6.25, 6.1],
      [52, 1097, 165, 0.6, 0.6],
    ],
    [0, 0.45, 1]
  )
  // Left palm supports the book at the bottom edge; thumb on the front.
  m.sweep(
    [
      [112, 904, 136, 25, 16, 0.6],
      [78, 901, 149, 25, 16, 0.74],
      [60, 901, 148, 29, 15, 0.89],
      [39, 902, 146, 32, 15, 0.93],
      [15, 903, 144, 32, 15],
      [1, 904, 145, 27, 11],
      [-4, 905, 145, 18, 7],
      [-6, 905, 145, 5, 2],
    ],
    skin,
    18,
    2,
    [0, -1, 0]
  )
  for (let k = 0; k < 4; k++) {
    const z = 165 - 14 * k,
      r = [7.2, 7.5, 7, 6][k]
    const x = [-39, -45, -42, -32][k]
    finger(
      m,
      [
        [22, 903, 145 + (z - 145) * 0.7, r * 0.7, r * 1.05],
        [3, 904, z, r, r * 1.22],
        [-12, 906, z - 1, r, r],
        [x + 13, 907, z, r * 0.9, r],
        [x + 3, 912, z + (k === 0 ? 3 : 0), r * 0.86, r * 0.87],
        [x, 916, z + (k === 0 ? 3 : 0), r * 0.69, r * 0.6],
        [x, 918, z, 0.6, 0.6],
      ],
      [0, -1, 0.4]
    )
  }
  finger(
    m,
    [
      [59, 903, 158, 9, 12],
      [56, 919, 164, 13, 12],
      [46, 930, 166, 10.6, 10.3],
      [33, 938, 166, 9.2, 8.3],
      [25, 949, 166, 8, 8],
      [16, 957, 166, 6.3, 7],
      [13, 959, 166, 0.6, 0.6],
    ],
    [0, 0.25, 1]
  )
  m.put(root, 'Hands_Reading')
}
