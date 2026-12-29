import { nasalRelief, lipRelief, paintNose, paintLips } from './features'
import { hair } from './hair'
import * as T from 'three'
import { eyes } from './eyes'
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
  pow,
  Quilt,
  sin,
  sqrt,
  track,
  V,
} from './surface'

// The head is drawn in local millimetres from the point of the chin.
// Height, half-width, lip/forehead plane, nape and lateral seam depth.
const planes = [
  [0, 0.64, 80, 79, 79.5],
  [2, 11, 85, 66, 76],
  [7, 23, 89, 48, 66],
  [14, 36, 92, 24, 53],
  [25, 50, 95, 1, 40],
  [40, 65, 97, -34, 25],
  [54, 78, 98, -62, 13],
  [69, 88, 99, -87, 4],
  [84, 94, 98, -100, -2],
  [100, 97, 97, -108, -5],
  [118, 98, 97, -112, -6],
  [137, 99, 99, -114, -7],
  [160, 98, 98, -114, -8],
  [180, 94, 93, -108, -7],
  [200, 84, 80, -98, -9],
  [220, 64, 59, -79, -10],
  [235, 36, 26, -48, -11],
  [240, 16, 6, -27, -11],
  [241, 2, -9, -13, -11],
]
function front(
  x: number,
  y: number,
  w = track(planes, y, 1),
  z = track(planes, y, 2),
  seam = track(planes, y, 4)
) {
  const a = abs(x)
  const curve = max(0, 1 - pow(min(1, a / w), 2.42))
  const base = seam + (z - seam) * sqrt(curve)
  const nose = nasalRelief(x, y)
  const mouth = lipRelief(x, y)
  const orbit = -4.6 * bell((a - 41) / 24) * bell((y - 107) / 16)
  const cheek = 2.6 * bell((a - 53) / 22) * bell((y - 80) / 14)
  return base + nose + mouth + orbit + cheek
}
export function complexion(resolution = 2048) {
  return paint('Apricot', resolution, resolution, (g) => {
    // Draw in millimetres, with +Y up like the model. The UVs on the back of
    // the head stay on the margin, so that no facial marks repeat at the nape.
    g.fillStyle = '#fff'
    g.fillRect(0, 0, resolution, resolution)
    g.translate(resolution / 2, resolution)
    g.scale(resolution / 224, -resolution / 224)
    function glow(x: number, y: number, w: number, h: number, col: string, a: number) {
      g.save()
      g.translate(x, y)
      g.scale(w, h)
      const light = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      light.addColorStop(0, col)
      light.addColorStop(0.58, col + '78')
      light.addColorStop(1, col + '00')
      g.globalAlpha = a
      g.fillStyle = light
      g.fillRect(-1, -1, 2, 2)
      g.restore()
    }
    const ink = (d: string, c: string) => {
      g.fillStyle = c
      g.fill(new Path2D(d))
    }
    for (const s of [-1, 1]) {
      g.save()
      g.scale(s, 1)
      glow(58, 79, 34, 19, '#ff6b76', 0.36)
      glow(57, 86, 41, 6, '#ff9b9a', 0.15)
      glow(41, 108, 42, 24, '#d96f72', 0.26)
      glow(64, 111, 17, 18, '#ce696a', 0.24)
      for (let i = 0; i < 6; i++) {
        const x = 43 + i * 3.5,
          y = 77 + 1.2 * sin(i * 2.4)
        ink('M' + x + ' ' + y + 'l2.2 3.7q1 .7 .7-.18l-2.2 -3.9Z', '#c553532f')
      }
      g.restore()
    }
    paintNose(g, glow)
    paintLips(g, glow)
  })
}
function shade(x: number, y: number, z: number) {
  const a = abs(x)
  const warmth = fade(64, 100, a)
  const hairShadow = fade(135, 162, y + warmth * 21)
  const below = 1 - fade(3, 19, y - 16 * fade(23, 69, a))
  const c = C(0xffe4d5).lerp(C(0xf8af98), 0.54 * warmth)
  c.lerp(C(0xef9e92), hairShadow * 0.68 + 0.095 * fade(113, 139, y))
  c.lerp(C(0xe49587), 0.7 * below)
  c.lerp(C(0xf2a192), 0.42 * fade(63, 80, x))
  c.lerp(C(0xf6b296), 0.45 * bell(x / 9) * bell((y - 66) / 4))
  c.lerp(C(0xfffaec), 0.31 * bell((x - 3) / 4) * bell((y - 74) / 4))
  c.lerp(C(0xe39889), 0.86 * (1 - fade(21, 68, z)))
  // Avoid giving the small glimpse of upper teeth the tint of the cheeks.
  c.lerp(C(0xfffcfa), 0.98 * bell((y - 38.9) / 1.58) * bell((x / 15) ** 2))
  return c
}
function gameFace(skin: Quilt) {
  // Use the original expression functions at their landmarks. Interleave
  // extra columns on the bridge and mouth, leaving the covered scalp sparse.
  const heights = [
    0, 2, 7, 12, 17, 23, 27, 31, 34, 35.5, 37, 39, 40.5, 43, 46, 53, 60, 64, 66, 68, 70, 72.5, 75, 78, 82, 87,
    94, 101, 109, 118, 128, 138, 150, 164, 181, 203, 223,
  ]
  const frontRows = heights.map((y) => {
    const w = track(planes, y, 1),
      mid = track(planes, y, 4),
      f = track(planes, y, 2)
    const nose = y >= 60 && y <= 94,
      mouth = y >= 27 && y <= 46
    const inside = nose ? [0, 2.9, 5.2, 7.4, 10.1, 14, 19] : mouth ? [0, 4.5, 8.5, 13, 17, 20, 24] : [0]
    const segments = y < 10 ? 5 : y < 23 || y > 155 ? 8 : mouth ? 7 : nose ? 10 : 12
    const start = Math.asin(inside[inside.length - 1] / w)
    for (let k = 1; k <= segments; k++) inside.push(w * sin(mix(start, PI / 2, k / segments)))
    return [
      ...inside
        .slice(1)
        .reverse()
        .map((x) => -x),
      ...inside,
    ].map((x) => {
      const z = front(x, y, w, f, mid)
      return [V(x, y, z), shade(x, y, z), 0.5 + x / 224, y / 224] as [T.Vector3, T.Color, number, number]
    })
  })
  skin.rings(frontRows)
  skin.rings(
    heights.map((y) => {
      const count = y < 14 ? 4 : y < 54 ? 6 : 4
      return Array.from({ length: count + 1 }, (_, i) => {
        const a = (i / count - 0.5) * PI
        const x = -track(planes, y, 1) * sin(a),
          z = mix(track(planes, y, 4), track(planes, y, 3), cos(a))
        return [V(x, y, z), shade(x, y, z), 0, 0] as [T.Vector3, T.Color, number, number]
      })
    })
  )
}

