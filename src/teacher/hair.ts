import { CatmullRomCurve3, type Group, type Vector3 } from 'three'
import { bell, C, cos, fade, mix, paint, PI, pigment, Quilt, sin, track, V } from '../atelier/surface'

// Local millimetres above the chin. The face looks along +Z. Ends are
// swept on both sides of the shoulder, never across the middle of the arm.
type Knot = [x: number, y: number, z: number, halfWidth: number, height: number]
const sections = [
  [0, 85, 97, -15],
  [42, 95, 108, -14],
  [80, 101, 114, -11],
  [108, 102, 116, -10],
  [135, 103, 120, -10],
  [154, 103, 119, -10],
  [175, 101, 114, -10],
  [194, 95, 107, -11],
  [210, 87, 98, -11],
  [225, 73, 81, -11],
  [235, 55, 65, -11],
  [241, 35, 43, -11],
  [245, 12, 16, -11],
  [246, 0.1, 0.1, -11],
]
function cap(y: number, a: number, rise = 0) {
  const w = track(sections, y, 1),
    d = track(sections, y, 2)
  return V((w + rise) * sin(a), y, track(sections, y, 3) + (d + rise) * cos(a))
}

// Growth-direction marks across four reusable strips. The broad warm sheen
// and gaps in the highlights follow the flow of each individual lock.
function fibres() {
  return paint('Chestnut hair', 512, 512, (g) => {
    let seed = 421
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    for (let i = 0; i < 4; i++) {
      g.save()
      g.translate(i * 128, 0)
      const shade = g.createLinearGradient(0, 0, 128, 0)
      shade.addColorStop(0, '#656170')
      shade.addColorStop(0.12, '#a8a2af')
      shade.addColorStop(0.36, '#d3c9d1')
      shade.addColorStop(0.6, '#d6d3df')
      shade.addColorStop(0.85, '#b9afbd')
      shade.addColorStop(1, '#726a79')
      g.fillStyle = shade
      g.fillRect(0, 0, 128, 512)
      for (let j = 0; j < 64; j++) {
        const x = 8 + random() * 112,
          y = random() * 500 - 75
        const dx = (random() - 0.5) * 16,
          h = 110 + random() * 350
        g.beginPath()
        g.moveTo(x, y)
        g.quadraticCurveTo(x + dx, y + 0.54 * h, x + dx * 0.5, y + h)
        g.quadraticCurveTo(x + dx + random() * 3 + 1, y + 0.54 * h, x, y)
        g.fillStyle = j % 5 ? '#25163226' : '#ffeece49'
        g.fill()
      }
      g.restore()
    }
  })
}

function chestnut(p: Vector3, id: number, exposure: number) {
  const y = p.y
  const band = y - 202 + 0.002 * p.x * p.x + 3.2 * sin(id * 8.2) + 2 * sin(0.16 * p.z)
  const tips = 1 - fade(-165, 45, y)
  const shine = bell(band / 15) + 0.48 * bell((y + 142 + 0.24 * p.x + 7 * sin(id * 5)) / 11)
  return C(0x322638)
    .lerp(C(0x56373b), tips * 0.82 + fade(127, 218, y) * 0.34)
    .lerp(C(0x816376), shine * (0.22 + 0.1 * cos(7 * id)))
    .multiplyScalar((1 + 0.13 * sin(31.1 * id)) * exposure)
}

function foundation(q: Quilt) {
  q.sheet(58, 22, (u, v) => {
    const a = (u - 0.5) * 2 * PI,
      offset = Math.abs(a + 0.068)
    const y0 = 182 - 68 * fade(0.024, 1.31, offset) - 102 * fade(1.52, 2.42, Math.abs(a))
    const y = mix(y0, 246, sin(PI * 0.5 * Math.max(0, (22 * v - 1) / 21)))
    const p = cap(y, a, v === 0 ? -18 : -5 * fade(45, 83, track(sections, y, 1)))
    return [p, chestnut(p, 2, 0.63), 0.11, 0.58]
  })
}

