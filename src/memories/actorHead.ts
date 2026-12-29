import type { Crowd, Joint, Ring, Point } from './actorMesh'
import type { Style } from './actorStyle'

export function frames(m: Crowd, b: Joint, s: Style, fitted = false) {
  if (fitted) {
    // A continuous flat rim stays legible at a distance. Decimating a
    // thin tube can otherwise delete its bridge or break the lower edge.
    const ink = s.i % 2 ? 0x35253a : 0x25304a
    for (const side of [-1, 1]) {
      const curve = (x: number) => Math.sign(x) * Math.abs(x) ** (s.i % 2 ? 0.66 : 0.9)
      m.patch(b, ink, 20, 1, (u, v) => {
        const a = u * 2 * Math.PI
        const x = 0.048 + (0.041 - 0.0034 * v) * curve(Math.cos(a))
        return [side * x, 0.107 + (0.029 - 0.0034 * v) * curve(Math.sin(a)), 0.1205 - 0.232 * x]
      })
      m.patch(b, ink, 2, 1, (u, v) => {
        const [x, z] = [
          [0.088, 0.1],
          [0.107, 0.076],
          [0.105, -0.019],
        ][Math.round(2 * u)]
        return [side * x, 0.115 + 0.004 * v, z]
      })
    }
    m.patch(b, ink, 4, 1, (u, v) => [
      (u - 0.5) * 0.021,
      0.111 + 0.003 * v + 0.002 * Math.sin(u * 3.14159),
      0.119,
    ])
    return
  }
  const color = [0x252334, 0x272e49, 0x594044, 0x252334, 0x976a53][s.i % 5]
  const curve = (a: number) => Math.sign(a) * Math.pow(Math.abs(a), s.i % 4 === 2 ? 0.94 : 0.7)
  for (const sign of [-1, 1]) {
    const n = m.low ? 12 : 18
    const rim: Point[] = []
    for (let i = 0; i <= n; i++) {
      const a = (i * Math.PI * 2) / n,
        x = 0.052 + 0.042 * curve(Math.cos(a))
      rim.push([x * sign, 0.111 + 0.032 * curve(Math.sin(a)), 0.141 - 0.23 * x])
    }
    m.tube(b, color, rim, 0.0019, 4)
    m.tube(
      b,
      color,
      [
        [0.094 * sign, 0.123, 0.119],
        [0.111 * sign, 0.123, 0.096],
        [0.12 * sign, 0.125, -0.024],
      ],
      0.0021
    )
    if (!m.low)
      m.tube(
        b,
        0xc4c4ce,
        [
          [0.095 * sign, 0.124, 0.122],
          [0.103 * sign, 0.124, 0.116],
        ],
        0.0023
      )
  }
  m.tube(
    b,
    color,
    [
      [-0.011, 0.117, 0.138],
      [0, 0.119, 0.14],
      [0.011, 0.117, 0.138],
    ],
    0.0019
  )
}
export function eyeType(s: Style, lead: boolean) {
  return lead ? 2 : (s.long ? 0 : 2) + (s.i % 5 === 1 || s.i % 7 === 3 ? 1 : 0)
}
export function portrait(m: Crowd, b: Joint, eyes: Joint, lips: Joint, s: Style, lead: boolean) {
  const skin = s.skin,
    jaw = lead ? 1.114 : s.long ? 0.985 : 1.025
  const rings: Ring[] = [
    [-0.001, 0.008, 0.016, 0, 0.08, 0.81],
    [0.006, 0.032, 0.041, 0, 0.066, 0.93],
    [0.024, 0.064 * jaw, 0.075, 0, 0.04, 1],
    [0.05, 0.089 * jaw, 0.099, 0, 0.021, 1],
    [0.078, 0.105, 0.112, 0, 0.011, 1.01],
    [0.108, 0.113, 0.118, 0, 0.004, 1],
    [0.143, 0.115, 0.122, 0, 0, 0.995],
    [0.179, 0.113, 0.119, 0, 0, 0.85],
    [0.213, 0.104, 0.109, 0, 0, 0.71],
    [0.238, 0.078, 0.079],
    [0.258, 0.046, 0.039],
  ]
  if (lead) {
    // Rounder chin and fuller cheeks. No reliable frontal view is available.
    rings[1][1] = 0.041
    rings[4][1] = 0.111
    rings[5][1] = 0.116
  }
  m.loft(
    b,
    skin,
    m.low ? rings.slice(1, 9) : rings,
    lead ? (m.low ? 18 : 32) : m.low ? 14 : 22,
    (x, y, z) => [910 + x * 611, Math.min(162, Math.max(5, 159 - y * 826))],
    0.923
  )
  const depth = (x: number) => 0.1242 - 3.64 * x * x - 129 * x * x * x * x
  for (const d of [-1, 1]) {
    m.soft(b, skin, 0.109 * d, 0.092, 0.001, 0.015, 0.027, 0.017, m.low ? 4 : 7)
    if (!m.low) m.soft(b, 0xef9e8b, 0.119 * d, 0.091, 0.008, 0.004, 0.016, 0.01, 6)
    const eyeHeight = lead ? 0.059 : (s.long ? 0.072 : 0.073) * (1 + 0.032 * (s.i % 4))
    const tilt = lead ? -0.002 : ((s.i % 4) - 1.5) * 0.0014 - 0.006
    m.patch(eyes, 0xffffff, m.low ? 4 : 7, 1, (u, v) => {
      const x = 0.047 * d + (u - 0.5) * 0.07
      return [
        x,
        (v - 0.5) * eyeHeight + (u - 0.5) * d * tilt,
        depth(x),
        1,
        2 + 156 * (d === 1 ? u : 1 - u),
        158 - 156 * v,
      ]
    })
    const brow = lead ? 0.0069 : s.long ? 0.0037 : 0.0051
    m.part = 'brow'
    m.patch(b, s.hue, m.low ? 3 : 5, 1, (u, v) => {
      const x = 0.046 * d + (u - 0.5) * 0.059
      const y =
        0.146 +
        0.006 * Math.sin(Math.PI * (u * 0.88 + 0.06)) +
        (v - 0.5) * brow * (0.08 + Math.sin(u * Math.PI) ** 0.46) +
        (u - 0.5) * d * (tilt * 0.9 + 0.002)
      return [x, y, depth(x) - 0.0017]
    })
    m.part = 'head'
  }
  // A little depth clearance keeps narrowing mouth corners from clipping,
  // including the two-column distant mesh.
  const lipDepth = m.low ? 0.124 : 0.123
  m.patch(lips, 0xffffff, 4, 2, (u, v) => {
    const x = (u - 0.5) * (s.long ? 0.044 : 0.046)
    return [
      x,
      (v - 0.5) * 0.043 + 0.008 * Math.abs(0.5 - u),
      lipDepth - 4.1 * x * x,
      1,
      641 + 188 * u,
      158 - 156 * v,
    ]
  })
  // The soloist and adults use an open nose patch inset into each cheek.
  const profile = [
    [0.065, 0.118],
    [0.07, 0.125],
    [0.074, 0.134],
    [0.077, 0.137],
    [0.08, 0.1375],
    [0.086, 0.134],
    [0.096, 0.128],
    [0.11, 0.123],
    [0.118, 0.119],
  ]
  m.patch(b, skin, m.low ? 4 : 6, profile.length - 1, (u, v) => {
    const [y, tip] = profile[Math.round(v * (profile.length - 1))]
    const x = (u - 0.5) * 0.033
    const width = y > 0.09 ? 0.007 : 0.011
    const ridge = Math.exp(-((x / width) ** 2))
    const z = 0.118 + (tip - 0.118) * ridge
    return [x, y, z, y >= 0.08 ? 1 + 0.06 * ridge : 1, 910 + x * 611, 159 - y * 826]
  })
}
