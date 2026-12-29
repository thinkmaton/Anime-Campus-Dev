import { BufferGeometry, Float32BufferAttribute } from 'three'
import { type Batch, type Point } from './outdoorsGeometry'

// Cross-sections of the stone portrait from the chin to the crown. Heights
// and projections are measured from the foot and face of the sloping slab.
const head: Point[] = [
  [0.174, 0.095, 0.093],
  [0.191, 0.175, 0.18],
  [0.225, 0.246, 0.241],
  [0.274, 0.297, 0.25],
  [0.32, 0.317, 0.238],
  [0.361, 0.328, 0.254],
  [0.4, 0.336, 0.257],
  [0.451, 0.339, 0.267],
  [0.506, 0.34, 0.283],
  [0.583, 0.345, 0.3],
  [0.632, 0.34, 0.278],
  [0.677, 0.339, 0.282],
  [0.715, 0.341, 0.32],
  [0.78, 0.337, 0.299],
  [0.857, 0.322, 0.279],
  [0.923, 0.276, 0.235],
  [0.983, 0.2, 0.165],
  [1.015, 0.122, 0.095],
  [1.036, 0.024, -0.023],
]

const chalk = 0xfff5dd
const warm = 0xf1e3ca
const halfTone = 0xdbcdb4
const cut = 0xb6a991

type Section = [height: number, radius: number, projection: number]
type Ribbon = [x: number, height: number, thickness: number]

