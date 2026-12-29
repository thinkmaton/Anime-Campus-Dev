import * as T from 'three'
export const { cos, sin, sqrt, PI, max, min, abs, exp, pow } = Math
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const C = (s: number) => new T.Color(s)
export const fade = (from: number, to: number, t: number) => T.MathUtils.smoothstep(t, from, to)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const bell = (x: number) => exp(-x * x)
export const pigment = (name: string, map: T.Texture | null = null) => {
  const m = new T.MeshBasicMaterial({ vertexColors: true, map, side: T.DoubleSide })
  m.name = name
  return m
}
export function paint(name: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const can = document.createElement('canvas')
  can.width = w
  can.height = h
  const g = can.getContext('2d')!
  draw(g)
  const map = new T.CanvasTexture(can)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  map.name = name
  return map
}
// Smooth nonuniform sections for the face and the gathered hair.
export function track(rows: number[][], t: number, col: number) {
  let i = 0
  while (i < rows.length - 2 && t > rows[i + 1][0]) i++
  const a = rows[i],
    b = rows[i + 1],
    lo = rows[max(0, i - 1)],
    hi = rows[min(rows.length - 1, i + 2)]
  const dt = b[0] - a[0],
    f = max(0, min(1, (t - a[0]) / dt))
  return (
    mix(a[col], b[col], f * f * (3 - 2 * f)) +
    f *
      (1 - f) *
      dt *
      (((1 - f) * (b[col] - lo[col])) / (b[0] - lo[0]) - (f * (hi[col] - a[col])) / (hi[0] - a[0]))
  )
}
type Sample = [T.Vector3, T.Color, number?, number?]
export class Quilt {
  private position: number[] = []
  private colour: number[] = []
  private uv: number[] = []
  private elements: number[] = []
  // Join open sections with different point counts. Choose the shorter
  // diagonal when one row has extra samples, e.g. around a student's nose.
  rings(rows: Sample[][]) {
    let first = this.position.length / 3
    for (let k = 0; k < rows.length; k++) {
      const row = rows[k]
      for (const [p, c, u = 0, v = 0] of row) {
        this.position.push(p.x, p.y, p.z)
        this.colour.push(c.r, c.g, c.b)
        this.uv.push(u, v)
      }
      if (!k) continue
      const prior = rows[k - 1],
        next = first + prior.length
      if (prior.length === row.length) {
        for (let i = 1; i < row.length; i++)
          this.elements.push(first + i - 1, first + i, next + i, first + i - 1, next + i, next + i - 1)
        first = next
        continue
      }
      let i = 0,
        j = 0
      while (i + 1 < prior.length || j + 1 < row.length) {
        if (
          j + 1 === row.length ||
          (i + 1 < prior.length &&
            prior[i + 1][0].distanceToSquared(row[j][0]) < prior[i][0].distanceToSquared(row[j + 1][0]))
        ) {
          this.elements.push(first + i, first + i + 1, next + j)
          i++
        } else {
          this.elements.push(first + i, next + j + 1, next + j)
          j++
        }
      }
      first = next
    }
  }
  sheet(n: number, h: number, fn: (u: number, v: number) => Sample, flip = false) {
    const k = this.position.length / 3
    for (let j = 0; j <= h; j++) {
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          v = j / h
        const [p, c, s = u, t = v] = fn(u, v)
        this.position.push(p.x, p.y, p.z)
        this.colour.push(c.r, c.g, c.b)
        this.uv.push(s, t)
        if (i * j) {
          const d = k + j * (n + 1) + i,
            a = d - n - 2
          if (flip) this.elements.push(a, d, a + 1, a, d - 1, d)
          else this.elements.push(a, a + 1, d, a, d, d - 1)
        }
      }
    }
  }
  add(group: T.Group, name: string, material: T.Material) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colour, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geometry.setIndex(this.elements)
    geometry.computeVertexNormals()
    const part = new T.Mesh(geometry, material)
    part.name = name
    group.add(part)
    return part
  }
  // A separate tapered sweep can be baked into the same mesh as its neighbours.
  stroke(points: number[][], width: number, col: number, n = 16, side = 6) {
    const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => V(x, y, z)))
    const frames = curve.computeFrenetFrames(n, false)
    this.sheet(side, n, (u, v) => {
      const j = Math.round(n * v),
        a = u * 2 * PI
      const r = width * (0.055 + 0.945 * pow(sin(v * PI), 0.58))
      const p = curve
        .getPoint(v)
        .addScaledVector(frames.normals[j], r * cos(a))
        .addScaledVector(frames.binormals[j], r * sin(a))
      return [p, C(col)]
    })
  }
}
