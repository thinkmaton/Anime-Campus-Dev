import { Group, MeshBasicMaterial, DoubleSide } from 'three'
import { C, cos, fade, mix, paint, PI, pigment, Quilt, sin, track, V } from '../atelier/surface'

// A rounded panto with softly squared upper corners. Each rim has a
// thicker dark brow, a fine copper inset, a hinge and a folded ear tip.
const shape = [
  [-1, 25, 27.5],
  [0, 13, 30],
  [1, 1, 29],
  [2, -15, 27],
  [3, -26, 22],
  [4, -33, 15],
  [5, -34.7, 5],
  [6, -32, -9],
  [7, -25, -20],
  [8, -15, -26.7],
  [9, -2, -29.3],
  [10, 12, -27.3],
  [11, 23, -20.5],
  [12, 30, -12],
  [13, 34, 0],
  [14, 34.5, 12],
  [15, 32, 23],
  [16, 25, 27.5],
  [17, 13, 30],
  [18, 1, 29],
]
export const bow = (x: number) => 114.6 - 0.00177 * x * x
export function edge(t: number) {
  const a = t * 17
  const x = track(shape, a, 1)
  return [x, track(shape, a, 2) + x * 0.058]
}
export const hinge = 0x7c2e32,
  ebony = 0x1e1420
function oval(q: Quilt, x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
  q.sheet(16, 10, (u, v) => {
    const a = u * 2 * PI,
      b = PI * (v - 0.5) * 0.997
    return [
      V(x + w * sin(a) * cos(b), y + h * sin(b), z + d * cos(a) * cos(b)),
      C(c).multiplyScalar(0.67 + 0.32 * v),
    ]
  })
}
export function spectacles(parent: Group) {
  const rim = new Quilt(),
    fittings = new Quilt()
  const lensMap = paint('Sky on glass', 256, 256, (g) => {
    const tint = g.createLinearGradient(0, 0, 48, 256)
    tint.addColorStop(0, '#caf1ff2f')
    tint.addColorStop(0.4, '#daeeff08')
    tint.addColorStop(0.84, '#fff8e900')
    tint.addColorStop(1, '#faf4df21')
    g.fillStyle = tint
    g.fillRect(0, 0, 256, 256)
    g.fillStyle = '#f8ffff40'
    g.fill(new Path2D('M102 0L205 0L256 60L256 106Z'))
    g.fillStyle = '#f8ffff51'
    g.fill(new Path2D('M58 0L76 0L226 117Z'))
  })
  const glass = new Quilt()
  for (const d of [-1, 1]) {
    const cx = 43
    const surround = (u: number, v: number) => {
      const [x, y] = edge(u)
      const [x0, y0] = edge(Math.max(0, u - 0.001)),
        [x1, y1] = edge(Math.min(1, u + 0.001))
      const a = Math.atan2(y1 - y0, x1 - x0) - PI / 2
      const thick = 1.38 + 1.35 * fade(-6, 26, y) + 0.8 * fade(28, 35, x)
      const r = thick * cos(v * PI * 2)
      const px = d * (cx + x + r * cos(a)),
        py = 101 + y + r * sin(a)
      return V(px, py, bow(px) + 2.12 * sin(v * 2 * PI))
    }
    rim.sheet(
      102,
      12,
      (u, v) => {
        const p = surround(u, v)
        const amber = 0.68 * (1 - fade(75, 104, p.y))
        const c = C(ebony)
          .lerp(C(0x632c2a), amber)
          .lerp(C(0x704342), 0.29 * fade(0.3, 0.92, sin(v * PI * 2)))
        c.lerp(C(0xd19e84), 0.33 * fade(0.8, 1, cos(v * PI * 2)) * fade(113, 137, p.y))
        return [p, c]
      },
      d < 0
    )
    glass.sheet(
      102,
      7,
      (u, v) => {
        const [x, y] = edge(u),
          k = 1 - v * 0.9998,
          px = d * (cx + x * k)
        return [
          V(px, 101 + y * k, bow(px) + 0.53 * (1 - k * k)),
          C(0xffffff),
          0.5 + (x * k) / 74,
          0.5 + (y * k) / 71,
        ]
      },
      d < 0
    )
    rim.stroke(
      [
        [d * 74, 121, 105],
        [d * 80, 121, 101],
        [d * 86, 120, 89],
        [d * 93, 115, 52],
        [d * 98, 113, 19],
        [d * 98, 108, 1],
        [d * 98, 102, -16],
        [d * 94, 81, -28],
      ],
      2.08,
      0x361c2c,
      42,
      10
    )
    fittings.stroke(
      [
        [d * 73, 123, 104],
        [d * 81, 122, 100],
        [d * 86, 120, 84],
        [d * 90, 117.6, 72],
      ],
      2.95,
      hinge,
      16,
      10
    )
    oval(fittings, d * 79, 120, 102.4, 5.7, 3.7, 3.3, hinge)
    oval(fittings, d * 79.5, 120.6, 105.7, 2, 1, 0.6, 0xe5b782)
    oval(fittings, d * 87, 119, 88, 1.23, 2.41, 2.55, 0xdd9964)
    oval(fittings, d * 10, 98, 98.9, 2.3, 6.1, 3.1, 0xf7b194)
    rim.stroke(
      [
        [d * 9.7, 107, 113],
        [d * 11, 101, 109],
        [d * 10, 98, 99],
      ],
      0.95,
      0x62372e,
      12,
      7
    )
  }
  rim.sheet(
    24,
    12,
    (u, v) => {
      const a = PI * 2 * v,
        x = (u - 0.5) * 26,
        y = 114 + 2.9 * cos(PI * (u - 0.5)) + 2.36 * cos(a)
      return [
        V(x, y, 113.7 + 2.15 * sin(a) + 2.6 * cos(PI * (u - 0.5))),
        C(ebony).lerp(C(0x815555), 0.59 * fade(0.62, 1, cos(a))),
      ]
    },
    true
  )
  rim.add(parent, 'T01_Frame', pigment('Dark tortoise'))
  fittings.add(parent, 'T01_Temples', pigment('Burgundy and brass'))
  const glassMat = new MeshBasicMaterial({
    name: 'Lens',
    map: lensMap,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    forceSinglePass: true,
  })
  const lenses = glass.add(parent, 'T01_Glass', glassMat)
  lenses.renderOrder = 2
}