/** Fixed limestone carving on the historical terrace. No textures or animation. */
export function limestoneRelief(batch: Batch, y: number, z: number) {
  const slab = (x: number, h: number, depth: number): Point => [
    x,
    y + 3.31 + h,
    z + 0.786 - 0.597 * h + depth,
  ]

  // Curved strips share normals across rows. The outermost edge is sunk
  // into the supporting stone so no cut-out silhouette floats at an angle.
  function carving(
    color: number,
    rows: Section[],
    segments: number,
    evaluate: (row: Section, t: number) => Point
  ) {
    const vertices: number[] = [],
      faces: number[] = []
    rows.forEach((row, j) => {
      for (let i = 0; i <= segments; i++) {
        const k = j * (segments + 1) + i
        vertices.push(...evaluate(row, (i * 2) / segments - 1))
        if (i && j) faces.push(k - segments - 2, k - segments - 1, k, k - segments - 2, k, k - 1)
      }
    })
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(vertices, 3))
    geo.setAttribute('uv', new Float32BufferAttribute(new Float32Array((vertices.length / 3) * 2), 2))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    batch.add(geo, color, [0, 0, 0])
    geo.dispose()
  }

  function surface(x: number, h: number, r: number, d: number) {
    const t = Math.abs(x / r)
    const orbit = (Math.abs(x) - 0.136) / 0.097
    const hollow = Math.exp(-orbit * orbit - (h - 0.65) ** 2 / 0.0021)
    const cheek = Math.exp(-((Math.abs(x) - 0.189) ** 2) / 0.004 - (h - 0.548) ** 2 / 0.0031)
    return (d + 0.042) * Math.max(0, 1 - t * t) ** 0.58 - 0.042 - 0.044 * hollow + 0.035 * cheek
  }
  function face(x: number, h: number, extra: number): Point {
    const i = Math.max(
      1,
      head.findIndex((row) => row[0] >= h)
    )
    const [a, r0, d0] = head[i - 1],
      [b, r1, d1] = head[i]
    const t = (h - a) / (b - a)
    return slab(x, h, surface(x, h, r0 + (r1 - r0) * t, d0 + (d1 - d0) * t) + extra)
  }
  function chisel(side: number, color: number, points: Ribbon[], depth: number) {
    for (let i = 1; i < points.length; i++) {
      const [u, a, da] = points[i - 1],
        [v, b, db] = points[i]
      const l = face(side * u, a - da, depth),
        r = face(side * v, b - db, depth)
      const t = face(side * v, b + db, depth),
        q = face(side * u, a + da, depth)
      if (side > 0) batch.quad(color, l, r, t, q)
      else batch.quad(color, r, l, q, t)
    }
  }

  // Shoulders, high collar and overlapping stone lapels.
  carving(
    warm,
    [
      [0.001, 0.61, 0.08],
      [0.04, 0.535, 0.126],
      [0.096, 0.421, 0.149],
      [0.14, 0.325, 0.151],
      [0.17, 0.283, 0.142],
      [0.28, 0.235, 0.106],
    ],
    12,
    ([h, r, d], t) => slab(t * r, h, (d + 0.025) * (1 - t * t) - 0.025)
  )
  for (const s of [-1, 1]) {
    const seam = (u: number, h: number, p: number) => slab(s * u, h, p)
    const a = seam(0, 0.019, 0.132),
      b = seam(0.395, 0.064, 0.022),
      c = seam(0.319, 0.136, 0.014),
      d = seam(0, 0.095, 0.174)
    if (s > 0) batch.quad(chalk, a, b, c, d)
    else batch.quad(chalk, b, a, d, c)
    batch.beam(halfTone, seam(0.011, 0.022, 0.141), seam(0.016, 0.093, 0.172), 0.009, 5)
    batch.beam(warm, seam(0.007, 0.099, 0.174), seam(0.308, 0.151, 0.033), 0.017, 5)
    // Relief of the helix and the shadow in each ear.
    for (const inset of [false, true]) {
      carving(
        inset ? halfTone : warm,
        [
          [0.374, 0.013, 0.016],
          [0.436, 0.04, 0.061],
          [0.579, 0.053, 0.065],
          [0.623, 0.036, 0.04],
          [0.639, 0.01, 0.008],
        ],
        6,
        ([h, r, p], t) =>
          slab(
            s * (0.348 + 0.095 * (h - 0.5)) + t * r * (inset ? 0.57 : 1),
            inset ? 0.51 + (h - 0.51) * 0.73 : h,
            (p + 0.036) * (1 - t * t) - 0.036 + (inset ? 0.016 : 0)
          )
      )
    }
  }
  carving(chalk, head, 20, ([h, r, d], t) => slab(r * t, h, surface(r * t, h, r, d)))
  for (const s of [-1, 1]) {
    // Receding hairline, tapered brows, lowered eyelid and cheek cuts.
    chisel(
      s,
      halfTone,
      [
        [0.045, 0.961, 0.003],
        [0.121, 0.942, 0.022],
        [0.202, 0.906, 0.039],
        [0.253, 0.862, 0.05],
        [0.293, 0.811, 0.036],
        [0.316, 0.775, 0.012],
      ],
      0.013
    )
    chisel(
      s,
      warm,
      [
        [0.057, 0.958, 0.002],
        [0.123, 0.943, 0.005],
        [0.18, 0.919, 0.005],
        [0.218, 0.889, 0.003],
      ],
      0.02
    )
    chisel(
      s,
      cut,
      [
        [0.038, 0.696, 0.006],
        [0.078, 0.716, 0.017],
        [0.145, 0.735, 0.019],
        [0.2, 0.725, 0.015],
        [0.254, 0.697, 0.002],
      ],
      0.013
    )
    chisel(
      s,
      halfTone,
      [
        [0.054, 0.641, 0.003],
        [0.099, 0.665, 0.013],
        [0.142, 0.671, 0.017],
        [0.189, 0.66, 0.013],
        [0.219, 0.641, 0.003],
      ],
      0.007
    )
    chisel(
      s,
      warm,
      [
        [0.054, 0.632, 0.002],
        [0.093, 0.641, 0.012],
        [0.133, 0.649, 0.014],
        [0.171, 0.646, 0.012],
        [0.214, 0.632, 0.002],
      ],
      0.016
    )
    chisel(
      s,
      cut,
      [
        [0.052, 0.64, 0.003],
        [0.1, 0.657, 0.005],
        [0.139, 0.66, 0.008],
        [0.179, 0.652, 0.005],
        [0.219, 0.638, 0.002],
      ],
      0.024
    )
    chisel(
      s,
      halfTone,
      [
        [0.074, 0.608, 0.001],
        [0.135, 0.603, 0.004],
        [0.185, 0.607, 0.004],
        [0.227, 0.621, 0.002],
      ],
      0.012
    )
    // Parted moustache, upper lip and chin.
    chisel(
      s,
      cut,
      [
        [0.001, 0.422, 0.009],
        [0.044, 0.419, 0.023],
        [0.093, 0.402, 0.025],
        [0.149, 0.374, 0.017],
        [0.185, 0.339, 0.002],
      ],
      0.027
    )
    chisel(
      s,
      halfTone,
      [
        [0.008, 0.428, 0.003],
        [0.056, 0.423, 0.007],
        [0.113, 0.402, 0.006],
        [0.165, 0.36, 0.002],
      ],
      0.033
    )
    chisel(
      s,
      0xa99983,
      [
        [0, 0.362, 0.006],
        [0.05, 0.365, 0.005],
        [0.123, 0.356, 0.002],
      ],
      0.013
    )
    chisel(
      s,
      warm,
      [
        [0, 0.346, 0.008],
        [0.061, 0.348, 0.008],
        [0.119, 0.352, 0.001],
      ],
      0.014
    )
    chisel(
      s,
      halfTone,
      [
        [0, 0.319, 0.004],
        [0.039, 0.318, 0.005],
        [0.074, 0.322, 0.001],
      ],
      0.009
    )
  }
  // The bridge rises from the brow and broadens into a squared tip.
  carving(
    chalk,
    [
      [0.451, 0.037, 0.003],
      [0.474, 0.089, 0.055],
      [0.493, 0.1, 0.089],
      [0.516, 0.087, 0.105],
      [0.54, 0.064, 0.097],
      [0.605, 0.055, 0.058],
      [0.679, 0.053, 0.036],
      [0.724, 0.049, -0.008],
    ],
    10,
    ([h, r, p], t) => face(r * t, h, (p + 0.017) * (1 - t * t) - 0.017)
  )
  for (const s of [-1, 1])
    batch.beam(0xad9d89, face(s * 0.038, 0.477, 0.057), face(s * 0.079, 0.478, 0.024), 0.013, 5)
}
