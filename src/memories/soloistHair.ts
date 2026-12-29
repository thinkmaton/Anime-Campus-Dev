import { MathUtils } from 'three'
import type { Crowd, Joint, Point } from './actorMesh'

const { sin, cos, sqrt, abs, PI, exp, max, pow } = Math
const smooth = (x: number, a: number, b: number) => MathUtils.smoothstep(x, a, b)

/** The soloist’s fitted buzz cut retains his broader crown. Keep the short
 * growth marks inside the rim so no fringe hangs over the forehead. */
export function singerHair(m: Crowd, b: Joint) {
  const n = m.low ? 32 : 60
  const cut = (a: number) => {
    const front = smooth(cos(a), 0.04, 0.72)
    const ear = exp(-pow((abs(a) - PI * 0.5) * 5, 2))
    return 0.044 + 0.145 * front + 0.076 * ear + 0.002 * cos(7 * a) + 0.001 * sin(17 * a)
  }
  const shape = (a: number, y: number, out = 0): Point => {
    const side = Math.sign(sin(a)) * pow(abs(sin(a)), 0.93)
    const along = Math.sign(cos(a)) * pow(abs(cos(a)), 0.93)
    const top = Math.max(0, (y - 0.153) / 0.119)
    const r = y < 0.15 ? 1 - 0.302 * pow((0.15 - y) / 0.126, 2) : sqrt(max(0, 1 - top ** 2.53))
    const depthShift = y < 0.145 ? 0.003 + max(0, 0.075 - y) * 0.39 : -0.004 * smooth(y, 0.145, 0.235) + 0.003
    return [side * (0.121 * r + out), y, depthShift + along * (0.129 * r + out)]
  }
  // A thin edge folds into the skull around the hairline.
  const mCount = m.low ? 8 : 12
  m.patch(b, 0x222333, n, mCount, (u, v) => {
    const a = PI * (2 * u - 1)
    const j = Math.round(v * mCount)
    const y0 = cut(a)
    const y = j === 0 ? y0 + 0.001 : y0 + (0.272 - y0) * sin((((v - 1 / mCount) / (1 - 1 / mCount)) * PI) / 2)
    const [x, py, z] = shape(a, y, j === 0 ? -0.016 : 0)
    const nap = 1 - smooth(y, 0.074, 0.165)
    const light = 0.79 + 0.26 * nap + 0.41 * exp(-pow((y - 0.221) * 38, 2)) + 0.041 * sin(a * 31 + v * 2)
    return [x, py, z, light, 3 + 249 * u, 182 + 65 * (1 - smooth(y, 0.185, 0.26))]
  })
  // Follow the local growth direction from the crown down to the temples.
  const locks = m.low ? 17 : 30
  for (let j = 0; j < locks; j++) {
    const az = PI * ((2 * j + 1) / locks - 1)
    const offset = sin(j * 34.79)
    const end = max(cut(az) + 0.006, 0.178) + 0.003 * offset
    const top = 0.265 - 0.005 * sin(j * 8.73)
    const breadth = ((0.73 + 0.18 * cos(j * 3.35)) * 2 * PI) / locks
    const tint = [0x202232, 0x292836, 0x242533, 0x2a2b3f][j % 4]
    m.patch(b, tint, m.low ? 2 : 3, m.low ? 3 : 5, (u, v) => {
      const side = 2 * u - 1
      const a = az + breadth * side * smooth(v, -0.02, 0.58) + (0.08 + offset * 0.09) * v
      const y = end + (top - end) * sin(v * 1.56)
      const out = 0.0008 + (0.002 + offset * 0.001 - side * side * 0.003) * sin(v * PI) - 0.009 * v ** 5
      const [x, py, z] = shape(a, y, out)
      return [
        x,
        py,
        z,
        0.77 + 0.44 * exp(-pow((y - 0.224) * 40, 2)) - 0.094 * abs(side),
        7 + u * 238,
        182 + 65 * (1 - v),
      ]
    })
  }
  // A hint of fine stubble along the clipped sides and back.
  if (m.low) return
  for (let k = 0; k < 88; k++) {
    const a = 1.23 + ((2 * PI - 2.46) * (k + 0.5)) / 88
    const az = a > PI ? a - 2 * PI : a
    const y0 = cut(az) + 0.011 + (0.161 - cut(az)) * (0.44 + 0.38 * sin(k * 5.34))
    m.patch(b, k % 3 === 1 ? 0x2f3044 : 0x191e2c, 1, 1, (u, v) =>
      shape(a + 0.016 * (u - 0.5) + 0.024 * v, y0 + 0.009 * v, 0.0007)
    )
  }
}
