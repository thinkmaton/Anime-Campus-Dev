// Signed heights and offsets are in local millimetres. Geometry, shading
// and lip line all use the same profile, including at the mouth corners.
import { abs, bell, max, min, mix } from './surface'

export function nasalRelief(x: number, y: number) {
  const a = abs(x)
  const dorsum = 7.35 * bell(a / 7.3) * bell((y - 87) / 18.5)
  const tip = 14.45 * bell(a / 8.35) * bell((y - 72.4) / (y > 72.4 ? 12 : 6.35))
  const wing = 3.68 * bell((a - 8.55) / 4.25) * bell((y - 68.75) / 4.8)
  const inlet = 1.04 * bell((a - 6.85) / 2.45) * bell((y - 66.35) / 1.55)
  return dorsum + tip + wing - inlet
}

const halfWidth = 19.1
function opening(x: number) {
  const u = x / halfWidth,
    t = min(abs(u), 1)
  const f = 1 - t * t
  const line = 37.8 + 3.91 * t * t + 0.24 * u - 0.11 * bell(x / 3.1) + 0.08 * bell((abs(x) - 5.1) / 3.7)
  const peak = bell((abs(x) - 4.9) / 3.35)
  const top = line + 1.38 * f,
    bottom = line - 2.43 * f * f
  return { top, bottom, upper: top + f * (2.82 + 0.78 * peak), lower: bottom - 4.28 * f, weight: f }
}
export function lipRelief(x: number, y: number) {
  const a = abs(x)
  if (a > 41 || y < 10 || y > 62) return 0
  const { top, bottom, weight } = opening(x)
  const volume = 1.76 * bell(a / 17.5) * bell((y - 37) / 9.2)
  const upper = 2.51 * bell((y - top - 1.06) / 2.92)
  const lower = 2.71 * bell((y - bottom + 1.53) / 3.13)
  const crease = 0.51 * bell((y - (top + bottom) * 0.5) / 2.12)
  const chin = 1.72 * bell(a / 15.6) * bell((y - 26.6) / 3.66)
  const dimple = 0.71 * bell((a - 19.2) / 3.15) * bell((y - 41.3) / 2.76)
  const philtrum = 0.57 * (bell((a - 3.1) / 2.25) - 0.63 * bell(a / 2.15)) * bell((y - 51.6) / 7.2)
  return volume + weight * weight * (upper + lower - crease) - chin - dimple + philtrum
}

type Glow = (x: number, y: number, w: number, h: number, col: string, alpha: number) => void
export function paintNose(g: CanvasRenderingContext2D, glow: Glow) {
  const ink = (d: string, c: string | CanvasGradient) => {
    g.fillStyle = c
    g.fill(new Path2D(d))
  }
  glow(0, 71, 17, 12, '#f6897e', 0.28)
  glow(-6, 81, 7.4, 16, '#d66556', 0.195)
  glow(2, 64.8, 12, 5.4, '#b9514b', 0.31)
  glow(7.3, 74, 4.7, 9, '#dd705f', 0.13)
  // A tapered shadow on the far plane. Leave a small break above the tip.
  const shade = g.createLinearGradient(0, 68, 0, 99)
  shade.addColorStop(0, '#cb5a4f50')
  shade.addColorStop(0.42, '#db79683f')
  shade.addColorStop(1, '#e6977200')
  ink('M-3.2 100 C-4.4 88 -5.6 80 -8.45 74 Q-9.4 70 -3.1 68.4 C-6.8 74.5 -1.25 82.9 -3.2 100', shade)
  const pen = g.createLinearGradient(0, 68, 0, 94)
  pen.addColorStop(0, '#9f3f37bd')
  pen.addColorStop(0.47, '#ad463eab')
  pen.addColorStop(1, '#ac494336')
  ink(
    'M-3.41 94 C-3.81 86.33 -5.04 79.72 -6.35 76.75 C-7.61 74.23 -7.37 72.92 -5.48 71.03 Q-6.55 73.29 -5.43 76.18 C-3.78 81.21 -3.12 87.2 -3.41 94Z',
    pen
  )
  // The lower edge wraps from the tip onto each ala.
  ink(
    'M-6.62 69.88 Q-3.72 66.77 .23 66.75 Q2 66.77 4.83 67.91 Q2.89 65.6 .4 65.61 Q-3.87 65.9 -6.62 69.88',
    '#ad4f4299'
  )
  for (const s of [-1, 1]) {
    g.save()
    g.scale(s, 1)
    glow(7.6, 66.67, 4.1, 2.2, '#a85551', 0.28)
    ink(
      'M5.46 66.35 Q6.8 67.43 8.13 67.31 Q9.49 67.22 9.92 66.61 Q8.6 66.84 7.37 66.37 Q6.13 66.05 5.46 66.35',
      '#914039b5'
    )
    ink('M10.68 66.53 Q12.76 68.32 11.44 71.3 Q13.8 68.56 10.68 66.53', '#bb60485c')
    g.restore()
  }
  ink('M2.62 94 Q4.55 87.2 5.56 82 Q4.6 83.4 2.62 94', '#d778664f')
}

