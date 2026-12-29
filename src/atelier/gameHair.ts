import * as T from 'three'
import { C, paint, PI, pigment, Quilt, sin, V } from './surface'

// Each entry gives longitudinal segments, transverse segments, then
// whether to close the back. Locks against the scalp need only a front.
export function lockPlan(id: number): [number, number, boolean] | null {
  if (id <= 10) return [8, 3, false] // fringe
  if (id <= 14) return [6, 1, false]
  if (id === 76) return [18, 8, true] // main ponytail
  if (id >= 80) return (id - 80) % 3 === 0 ? null : [9, 2, false]
  if (id === 24 || id === 28) return [10, 4, true]
  if (id === 77) return [7, 2, false]
  if (id >= 25 && id <= 32) return id % 2 === 0 ? null : [6, 2, false] // gathered nape
  if (id >= 39 && id <= 47) return [40, 44, 46].includes(id) ? null : [7, 2, false]
  if (id === 51 || id === 52) return [9, 4, true] // framing curls
  if (id === 53 || id === 59 || id === 60 || id === 58) return [6, 2, false]
  if (id === 57) return null
  return [6, 1, false]
}

// Dark edges and tapered light pen strokes share the same small strip.
// Per-lock UV offsets place the highlight on the original arc of light.
export function locksMap() {
  return paint('Hair strokes', 256, 256, (g) => {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 256, 256)
    const path = (shape: string, color: string) => {
      g.fillStyle = color
      g.fill(new Path2D(shape))
    }
    for (let i = 0; i < 3; i++) {
      g.save()
      g.translate(i * 80, 0)
      const tone = g.createLinearGradient(0, 0, 80, 0)
      tone.addColorStop(0, '#4a4454')
      tone.addColorStop(0.19, '#605f67')
      tone.addColorStop(0.48, '#6f6972')
      tone.addColorStop(0.8, '#65616a')
      tone.addColorStop(1, '#3b3448')
      g.fillStyle = tone
      g.fillRect(0, 0, 80, 256)
      path('M9 25 Q17 131 6 246 Q13 124 9 25', '#ffe3dd7a')
      path('M68 69 Q78 150 70 255 Q73 161 68 69', '#291835a6')
      if (i !== 2) {
        const shine = g.createLinearGradient(0, 82, 0, 175)
        shine.addColorStop(0, '#ffc3ac00')
        shine.addColorStop(0.49, '#ffd2c126')
        shine.addColorStop(1, '#d69dc300')
        g.fillStyle = shine
        g.fillRect(0, 82, 80, 93)
        path('M38 145 Q39 127 45 112 L42 128 L43 127Z', '#fff2f0')
        path('M31 136 L34 121 L32 133 Z', '#ffededcf')
      }
      g.restore()
    }
  })
}
export class GameHair extends Quilt {
  // Two-sided, tapered cards for isolated wisps. No tube is built.
  override stroke(points: number[][], width: number, col: number, n = 16) {
    const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => V(x, y, z)))
    this.sheet(1, n > 24 ? 15 : 10, (u, v) => {
      const p = curve.getPoint(v),
        tangent = curve.getTangent(v)
      const side = V()
        .crossVectors(tangent, V(0.34, 0.2, 1))
        .normalize()
      return [p.addScaledVector(side, (2 * u - 1) * width * (0.06 + sin(v * PI))), C(col), 0.97, 0.5]
    })
  }
  finish(root: T.Group) {
    this.add(root, 'Hair', pigment('Midnight plum', locksMap()))
  }
}
