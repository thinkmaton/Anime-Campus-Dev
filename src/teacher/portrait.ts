import { Group } from 'three'
import { nasalRelief, paintNose } from '../atelier/features'
import {
  abs,
  bell,
  C,
  cos,
  fade,
  max,
  min,
  mix,
  paint,
  PI,
  pigment,
  Quilt,
  sin,
  sqrt,
  track,
  V,
} from '../atelier/surface'
import { spectacles } from './spectacles'
import { smilingEyes } from './eyes'

// T01: local millimetres from the chin. The width narrows gently below
// raised cheeks. Front and back meet at a seam hidden behind the ears.
const sections = [
  [0, 3, 77, 70, 74],
  [2, 18, 81, 61, 72],
  [7, 27, 85, 49, 67],
  [15, 40, 88, 31, 57],
  [32, 60, 92, -12, 29],
  [51, 74, 94, -55, 13],
  [72, 84, 96, -85, 1],
  [91, 90, 95, -101, -4],
  [108, 94, 93, -110, -7],
  [132, 95, 95, -115, -9],
  [150, 94, 94, -114, -9],
  [170, 91, 89, -109, -9],
  [190, 81, 80, -101, -10],
  [210, 62, 58, -80, -11],
  [225, 35, 29, -49, -10],
  [230, 16, 6, -26, -10],
  [231, 1, -9, -11, -10],
]

