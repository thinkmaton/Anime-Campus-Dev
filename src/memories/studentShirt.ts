import { collarFlap, folds, panel, project, roll, shirtRows } from '../atelier/outfit'
import { paintPolo } from '../atelier/gameOutfit'
import { gauss, print, smooth, type Pt } from '../atelier/outfitMesh'
import type { Crowd, Joint } from './actorMesh'
import type { Style } from './actorStyle'
import { crest, mintBrush } from './crest'

const { sin, cos, PI, abs, max, min } = Math
const white = 0xfffeff
const navy = 0x233960
const blue = 0x93dfef

// The left half of the atelier atlas used to carry the book. Here it
// holds the other uniform variants; the lower and right tiles are shared.
const tiles = {
  ...print,
  mint: [5, 6, 298, 382],
  pale: [173, 14, 120, 161],
  button: [133, 464, 34, 34],
  zip: [178, 191, 26, 202],
  stripe: [216, 193, 72, 197],
} as const
type Tile = keyof typeof tiles
function uv(key: Tile, u: number, v: number): [number, number] {
  const [x, y, w, h] = tiles[key]
  return [x + u * w, 1024 + y + (1 - v) * h]
}

export function paintShirt(g: CanvasRenderingContext2D) {
  g.save()
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 512, 512)
  paintPolo(g)
  g.clearRect(313, 0, 199, 203)
  g.drawImage(crest(), ...print.crest)
  g.save()
  g.translate(4, 6)
  g.scale(0.94, 0.99)
  mintBrush(g, false)
  g.restore()
  const [x, y, w, h] = tiles.pale
  g.fillStyle = '#f4f6fe'
  g.fillRect(x - 3, y - 4, w + 6, h + 8)
  g.strokeStyle = '#97a7be'
  g.lineWidth = 6
  g.strokeRect(x, y - 6, w, h + 6)
  g.strokeStyle = '#fff'
  g.lineWidth = 2
  g.strokeRect(x + 6, y - 5, w - 12, h - 1)
  const [bx, by, bw, bh] = tiles.button
  g.clearRect(bx - 5, by - 5, bw + 10, bh + 10)
  function dot(dx: number, dy: number, r: number, c: string) {
    g.fillStyle = c
    g.beginPath()
    g.arc(bx + bw / 2 + dx, by + bh / 2 + dy, r, 0, PI * 2)
    g.fill()
  }
  dot(0, 0, 16, '#7c96a5')
  dot(0, -1, 14, '#f5ffff')
  dot(4, 0, 2.3, '#7594af')
  dot(-4, 0, 2.3, '#7594af')
  const [zx, zy, zw, zh] = tiles.zip
  g.fillStyle = '#9aabc7'
  g.fillRect(zx + 10, zy, 5, zh)
  g.fillStyle = '#4a5d76'
  g.fillRect(zx + 5, zy, zw - 10, 11)
  g.fillStyle = '#dae3f1'
  g.fillRect(zx + 10, zy + 2, 5, 5)
  const [sx, sy, sw, sh] = tiles.stripe
  g.fillStyle = '#213453'
  g.fillRect(sx + sw / 2 - 2.4, sy - 3, 4.8, sh + 6)
  g.fillStyle = '#5a7494'
  g.fillRect(sx + sw / 2 + 2.4, sy - 3, 0.55, sh + 6)
  g.restore()
}

// Retarget the sample's height and width to the shared spine bind pose.
// Shirt, neck and welt use the same opening, even while leaning over a desk.
function fit([x, y, z]: Pt): Pt {
  return [x * 0.001065, (y - 931) * 0.0012 - 0.026, z * 0.001055]
}