// Elliptical sweeps. The outer normal turns with the skull on top, then
// follows the orientation of the ringlets over the shoulders.
function lock(q: Quilt, knots: Knot[], id: number, facing?: Vector3, steps = 18, sides = 8) {
  const line = new CatmullRomCurve3(
    knots.map(([x, y, z]) => V(x, y, z)),
    false,
    'catmullrom',
    0.5
  )
  const radii = knots.map(([, , , w, d], j) => [j / (knots.length - 1), w, d])
  const rings = Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps,
      p = line.getPoint(t),
      axis = line.getTangent(t)
    const up = facing ?? V(p.x, p.y - 128, p.z + 10).normalize()
    const across = V().crossVectors(up, axis).normalize()
    const out = V().crossVectors(axis, across)
    return { p, across, out, w: Math.max(0.15, track(radii, t, 1)), d: Math.max(0.12, track(radii, t, 2)) }
  })
  q.sheet(
    sides,
    steps,
    (u, v) => {
      const r = rings[Math.round(v * steps)],
        a = 2 * PI * u,
        s = sin(a),
        c = cos(a)
      const p = r.p
        .clone()
        .addScaledVector(r.across, r.w * s)
        .addScaledVector(r.out, r.d * c)
      const shade = (0.91 + 0.2 * c) * (1 - 0.15 * Math.pow(s, 4))
      const ink = chestnut(p, id, shade)
      // Broken reflected bands on the raised curl surfaces.
      const roll = bell((p.y + 118 + 7 * cos(id * 3.61) + 0.41 * p.x) / 11) * fade(0.73, 1.02, c)
      ink.lerp(C(0xa37879), roll * (0.12 + 0.07 * sin(id * 5)))
      return [p, ink, ((id % 4) * 128 + 64 + 57 * s) / 512, 0.98 - 0.96 * v]
    },
    true
  )
}