export function paintLips(g: CanvasRenderingContext2D, glow: Glow) {
  type Edge = (p: ReturnType<typeof opening>) => number
  function band(from: Edge, to: Edge, fill: string | CanvasGradient, span = halfWidth) {
    g.fillStyle = fill
    g.beginPath()
    for (let j = 0; j <= 128; j++) {
      const x = span * (j / 64 - 1)
      g.lineTo(x, from(opening(x)))
    }
    for (let j = 128; j >= 0; j--) {
      const x = span * (j / 64 - 1)
      g.lineTo(x, to(opening(x)))
    }
    g.closePath()
    g.fill()
  }
  function ramp(a: number, b: number, colors: string[]) {
    const gradient = g.createLinearGradient(0, a, 0, b)
    colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c))
    return gradient
  }
  glow(0, 37.6, 23.1, 9.5, '#ff867e', 0.31)
  glow(-0.8, 28.5, 11.5, 2.76, '#a65150', 0.19)
  for (const d of [-1, 1]) glow(d * 18.47, 41.21 + 0.32 * d, 3.87, 2.37, '#ca5a54', 0.24)
  // The outer colour feathers towards the corners. Light on the upper
  // edge of the opening suggests the teeth without separating each one.
  band(
    (p) => p.upper,
    (p) => p.top,
    ramp(38.95, 43, ['#d1545d88', '#e36a655b', '#fa88831c'])
  )
  band(
    (p) => p.bottom,
    (p) => p.lower,
    ramp(31, 37.8, ['#f789831a', '#fc888156', '#fa726258', '#df646326'])
  )
  band(
    (p) => p.top + 0.47 + 0.14 * p.weight,
    (p) => p.bottom - 0.27 * p.weight,
    ramp(35, 41, ['#cc6668', '#853c48', '#6f2c3f', '#8b4040'])
  )
  band(
    (p) => p.bottom,
    (p) => mix(p.bottom, p.top, 0.33 * p.weight ** 2),
    ramp(35.1, 36.96, ['#ffaca1', '#ed8682'])
  )
  band(
    (p) => p.top - 0.21,
    (p) => p.top - 0.21 - 1.52 * max(0, 1 - ((1 - p.weight) / 0.59) ** 1.37),
    ramp(37.45, 39.29, ['#fffaf3', '#fffcf6', '#eac3b9']),
    14.68
  )
  g.fillStyle = '#c9696868'
  g.fill(new Path2D('M-8 31.13 Q-2.1 30.29 5.1 31.18 Q-1.6 29.67 -8 31.13'))
  for (const d of [-1, 1]) {
    g.save()
    g.translate(d * halfWidth, opening(d * halfWidth).top)
    g.scale(d, 1)
    g.fillStyle = '#82323c'
    g.fill(new Path2D('M-1.15 .18 Q.07 1.51 1.21 .76 Q.59 .63 .11 -.12 L-.47 -.49Z'))
    g.restore()
  }
}
