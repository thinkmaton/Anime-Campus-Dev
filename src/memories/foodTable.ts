import * as T from 'three'
import { canvasMap, rng } from '../engine/assets'
import { Batch, type Point } from '../world/outdoorsGeometry'
import { foodAtlas, swatch } from './foodPaint'

const cube = new T.BoxGeometry()
// Every viewpoint in these scenes is above the tables. Omit the underside
// of horizontal boxes while keeping complete geometry on tilted food.
const openBase = cube.clone()
openBase.setIndex(Array.from(cube.index!.array).filter((i) => cube.attributes.normal.getY(i) > -0.9))
const yAxis = new T.Vector3(0, 1, 0)
const up = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2)
export const turn = (yaw: number, pitch = 0, roll = 0) =>
  new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ'))
export const white = 0xffffff,
  cream = 0xfff7d9,
  rim = 0xe2e7df,
  ink = 0x36303a

// Coordinates are relative to the top of one table. Each complete table has
// one vertex-coloured atlas batch and one baked patterned tablecloth.
export class Spread {
  readonly random = rng(114514)
  private batch = new Batch()
  private tiles: number[] = []
  private shadows: number[][] = []
  private pebble!: T.SphereGeometry
  private oval!: T.SphereGeometry
  n!: number
  low!: boolean
  constructor(low: boolean) {
    this.detail(low)
  }
  detail(low: boolean) {
    this.low = low
    this.n = low ? 14 : 24
    this.pebble = new T.SphereGeometry(1, low ? 5 : 7, low ? 3 : 4)
    this.oval = new T.SphereGeometry(1, low ? 7 : 10, low ? 5 : 7)
  }

  shape(geo: T.BufferGeometry, at: Point, scale: Point, color: number, tile = 0, rotation?: T.Quaternion) {
    this.batch.add(geo, color, at, scale, rotation)
    for (let i = 0; i < geo.attributes.uv.count; i++) this.tiles.push(tile)
  }
  box(at: Point, scale: Point, color: number, q?: T.Quaternion, tile = 0) {
    this.shape(q && (q.x || q.z) ? cube : openBase, at, scale, color, tile, q)
  }
  ovalAt(at: Point, scale: Point, color: number, tile = 0, q?: T.Quaternion, round = false) {
    this.shape(round ? this.oval : this.pebble, at, scale, color, tile, q)
  }
  // Profiles run from the bottom up the outside wall, then down the inner rim.
  lathe(x: number, z: number, path: number[][], color: number, tile = 0, n = this.n, yaw = 0) {
    const geo = new T.LatheGeometry(
      path.map(([a, b]) => new T.Vector2(a, b)),
      n
    )
    if (tile) {
      const uv = geo.attributes.uv
      const base = path[0][1],
        height = path[path.length - 1][1] - base
      if (height > 0)
        for (let i = 0; i < uv.count; i++) uv.setY(i, (path[i % path.length][1] - base) / height)
    }
    this.shape(geo, [x, 0, z], [1, 1, 1], color, tile, turn(yaw))
  }
  disc(x: number, z: number, y: number, r: number, color: number, tile = 0, n = this.n, arc = Math.PI * 2) {
    this.shape(new T.CircleGeometry(r, n, 0, arc), [x, y, z], [1, 1, 1], color, tile, up)
  }
  stick(a: Point, b: Point, radius: number, color: number) {
    const d = new T.Vector3(...b).sub(new T.Vector3(...a)),
      l = d.length()
    this.shape(
      new T.CylinderGeometry(radius, radius, l, 5),
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      [1, 1, 1],
      color,
      0,
      new T.Quaternion().setFromUnitVectors(yAxis, d.normalize())
    )
  }
  shadow(x: number, z: number, w: number, d = w, rectangle = false) {
    this.shadows.push([x, z, w, d, +rectangle])
  }