// The parting is slightly off-centre. Each arc describes height and
// longitude from the part towards the back of the ear.
const waves = [
  [
    [183, 0],
    [180, 22],
    [164, 44],
    [136, 64],
    [116, 80],
    [108, 102],
    [93, 121],
  ],
  [
    [195, 0],
    [194, 25],
    [177, 48],
    [147, 68],
    [126, 87],
    [109, 108],
    [78, 128],
  ],
  [
    [208, 0],
    [206, 29],
    [189, 52],
    [164, 72],
    [138, 92],
    [112, 110],
    [71, 135],
  ],
  [
    [220, 0],
    [219, 30],
    [204, 54],
    [178, 78],
    [143, 97],
    [112, 114],
    [62, 134],
  ],
  [
    [231, 0],
    [230, 32],
    [218, 57],
    [189, 82],
    [158, 101],
    [114, 118],
    [55, 141],
  ],
  [
    [240, 0],
    [240, 39],
    [228, 67],
    [206, 90],
    [167, 105],
    [131, 122],
    [68, 137],
  ],
  [
    [245, 0],
    [245, 60],
    [237, 78],
    [214, 97],
    [179, 115],
    [131, 133],
    [55, 147],
  ],
  [
    [244, 180],
    [243, 140],
    [236, 111],
    [219, 110],
    [181, 123],
    [142, 138],
    [44, 144],
  ],
  [
    [239, 180],
    [237, 153],
    [226, 138],
    [211, 126],
    [179, 130],
    [152, 141],
    [52, 150],
  ],
  [
    [230, 180],
    [229, 160],
    [219, 153],
    [204, 142],
    [172, 145],
    [131, 149],
    [40, 157],
  ],
  [
    [216, 180],
    [216, 168],
    [205, 162],
    [190, 156],
    [162, 151],
    [114, 164],
    [41, 161],
  ],
  [
    [204, 180],
    [201, 173],
    [179, 168],
    [159, 164],
    [125, 167],
    [90, 170],
    [48, 175],
  ],
]
function swept(q: Quilt, ink: Quilt, s: number) {
  // A coherent skin across the part allows the stroke layers to separate
  // without holes. Keep all surface curves anchored to this same grid.
  const routes = waves.map(
    (route, j) =>
      new CatmullRomCurve3(
        route.map(([y, deg], k) => {
          const a = (s * deg * PI) / 180
          const p = cap(y, a, 2 + 1.5 * sin(j * 3.66 + k))
          p.x -= (8 - 1.9 * sin(j * 0.82) + 0.16 * cos(j * 3.2)) * (1 - fade(0, 3, k)) * (1 - fade(4, 9, j))
          p.y += (4.5 + 1.85 * cos(j * 1.35) + s * fade(0, 2, k)) * bell((y - 235) / 24)
          p.y -= (12 - s * 2.5) * fade(0, 1.7, k) * (1 - fade(0, 5, j))
          p.x += s * 3 * bell((k - 1) / 1.4) * fade(0, 0.77, k)
          return p
        }),
        false,
        'catmullrom',
        0.48
      )
  )
  const segments = 32
  const columns = Array.from(
    { length: segments + 1 },
    (_, k) =>
      new CatmullRomCurve3(
        routes.map((line) => line.getPoint(k / segments)),
        false,
        'catmullrom',
        0.5
      )
  )
  function sample(t: number, u: number, lift = 0) {
    const p = columns[Math.round(t * segments)].getPoint(u)
    const normal = V(p.x, p.y - 128, p.z + 10).normalize()
    const crown = fade(-40, 155, p.y)
    const band = 1.12 * sin(PI * 21 * u - 0.21 * sin(t * PI)) + 0.61 * sin(PI * 28 * u + t * 3.2)
    const root = fade(0, 0.075, t)
    const crownLift = (3 + band) * (0.7 + crown * 0.3)
    p.addScaledVector(normal, lift + mix(-0.14, crownLift, root))
    p.x += s * 0.12 * (1 - root)
    return p
  }
  if (s === 1) {
    // The visible scalp is recessed below the two banks of hair.
    q.sheet(8, 96, (u, v) => {
      const p = sample(0, v, 0.39)
      const part = (0.89 + 0.11 * sin(v * 71)) * fade(0, 0.06, v) * (1 - fade(0.32, 0.69, v))
      p.x += (u - 0.5) * (4.9 + 1.3 * cos(37 * v)) + 0.3 * cos(66 * v)
      return [p, C(0x352732).lerp(C(0xbd8a77), 0.84 * part * bell((u - 0.5) / 0.219))]
    })
  }
  q.sheet(
    104,
    segments,
    (u, t) => {
      const p = sample(t, u)
      const ridge = sin(PI * 21 * u - 0.21 * sin(t * PI))
      const flick = cos(PI * 63 * u - 1.61 * t)
      const band = p.y - 189 + p.x * 0.06 + (4 * sin(u * 61) + 2 * cos(u * 77))
      const tone = chestnut(p, 11, 1.1 + 0.125 * ridge + 0.06 * flick)
      const edge = bell((band + 3) / 16) * (0.08 + 0.04 * flick) + bell(band / 6) * (0.23 + 0.16 * flick)
      tone.lerp(C(0x976974), edge * (0.6 + 0.4 * ridge) * fade(0, 0.13, t))
      tone.multiplyScalar(0.7 + 0.3 * fade(0, 0.048, t))
      const curl = sin(u * 362 + s * 6.9) * 0.2 + sin(u * 113) * 0.42 + sin(u * 74) * 0.31
      const glow = bell((band - 7) / 14) * fade(0, 0.14, t) * (0.05 + 0.127 * fade(-0.71, 0.8, curl))
      tone.lerp(C(0xa28288), glow)
      return [p, tone, 0.012 + 0.967 * u, 0.97 - 0.91 * t]
    },
    s > 0
  )
  // Short tapered sheen and fine ink overlap only the exposed crown.
  for (let i = 0; i < 26; i++) {
    const x = (i + 0.3 + 0.2 * cos(i * 15)) / 26
    const colour = i % 3 ? 0x553848 : 0x21192a
    const first = 1 + (i % 4),
      length = 13 + (i % 8)
    ink.sheet(
      1,
      length,
      (u, v) => {
        const t = (first + v * length) / segments
        const w = (u - 0.5) * (0.003 + 0.002 * sin(i)) * (0.02 + sin(PI * v))
        const p = sample(t, x + w + 0.013 * sin(4 * v + 3 * i), 0.59)
        return [p, C(colour)]
      },
      s > 0
    )
  }
  // Fold the hairline into the skin. Oblique views see the dark underside
  // here, not the gap between the swept surface and the crown foundation.
  q.sheet(
    3,
    21,
    (u, v) => {
      const p = sample((v * 21) / segments, 0)
      const n = V(p.x, p.y - 128, p.z + 10).normalize()
      p.addScaledVector(n, -16 * u)
      p.y += 4 * u
      return [p, C(0x302031), 0.14, 0.8]
    },
    s < 0
  )
  const edge = Array.from({ length: 19 }, (_, k) => sample(k / segments, 0.004))
  const loose = edge.map(
    (p, k): Knot => [
      p.x + s * 2,
      p.y + 2,
      p.z + 1,
      1.4 + 4 * sin((k * PI) / 18),
      0.9 + 2 * sin((k * PI) / 18),
    ]
  )
  lock(q, loose, 59, undefined, 24, 8)
  // Sparse broken highlights follow the hair's arc; short flares pick up
  // the sun and avoid a continuous ribbon across the forehead.
  for (let j = 0; j < 22; j++) {
    const x = 0.024 + 0.022 * j + 0.009 * cos(j * 16.17)
    const near = Array.from({ length: 22 }, (_, k) => sample(k / segments, x)).findIndex(
      (p) => p.y < 194 - 0.08 * p.x
    )
    if (near < 4) continue
    const n = j % 4 === 0 ? 3 : 2
    ink.sheet(
      1,
      n,
      (u, v) => {
        const offset = (u - 0.5) * (0.003 + 0.006 * (0.5 + 0.5 * sin(j * 5.238))) * (0.13 + sin(v * PI))
        const t = (near - n + n * v) / segments
        const p = sample(t, x + offset, 0.73)
        return [p, C(j % 4 === 0 ? 0xa2737f : 0x875d71)]
      },
      s > 0
    )
  }
  // Two soft overlaps tuck the hair behind each ear as the parted
  // section gives way to the longer vertical sweep at the nape.
  for (let i = 0; i < 2; i++) {
    const route = [
      [204, 62],
      [181, 81],
      [145, 96],
      [114, 102],
      [90, 104],
      [65, 105],
      [33, 110],
    ]
    const pts = route.map(([h, deg], j): Knot => {
      const a = (s * (deg + i * 9) * PI) / 180
      const pt = cap(h, a, [0, 2, 4, 9, 13, 14, 8][j] + 0.58 * i)
      return [pt.x, pt.y, pt.z, [0.2, 7, 10, 13, 13, 8, 0.16][j], [0.12, 2, 4, 5, 5, 4, 0.12][j]]
    })
    lock(q, pts, 77 + i, V(s, 0, -0.25).normalize(), 20)
  }
  if (s < 0) {
    ink.stroke(
      [
        [-11, 184, 98],
        [-25, 174, 99],
        [-40, 168, 96],
        [-58, 154, 85],
        [-76, 139, 72],
      ],
      0.59,
      0x3d2632,
      22,
      5
    )
  } else {
    lock(
      q,
      [
        [-8, 185, 96, 0.16, 0.15],
        [8, 173, 100, 0.72, 0.58],
        [36, 155, 94, 1.13, 0.55],
        [57, 142, 84, 0.99, 0.47],
        [73, 133, 73, 0.35, 0.29],
        [82, 131, 66, 0.14, 0.1],
      ],
      51,
      V(0, 0, 1),
      24,
      6
    )
    ink.stroke(
      [
        [-6, 181, 98],
        [18, 170, 97],
        [40, 155, 91],
        [68, 140, 75],
        [88, 134, 57],
      ],
      0.54,
      0x432736,
      22,
      5
    )
  }
}