const span = 31.1
function lip(x: number) {
  const a = min(abs(x) / span, 1)
  const f = 1 - a * a
  const peak = bell((abs(x) - 6) / 4.4)
  const centre = 44.4 + 6.25 * a * a + (0.53 * x) / span
  const top = centre + 3.2 * f + 0.18 * peak
  const bottom = centre - 7.75 * f * f
  return { f, top, bottom, upper: top + f * (3.15 + 1.38 * peak), lower: bottom - 5 * f }
}
function expression(x: number, y: number) {
  const a = abs(x),
    { f, top, bottom } = lip(x)
  const lips =
    2.66 * bell(a / 25) * bell((y - 43) / 12) +
    f *
      (2.45 * bell((y - top - 1.3) / 3.5) +
        2.32 * bell((y - bottom + 2.1) / 3.7) -
        1.45 * bell((y - 42.4) / 3.8))
  const smile =
    4.25 * bell((a - 51) / 23) * bell((y - 79) / 19) - 2.48 * bell((a - 30) / 5) * bell((y - 50) / 5.9)
  return lips + smile - 0.96 * bell(x / 16) * bell((y - 27) / 3.5)
}
export function skinZ(x: number, y: number) {
  const a = abs(x),
    w = track(sections, y, 1),
    seam = track(sections, y, 4)
  const surface = seam + (track(sections, y, 2) - seam) * sqrt(max(0, 1 - min(1, a / w) ** 2.34))
  const socket = bell((a - 42) / 23) * bell((y - 106) / 16)
  return surface + nasalRelief(x / 1.13, y) * 1.12 + expression(x, y) - 4.15 * socket
}
function complexion() {
  return paint('T01_Porcelain', 2048, 2048, (g) => {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 2048, 2048)
    g.translate(1024, 2048)
    g.scale(2048 / 236, -2048 / 236)
    function glow(x: number, y: number, w: number, h: number, color: string, opacity: number) {
      g.save()
      g.translate(x, y)
      g.scale(w, h)
      const a = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      a.addColorStop(0, color)
      a.addColorStop(0.48, color + '90')
      a.addColorStop(1, color + '00')
      g.globalAlpha = opacity
      g.fillStyle = a
      g.fillRect(-1, -1, 2, 2)
      g.restore()
    }
    for (const d of [-1, 1]) {
      glow(d * 54, 77, 39, 18, '#e86063', 0.28)
      glow(d * 48, 79, 23, 10, '#ffaf92', 0.26)
      glow(d * 46, 107, 35, 19, '#d06e79', 0.4)
      glow(d * 32, 49, 5.2, 3.8, '#b34c42', 0.26)
      glow(d * 38, 50, 5, 11, '#d46155', 0.1)
      glow(d * 38, 82, 30, 4, '#a3504f', 0.11)
      glow(d * 67, 125, 26, 12, '#983a39', 0.09)
      g.fillStyle = '#bb51502b'
      for (let j = 0; j < 8; j++) {
        g.beginPath()
        g.ellipse(d * (46 + j * 2.6), 78 + sin(2.65 * j), 0.26, 1.48 + 0.55 * sin(j), -0.5, 0, 2 * PI)
        g.fill()
      }
    }
    g.save()
    g.scale(1.13, 1)
    paintNose(g, glow)
    g.restore()
    // Reference mark on the viewer's right, below the nose.
    glow(19.25, 62.2, 2.65, 2.6, '#a24f43', 0.35)
    g.fillStyle = '#643632'
    g.beginPath()
    g.ellipse(19.25, 62.2, 1.28, 1.32, 0.13, 0, 2 * PI)
    g.fill()
    glow(0, 42, 35, 17, '#fc7375', 0.36)
    glow(0, 28.5, 17, 4.4, '#b64343', 0.21)
    const gradient = (a: number, b: number, colors: string[]) => {
      const fill = g.createLinearGradient(0, a, 0, b)
      colors.forEach((c, i) => fill.addColorStop(i / (colors.length - 1), c))
      return fill
    }
    type Line = (p: ReturnType<typeof lip>) => number
    function ribbon(a: Line, b: Line, fill: string | CanvasGradient, r = span) {
      g.fillStyle = fill
      g.beginPath()
      for (let j = -128; j <= 128; j++) {
        const x = (r * j) / 128
        g.lineTo(x, a(lip(x)))
      }
      for (let j = 128; j >= -128; j--) {
        const x = (r * j) / 128
        g.lineTo(x, b(lip(x)))
      }
      g.closePath()
      g.fill()
    }
    ribbon(
      (p) => p.upper,
      (p) => p.top,
      gradient(47, 52, ['#bd5058cf', '#d6505c90', '#f978710a'])
    )
    ribbon(
      (p) => p.bottom,
      (p) => p.lower,
      gradient(31, 42, ['#ff64661c', '#f15c65a4', '#cc4654b4'])
    )
    ribbon(
      (p) => p.top + 0.73,
      (p) => p.bottom - 0.52,
      gradient(35, 51, ['#dd6b78', '#8c3745', '#592035', '#aa4146'])
    )
    ribbon(
      (p) => p.bottom,
      (p) => mix(p.bottom, p.top, 0.27 * p.f),
      gradient(36, 40, ['#ff9f93', '#d3616c'])
    )
    // A single curved tooth band. Only the edges and short gum shadows
    // separate the teeth; avoid a grid when seen at classroom distance.
    const tooth = new Path2D(
      'M-23 48.7 Q-11.5 46.3 0 47.4 Q14 46.8 24 49.55 L22 46.3 Q20.3 45.1 18.25 45 L17.85 45.8 Q17.05 43.26 13.1 43.26 L12 43.98 Q11.25 41.5 7.9 41.78 L7.33 42.37 Q6.88 40.55 .72 40.42 L.1 41.1 Q-.28 40.14 -6.56 40.69 L-7.53 41.93 Q-10 41.33 -12.46 43.08 L-13.13 42.86 Q-17.1 42.75 -18.44 45.18 L-18.92 44.38 Q-22 44.73 -23 48.7Z'
    )
    g.fillStyle = gradient(40, 49, ['#fffdf8', '#fffaf1', '#f4cabe'])
    g.fill(tooth)
    g.save()
    g.clip(tooth)
    for (const x of [-18.5, -12.7, -7.4, 0, 7.55, 12.45, 18.1]) {
      g.fillStyle = '#aa54542e'
      g.beginPath()
      g.moveTo(x - 0.58, 50)
      g.lineTo(x + 0.68, 49)
      g.lineTo(x, 42)
      g.fill()
    }
    g.restore()
    g.fillStyle = '#fff8efb8'
    g.fill(new Path2D('M-10 34.9 Q-4 33.1 1.5 34.05 Q-3 31.95 -10 34.9'))
    g.fillStyle = '#a4454797'
    g.fill(new Path2D('M-11 30.9 Q-.6 29 9 31 Q-1 27.86 -11 30.9'))
    for (const d of [-1, 1]) {
      g.fillStyle = '#803337'
      g.beginPath()
      g.ellipse(d * 30.84, 50.52 + 0.5 * d, 1.12, 0.89, 0.27 * d, 0, PI * 2)
      g.fill()
    }
  })
}
function headMesh(root: Group) {
  const f = new Quilt()
  f.sheet(158, 138, (u, v) => {
    const y = 231 * (v * 0.53 + 0.47 * v * v)
    const sw = 2 * u - 1
    const x = track(sections, y, 1) * sin(((0.51 * sw + 0.49 * sw ** 3) * PI) / 2)
    const z = skinZ(x, y)
    const edge = fade(62, 95, abs(x))
    const c = C(0xffe3d3).lerp(C(0xf8baa6), 0.46 * edge)
    c.lerp(C(0xd8877e), 0.54 * (1 - fade(0, 47, z)))
    c.lerp(C(0xed9a8a), 0.42 * fade(144, 183, y + 26 * edge))
    c.lerp(C(0xfff3e3), 0.43 * bell((x - 3) / 5) * bell((y - 74) / 6))
    c.lerp(C(0xf6afa1), 0.28 * (1 - fade(4, 16, y)))
    c.lerp(C(0xffffff), 0.99 * bell((y - 45.7) / 6.4) * bell((x / 21) ** 4))
    return [V(x, y, z), c, 0.5 + x / 236, y / 236]
  })
  f.sheet(44, 138, (u, v) => {
    const y = 231 * (v * 0.53 + 0.47 * v * v),
      a = (0.5 - u) * PI
    return [
      V(
        track(sections, y, 1) * sin(a),
        y,
        mix(skinZ(track(sections, y, 1), y), track(sections, y, 3), cos(a))
      ),
      C(0xfbc5aa).lerp(C(0xfac9b3), fade(0, 79, y)),
      0.01,
      0.1,
    ]
  })
  f.add(root, 'Face', pigment('T01_Skin', complexion()))
}