  finish(parent: T.Group, offset: number, material: T.Material, low: boolean) {
    const g = new T.Group()
    g.name = offset < 0 ? 'PROP_橙红桌布' : 'PROP_玫红桌布'
    g.position.set(offset, 0.76, 0)
    parent.add(g)
    const red = offset > 0,
      cloth = red ? 0xcc3950 : 0xe37441
    for (let i = 0; i < 10; i++) {
      const z = -2.88 + i * 0.64
      this.box([0, -0.035, z], [1.216, 0.06, 0.637], 0xca8150)
      for (const side of [-1, 1]) {
        const x = side * 0.52
        for (const dz of [-0.235, 0.235]) {
          this.box([x, -0.398, z + dz], [0.035, 0.716, 0.035], 0x86868b)
          if (!low) this.box([x, -0.738, z + dz], [0.041, 0.044, 0.041], 0x45434b)
        }
        if (!low) this.box([x, -0.507, z], [0.033, 0.029, 0.492], 0xa5a2a0)
        if (!low) this.box([side * 0.54, -0.133, z], [0.023, 0.143, 0.574], 0xac674a)
      }
      if (!low) this.box([0, -0.202, z], [1.103, 0.023, 0.574], 0x835c46)
    }
    // Loose edges of the two long sheets. Uneven folds catch the window light.
    for (const side of [-1, 1]) {
      const folds = low ? 54 : 123
      const points: T.Vector3[] = []
      for (let i = 0; i <= folds; i++) {
        const z = -3.2 + (i * 6.4) / folds,
          drape = 0.146 + 0.014 * Math.sin(i * 0.27) + 0.01 * this.random()
        points.push(
          new T.Vector3(0.61 * side, 0, z),
          new T.Vector3((0.636 + this.random() * 0.028) * side, -drape, z)
        )
      }
      const geo = new T.PlaneGeometry(1, 1, 1, folds)
      if (side < 0) points.reverse()
      // Reverse the order of pairs without flipping top and bottom.
      geo.setFromPoints(side > 0 ? points : points.map((_, i) => points[i ^ 1]))
      geo.computeVertexNormals()
      this.shape(geo, [0, 0, 0], [1, 1, 1], cloth)
      this.box([0, -0.074, side * 3.197], [1.22, 0.148, 0.006], cloth)
    }
    const geometry = this.batch.finish()
    const { uv, position, color } = geometry.attributes
    // Violet ambient occlusion along the underside of the dishes and on
    // the draped cloth. Retain the warm, baked highlights on upper faces.
    for (let i = 0; i < position.count; i++) {
      const h = position.getY(i)
      const a = h >= 0 ? 0.76 + 0.24 * Math.min(1, h * 16) : 0.97 - 0.29 * Math.min(1, -h * 6)
      color.setXYZ(i, color.getX(i) * a, color.getY(i) * a, color.getZ(i) * (0.12 + 0.88 * a))
    }
    for (let i = 0; i < uv.count; i++) {
      const tile = this.tiles[i]
      // Inset the atlas UVs by 1.6% to protect borders at glancing angles.
      uv.setXY(
        i,
        ((tile % 4) + 0.016 + uv.getX(i) * 0.968) / 4,
        (3 - Math.floor(tile / 4) + 0.016 + uv.getY(i) * 0.968) / 4
      )
    }
    const mesh = new T.Mesh(geometry, material)
    mesh.name = 'PROP_餐具与菜肴'
    g.add(mesh)
    const map = canvasMap(low ? 256 : 512, low ? 1024 : 2048, (c) => {
      const r = rng(red ? 120 : 241)
      const px = c.canvas.width / 1.22
      c.scale(px, c.canvas.height / 6.4)
      c.translate(0.61, 3.2)
      c.fillStyle = red ? '#e64c5e' : '#eb8554'
      c.fillRect(-0.61, -3.2, 1.22, 6.4)
      c.fillStyle = '#64352c55'
      for (let i = 1; i < 10; i++) c.fillRect(-0.61, -3.2 + 0.64 * i, 1.22, 0.006)
      c.fillRect(-0.003, -3.2, 0.006, 6.4)
      for (let i = 0; i < 152; i++) {
        c.save()
        c.translate(r() * 1.22 - 0.61, r() * 6.4 - 3.2)
        c.rotate(0.6 * r() - 0.3)
        c.fillStyle = i % 3 ? '#fffad623' : '#5e29401a'
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(0.12 * r(), 0.33 * r())
        c.lineTo(0.012 * r(), -0.4 * r())
        c.fill()
        c.restore()
      }
      for (const [x, z, w, d, box] of this.shadows) {
        c.save()
        c.translate(x, z)
        c.fillStyle = '#51233562'
        c.shadowColor = '#5b241ea8'
        c.shadowOffsetX = 0.016 * px
        c.shadowOffsetY = 0.012 * px
        c.shadowBlur = 0.029 * px
        if (box) c.fillRect(-w / 2, -d / 2, w, d)
        else {
          c.beginPath()
          c.ellipse(0, 0, w / 2, d / 2, 0, 0, 7)
          c.fill()
        }
        c.restore()
      }
    })
    const sheet = new T.Mesh(new T.PlaneGeometry(1.22, 6.4), new T.MeshLambertMaterial({ map }))
    sheet.quaternion.copy(up)
    sheet.name = 'PROP_桌布'
    g.add(sheet)
  }
}

export function tableMaterial(low: boolean) {
  return new T.MeshLambertMaterial({ map: foodAtlas(low), vertexColors: true, emissive: 0x170a04 })
}

