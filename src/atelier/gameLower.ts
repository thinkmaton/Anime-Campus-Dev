import * as T from 'three'
import { Pattern, type Pt, type Sample, smooth } from './outfitMesh'
import { tailoring, placeShoes } from './lower'
import { section } from './lowerMesh'
import { last, upper } from './lowerShoes'
import { lowerAtlas } from './gameLowerPaint'

const { sin, cos, PI, round, max } = Math
type UV = [x: number, y: number]

// The original tailoring curves are sampled directly, without allocating
// a high-resolution mesh. All three parts occupy a single paint atlas.
class Cloth {
  readonly pattern = new Pattern()
  private readonly uv: number[] = []
  patch(
    w: number,
    h: number,
    point: Sample,
    chart: (u: number, v: number) => UV,
    reverse = false,
    wrap = false
  ) {
    this.pattern.patch(
      w,
      h,
      (u, v) => {
        const [x, y] = chart(u, v)
        this.uv.push(x / 512, 1 - y / 512)
        return point(u, v)
      },
      reverse,
      wrap
    )
  }
  put(root: T.Group, name: string, canvas?: HTMLCanvasElement) {
    const mesh = this.pattern.put(root, name, canvas)
    mesh.geometry.getAttribute('uv').array.set(this.uv)
    return mesh
  }
}

const levels = [
  128, 144, 159, 168, 183, 201, 222, 267, 350, 409, 432, 453, 476, 502, 559, 676, 754, 792, 823, 852, 884,
  926, 972,
]
function leg(m: Cloth, s: number) {
  const surface = tailoring(s)
  const from = s > 0 ? 132 : 4
  const height = (v: number) => levels[round(v * (levels.length - 1))]
  m.patch(
    12,
    levels.length - 1,
    (u, v) => {
      const p = surface(u, height(v))
      p[4] = (p[4] ?? 1) * 1.15
      return p
    },
    (u, v) => [from + u * 120, 497 - (height(v) - 128) * 0.57],
    s < 0
  )
  m.patch(
    12,
    1,
    (u, v) => {
      const p = surface(u, 128)
      p[0] -= s * v * 8 * cos(u * PI * 2 - PI)
      p[2] += v * 8 * sin(u * PI * 2 - PI)
      p[3] = 0x171a2d
      return p
    },
    () => [480, 456],
    s > 0
  )
}

export function shoe(includeSock = true) {
  const m = new Cloth()
  const knots = [-69, -65, -54, -39, -17, 3, 25, 46, 69, 97, 127, 151, 166, 180, 189, 194]
  const rows = knots.map((z) => section(last, z))
  const n = knots.length - 1
  // The detailed eyelets, lace weave and toe seams are painted in
  // angle/length coordinates. Add just the physical crown on the tongue.
  m.patch(
    8,
    n,
    (u, v) => {
      const z = knots[round(v * n)]
      const a = (u - 0.5) * PI
      const lift = (1 - smooth(0.28, 1.08, Math.abs(a))) * smooth(8, 26, z) * (1 - smooth(99, 116, z))
      const p = upper(a, z, 1.6 * lift)
      p[1] += 5.9 * lift
      return [...p, 0xffffff, 0.8 + 0.2 * cos(a)]
    },
    (u, v) => [264 + 240 * u, 77 + knots[round(v * n)]],
    true
  )
  function tread(i: number, u: number, v: number): Pt {
    const [w, , lift, h] = rows[i]
    const r = v === 0 ? 0.92 : v === 1 ? 0.943 : 1
    return [u * w * r, max(0, lift) + (v === 0 ? 0 : v === 1 ? h - 0.5 : h * 0.77), knots[i]]
  }
  for (const s of [-1, 1]) {
    m.patch(
      n,
      2,
      (u, v) => tread(round(u * n), s, v),
      (u, v) => [325 + knots[round(u * n)] * 0.91, 334 - 46 * (v === 0 ? 0 : v === 1 ? 1 : 0.77)],
      s > 0
    )
    const end = s < 0 ? 0 : n
    m.patch(
      1,
      2,
      (u, v) => tread(end, u * 2 - 1, v),
      (u, v) => [490 + u, 334 - 46 * (v === 0 ? 0 : v === 1 ? 1 : 0.77)],
      s < 0
    )
  }
  m.patch(
    1,
    n,
    (u, v) => tread(round(v * n), 2 * u - 1, 0),
    (u, v) => [268 + u * 160, 446 + v * 58]
  )
  // A separate heel counter spans the sharp turn at the rear of the shoe.
  m.patch(
    2,
    4,
    (u, v) => {
      const x = u * 2 - 1
      return [
        x * (12 + 4 * v),
        48 + 44 * v - 4 * x * x,
        -71 + 3 * x * x + 8 * v ** 4,
        v > 0.8 ? 0x99d9f0 : 0x4867a3,
      ]
    },
    () => [480, 456],
    true
  )
  // Animated students bind this island to the shin independently.
  if (includeSock)
    m.patch(
      10,
      2,
      (u, v) => {
        const y = [78, 105, 146][round(v * 2)]
        return [(32 + v * 4) * sin(u * 2 * PI), y, (34 + v * 4) * cos(u * 2 * PI) - 3, 0xffffff]
      },
      (u, v) => [268 + 196 * u, 425 - ([78, 105, 146][round(v * 2)] - 78)],
      false,
      true
    )
  for (const side of [-1, 1]) {
    const bow: Pt[] = [
      [0, 119, 37],
      [side * 15, 124, 32],
      [side * 27, 120, 35],
      [side * 31, 107, 41],
      [side * 23, 108, 45],
      [0, 119, 37],
      [side * 18, 112, 43],
      [side * 29, 101, 51],
      [side * 42, 79, 62],
      [side * 44, 62, 70],
    ]
    for (const path of [bow.slice(0, 6), bow.slice(5)]) {
      m.patch(
        1,
        path.length - 1,
        (u, v) => {
          const k = round(v * (path.length - 1))
          const [x, y, z] = path[k]

          const a = path[max(0, k - 1)],
            b = path[Math.min(k + 1, path.length - 1)]
          const dx = b[0] - a[0],
            dy = b[1] - a[1]
          const offset = ((u - 0.5) * 4.65) / Math.hypot(dx, dy)
          return [
            x - dy * offset,
            y + dx * offset,
            z + (u - 0.5) * 1.8,
            k === 4 && path.length === 5 ? 0x4e73ab : 0xf8faff,
          ]
        },
        () => [480, 456]
      )
    }
  }
  return m
}

export function gameLower(root: T.Group) {
  const atlas = lowerAtlas()
  const pants = new Cloth()
  for (const side of [-1, 1]) leg(pants, side)
  const cloth = pants.put(root, 'Uniform_Navy_track_pants', atlas)
  const right = shoe().put(root, 'Uniform_Trainer_R')
  right.material.dispose()
  right.material = cloth.material
  placeShoes(root, right)
}
