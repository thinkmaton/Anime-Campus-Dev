import * as T from 'three'

/** Tailoring and finger landmarks are measured in millimetres, exported in metres. */
export type Pt = [x: number, y: number, z: number]
export type Station = [...Pt, halfWidth: number, halfDepth: number, light?: number]
export type Swatch = T.Color | number
export type Sample = (u: number, v: number) => [...Pt, Swatch?, number?]
export const color = (c: Swatch) => new T.Color(c)
export const V = (p: Pt) => new T.Vector3(...p)
export const point = (p: T.Vector3) => p.toArray() as Pt
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const sat = (x: number) => Math.min(1, Math.max(0, x))
export const smooth = (a: number, b: number, x: number) => {
  const t = sat((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const gauss = (x: number, w: number) => Math.exp(-((x / w) ** 2))
export function blend(a: Swatch, b: Swatch, t: number) {
  return color(a).lerp(color(b), sat(t))
}
export function interp(rows: number[][], v: number) {
  const p = sat(v) * (rows.length - 1)
  const i = Math.min(rows.length - 2, Math.floor(p)),
    t = p - i
  const r0 = rows[Math.max(i - 1, 0)],
    r1 = rows[i],
    r2 = rows[i + 1],
    r3 = rows[Math.min(i + 2, rows.length - 1)]
  return r1.map((b, j) => {
    const a = r0[j],
      c = r2[j],
      d = r3[j]
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  })
}
const tau = 2 * Math.PI
// Game garments share one sheet. Dimensions are given in pixels from
// the upper-left corner; a small white zone carries plain vertex colours.
export const print = {
  cover: [4, 4, 300, 400],
  crest: [323, 17, 172, 172],
  facing: [314, 210, 46, 178],
  lapel: [372, 210, 130, 170],
  cuff: [6, 416, 84, 88],
  neck: [100, 416, 18, 88],
  plain: [151, 449, 2, 2],
  body: [192, 412, 312, 92],
} as const
export class Pattern {
  constructor(readonly game = false) {}

  private coords: number[] = []
  private tints: number[] = []
  private uvs: number[] = []
  private indices: number[] = []
  private seams: Array<[number, number]> = []
  patch(
    w: number,
    h: number,
    sample: Sample,
    reverse = false,
    loop = false,
    tile: keyof typeof print = 'plain'
  ) {
    for (let j = 0; j <= h; j++) {
      for (let i = 0; i <= w; i++) {
        const u = i / w,
          v = j / h
        const [x, y, z, c = 0xffffff, l = 1] = sample(u, v)
        const vx = this.coords.length / 3
        this.coords.push(x * 0.001, y * 0.001, z * 0.001)
        if (this.game) {
          const [px, py, w, h] = print[tile]
          this.uvs.push((px + w * u) / 512, 1 - (py + h * (1 - v)) / 512)
        } else this.uvs.push(u, v)
        const { r, g, b } = color(c).multiplyScalar(l)
        this.tints.push(Math.min(r, 1), Math.min(g, 1), Math.min(b, 1))
        if (loop && i === w) this.seams.push([vx - w, vx])
        if (i && j) {
          const a = vx - w - 2,
            b = a + 1,
            c = vx - 1
          if (reverse) this.indices.push(a, c, b, c, vx, b)
          else this.indices.push(a, b, c, c, b, vx)
        }
      }
    }
  }
  /** Parallel sections with an explicit dorsal reference for the hands. */
  sweep(
    rows: Station[],
    c: Swatch,
    n = 12,
    steps = 2,
    guide: Pt = [0, 0, 1],
    paint?: (angle: number, v: number, p: Pt) => Swatch,
    guideWidth = false
  ) {
    const knots = rows.map(([x, y, z, w, d, light]) => [x, y, z, w, d, light ?? 1])
    let xAxis = new T.Vector3(),
      zAxis = new T.Vector3(),
      station: number[] = []
    const h = (rows.length - 1) * steps
    this.patch(
      n,
      h,
      (u, v) => {
        if (!u) {
          station = interp(knots, v)
          const [x1, y1, z1] = interp(knots, v - 0.13 / h),
            [x2, y2, z2] = interp(knots, v + 0.13 / h)
          const tangent = new T.Vector3(x2 - x1, y2 - y1, z2 - z1).normalize()
          if (guideWidth) xAxis.copy(V(guide)).projectOnPlane(tangent).normalize()
          else xAxis.crossVectors(tangent, V(guide)).normalize()
          if (xAxis.lengthSq() < 0.001) xAxis.crossVectors(tangent, new T.Vector3(0, 1, 0)).normalize()
          zAxis.crossVectors(xAxis, tangent).normalize()
        }
        const [x, y, z, w, d, l] = station
        const a = tau * u
        const p = point(
          new T.Vector3(x, y, z)
            .addScaledVector(xAxis, Math.sin(a) * w)
            .addScaledVector(zAxis, Math.cos(a) * d)
        )
        return [...p, paint ? paint(a, v, p) : c, l]
      },
      false,
      true
    )
  }
  bead(at: Pt, r: Pt, c: Swatch, n = 10) {
    this.patch(
      n,
      Math.max(5, n >> 1),
      (u, v) => {
        const a = tau * u,
          e = Math.PI * (v - 0.5) * 0.99
        return [
          at[0] + r[0] * Math.sin(a) * Math.cos(e),
          at[1] + r[1] * Math.sin(e),
          at[2] + r[2] * Math.cos(a) * Math.cos(e),
          c,
        ]
      },
      false,
      true
    )
  }
  line(path: Pt[], r: number, c: Swatch, n = 6) {
    const t = new T.TubeGeometry(new T.CatmullRomCurve3(path.map(V)), path.length - 1, r, n, false)
    const points = t.getAttribute('position')
    this.patch(
      n,
      path.length - 1,
      (u, v) => {
        const i = Math.round(u * n) + (n + 1) * Math.round(v * (path.length - 1))
        return [points.getX(i), points.getY(i), points.getZ(i), c]
      },
      false,
      true
    )
    t.dispose()
  }
  easeGrip() {
    for (let i = 0; i < this.coords.length; i += 3) {
      const d = smooth(-0.189, -0.032, this.coords[i])
      this.coords[i] -= 0.012 * d
      this.coords[i + 1] -= 0.018 * d
    }
  }
  put(root: T.Group, name: string, canvas?: HTMLCanvasElement) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.coords, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.tints, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2))
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    const attr = geo.getAttribute('normal')
    for (const [a, b] of this.seams) {
      const avg = new T.Vector3()
        .fromBufferAttribute(attr, a)
        .add(new T.Vector3().fromBufferAttribute(attr, b))
        .normalize()
      attr.setXYZ(a, avg.x, avg.y, avg.z)
      attr.setXYZ(b, avg.x, avg.y, avg.z)
    }
    const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 })
    if (canvas) {
      const map = new T.CanvasTexture(canvas)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      map.name = name + '_Paint'
      mat.map = map
    }
    mat.name = name + '_Mat'
    geo.name = name
    const mesh = new T.Mesh(geo, mat)
    mesh.name = name
    root.add(mesh)
    return mesh
  }
}