// Narrow, nested paper bowls and lacquered metal serving bowls.
export function bowl(t: Spread, x: number, z: number, r: number, h: number, metal = false, count = 1) {
  t.shadow(x, z, 1.6 * r)
  const edge = h + (count - 1) * 0.006
  t.lathe(
    x,
    z,
    [
      [r * 0.57, 0.001],
      [r * 0.77, h * 0.25],
      [r, edge],
    ],
    metal ? white : cream,
    metal ? swatch.steel : 0
  )
  t.lathe(
    x,
    z,
    [
      [r, edge],
      [r - 0.007, edge],
      [r * 0.65, edge - h * 0.8],
    ],
    metal ? rim : cream
  )
  for (let i = 0; i < count; i += t.low ? 2 : 1) {
    const stop = edge - 0.006 * i
    t.lathe(
      x,
      z,
      [
        [r - i * 0.0015, stop - 0.004],
        [r + 0.002 - i * 0.0015, stop - 0.002],
        [r - 0.004 - i * 0.0015, stop + 0.001],
      ],
      metal ? rim : white,
      0,
      t.low ? 10 : 16
    )
  }
  t.disc(x, z, edge - h * 0.79, 0.67 * r, metal ? rim : cream)
}

// Two original drink designs. The red tea cans have crimped lips and pull tabs.
export function drinks(
  t: Spread,
  x: number,
  z: number,
  n: number,
  rows: number,
  type: 'milk' | 'cacao' | 'tea'
) {
  for (let i = 0; i < n; i++)
    for (let j = 0; j < rows; j++) {
      const a = x + (i - (n - 1) / 2) * 0.078 + 0.008 * t.random()
      const b = z + (j - (rows - 1) / 2) * 0.086 + 0.008 * t.random()
      t.shadow(a, b, 0.068, 0.069, type !== 'tea')
      const q = turn(0.26 * t.random() - 0.13)
      if (type !== 'tea') {
        t.box([a, 0.056, b], [0.061, 0.11, 0.067], white, q, swatch[type])
        t.box([a, 0.113, b], [0.061, 0.006, 0.067], cream, q)
        t.box([a, 0.119, b], [0.06, 0.008, 0.006], cream, q)
        if (!t.low) {
          t.box([a + 0.016, 0.117, b + 0.018], [0.02, 0.001, 0.014], 0xcbc3a5, q)
          t.box([a - 0.01, 0.117, b - 0.016], [0.032, 0.001, 0.007], 0x5b6b73, q)
        }
      } else {
        const n = t.low ? 8 : 14
        t.lathe(
          a,
          b,
          t.low
            ? [
                [0.032, 0],
                [0.032, 0.121],
              ]
            : [
                [0.026, 0.001],
                [0.033, 0.009],
                [0.033, 0.11],
                [0.028, 0.12],
              ],
          white,
          swatch.tea,
          n,
          1.55 + (t.random() - 0.5) * 1.45
        )
        if (!t.low)
          t.lathe(
            a,
            b,
            [
              [0.028, 0.117],
              [0.03, 0.121],
              [0.027, 0.123],
            ],
            0xf7f6ec,
            0,
            n
          )
        t.disc(a, b, 0.121, t.low ? 0.032 : 0.028, 0xb9b5ae, 0, n)
        if (!t.low) {
          t.ovalAt([a, 0.122, b + 0.009], [0.008, 0.001, 0.011], ink)
          t.ovalAt([a, 0.124, b - 0.004], [0.007, 0.0015, 0.013], rim)
          t.ovalAt([a, 0.125, b - 0.007], [0.004, 0.001, 0.005], 0x726975)
        }
      }
    }
}

export function sticks(t: Spread, x: number, z: number) {
  const side = x > 0 ? 1 : -1
  for (let i = 0; i < 3; i++) {
    const h = 0.004
    const a = i * 0.029
    for (const offset of [-0.005, 0.005]) {
      t.stick([x + a + offset, h, z - 0.095], [x + a + 0.017 * side + offset, h, z + 0.115], 0.003, 0xffd393)
    }
    t.box([x + a + 0.015 * side, h + 0.001, z + 0.054], [0.021, 0.006, 0.12], 0xffefdb, turn(0.08 * side))
    t.box([x + a + 0.015 * side, h + 0.005, z + 0.074], [0.016, 0.001, 0.031], 0xbe3c29, turn(0.08 * side))
  }
  t.shadow(x + 0.026, z, 0.059, 0.19, true)
  for (let i = 0; i < 3; i++) {
    const q = turn(t.random() - 0.5),
      at = z - 0.09 + i * 0.064
    t.box([x - 0.056, 0.002, at], [0.042, 0.004, 0.057], i === 1 ? 0x78bd54 : 0xfd7727, q)
    if (!t.low) {
      t.box([x - 0.056, 0.0045, at], [0.026, 0.001, 0.037], i === 1 ? 0x2b6934 : 0xc04e19, q)
      t.box([x - 0.056, 0.0055, at], [0.017, 0.001, 0.027], 0xfff4d4, q)
      t.box([x - 0.056, 0.0065, at], [0.005, 0.001, 0.019], 0x8f6534, q)
    }
  }
  t.box([x - 0.05, 0.008, z + 0.111], [0.063, 0.015, 0.05], 0x716975)
  t.box([x - 0.05, 0.016, z + 0.111], [0.054, 0.003, 0.042], 0x3b2426)
}