export function visage(group: T.Group, game: boolean, bare = false) {
  const skin = new Quilt()
  if (game) gameFace(skin)
  else studioFace(skin)
  const face = skin.add(
    group,
    'Face',
    pigment('Peach porcelain', bare ? null : complexion(game ? 1024 : 2048))
  )
  if (game) {
    // Sample the smooth master surface normals at the new vertices to
    // retain the moving ink line along the nose on the coarse triangle grid.
    const p = face.geometry.getAttribute('position'),
      n = face.geometry.getAttribute('normal')
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i)
      if (abs(x) > 23 || p.getZ(i) < 90 || y < 22 || y > 121) continue
      const normal = V(
        front(x - 0.2, y) - front(x + 0.2, y),
        front(x, y - 0.2) - front(x, y + 0.2),
        0.4
      ).normalize()
      n.setXYZ(i, normal.x, normal.y, normal.z)
    }
  }
  eyesAndEars(group, game, bare)
}
function studioFace(skin: Quilt) {
  // Use half-millimetre sections across the lips and the alar crease.
  const rows = [
    0,
    0.5,
    1,
    2,
    3,
    5,
    7,
    10,
    13,
    16,
    20,
    23,
    26,
    27.5,
    ...Array.from({ length: 37 }, (_, i) => 29 + i * 0.5),
    49,
    53,
    56,
    60,
    62,
    64,
    65,
    65.5,
    66,
    66.5,
    67,
    67.5,
    68,
    68.5,
    69,
    70,
    71,
    72,
    73,
    74,
    75,
    76,
    78,
    80,
    82,
    84,
    86,
    89,
    92,
    95,
    98,
    101,
    104,
    107,
    110,
    113,
    116,
    119,
    122,
    125,
    128,
    131,
    134,
    137,
    140,
    144,
    148,
    153,
    159,
    165,
    171,
    178,
    185,
    192,
    199,
    206,
    213,
    220,
    225,
    230,
    234,
    237,
    239,
    240,
    241,
  ]
  skin.sheet(92, rows.length - 1, (u, v) => {
    const y = rows[Math.round(v * (rows.length - 1))]
    const w = track(planes, y, 1),
      mid = track(planes, y, 4)
    const s = u * 2 - 1
    const x = w * sin((s * abs(s) * PI) / 2)
    const z = front(x, y, w, track(planes, y, 2), mid)
    return [V(x, y, z), shade(x, y, z), 0.5 + x / 224, min(0.999, y / 224)]
  })
  skin.sheet(36, rows.length - 1, (u, v) => {
    const y = rows[Math.round(v * (rows.length - 1))],
      a = (u - 0.5) * PI
    const x = -track(planes, y, 1) * sin(a),
      z = mix(track(planes, y, 4), track(planes, y, 3), cos(a))
    return [V(x, y, z), shade(x, y, z), 0, 0]
  })
}
function eyesAndEars(group: T.Group, game: boolean, bare: boolean) {
  const details = new Quilt()
  for (const s of [-1, 1]) {
    const iris = new Quilt(),
      mat = pigment('Eye ' + s, bare ? null : eyes(s, game ? 320 : 768))
    if (game) mat.side = T.FrontSide
    mat.alphaTest = 0.035
    mat.transparent = true
    mat.depthWrite = false
    iris.sheet(
      game ? 10 : 30,
      game ? 6 : 24,
      (u, v) => {
        const x = (9 + 66 * u) * s,
          y = 76.9 + v * 60.2
        const z = front(x, y) + (game ? 1.05 : 0.49) + 3.49 * bell((abs(x) - 43) / 23) * bell((y - 105) / 12)
        return [V(x, y, z), C(0xffffff)]
      },
      s < 0
    )
    iris.add(group, 'Eye_' + s, mat)
    details.sheet(
      game ? 9 : 28,
      game ? 1 : 3,
      (u, v) => {
        const x = (13.7 + 54 * u) * s,
          y = 131.6 + 6.4 * sin(PI * u) - u * 2.2 + 3.2 * pow(0.003 + sin(u * PI), 0.54) * (v - 0.5)
        return [V(x, y, front(x, y) + (game ? 0.87 : 0.42)), C(0x502836).lerp(C(0x914a48), pow(u, 4))]
      },
      s < 0
    )
    // Shell, antihelix and a warm concha.
    details.sheet(
      game ? 10 : 40,
      game ? 4 : 12,
      (u, v) => {
        const a = u * 2 * PI,
          r = 0.01 + 0.99 * v,
          c = cos(a),
          h = sin(a)
        const x = s * (94 + r * c * 14 + 4 * h * r)
        const y = 85 + 20 * h * r
        const z = 2 + 8.2 * bell((r - 0.76) / 0.22) - 4 * c * r - 3 * h * r
        return [V(x, y, z), C(0xdf877b).lerp(C(0xffdcc5), 0.94 * bell((r - 0.77) / 0.27))]
      },
      s > 0
    )
    details.sheet(
      game ? 10 : 34,
      game ? 2 : 8,
      (u, v) => {
        const a = u * 2 * PI,
          r = 0.01 + v * 0.99,
          c = cos(a),
          h = sin(a)
        return [
          V(
            s * (94 + r * c * 14 + 4 * h * r),
            85 + 20 * h * r,
            2 + 8.2 * bell(0.24 / 0.22) - 4 * c * r - 3 * h * r - 14 * (1 - r * r)
          ),
          C(0xf6b498),
        ]
      },
      s < 0
    )
    if (game) continue
    details.stroke(
      [
        [s * 93, 72, 7],
        [s * 100, 83, 5],
        [s * 99, 91, 5],
        [s * 94, 96, 7],
      ],
      1.9,
      0xfab89b
    )
    for (const [x, y, r] of [
      [56, 83, 0.96],
      [60, 82, 0.42],
    ]) {
      details.stroke(
        [
          [s * (x - r), y, front(x - r, y) + 0.3],
          [s * x, y + 0.2, front(x, y) + 0.35],
          [s * (x + r), y + 0.1, front(x + r, y) + 0.29],
        ],
        r * 0.41,
        0xfff3e3,
        5
      )
    }
  }
  function shine(x: number, y: number, rx: number, ry: number, twist: number, colour: number) {
    details.sheet(game ? 4 : 16, game ? 1 : 4, (u, v) => {
      const a = (u - 0.5) * 2
      const px = x + rx * a
      const py = y + twist * a + (v - 0.5) * 2 * ry * sqrt(max(0.004, 1 - a * a))
      return [V(px, py, front(px, py) + (game ? 0.33 : 0.14)), C(colour)]
    })
  }
  shine(1.1, 73.24, 1.31, 0.57, 0.33, 0xfffaeb)
  shine(2.1, 79.1, 0.42, 2.84, -0.12, 0xffecd4)
  shine(-3.4, 32.88, 2.65, 0.45, -0.18, 0xffefe3)
  shine(1.3, 32.61, 0.71, 0.43, 0, 0xfff7e2)
  shine(4.88, 42.68, 1.36, 0.23, -0.02, 0xffe4cf)
  details.add(group, 'Brow_ear_and_highlights', pigment('Details'))
}
export function head(model: T.Group, game = false) {
  const pivot = new T.Group(),
    bust = new T.Group()
  pivot.position.set(0, 1.476, 0)
  pivot.rotation.set(0.037, -0.032, -0.064, 'YXZ')
  pivot.name = 'Neck_pose'
  bust.scale.setScalar(0.001)
  bust.position.y = -0.08
  bust.name = 'Portrait'
  model.add(pivot)
  pivot.add(bust)
  visage(bust, game)
  hair(bust, game)
}
