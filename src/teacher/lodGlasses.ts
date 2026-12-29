import { Float32BufferAttribute, type Group } from 'three'
import { bell, C, cos, fade, PI, pigment, Quilt, sin, V } from '../atelier/surface'
import { bow, edge, ebony, hinge } from './spectacles'

// Re-sample the original panto contour as complete closed rings. Collapsing
// individual triangles on this thin part tends to break the bridge first.
const rimSegments = [44, 26, 17, 10]
const crossSections = [6, 4, 2, 1]
const arms = [
  // x, y, z, vertical radius, lateral radius
  [75, 121, 104.5, 2.4, 1.9],
  [79, 121, 102, 4.1, 3.4],
  [84, 120, 96, 3.6, 2.5],
  [87, 119, 85, 3, 2.6],
  [90, 117, 73, 2.45, 2],
  [94, 115, 48, 2.1, 1.95],
  [98, 113, 19, 2, 1.94],
  [98, 108, 1, 1.86, 1.76],
  [98, 102, -16, 1.62, 1.4],
  [94, 81, -28, 0.43, 0.37],
]
const armIndices = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [0, 1, 3, 5, 6, 8, 9],
  [0, 1, 3, 6, 8, 9],
  [0, 2, 6, 8],
]

function addTemples(q: Quilt, d: number, level: number) {
  const path = armIndices[level]
  const sides = level < 2 ? crossSections[level] : 1
  q.sheet(
    sides,
    path.length - 1,
    (u, v) => {
      const i = path[Math.round(v * (path.length - 1))]
      const [x, y, z, r, w] = arms[i]
      const a = u * (level < 2 ? 2 : 1) * PI
      const p = V(d * (x + w * sin(a)), y + r * cos(a), z)
      return [p, C(i < 4 ? hinge : 0x361c2c).multiplyScalar(0.9 + 0.11 * cos(a))]
    },
    d < 0
  )
  if (level > 0) return
  // Brass pins, nose pad and the small wire under the inside of the rim.
  for (const [x, y, z, w, h, r, c] of [
    [79.5, 120.6, 104, 2, 1, 2.32, 0xe5b782],
    [89.3, 119, 88, 1.4, 2.41, 2.55, 0xdd9964],
    [10, 98, 98.9, 2.3, 6.1, 3.1, 0xf7b194],
  ]) {
    q.sheet(6, 3, (u, v) => {
      const a = u * 2 * PI,
        b = PI * (v - 0.5) * 0.92
      return [
        V(d * x + w * sin(a) * cos(b), y + h * sin(b), z + r * cos(a) * cos(b)),
        C(c).multiplyScalar(0.67 + 0.32 * v),
      ]
    })
  }
  q.stroke(
    [
      [d * 9.7, 107, 113],
      [d * 11, 101, 109],
      [d * 10, 98, 99],
    ],
    0.95,
    0x62372e,
    3,
    4
  )
}

export function glassesLevel(group: Group, level: number): void {
  const n = rimSegments[level],
    sides = crossSections[level]
  const frame = new Quilt(),
    temples = new Quilt(),
    glass = new Quilt()
  const alpha: number[] = []
  for (const d of [-1, 1]) {
    frame.sheet(
      n,
      sides,
      (u, v) => {
        const [x, y] = edge(u)
        const [x0, y0] = edge((u + 0.999) % 1),
          [x1, y1] = edge((u + 0.001) % 1)
        const a = Math.atan2(y1 - y0, x1 - x0) - PI / 2
        const t = v * PI * (level < 2 ? 2 : 1)
        const r = (1.38 + 1.35 * fade(-6, 26, y) + 0.8 * fade(28, 35, x)) * (1 + 0.064 * level) * cos(t)
        const px = d * (43 + x + r * cos(a)),
          py = 101 + y + r * sin(a)
        const tint = C(ebony)
          .lerp(C(0x632c2a), 0.68 * (1 - fade(75, 104, py)))
          .lerp(C(0x704342), 0.29 * fade(0.3, 0.92, sin(t)))
          .lerp(C(0xd19e84), 0.093 * fade(0.8, 1, cos(t)) * fade(113, 137, py))
        // The distant single strip also needs thickness edge-on.
        const depth = level === 3 ? 1.43 * cos(t) : 2.12 * sin(t)
        return [V(px, py, bow(px) + depth), tint]
      },
      d < 0
    )
    addTemples(temples, d, level)
    if (level < 2) {
      // The two lens fans each share one centre. Their perimeter follows
      // exactly the same samples as the frame, so no light leaks through.
      alpha.push(0.011)
      const perimeter = Array.from(
        { length: n + 1 },
        (_, i): [ReturnType<typeof V>, ReturnType<typeof C>] => {
          const [x, y] = edge(d < 0 ? i / n : 1 - i / n)
          alpha.push(
            0.011 + fade(14, 29, y) * (0.165 + 0.14 * bell((x - 22) / 11)) + 0.085 * fade(15, 30, -y)
          )
          const px = d * (43 + x)
          return [V(px, 101 + y, bow(px)), C(0xfff4e5).lerp(C(0xe0f7ff), fade(-20, 25, y))]
        }
      )
      glass.rings([[[V(d * 43, 101, bow(43) + 0.53), C(0xe7f7ff)]], perimeter])
      // Two inked sky reflections, exempting the pupil from broad glare.
      if (level === 0)
        for (const strip of [
          [
            [2, 28, 0.18],
            [18, 28, 0.15],
            [32, 7, 0.18],
            [32, 17, 0.15],
          ],
          [
            [-10, 26, 0.28],
            [-7, 26.8, 0.28],
            [27, 3.1, 0.18],
            [27, 3.3, 0.18],
          ],
        ]) {
          glass.sheet(
            1,
            1,
            (u, v) => {
              const [x, y, a] = strip[u + 2 * v]
              alpha.push(a)
              const px = d * (43 + x)
              return [V(px, 101 + y, bow(px) + 0.75), C(0xf8ffff)]
            },
            d > 0
          )
        }
    }
  }
  frame.sheet(
    [10, 5, 4, 2][level],
    level < 2 ? sides : 1,
    (u, v) => {
      const a = v * PI * (level < 2 ? 2 : 1),
        rise = cos(PI * (u - 0.5))
      return [
        V((u - 0.5) * 26, 114 + 2.9 * rise + 2.36 * cos(a), 113.7 + 2.15 * sin(a) + 2.6 * rise),
        C(ebony).lerp(C(0x815555), 0.22 * fade(0.62, 1, cos(a))),
      ]
    },
    true
  )
  frame.add(group, 'T01_Frame', pigment('Dark tortoise'))
  temples.add(group, 'T01_Temples', pigment('Burgundy and brass'))
  if (level < 2) {
    const material = pigment('Lens')
    material.transparent = true
    material.depthWrite = false
    material.forceSinglePass = true
    const lens = glass.add(group, 'T01_Glass', material)
    lens.renderOrder = 2
    const { color } = lens.geometry.attributes
    const rgba = []
    for (let i = 0; i < color.count; i++) rgba.push(color.getX(i), color.getY(i), color.getZ(i), alpha[i])
    lens.geometry.setAttribute('color', new Float32BufferAttribute(rgba, 4))
  }
}
