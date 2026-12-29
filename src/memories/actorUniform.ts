import { relaxed, grip as gripping, hold as holding } from '../../data/students/parts.json'
import type { Crowd, Joint, Ring } from './actorMesh'
import type { Style } from './actorStyle'

const fabric = {
  blue: 0x99dcf0,
  jacket: 0xf8f9ff,
  polo: 0xfffffd,
  teacher: 0xfffefa,
  coach: 0x282737,
  pink: 0xff558c,
  white: 0xfffaf2,
  check: 0xfffaf1,
  grey: 0x807887,
}
const design = { polo: 0, blue: 1, jacket: 2, check: 3, white: 4, grey: 5, teacher: -1, coach: -1, pink: -1 }
const ink = 0x22314d

export function tunic(
  m: Pick<Crowd, 'low' | 'patch' | 'loft' | 'tube' | 'soft'>,
  b: Joint,
  s: Style,
  neck: Joint
) {
  const type = s.uniform,
    base = fabric[type],
    tile = design[type]
  const jacket = type === 'jacket',
    blue = type === 'blue'
  const round = ['pink', 'coach', 'grey', 'white'].includes(type)
  const trim = blue || jacket ? ink : type === 'polo' ? 0xa7b4cd : 0x98a2b8
  const rows: Ring[] = [
    [-0.028, 0.176, 0.12, 0, 0.002, 0.62],
    [-0.019, 0.184, 0.124, 0, 0.002, 0.93],
    [0.004, 0.184, 0.124, 0, 0.002, 0.95],
    [0.016, 0.181, 0.121, 0, 0.003, 0.75],
    [0.038, 0.189, 0.126, 0, 0.003, 1],
    [0.084, 0.177, 0.111, 0, 0.003, 0.94],
    [0.156, 0.165, 0.102, 0, 0.001, 0.9],
    [0.245, 0.173, 0.106],
    [0.325, 0.186, 0.119, 0, 0.003],
    [0.399, 0.194, 0.109],
    [0.454, 0.181, 0.091],
    [0.473, 0.139, 0.079],
    [0.487, 0.09, 0.067, 0, 0, 0.91],
    [0.496, 0.065, 0.061, 0, 0, 0.78],
  ]
  if (m.low) {
    rows.splice(2, 2)
    rows.splice(3, 1)
    rows.splice(-2, 1)
  }
  // Both fabric panels and the neck start on the same V-shaped seam.
  // The collar does not have to hide a floating insert or a hole in the shirt.
  const bottom = jacket ? 0.371 : blue ? 0.411 : round ? 0.467 : 0.439
  const n = m.low ? 8 : 12
  const opening = (a: number, neckEdge = false) => {
    const front = Math.max(0, Math.cos(a))
    const drop =
      round || (jacket && neckEdge)
        ? front * front
        : Math.max(0, 1 - Math.abs(Math.sin(a)) / 0.89) * (front > 0 ? 1 : 0)
    const lower = jacket && neckEdge ? 0.467 : bottom
    return [
      Math.sin(a) * 0.065,
      0.496 - (0.496 - lower) * drop,
      Math.cos(a) * 0.061 + Math.min(0.054, (0.496 - lower) * 0.705) * drop,
    ] as const
  }
  const variation = Math.sin(s.i * 4.9)
  // Shape the loose fabric over the ribcage and taper the tucked fold at
  // the waist. The two panels have distinct UVs but matching side seams.
  for (const front of [true, false]) {
    m.patch(b, front && blue ? 0xffffff : base, n, rows.length - 1, (u, v) => {
      const [y, w, d, , shift = 0, light = 1] = rows[Math.round(v * (rows.length - 1))]
      const a = (u - (front ? 0.5 : 1.5)) * Math.PI
      const t = Math.sin(a)
      const garmentRoundness = y < 0.14 ? 0.76 : y < 0.4 ? 0.94 : 1
      const x = Math.sign(t) * Math.abs(t) ** garmentRoundness * w
      const cos = Math.cos(a)
      const low = Math.max(0, 1 - Math.abs(y - 0.038) * 7)
      const fold = Math.sin(t * 9 + y * 15 + variation) * low
      const hem = 0.008 * variation * t + 0.005 * Math.sin(t * 4 + variation)
      const seam = opening(a)
      const slope = Math.max(0, (y - 0.325) / 0.171)
      const py = y + slope * (seam[1] - 0.496) + (y < 0.12 ? hem * (1 - y / 0.12) : 0)
      const z =
        shift +
        Math.sign(cos) * Math.abs(cos) ** garmentRoundness * (d + fold * 0.007) +
        slope * slope * (seam[2] - cos * 0.061)
      const shadow = light * (1 + 0.125 * fold - (Math.abs(t) > 0.87 ? 0.12 : 0))
      if (tile < 0 || (!front && (tile < 3 || type === 'grey'))) return [x, py, z, shadow]
      const tx = (tile % 3) * 336 + (tile === 5 ? 0.2 : 1) * (12 + 312 * (0.5 + x / 0.414))
      const ty = 256 + Math.floor(tile / 3) * 384 + 11 + (354 * (0.514 - y)) / 0.548
      return [x, py, z, shadow, tx, ty]
    })
  }
  // Fade from the hollow at the clavicle, through the narrow middle,
  // to a slight flare and an occlusion tint below the jaw and behind the ears.
  const neckRows = [
    [0.501, 0.048, 0.046, 0.001, 0.83, 0],
    [0.516, 0.039, 0.038, 0.002, 0.84, 0.24],
    [0.535, 0.0375, 0.038, 0.005, 0.65, 0.76],
    [0.551, 0.039, 0.042, 0.009, 0.55, 1],
    [0.594, 0.041, 0.042, 0.01, 0.62, 1],
  ]
  if (m.low) neckRows.splice(2, 1)
  m.patch(
    b,
    s.skin,
    n * 2,
    neckRows.length,
    (u, v) => {
      const a = 2 * Math.PI * (u - 0.5)
      const front = Math.max(0, Math.cos(a))
      if (!v) return [...opening(a, true), 0.8]
      const [y, w, d, off, ao] = neckRows[Math.round(v * neckRows.length) - 1]
      const notch = (y < 0.507 ? 0.018 : y < 0.52 ? 0.005 : 0) * front ** 3
      return [Math.sin(a) * w, y - notch, off + Math.cos(a) * d, ao + 0.045 * Math.sin(2 * a) ** 2]
    },
    (_u, v) => [neck, v ? neckRows[Math.round(v * neckRows.length) - 1][5] : 0]
  )
  const collar = round ? base : jacket ? ink : blue ? 0x84cce5 : 0xeef0fd
  if (round) {
    m.patch(b, base, n * 2, 1, (u, v) => {
      const a = 2 * Math.PI * (u - 0.5)
      const [x, y, z] = opening(a)
      return [x * (1.07 - 0.11 * v), y + 0.011 * v - 0.004, z * (1.07 - 0.086 * v), v ? 0.81 : 0.68]
    })
    return
  }
  // Rolled collar stand. The lower edge sits outside the shoulder surface,
  // the upper edge rolls toward the nape.
  const collarCut = m.low ? 2 : 3
  const span = 2 * (n - collarCut)
  const band = [
    [0.078, 0.489, 0.069, 0.69],
    [0.074, 0.496, 0.066, 1],
    [0.057, 0.512, 0.054, 0.97],
    [0.041, 0.506, 0.042, 0.65],
  ]
  m.patch(b, collar, span, 3, (u, v) => {
    const a = ((collarCut + u * span) * Math.PI) / n
    const [w, h, d, l] = band[Math.round(v * 3)]
    const shift = Math.max(0, 1 - u * span, 1 - (1 - u) * span)
    return [Math.sin(a) * w, h - 0.001 * shift, Math.cos(a) * d + 0.006 * shift, l]
  })
  if (jacket) {
    m.patch(b, 0x96d8ee, n, 2, (u, v) => {
      const a = (u - 0.5) * Math.PI
      const lo = opening(a)
      const hi = opening(a, true)
      return [
        lo[0],
        lo[1] * (1 - v) + hi[1] * v,
        lo[2] * (1 - v) + hi[2] * v + 0.004 * Math.sin(Math.PI * v),
        0.98 - 0.14 * v,
      ]
    })
  }
  for (const sign of [-1, 1]) {
    const lapel = (u: number, v: number): [number, number, number, number] => {
      const x = (0.013 + 0.065 * u) * (1 - v) + (0.036 + 0.034 * u) * v
      const y = (0.452 - 0.042 * u) * (1 - v) + (0.511 - 0.02 * u) * v
      const z =
        (0.109 - 0.006 * u) * (1 - v) +
        (0.043 + 0.003 * u) * v +
        0.013 * Math.sin(v * Math.PI) +
        0.004 * Math.sin(u * Math.PI)
      return [sign * x, y, z, 0.93 + 0.095 * Math.sin(u * Math.PI) - 0.14 * v]
    }
    const width = m.low ? 2 : 4
    const height = m.low ? 2 : 3
    m.patch(b, collar, width, height, (u, v) => lapel(sign === 1 ? u : 1 - u, v))
    // Follow the exact flap grid along three edges so the thin stitched
    // binding stays attached at both the lower corners and the shoulder.
    if (!m.low || blue) {
      const margin = blue ? 0.053 : 0.032
      m.patch(b, jacket ? 0x3f567b : trim, width + 2 * height, 1, (u, v) => {
        const t = Math.round((sign === 1 ? u : 1 - u) * (width + 2 * height)) - height
        const outer = (1 - v) * margin
        const s = t <= 0 ? -outer : t >= width ? 1 + outer : t / width
        const h = Math.max(-t, t - width, 0) / height
        const [x, y, z] = lapel(s, h - outer * (1 - h))
        return [x, y, z - 0.0005 * (1 - v), 0.91]
      })
    }
    if (blue || jacket) {
      const cord: [number, number, number][] = []
      for (let i = 0; i <= n / 2 - 1; i++) {
        const [x, y, z] = opening((i * Math.PI) / n)
        cord.push([sign * x, y, z + 0.001])
      }
      m.tube(b, ink, cord, jacket ? 0.005 : 0.0028, 4)
    }
  }
  if (jacket) {
    m.loft(
      b,
      0x71819e,
      [
        [0.344, 0.006, 0.005, 0, 0.121],
        [0.371, 0.005, 0.004, 0, 0.119],
      ],
      4
    )
  } else if (!m.low && !blue && type !== 'check') {
    const points: [number, number, number][] = [
      [0, 0.363, 0.119],
      [0, 0.4, 0.116],
      [0, 0.431, 0.109],
    ]
    m.tube(b, 0xb8bfd3, points, 0.0018)
    for (const [x, y, z] of points) m.soft(b, 0xf9f8ee, x, y, z + 0.001, 0.004, 0.004, 0.003, 5)
  }
}

