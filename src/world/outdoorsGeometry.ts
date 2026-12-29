import {
  BufferGeometry,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three'

export type Point = [number, number, number]
export interface Footprint {
  x: number
  z: number
  w: number
  d: number
}
export interface Solid extends Footprint {
  y: number
  h: number
}
export interface Placement {
  x: number
  z: number
  rotation: number
}

export function randomSequence(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
}

export function paint(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 4
  return texture
}

// Make a single indexed, vertex-painted prototype. Only the prototype is tessellated.
const cube = new BoxGeometry()
const pipes = new Map<number, CylinderGeometry>()
const up = new Vector3(0, 1, 0)
const tint = new Color()
const point = new Vector3()
const normal = new Vector3()
const edge = new Vector3()

export class Batch {
  private vertices: number[] = []
  private indices: number[] = []
  private colors: number[] = []
  private normals: number[] = []
  private uvs: number[] = []

  private addVertex(x: number, y: number, z: number, u: number, v: number, shade: number) {
    this.vertices.push(x, y, z)
    this.normals.push(normal.x, normal.y, normal.z)
    this.colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
    this.uvs.push(u, v)
  }

  add(geo: BufferGeometry, color: number, pos: Point, scale: Point = [1, 1, 1], q = new Quaternion()) {
    const matrix = new Matrix4().compose(new Vector3(...pos), q, new Vector3(...scale))
    const offset = this.vertices.length / 3
    const { position: p, normal: n, uv } = geo.attributes
    tint.setHex(color)
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i).applyMatrix4(matrix)
      normal.fromBufferAttribute(n, i).applyQuaternion(q)
      // Baked contact gradient on feet and bases.
      const ao = 0.83 + 0.17 * Math.min(1, Math.max(0, point.y * 3))
      this.addVertex(point.x, point.y, point.z, uv.getX(i), uv.getY(i), ao)
    }
    if (geo.index) {
      for (const i of geo.index.array) this.indices.push(offset + i)
    } else {
      for (let i = 0; i < p.count; i++) this.indices.push(offset + i)
    }
  }

  box(color: number, center: Point, size: Point, q?: Quaternion) {
    this.add(cube, color, center, size, q)
  }

  beam(color: number, a: Point, b: Point, width: number, sides = 8) {
    const axis = new Vector3(...b).sub(new Vector3(...a))
    const length = axis.length()
    const rotation = new Quaternion().setFromUnitVectors(up, axis.normalize())
    if (sides && !pipes.has(sides)) pipes.set(sides, new CylinderGeometry(0.5, 0.5, 1, sides))
    this.add(
      sides ? pipes.get(sides)! : cube,
      color,
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      [width, length, width],
      rotation
    )
  }

  quad(color: number, a: Point, b: Point, c: Point, d: Point, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    const offset = this.vertices.length / 3
    point.set(...a)
    normal
      .set(...b)
      .sub(point)
      .cross(edge.set(...d).sub(point))
      .normalize()
    tint.setHex(color)
    this.addVertex(...a, uv[0], uv[1], 1)
    this.addVertex(...b, uv[2], uv[3], 1)
    this.addVertex(...c, uv[4], uv[5], 1)
    this.addVertex(...d, uv[6], uv[7], 1)
    this.indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
  }

  ground(color: number, x0: number, z0: number, x1: number, z1: number, y: number, uv?: number[]) {
    this.quad(color, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], uv)
  }

  finish() {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(this.vertices, 3))
    geo.setAttribute('normal', new Float32BufferAttribute(this.normals, 3))
    geo.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geo.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2))
    geo.setIndex(this.indices)
    return geo
  }
}

export function footprint({ x, z, rotation }: Placement, w: number, h: number, d: number): Solid {
  const c = Math.abs(Math.cos(rotation))
  const s = Math.abs(Math.sin(rotation))
  return { x, y: h / 2, z, h, w: c * w + s * d, d: s * w + c * d }
}

export function offset({ x, z, rotation }: Placement, dx: number, dz: number) {
  const c = Math.cos(rotation)
  const s = Math.sin(rotation)
  return { x: x + dx * c + dz * s, z: z + dz * c - dx * s, rotation }
}