// The hair lies flat behind the ear then rolls forward over the slope
// of the shoulder. Several different arcs keep the tips from lining up.
function frontLocks(q: Quilt, ink: Quilt, s: number) {
  const paths: Knot[][] = [
    [
      [86, 111, -53, 7, 4],
      [86, 66, -46, 28, 15],
      [89, 11, 7, 31, 18],
      [81, -29, 73, 30, 20],
      [72, -74, 121, 29, 15],
      [68, -122, 145, 26, 15],
      [63, -161, 148, 22, 12],
      [71, -187, 143, 15, 9],
      [99, -196, 131, 0.2, 0.2],
    ],
    [
      [97, 112, -30, 7, 4],
      [98, 67, -28, 15, 10],
      [100, 19, -2, 21, 14],
      [99, -34, 61, 23, 17],
      [105, -79, 134, 26, 18],
      [110, -120, 148, 28, 21],
      [123, -162, 143, 27, 17],
      [112, -185, 147, 21, 13],
      [91, -182, 151, 1, 0.3],
    ],
    [
      [93, 98, -27, 3, 2],
      [95, 54, -21, 13, 10],
      [96, 17, 17, 18, 10],
      [92, -22, 78, 19, 12],
      [87, -72, 144, 23, 14],
      [84, -113, 162, 21, 14],
      [95, -150, 166, 22, 15],
      [110, -169, 157, 17, 10],
      [136, -172, 145, 0.2, 0.2],
    ],
    [
      [92, 116, -39, 2, 2],
      [102, 82, -36, 13, 10],
      [105, 11, -27, 18, 12],
      [113, -34, 36, 21, 16],
      [122, -70, 103, 23, 17],
      [127, -111, 134, 25, 18],
      [141, -144, 131, 23, 16],
      [149, -156, 122, 13, 10],
      [163, -153, 103, 0.2, 0.2],
    ],
    [
      [92, 71, -32, 1, 1],
      [92, 41, -13, 6, 6],
      [95, 16, 22, 8, 7],
      [103, -21, 79, 11, 7],
      [121, -65, 139, 13, 8],
      [110, -119, 165, 14, 9],
      [121, -151, 158, 11, 8],
      [143, -161, 141, 8, 6],
      [157, -169, 131, 0.2, 0.2],
    ],
    [
      [100, 54, -35, 1, 1],
      [87, 18, -6, 10, 5],
      [80, -10, 55, 14, 9],
      [72, -35, 92, 15, 9],
      [62, -71, 138, 11, 7],
      [55, -110, 156, 10, 7],
      [65, -145, 160, 9, 7],
      [82, -176, 158, 7, 6],
      [112, -168, 144, 0.2, 0.2],
    ],
    [
      [95, 79, -46, 3, 2],
      [97, 24, -16, 8, 5],
      [86, -23, 49, 13, 9],
      [76, -79, 130, 15, 8],
      [75, -128, 149, 18, 11],
      [89, -153, 148, 22, 12],
      [101, -173, 154, 19, 14],
      [84, -188, 153, 10, 7],
      [67, -175, 156, 0.2, 0.2],
    ],
  ]
  for (const [i, path] of paths.entries()) {
    const pts = path.map(([x, y, z, w, d], k): Knot => {
      const offset = fade(1, 6, k)
      const curl = sin(2.13 * k + s * 0.36 + i * 11)
      return [
        s * (x - 11 * (1 - fade(0, 2, k)) + offset * (curl * 5 + 5 * s * sin(i * 0.74))),
        y + offset * (s * 6 * cos(i) + curl * 3),
        z + offset * 4 * sin(k * 0.6 + i),
        w,
        d,
      ]
    })
    lock(q, pts, 21 + i + (s === 1 ? 3 : 0), V(s * 0.44, 0, 1).normalize(), 31, 10)
    if (i < 2) continue
    ink.stroke(
      pts.slice(3).map(([x, y, z, w, d], k) => [x + s * w * 0.35, y + 3 * sin(k * 2.89), z + d * 0.97]),
      0.48,
      0x6c4142,
      20,
      4
    )
  }
  // Fine wisps follow, and occasionally leave, the larger curls.
  ink.stroke(
    [
      [100 * s, 70, -30],
      [111 * s, 16, -19],
      [120 * s, -42, 55],
      [141 * s, -92, 115],
      [157 * s, -140, 128],
      [164 * s, -155, 125],
      [171 * s, -155, 115],
    ],
    0.71,
    0x3b2733,
    26,
    5
  )
  ink.stroke(
    [
      [98 * s, 17, 0],
      [79 * s, -33, 96],
      [60 * s, -79, 139],
      [45 * s, -137, 154],
      [58 * s, -175, 151],
      [81 * s, -196, 141],
    ],
    0.6,
    0x402433,
    28,
    4
  )
}