export function trousers(
  m: Crowd,
  s: Style,
  side: number,
  leg: Joint,
  shin: Joint,
  foot: Joint,
  knee: Joint
) {
  const type = s.uniform
  const plain = type === 'coach' || type === 'blue' || (type === 'jacket' && s.long)
  const navy = plain ? 0x252636 : 0x232841
  const sock = type === 'coach' ? 0x35354c : [0x344a78, 0x7697b4, 0x485773, 0x414259, 0xd1676d][s.i % 5]
  const legRows: [Joint, number, number, number, number?][] = [
    [shin, -0.391, 0.056, 0.06, 0.69],
    [shin, -0.365, 0.066, 0.071, 0.99],
    [shin, -0.327, 0.061, 0.066, 0.87],
    [shin, -0.203, 0.068, 0.076],
    [shin, -0.108, 0.065, 0.073, 0.85],
    [knee, 0.0, 0.077, 0.085],
    [leg, -0.346, 0.079, 0.085, 0.91],
    [leg, -0.197, 0.084, 0.094],
    [leg, -0.076, 0.088, 0.095, 0.92],
    [leg, 0.027, 0.072, 0.071, 0.7],
  ]
  m.sleeve(legRows, navy, side, plain ? 0 : 3)

  m.loft(
    foot,
    type === 'coach' ? 0x262539 : 0xf6f9ff,
    [
      [-0.088, 0.056, 0.131, 0, 0.044, 0.63],
      [-0.078, 0.061, 0.134, 0, 0.044, 0.75],
      [-0.061, 0.063, 0.136, 0, 0.044],
      [-0.055, 0.063, 0.137, 0, 0.044, 0.85],
      [-0.035, 0.06, 0.129, 0, 0.044],
      [-0.012, 0.057, 0.094, 0, 0.021],
      [0.009, 0.048, 0.066],
      [0.048, 0.043, 0.049],
    ],
    m.low ? 6 : 10,
    undefined,
    0.72
  )
  if (!m.low)
    m.loft(
      foot,
      sock,
      [
        [-0.049, 0.065, 0.139, 0, 0.044],
        [-0.039, 0.065, 0.138, 0, 0.044],
      ],
      10,
      undefined,
      0.72
    )
  if (!m.low)
    for (let j = 0; j < 3; j++)
      m.tube(
        foot,
        sock,
        [
          [-0.035, -0.004 - 0.008 * j, 0.081 + 0.021 * j],
          [0, 0.004 - 0.008 * j, 0.09 + 0.021 * j],
          [0.035, -0.004 - 0.008 * j, 0.081 + 0.021 * j],
        ],
        0.0037
      )
}
export function sleeves(
  m: Crowd,
  s: Style,
  side: number,
  arm: Joint,
  forearm: Joint,
  elbow: Joint,
  shoulder: Joint
) {
  const type = s.uniform,
    col = fabric[type],
    coat = type === 'jacket',
    stripe = type === 'polo'
  const trim = coat ? 4 : stripe && side === -1 ? 5 : 0
  const shoulders: [Joint, number, number, number, number?][] = [
    [arm, -0.113, 0.069, 0.074, 0.95],
    [arm, -0.042, 0.071, 0.074],
    [shoulder, 0.004, 0.062, 0.068],
    [shoulder, 0.032, 0.046, 0.05],
    [shoulder, 0.046, 0.017, 0.026],
  ]
  if (m.low) shoulders.splice(3, 1)
  if (s.sleeves) {
    m.sleeve(
      [
        [forearm, -0.271, 0.033, 0.034, 0.73],
        [forearm, -0.247, 0.04, 0.042, 0.99],
        [forearm, -0.227, 0.052, 0.055],
        [forearm, -0.191, 0.056, 0.054, 0.91],
        [forearm, -0.067, 0.058, 0.062, 0.98],
        [elbow, -0.02, 0.065, 0.064, 0.94],
        [elbow, 0.012, 0.065, 0.064, 0.91],
        [arm, -0.204, 0.068, 0.071],
        ...shoulders,
      ],
      col,
      side,
      trim
    )
    m.loft(forearm, coat ? ink : col, [
      [-0.274, 0.036, 0.037, 0, 0, 0.84],
      [-0.26, 0.039, 0.04],
    ])
  } else {
    m.sleeve(
      [
        [forearm, -0.282, 0.026, 0.027],
        [forearm, -0.198, 0.034, 0.035],
        [forearm, -0.092, 0.044, 0.045],
        [elbow, -0.014, 0.041, 0.041, 0.94],
        [elbow, 0.012, 0.041, 0.041, 0.93],
        [arm, -0.23, 0.046, 0.047],
        [arm, -0.166, 0.051, 0.054, 0.74],
      ],
      s.skin,
      side
    )
    m.sleeve(
      [
        [arm, -0.199, 0.077, 0.08, 0.84],
        [arm, -0.185, 0.077, 0.08, 1],
        [arm, -0.181, 0.074, 0.078, 0.76],
        [arm, -0.168, 0.071, 0.075],
        ...shoulders,
      ],
      col,
      side,
      trim
    )
  }
}
export function wristwatch(m: Crowd, forearm: Joint) {
  m.loft(forearm, 0x333240, [
    [-0.265, 0.043, 0.045],
    [-0.235, 0.044, 0.045],
  ])
  m.soft(forearm, 0xeac495, 0.042, -0.248, 0, 0.012, 0.023, 0.022, 6)
  if (!m.low) m.soft(forearm, 0x3f4560, 0.05, -0.248, 0, 0.007, 0.018, 0.018, 7)
}
export function hand(m: Crowd, b: Joint, skin: number, d: number, hold: boolean, standard: boolean) {
  if (standard) {
    const points = !hold ? relaxed : d === 1 ? holding : gripping
    m.piece(b, { p: points.p, i: relaxed.i }, skin, d < 0)
    return
  }
  const grip = hold && d < 0
  m.soft(b, skin, 0, 0, 0, grip ? 0.036 : 0.04, 0.029, m.low ? 0.064 : 0.052, m.low ? 6 : 9)
  if (!m.low) {
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.016
      const y = grip ? -0.009 : 0.002
      const length = (hold ? 0.062 : 0.082) - 0.006 * Math.abs(i - 1)
      const tip = grip ? 0.012 + 0.004 * i : length
      const base = grip ? -0.034 : hold ? -0.023 : -0.015
      m.tube(
        b,
        skin,
        [
          [x, 0.003, 0.015],
          [x, y, 0.042],
          [x, base, tip],
        ],
        0.0094,
        6
      )
      m.soft(b, skin, x, base, tip, 0.009, 0.009, 0.01, 4)
    }
  }
  m.tube(
    b,
    skin,
    [
      [-d * 0.021, 0.002, -0.021],
      [-d * 0.04, 0.006, 0.002],
      [-d * 0.029, grip ? -0.011 : 0.012, 0.036],
    ],
    0.013,
    6
  )
  if (!m.low) m.soft(b, skin, -d * 0.029, grip ? -0.011 : 0.012, 0.036, 0.013, 0.013, 0.014, 5)
}
export function serving(m: Crowd, bowl: Joint, sticks: Joint, bite: Joint, i: number) {
  m.loft(
    bowl,
    0xfffcfa,
    [
      [-0.042, 0.039, 0.039, 0, 0, 0.68],
      [-0.031, 0.057, 0.057, 0, 0, 0.75],
      [0.006, 0.077, 0.077, 0, 0, 0.98],
      [0.031, 0.082, 0.082],
      [0.034, 0.083, 0.083],
      [0.036, 0.08, 0.08],
    ],
    m.low ? 8 : 14
  )
  const c = [0xfcb554, 0xe78a51, 0xc98046, 0xebba76, 0xe9ae64][i % 5]
  m.loft(
    bowl,
    0xffedd5,
    [
      [0.036, 0.08, 0.08],
      [0.042, 0.059, 0.059],
    ],
    m.low ? 7 : 12
  )
  for (let j = 0; j < (m.low ? 3 : 7); j++)
    m.soft(
      bowl,
      [c, 0x85b64b, 0xf7e0b0][j % 3],
      Math.sin(j * 2.34) * 0.042,
      0.044,
      Math.cos(j * 2.34) * 0.042,
      0.015,
      0.012,
      0.018,
      5
    )
  for (const d of [-1, 1])
    m.tube(
      sticks,
      0xdfa969,
      [
        [d * 0.011, 0.003, -0.068],
        [d * 0.003, 0.002, 0.153],
      ],
      0.0036,
      5
    )
  m.soft(bite, c, 0, 0, 0, 0.017, 0.017, 0.02, 6)
}
