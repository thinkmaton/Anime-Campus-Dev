import * as T from 'three'
export type Joint = T.Bone & { slot: number; bindY: number }
export type Point = [number, number, number]
export type Ring = [y: number, w: number, d: number, x?: number, z?: number, light?: number]
export type UV = (x: number, y: number, z: number, angle: number) => [number, number]
const rgb = new T.Color()

// A template is built once, with joint slots in a common local bind pose.
// Position, animation and tint are supplied for each student by crowdRenderer.
export class Crowd {
  private p: number[] = []
  private color: number[] = []
  private tri: number[] = []
  readonly coarse: number[] = []
  // Sample a coarser grid on the same parametric surface, preserving seams.
  private coarsen(start: number, w: number, h: number, wrap: boolean, cap: boolean, preserveRim = false) {
    if (!this.low) return
    const stride = w + (wrap ? 0 : 1)
    const u = preserveRim
      ? Array.from({ length: w + 1 }, (_, i) => i)
      : w === 6 && (wrap || cap)
        ? [0, 1, 3, 4, 6]
        : Array.from({ length: Math.ceil(w / 2) + 1 }, (_, i) => Math.min(w, 2 * i))
    if (wrap && u.length < 4) u.splice(1, 0, 1)
    for (let j = 0; j < h; ) {
      const step = h < 3 || (preserveRim && j < 2) ? 1 : 2
      const rise = stride * Math.min(step, h - j)
      for (let i = 1; i < u.length; i++) {
        const a = start + j * stride + u[i - 1],
          b = start + j * stride + (wrap ? u[i] % w : u[i])
        this.coarse.push(a, b, b + rise, a, b + rise, a + rise)
      }
      j += step
    }
    if (!cap) return
    const end = start + stride * h
    for (let i = 1; i < u.length - 2; i++)
      this.coarse.push(start, start + u[i + 1], start + u[i], end, end + u[i], end + u[i + 1])
  }
  private uv: number[] = []
  part: 'body' | 'hair' | 'head' | 'brow' = 'body'
  private zones: number[] = []
  private slots: number[] = []
  private blend: number[] = []
  private tints: number[] = []
  waist?: Joint
  skin = 0
  colorHair = false
  readonly sides: number
  constructor(readonly low: boolean) {
    this.sides = low ? 6 : 10
  }
  private vert(b: Joint, c: number, x: number, y: number, z: number, lit = 1, u = 1008, v = 16) {
    const j = this.p.length / 3
    this.p.push(x, y + b.bindY, z)
    this.zones.push(this.part === 'hair' ? 2 : this.part === 'body' ? 0 : 1, 255)
    rgb.setHex(c === this.skin ? 0xffffff : c).multiplyScalar(lit)
    this.color.push(rgb.r, rgb.g, rgb.b)
    this.uv.push(u / 1024, 1 - v / 1024)
    this.slots.push(b.slot)
    // Ease the hanging shirt into the waistband instead of rotating the
    // entire torso around the seat. The shoulders remain on the spine.
    if (this.waist && b.name === 'Spine' && y < 0.31) {
      const f = Math.max(0, Math.min(1, (0.31 - y) / 0.275))
      this.blend.push(this.waist.slot, Math.round(f * f * (3 - 2 * f) * 255))
    } else this.blend.push(0, 0)
    this.tints.push(
      c === this.skin
        ? 1
        : this.colorHair
          ? 2
          : b.name === 'Eyes'
            ? 3
            : b.name === 'Mouth'
              ? 4
              : this.part === 'brow'
                ? 5
                : 0
    )
    return j
  }
  private normals: Array<[number, T.BufferAttribute | T.InterleavedBufferAttribute]> = []
  /** Import an atelier part in joint space, preserving the smooth normals.
   * Tiles use top-left pixel rectangles in the shared wardrobe atlas. */
  attach(
    b: Joint,
    geo: T.BufferGeometry,
    options: {
      tile?: [number, number, number, number]
      scale?: number
      shift?: Point
      zone?: number
      tint?: number
    } = {}
  ) {
    const { tile, scale = 1, shift = [0, 0, 0], zone = 0, tint = 0 } = options
    const base = this.p.length / 3
    const { position, uv, color, normal } = geo.attributes
    this.normals.push([base, normal])
    for (let i = 0; i < position.count; i++) {
      this.p.push(
        position.getX(i) * scale + shift[0],
        position.getY(i) * scale + shift[1] + b.bindY,
        position.getZ(i) * scale + shift[2]
      )
      this.color.push(color.getX(i), color.getY(i), color.getZ(i))
      const u = tile ? tile[0] + tile[2] * T.MathUtils.clamp(uv.getX(i), 0, 1) : 1008
      const v = tile ? tile[1] + tile[3] * T.MathUtils.clamp(1 - uv.getY(i), 0, 1) : 16
      this.uv.push(u / 1024, 1 - v / 1024)
      this.slots.push(b.slot)
      this.blend.push(0, 0)
      this.tints.push(tint)
      this.zones.push(zone, 255)
    }
    for (const i of geo.index!.array) this.tri.push(i + base)
  }
  /** Rings in ascending Y, starting at the center of the front panel. */
  loft(b: Joint, c: number, rows: Ring[], n = this.sides, uv?: UV, power = 1) {
    if (this.low && rows.length >= 7 && n <= 7)
      rows = rows.filter((_, i) => i < 2 || i % 2 === 1 || i === rows.length - 1)
    const start = this.p.length / 3
    const curve = (a: number) => (power === 1 ? a : Math.sign(a) * Math.pow(Math.abs(a), power))
    for (const [y, w, d, dx = 0, dz = 0, lit = 1] of rows) {
      for (let i = 0; i < n; i++) {
        const a = (i * Math.PI * 2) / n
        const x = dx + w * curve(Math.sin(a)),
          z = dz + d * curve(Math.cos(a))
        const f = uv?.(x, y, z, a)
        const k = this.vert(b, c, x, y, z, lit, f?.[0], f?.[1])
        if (k >= start + n) {
          const j = k + (i === n - 1 ? 1 - n : 1)
          this.tri.push(k - n, j - n, k, k, j - n, j)
        }
      }
    }
    this.coarsen(start, n, rows.length - 1, true, true)
    const end = start + (rows.length - 1) * n
    for (let i = 1; i < n - 1; i++) this.tri.push(start, start + i + 1, start + i, end, end + i, end + i + 1)
  }
  /**
   * One continuous sleeve/trouser or bare arm. Each ring uses its own joint
   * with a shared straight rest pose so bent limbs keep a continuous normal.
   */
  sleeve(rows: [Joint, number, number, number, number?][], c: number, side: number, trim = 0) {
    const print = trim === 5
    const n = this.low ? 6 : 10
    const stride = n + (print ? 1 : 0)
    const start = this.p.length / 3
    for (const [bone, y, w, d, shade] of rows) {
      // The right polo sleeve has one shared, tapered print around the upper arm.
      // The duplicated seam is under the armpit and the lower long sleeve stays white.
      for (let i = 0; i < stride; i++) {
        const a = (i * 2 * Math.PI) / n - (print ? Math.PI : 0)
        const u = print ? 754.5 + (246 * i) / n : 1008
        const v = print ? 652 + 109 * Math.min(1, Math.max(0, (0.062 - y - bone.bindY) / 0.26)) : 16
        const k = this.vert(bone, c, side * w * Math.cos(a), y, -side * d * Math.sin(a), shade, u, v)
        if (trim && !print) {
          this.zones[k * 2] = trim
          this.zones[k * 2 + 1] = Math.round(Math.min(a, 2 * Math.PI - a) * 80)
        }
        if (i === n) continue
        const j = k + (i + 1 === stride ? 1 - stride : 1)
        if (k >= start + stride) this.tri.push(k - stride, j - stride, k, k, j - stride, j)
      }
    }
    this.coarsen(start, n, rows.length - 1, !print, true)
    const top = this.p.length / 3 - stride
    for (let j = 1; j < n - 1; j++) this.tri.push(start, start + j + 1, start + j, top, top + j, top + j + 1)
  }
  /** A tapered solid along an arbitrary sequence of cross sections. */
  tube(b: Joint, c: number, path: Point[], radius: number, n = 4) {
    if (this.low) {
      n = 3
      this.coarsen(this.p.length / 3, n, path.length - 1, true, false)
    }
    const center = new T.Vector3(),
      w = new T.Vector3(),
      v = new T.Vector3(),
      axis = new T.Vector3()
    const prior = new T.Vector3(0, 1, 0)
    for (let i = 0; i < path.length; i++) {
      center.set(...path[i])
      axis
        .set(...path[Math.min(path.length - 1, i + 1)])
        .sub(v.set(...path[Math.max(0, i - 1)]))
        .normalize()
      if (Math.abs(prior.dot(axis)) > 0.97) prior.set(0, 0, 1)
      w.crossVectors(axis, prior).normalize()
      v.crossVectors(axis, w)
      prior.copy(v).negate()
      for (let j = 0; j < n; j++) {
        const a = (Math.PI * 2 * j) / n,
          x = radius * Math.cos(a),
          y = radius * Math.sin(a)
        const k = this.vert(
          b,
          c,
          center.x + w.x * x + v.x * y,
          center.y + w.y * x + v.y * y,
          center.z + w.z * x + v.z * y
        )
        const next = k + (j === n - 1 ? 1 - n : 1)
        if (i > 0) this.tri.push(k - n, next - n, k, k, next - n, next)
      }
    }
  }
  /** A curved patch parameterised from its bottom left to its top right. */
  patch(
    b: Joint,
    c: number,
    w: number,
    h: number,
    fn: (u: number, v: number) => [number, number, number, number?, number?, number?],
    influence?: (u: number, v: number) => [Joint, number],
    preserveRim = false
  ) {
    this.coarsen(this.p.length / 3, w, h, false, false, preserveRim)
    for (let j = 0; j <= h; j++) {
      for (let i = 0; i <= w; i++) {
        const k = this.vert(b, c, ...fn(i / w, j / h))
        if (influence) {
          const [second, weight] = influence(i / w, j / h)
          if (weight >= 1) {
            this.slots[k] = second.slot
            this.blend[k * 2] = this.blend[k * 2 + 1] = 0
          } else {
            this.blend[k * 2] = second.slot
            this.blend[k * 2 + 1] = Math.round(Math.max(0, weight) * 255)
          }
        }
        if (i && j) this.tri.push(k - w - 2, k - w - 1, k, k - w - 2, k, k - 1)
      }
    }
  }
  soft(
    b: Joint,
    c: number,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    n = this.sides
  ) {
    if (this.low) {
      this.loft(
        b,
        c,
        [
          [y - ry, 0.27 * rx, 0.27 * rz, x, z, 0.81],
          [y, rx, rz, x, z],
          [y + ry, 0.3 * rx, 0.3 * rz, x, z],
        ],
        Math.min(n, 5)
      )
      return
    }
    this.loft(
      b,
      c,
      [
        [y - ry, 0.2 * rx, 0.2 * rz, x, z, 0.76],
        [y - ry * 0.48, 0.88 * rx, 0.88 * rz, x, z, 0.93],
        [y + 0.26 * ry, rx, rz, x, z],
        [y + ry, 0.32 * rx, 0.32 * rz, x, z],
      ],
      n
    )
  }
  // Blender output is already in joint space (1 unit = 10 micrometres).
  piece(b: Joint, data: { p: number[]; i: number[] }, skin: number, mirror: boolean) {
    const base = this.p.length / 3
    for (let k = 0; k < data.p.length; k += 3) {
      const x = (data.p[k] * (mirror ? -1 : 1)) / 100000,
        y = data.p[k + 1] / 100000,
        z = data.p[k + 2] / 100000
      this.vert(b, skin, x, y, z, 0.9 + 0.1 * Math.min(1, Math.max(0, 0.5 + y * 20)))
    }
    for (let k = 0; k < data.i.length; k += 3) {
      const a = base + data.i[k],
        c = base + data.i[k + (mirror ? 2 : 1)],
        d = base + data.i[k + (mirror ? 1 : 2)]
      this.tri.push(a, c, d)
    }
  }
  geometry() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.color, 3))
    geo.setAttribute('blendJoint', new T.Uint8BufferAttribute(this.blend, 2))
    geo.setAttribute('jointSlot', new T.Uint8BufferAttribute(this.slots, 1))
    geo.setAttribute('tintSlot', new T.Uint8BufferAttribute(this.tints, 1))
    geo.setAttribute('paintZone', new T.Uint8BufferAttribute(this.zones, 2))
    geo.setIndex(this.tri)
    geo.computeVertexNormals()
    const target = geo.attributes.normal
    for (const [offset, original] of this.normals) {
      for (let i = 0; i < original.count; i++) {
        target.setXYZ(offset + i, original.getX(i), original.getY(i), original.getZ(i))
      }
    }
    return geo
  }
}
