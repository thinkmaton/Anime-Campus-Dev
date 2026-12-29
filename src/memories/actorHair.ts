import type { Crowd, Joint } from './actorMesh'
import type { Style } from './actorStyle'
import { Color } from 'three'
const { cos, sin, sqrt, PI, max, min, abs, exp } = Math
const clamp = (x: number) => min(1, max(x, 0))

/** Hair follows one continuous crown. The fringe, temple curls and longer
 * strands are tapered patches flowing off the crown, lit along their length. */
export function hair(m: Crowd, b: Joint, s: Style) {
  const { cut: h, i, hue } = s
  const crop = h === 'crop',
    spiky = h === 'spikes',
    swept = h === 'sweep'
  const bob = h === 'bob',
    long = h === 'long',
    pony = h === 'pony'
  const braided = pony || h === 'bun',
    full = long || bob
  const length = bob ? 0.072 + 0.013 * (i % 4) : long ? 0.202 + 0.013 * (i % 4) : 0
  const height = (spiky ? 0.151 : crop ? 0.136 : 0.144) + 0.003 * sin(i * 7)
  const width = crop ? 0.13 : 0.135
  const part = (i % 2 === 0 ? 1 : -1) * (spiky ? 0.06 : swept ? 0.74 : pony && i % 4 === 0 ? 0.12 : 0.29)
  const bias = i % 2 ? -1 : 1
  const base = crop ? 0.209 : spiky ? 0.193 : swept ? 0.183 : 0.177
  const color = (light: number) => new Color(hue).multiplyScalar(light).getHex()
  const dark = color(0.77),
    shine = color(1.21)
  const radius = (y: number) =>
    y > 0.15
      ? sqrt(max(0.0003, 1 - ((y - 0.15) / height) ** 2))
      : 1 - (full ? 0.025 : 0.27) * clamp((0.15 - y) / 0.161) ** 2
  const hem = (a: number) => {
    const side = clamp((0.81 - cos(a)) * 1.98)
    const ear = exp(-((abs(a) - PI * 0.5) ** 2) * 14)
    const back = full ? -length : 0.027 + ear * 0.088
    return base + (back - base) * side + 0.007 * sin(6 * a + i) + side * 0.009 * cos(9 * a)
  }
  const gloss = (y: number, a: number) => {
    const d = (y - 0.202 - 0.008 * cos(4 * a) - 0.004 * sin(a * 7)) / 0.031
    return (0.74 + 0.48 * clamp((y - 0.05) * 6) + 0.36 * exp(-d * d)) * (0.97 + 0.043 * sin(a * 19))
  }
  // Retain the hairline and first support ring at distance, otherwise the
  // long chords of a seven-sided crown cut through the temples on turns.
  m.patch(
    b,
    hue,
    m.low ? 14 : 22,
    m.low ? 6 : 7,
    (u, v) => {
      const a = PI * (u * 2 - 1)
      const j = Math.round(v * (m.low ? 6 : 7))
      const y =
        j === 0
          ? hem(a)
          : j === 1
            ? max(0.129, 0.52 * hem(a) + 0.48 * 0.21)
            : j === 2
              ? 0.214
              : 0.15 + height * sin(0.48 + ((j - 2) * (PI / 2 - 0.48)) / (m.low ? 4 : 5))
      const r = v === 1 ? 0 : radius(y)
      const lockUV = 3 + u * 249
      return [
        sin(a) * width * r,
        y,
        cos(a) * (0.146 * r) - 0.01,
        gloss(y, a),
        lockUV,
        181 + 69 * clamp((0.26 - y) * 9.2),
      ]
    },
    undefined,
    true
  )
  // Individual curved segments. Coordinates are azimuth, vertical position
  // of the tip, sweep towards the root, angular width and outer curl.
  function strand(
    a: number,
    y0: number,
    sweep: number,
    w: number,
    out: number,
    seed: number,
    temple = false
  ) {
    const fringe = abs(a) < 1.16 && !temple
    const taper = temple ? 0.53 : fringe ? 0.74 : 0.52
    const top = 0.15 + height - (fringe ? 0.004 : 0.026)
    const tone = seed % 5 === 1 ? shine : seed % 4 === 2 ? dark : hue
    const shift = sin(seed * 4.82 + i * 2.18)
    const bands = m.low ? 3 : fringe ? 5 : 4
    m.patch(b, tone, m.low ? 2 : fringe ? 3 : 2, bands, (u, v) => {
      const k = Math.round(v * bands)
      const Y =
        v === 0
          ? y0
          : v === 1
            ? top
            : y0 < 0.13 && k > bands / 2
              ? top - (top - 0.168) * 2 * (1 - v)
              : y0 < 0.13
                ? y0 + (0.168 - y0) * 2 * v
                : y0 + (top - y0) * sin(v * 1.49)
      const side = u * 2 - 1
      const arc = side * w * (0.009 + 0.991 * min(1, (v * 2.58) ** taper))
      const ang = a + arc + sweep * (v + 0.34 * sin(v * PI)) + 0.058 * shift * sin(2 * PI * v)
      const d = Y < 0.15 && temple ? 1 : radius(Y)
      const bend = temple ? sin(v * PI) * 0.011 + (1 - v) * 0.005 * sin(i) : 0
      // Bulge in the middle of a lock. Return the root just inside the crown.
      const r = d + (0.045 - 0.035 * side * side) * sin(v * PI) + out * (1 - v) - 0.012 * v ** 5
      const x = sin(ang) * (r * width + bend)
      const z = cos(ang) * r * 0.146 - 0.008
      const fade = (1 - 0.27 * side ** 2) * gloss(Y, ang)
      return [
        x,
        Y,
        z,
        fade * (0.65 + 0.75 * clamp(v * 2)),
        5 + (u * 0.26 + (seed % 3) * 0.31) * 247,
        181 + 69 * clamp((0.26 - Y) * 9.2 + 0.042 * shift),
      ]
    })
  }
  const N = m.low ? 7 : 9
  for (let j = 0; j < N; j++) {
    const q = (j + 0.55) / N
    const a = (q - 0.5) * 1.98 + 0.039 * sin(j * 3.87 + i * 4.17)
    const sign = a > part ? 1 : -1
    const corner = abs(a) ** 3
    const split = (pony && i % 4 === 0) || h === 'bun'
    const arch = split ? 0.027 * exp(-((a - part) ** 2) * 6) : 0
    const y0 =
      (crop ? 0.178 : spiky ? 0.157 : swept ? 0.151 : 0.143) -
      corner * 0.013 +
      arch +
      0.012 * sin(j * 2.39 + i) +
      0.006 * cos(j * 5.8) +
      0.006 * exp(-((abs(a) - 0.39) ** 2) * 19)
    const flow =
      (swept ? bias * 0.53 : crop ? -0.105 * sign + sin(i) * 0.14 : spiky ? 0.13 * bias : (part - a) * 0.53) +
      sin(i * 4.29 + j * 2.42) * 0.115
    strand(a, y0, flow, (1.68 + 0.28 * sin(j * 5.2 + i)) / N, spiky ? 0.065 : 0.018, j)
  }
  const locks = m.low ? 6 : 10
  for (let j = 0; j < locks; j++) {
    const a = 1.11 + ((2 * PI - 2.22) * (j + 0.5)) / locks
    const aa = a > PI ? a - 2 * PI : a
    const seed = j + 10
    const y0 = hem(aa) - 0.012 - 0.009 * sin(seed * 4.5 + i)
    strand(aa, y0, -0.095 * sin(a), 2.94 / locks, full ? 0.063 : 0, seed)
  }
  for (const d of [-1, 1]) {
    const y = s.long ? -(full ? length - 0.024 : 0.022 + 0.043 * (i % 3)) : 0.085
    strand(d * (s.long ? 0.97 : 1.13), y, 0.129 * d, 0.176, s.long ? 0.016 : 0.006, 18 + d, true)
    if (!m.low && s.long) strand(0.85 * d, y + 0.048, 0.19 * d, 0.071, 0.039, 21 + d, true)
  }
  if (braided) {
    const knot = pony ? (i % 2 ? 0.15 : 0.187) : 0.243
    const swing = i < 20 ? 0.012 : ((i % 3) - 1) * 0.048
    const trim = [0xff94ae, 0xd6b387, 0x719ed3, 0x64c5c4, 0xe97955, 0xa894ed][i % 6]
    m.soft(b, hue, 0, knot, -0.131, 0.064, 0.053, 0.049)
    m.soft(b, trim, 0, knot + 0.013, -0.168, 0.043, 0.037, 0.042)
    if (i >= 20 || i === 1)
      for (const d of [-1, 1]) m.soft(b, trim, 0.044 * d, knot + 0.016, -0.188, 0.03, 0.027, 0.022, 6)
    if (!pony) {
      m.loft(
        b,
        hue,
        [
          [0.226, 0.05, 0.059, 0, -0.114, 0.8],
          [0.247, 0.073, 0.079, 0, -0.109, 1.1],
          [0.29, 0.081, 0.077, 0, -0.113, 1.23],
          [0.324, 0.062, 0.06, -0.001, -0.104, 1.63],
          [0.34, 0.038, 0.041, -0.012, -0.101, 1.3],
          [0.347, 0.02, 0.024, -0.016, -0.1, 0.9],
        ],
        m.low ? 8 : 12
      )
    } else {
      const drop = 0.299 + 0.014 * (i % 4)
      const path = (v: number) => [
        swing * (1 - v) + 0.015 * sin(v * 5.4),
        knot + 0.023 - drop * (1 - v),
        -0.19 - 0.063 * sin(PI * v) - 0.018 * (1 - v),
      ]
      m.loft(
        b,
        hue,
        Array.from({ length: 7 }, (_, j) => {
          const v = j / 6
          const [x, y, z] = path(v)
          const r = [0.004, 0.034, 0.044, 0.046, 0.053, 0.039, 0.015][j]
          return [y, r, r * 0.84, x, z, [0.54, 0.85, 1, 0.87, 1.19, 1.42, 1][j]]
        }),
        m.low ? 6 : 10
      )
      for (let j = 0; j < (m.low ? 2 : 5); j++) {
        const side = cos(j * 2.4)
        m.patch(b, j % 2 ? hue : shine, 2, 4, (u, v) => {
          const [x, y, z] = path(v)
          const r = 0.8 + 0.2 * sin(v * PI) - 0.73 * v ** 4
          return [
            x + r * (side * (0.038 + 0.015 * (1 - v) ** 3) + 0.037 * (u - 0.5) * min(1, v * 3.1)),
            y - (0.007 + 0.023 * sin(j * 4.31)) * (1 - v),
            z - r * (0.038 + 0.013 * sin(u * PI) - 0.002 * j) + v ** 5 * 0.009,
            0.75 + 0.54 * v,
          ]
        })
      }
    }
  }
}
export function hairpin(m: Crowd, b: Joint, i: number) {
  const d = i % 3 === 0 ? -1 : 1
  for (const y of [0.162, 0.175])
    m.tube(
      b,
      i % 2 ? 0xffdb8d : 0xfaa7be,
      [
        [d * 0.096, y + 0.014, 0.122],
        [d * 0.119, y + 0.006, 0.097],
        [d * 0.142, y, 0.062],
      ],
      0.0045,
      5
    )
}