export function studentShirt(m: Crowd, b: Joint, s: Style, neck: Joint) {
  const aqua = s.uniform === 'blue',
    jacket = s.uniform === 'jacket'
  const base = aqua ? blue : white
  const n = 24
  const last = shirtRows.length - 1
  // Isolate the printed quarter-panel so its UVs cannot interpolate
  // into adjacent tiles when the sleeve swings past the armpit.
  const panels =
    s.uniform === 'polo'
      ? [
          [0, 6],
          [6, 6],
          [12, 12],
        ]
      : [[0, n]]
  for (const [first, span] of panels)
    m.patch(b, base, span, last, (t, v) => {
      const u = (first + t * span) / n
      const a = (u - 0.5) * 2 * PI
      const point = panel(a, shirtRows[Math.round(v * last)] / 19)
      const [x, y, z] = point
      const fold = folds(a, y)
      const shade =
        1 +
        max(-0.22, fold * 0.017) +
        0.035 * cos(6 * a + 0.81) -
        0.16 * gauss(y - 1294, 83) * smooth(0.62, 1, abs(sin(a))) -
        0.29 * gauss(abs(x) - 47, 50) * gauss(y - 1306, 32) * smooth(35, 75, z)
      const paint = first === 6 ? uv('mint', 0.5 + x / 405, v) : uv('body', u, v)
      return [...fit(point), shade, ...paint]
    })
  m.patch(
    b,
    s.skin,
    n,
    6,
    (u, v) => {
      const a = (u - 0.5) * 2 * PI,
        t = cos(a)
      if (!v) return [...fit(panel(a, 1)), 0.78]
      const [y, w, d, z, l] = [
        [0, 0, 0, 0, 0],
        [0.495 - 0.047 * max(t, 0) ** 3, 0.052, 0.049, 0, 0.89],
        [0.501 - 0.018 * max(t, 0) ** 3, 0.047, 0.041, 0.001, 0.96],
        [0.516, 0.039, 0.038, 0.003, 0.89],
        [0.536, 0.0375, 0.038, 0.006, 0.71],
        [0.56, 0.04, 0.042, 0.009, 0.55],
        [0.594, 0.041, 0.042, 0.01, 0.6],
      ][Math.round(v * 6)]
      return [w * sin(a), y, z + d * t, l]
    },
    (_u, v) => [neck, smooth(0.36, 0.85, v)]
  )
  m.patch(b, jacket ? navy : base, 14, 5, (u, v) => {
    const [x, y, z, , light] = roll(u, v)
    return [...fit([x, y, z]), light]
  })
  if (jacket) {
    // Pale sports shirt inside the jacket's V.
    m.patch(b, blue, 10, 1, (u, v) => {
      const a = (u - 0.5) * 2.48
      const [x, y, z] = fit(panel(a, 1))
      return [x, y + v * 0.058 * cos(a * 1.26), z + 0.002 - v * 0.024 * cos(a * 1.26), 0.9]
    })
  }
  for (const side of [-1, 1]) {
    const flap = collarFlap(side)
    m.patch(b, white, 6, 1, (u, v) => {
      const t = side === 1 ? 1 - u : u
      const [x, y, z] = fit(panel(side * t * 1.26, 1))
      return [
        x + side * v * 0.003 * smooth(0, 0.15, t),
        y - v * 0.009,
        z + 0.0024 + 0.003 * v,
        1,
        ...uv(aqua || jacket ? 'neck' : 'pale', t, 0.04 + 0.96 * v),
      ]
    })
    m.patch(b, jacket ? navy : white, 5, 6, (u, v) => {
      const t = side === 1 ? u : 1 - u
      return [
        ...fit(flap(t, v)),
        0.99 + 0.07 * sin(PI * t) - 0.22 * v * v,
        ...uv(aqua ? 'lapel' : 'pale', t, v),
      ]
    })
    for (const edge of [0, 1]) {
      m.patch(b, jacket ? navy : base, 1, 6, (u, v) => {
        const inner = edge === 0
        const t = (side === 1) === inner ? 1 - u : u
        const [x, y, z] = fit(flap(edge, v))
        return [x - side * t * (inner ? -0.008 : 0.011), y + 0.003 * t, z - 0.021 * t, 0.94 - 0.44 * t]
      })
    }
    m.patch(b, jacket ? navy : base, 5, 1, (u, v) => {
      const t = side === 1 ? u : 1 - u
      const [x, y, z] = fit(flap(t, 0))
      return [
        x - 0.011 * v * t * side,
        y + 0.003 * v,
        z - 0.019 * v * (0.32 + 0.68 * smooth(0, 0.66, t)),
        0.97 - 0.48 * v,
      ]
    })
  }
  if (jacket) {
    m.patch(b, white, 2, last, (u, v) => {
      const [x, y, z] = fit(panel((u - 0.5) * 0.126, shirtRows[Math.round(v * last)] / 19))
      return [x, y, z + 0.002, 1, ...uv('zip', u, v)]
    })
  } else if (aqua) {
    m.patch(b, white, 2, 4, (u, v) => [
      ...fit(project((u - 0.5) * 19, 1198 + v * 74, 2.3 + sin(PI * u))),
      1,
      ...uv('facing', u, v),
    ])
  } else {
    for (const y of [1257, 1229, 1201]) {
      m.patch(b, white, 2, 2, (u, v) => [
        ...fit(project((u - 0.5) * 11, y + 11 * (v - 0.5), 2.5)),
        1,
        ...uv('button', u, v),
      ])
    }
  }
  // Use a curved decal with an independent UV footprint. This avoids
  // stretching the badge as the polo and the jacket pitch forward.
  m.patch(b, white, 4, 4, (u, v) => [
    ...fit(project(89 + 49 * (u - 0.5), 1222 + 48 * (v - 0.5), 3.5)),
    1,
    ...uv('crest', u, v),
  ])
}