function features(root: Group) {
  const piece = new Quilt(),
    gold = new Quilt()
  for (const s of [-1, 1]) {
    // A raised inner fold inside an ear shell.
    piece.sheet(
      32,
      18,
      (u, v) => {
        const a = 2 * PI * u,
          r = 0.005 + v * 0.995
        const x = s * (91 + 15 * cos(a) * r + 4 * sin(a) * r)
        const y = 91 + 21 * r * sin(a)
        const z = 2 + 9 * bell((r - 0.77) / 0.22) - 4 * cos(a) * r - 4 * sin(a) * r
        return [V(x, y, z), C(0xdb8076).lerp(C(0xffdfcb), 0.94 * bell((r - 0.77) / 0.26))]
      },
      s > 0
    )
    piece.sheet(
      32,
      9,
      (u, v) => {
        const a = 2 * PI * u,
          r = 0.005 + v * 0.995
        return [
          V(
            s * (91 + 15 * cos(a) * r + 4 * sin(a) * r),
            91 + 21 * r * sin(a),
            2 + 9 * bell((r - 0.77) / 0.22) - 4 * cos(a) * r - 4 * sin(a) * r - 14 * (1 - r * r)
          ),
          C(0xea998b),
        ]
      },
      s < 0
    )
    piece.stroke(
      [
        [s * 97, 83, 5],
        [s * 98, 91, 5],
        [s * 98, 97, 5.6],
        [s * 93, 99, 8],
      ],
      1.64,
      0xffbfac
    )
    for (const [r, c, z] of [
      [3.22, 0xb97a46, 10],
      [2.6, 0xffedc4, 11.1],
      [1.7, 0xfffafa, 12.2],
    ]) {
      gold.sheet(
        16,
        8,
        (u, v) => {
          const a = PI * 2 * u,
            t = (v - 0.5) * PI * 0.996
          return [
            V(s * 95 + r * cos(a) * cos(t), 76 + sin(t) * r, z + r * sin(a) * cos(t)),
            C(c).multiplyScalar(0.62 + 0.38 * v),
          ]
        },
        true
      )
    }
    // Softer arched brows, with a high, fine tapered tail.
    piece.sheet(
      32,
      5,
      (u, v) => {
        const x = s * (16 + 60 * u)
        const y =
          130 +
          7.7 * sin(u * PI * 0.95) -
          1.6 * u +
          sin(u * PI) ** 0.65 * 2.1 +
          (v - 0.5) * (1 + 5.15 * sin(PI * u) ** 0.63) * (1 - 0.54 * u)
        return [V(x, y, skinZ(x, y) + 1.02), C(0x35222a).lerp(C(0xac6755), 0.48 * u + 0.19 * v)]
      },
      s < 0
    )
  }
  piece.add(root, 'Ear_and_brow', pigment('Rosewood'))
  gold.add(root, 'Studs', pigment('Ivory and gold'))
}

export function teacherHead(root: Group) {
  const face = new Group()
  face.name = 'T01_Head'
  face.scale.set(0.001, 0.001035, 0.001)
  face.position.y = 1.396
  root.add(face)
  headMesh(face)
  features(face)
  smilingEyes(face, skinZ)
  spectacles(face)
  return face
}

export function neck(root: Group) {
  const joint = new Group()
  joint.name = 'T01_Neck'
  joint.scale.setScalar(0.001)
  root.add(joint)
  const neck = new Quilt()
  const shape = [
    [1242, 71, 58, -4],
    [1278, 64, 54, -7],
    [1307, 56, 51, -8],
    [1331, 51, 48, -10],
    [1363, 45, 44, -10],
    [1395, 46, 45, -10],
    [1427, 48, 46, -10],
    [1459, 52, 49, -10],
  ]
  neck.sheet(44, 42, (u, v) => {
    const y = mix(1242, 1459, v),
      a = 2 * PI * u
    const z = track(shape, y, 3) + track(shape, y, 2) * cos(a)
    return [
      V(sin(a) * track(shape, y, 1), y, z),
      C(0xffdfca).lerp(C(0xd08373), 0.54 * fade(1337, 1406, y) + 0.17 * (1 - fade(-30, 36, z))),
    ]
  })
  neck.add(joint, 'Neck', pigment('Warm skin'))
}