function backLocks(q: Quilt, ink: Quilt) {
  for (let j = -2; j <= 2; j++) {
    const a = PI + j * 0.146
    const top = cap(229, a, -2)
    const pts = [
      top,
      ...[210, 172, 111, 75, 34].map((h, i) => cap(h, a + 0.079 * sin(i * 1.32 + j * 1.07), 0.9)),
    ]
    const knots = pts.map(
      (p, i): Knot => [p.x, p.y, p.z, [1, 9, 14, 16, 11, 0.16][i], [0.2, 4, 5, 5, 4, 0.2][i]]
    )
    lock(q, knots, 64 + j, undefined, 22)
  }
  for (let i = 0; i < 19; i++) {
    const f = (i - 9) / 9
    const a = PI - f * 1.26
    const lift = sin(i * 3.66)
    const p = cap(165 + 22 * cos(a), a, 0.26),
      mid = cap(111, a + 0.07 * cos(i), 0.55),
      n = cap(66, a + lift * 0.067, 2)
    const x = f * 129 + 8 * lift
    const z = -133 + 16 * f * f + lift * 6
    const y = -184 + 13 * sin(i * 3.27) + 12 * f * f
    const wave = sin(i * 1.16) * 14
    const pts: Knot[] = [
      [p.x, p.y, p.z, 3, 1],
      [mid.x, mid.y, mid.z, 18, 8],
      [n.x, n.y, n.z, 20, 10],
      [x * 0.8, 19, -108 + 43 * f * f, 24, 19],
      [x * 0.76, -34, z + 11, 23, 15],
      [x * 0.8 + wave * 0.6, -78, z - 8, 23, 18],
      [x + wave, -119, z - 4, 23, 18],
      [x - wave * 0.48, -163, z - 11, 19, 15],
      [x - wave - 6, y, z + 7, 12, 8],
      [x + wave * 0.55 - 13, y + 10, z + 24, 0.2, 0.2],
    ]
    lock(q, pts, 32 + i, V(f * 0.8, 0, -1).normalize(), 28)
    if (i % 4 === 1)
      ink.stroke(
        pts.slice(2).map(([x, y, z, w, d], k) => [x + 0.2 * w, y, z - d - 0.6 * sin(4 * k)]),
        0.64,
        0x361e30,
        21,
        4
      )
  }
}

export function teacherHair(root: Group, blouse = false) {
  const q = new Quilt()
  const ink = new Quilt()
  foundation(q)

  for (const side of [-1, 1]) {
    swept(q, ink, side)
    frontLocks(q, ink, side)
  }
  backLocks(q, ink)
  const mesh = q.add(root, 'Shoulder_curls', pigment('Midnight plum', fibres()))
  const lines = ink.add(root, 'Flyaways', pigment('Pen strokes'))
  for (const part of [mesh, lines]) {
    const pos = part.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i),
        z = pos.getZ(i),
        x = pos.getX(i)
      const front = fade(-118, 131, z)
      const side = fade(45, 143, Math.abs(x))
      const curve = fade(-34, 95, -y)
      const excess = bell((y + 79) / 55)
      const forward = blouse ? 34 + 16 * side + 12 * excess : 23 + 15 * side + 5 * excess
      const behind = (blouse ? 37 : 21) + side * 10 + (blouse ? 13 : 8) * excess
      const dz = curve * mix(behind, -forward, front)
      pos.setZ(i, z + dz)
    }
    part.geometry.computeVertexNormals()
    part.position.y = 1.4
    part.scale.setScalar(0.001)
  }
}