// Cross sections in the straight bind pose. The forearm and elbow slots
// already carry their bind translations, so each ring uses absolute Y.
type Ring = [bone: Joint, height: number, width: number, depth: number, light: number]
export function studentSleeves(
  m: Crowd,
  s: Style,
  side: number,
  arm: Joint,
  forearm: Joint,
  elbow: Joint,
  shoulder: Joint
) {
  const aqua = s.uniform === 'blue',
    jacket = s.uniform === 'jacket',
    right = s.uniform === 'polo' && side < 0
  const cap: Ring[] = [
    [arm, -0.129, 0.067, 0.071, 0.98],
    [arm, -0.078, 0.066, 0.071, 0.98],
    [arm, -0.037, 0.069, 0.072, 0.97],
    [shoulder, 0.001, 0.063, 0.067, 0.96],
    [shoulder, 0.026, 0.052, 0.055, 0.98],
    [shoulder, 0.042, 0.034, 0.043, 0.98],
    [shoulder, 0.048, 0.002, 0.002, 0.95],
  ]
  function section(rows: Ring[], skin = false) {
    const end = rows.length - 1
    const locate = (v: number) => rows[Math.round(v * end)]
    m.patch(
      arm,
      skin ? s.skin : white,
      12,
      end,
      (u, v) => {
        const [bone, y, w, d, light] = locate(v)
        const a = (u - 0.5) * 2 * PI,
          outer = cos(a)
        const fold = skin
          ? 0
          : gauss(y + 0.105, 0.066) * (0.002 * sin(5 * a + y * 33) + 0.0016 * cos(3 * a + y * 53))
        const inset = bone === shoulder ? 0.026 * smooth(0, 0.05, y) : 0
        const x = side * ((w + fold) * outer - inset),
          z = -side * (d + fold) * sin(a)
        const shade = light * (1 - 0.16 * max(0, -outer) * smooth(-0.2, 0, y))
        if (skin) return [x, y, z, shade]
        if (right) return [x, y, z, shade, 754.5 + 246 * u, 652 + 109 * min(1, max(0, (0.062 - y) / 0.26))]
        const t = s.sleeves ? 0.26 * smooth(-0.569, -0.525, y) : max(0.01, min(0.98, 1.19 - v * 2.12))
        return [x, y, z, shade, ...uv(jacket ? 'stripe' : aqua ? 'cuff' : 'plain', u, t)]
      },
      (_u, v) => [locate(v)[0], 1]
    )
  }
  if (s.sleeves) {
    section([
      [forearm, -0.564, 0.033, 0.034, 0.73],
      [forearm, -0.544, 0.04, 0.041, 0.97],
      [forearm, -0.52, 0.052, 0.055, 0.98],
      [forearm, -0.481, 0.056, 0.054, 0.91],
      [forearm, -0.376, 0.058, 0.062, 0.98],
      [elbow, -0.309, 0.064, 0.064, 0.94],
      [elbow, -0.276, 0.065, 0.065, 0.9],
      [arm, -0.211, 0.068, 0.071, 0.96],
      ...cap,
    ])
    m.loft(
      forearm,
      jacket ? navy : aqua ? blue : white,
      [
        [-0.274, 0.036, 0.037, 0, 0, 0.85],
        [-0.26, 0.039, 0.04],
      ],
      10
    )
  } else {
    section(
      [
        [forearm, -0.582, 0.0005, 0.0005, 0.86],
        [forearm, -0.579, 0.019, 0.02, 0.98],
        [forearm, -0.556, 0.025, 0.026, 1],
        [forearm, -0.488, 0.034, 0.035, 0.98],
        [forearm, -0.382, 0.044, 0.045, 0.99],
        [elbow, -0.304, 0.041, 0.041, 0.95],
        [elbow, -0.278, 0.041, 0.041, 0.95],
        [arm, -0.23, 0.046, 0.047, 1],
        [arm, -0.165, 0.051, 0.054, 0.72],
      ],
      true
    )
    section([
      [arm, -0.173, 0.05, 0.055, 0.48],
      [arm, -0.197, 0.065, 0.068, 0.66],
      [arm, -0.199, 0.07, 0.074, 0.77],
      [arm, -0.182, 0.07, 0.073, 1],
      [arm, -0.176, 0.067, 0.071, 0.83],
      ...cap,
    ])
  }
}
