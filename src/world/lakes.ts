import * as T from 'three'
import layout from '../../data/campus_layout.json'
import roads from '../../data/roads.json'
import buildings from '../../data/buildings.json'
import cfg from '../../data/waterfront.json'
import { AnimeGrassMaterial, AnimeWaterMaterial } from '../shaders/materials'
import { Batch, paint, randomSequence, type Point } from './outdoorsGeometry'
import { detailsMap } from './outdoorsProps'
import { bankLeaves, willow, fringe } from './lakesPlants'
import { planLakes, type LakePlan, type Shore } from './lakesPlan'
import { lakePavilion } from './lakePavilion'

const stone = 0xe3dacf,
  ivory = 0xfff4e1,
  granite = 0xb7b2a6
const wood = 0x9d4838,
  bronze = 0x794333,
  brass = 0xe5bb69
const { deckY, surfaceY } = cfg

function mesh(parent: T.Object3D, name: string, geo: T.BufferGeometry, material: T.Material, cast = true) {
  const o = new T.Mesh(geo, material)
  o.name = name
  o.castShadow = cast
  o.receiveShadow = true
  parent.add(o)
  return o
}

function woodGrain() {
  return paint(512, 512, (c) => {
    const random = randomSequence(486)
    for (let i = 0; i < 16; i++) {
      const y = i * 32
      c.fillStyle = ['#bd7661', '#bb7861', '#ca866a', '#c2836a', '#b8785b'][Math.floor(random() * 5)]
      c.fillRect(0, y, 512, 32)
      c.fillStyle = '#704839'
      c.fillRect(0, y, 512, 2)
      c.fillStyle = '#fdc994'
      c.fillRect(0, y + 2, 512, 1.2)
      for (let j = 0; j < 78; j++) {
        c.fillStyle = j % 3 ? '#ffe2a625' : '#682e2123'
        c.fillRect(512 * random(), y + 3 + 26 * random(), 70 * random() + 9, random() * 1.6)
      }
      const seam = (i % 2) * 256
      c.fillStyle = '#805842'
      c.fillRect(seam, y + 1, 2, 32)
      for (const dx of [-8, 8])
        for (const dy of [9, 24]) {
          c.beginPath()
          c.arc((seam + dx + 512) % 512, y + dy, 1.65, 0, 2 * Math.PI)
          c.fill()
        }
    }
  })
}

// Plane UVs alone do not show the drop between the land, bridge underside and the actual water.
// Cut the two lake outlines out of the terrain, leaving its original world-aligned texture scale.
function groundAround(lakes: Shore[]) {
  const rect = ({ x, z, w, d }: Pick<Shore, 'x' | 'z' | 'w' | 'd'>) => {
    const shape = new T.Shape()
    shape.moveTo(x - w / 2, -z + d / 2)
    shape.lineTo(x + w / 2, -z + d / 2)
    shape.lineTo(x + w / 2, -z - d / 2)
    shape.lineTo(x - w / 2, -z - d / 2)
    shape.closePath()
    return shape
  }
  const ground = rect({ x: 0, z: 0, w: 1560, d: 1560 })
  ground.holes = lakes.map(rect)
  const g = new T.ShapeGeometry(ground)
  const uv = g.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1560 + 0.5, uv.getY(i) / 1560 + 0.5)
  return g.rotateX(-Math.PI / 2)
}

function flowerBox(solids: Batch, flowers: Batch, origin: Point, alongX: boolean, random: () => number) {
  const at = (x: number, y: number, z: number): Point => [
    origin[0] + (alongX ? x : z),
    origin[1] + y,
    origin[2] + (alongX ? z : x),
  ]
  const size = (w: number, h: number, d: number): Point => (alongX ? [w, h, d] : [d, h, w])
  solids.box(0xc37952, at(0, 0, 0), size(1.24, 0.24, 0.27))
  solids.box(0xe49c66, at(0, 0.11, 0), size(1.31, 0.044, 0.32))
  for (const k of [-1, 1]) solids.box(bronze, at(k * 0.46, -0.09, 0), size(0.055, 0.34, 0.32))
  for (let j = 0; j < 5; j++) {
    const cx = (j - 2) * 0.245
    const u = (300 + 356 * (j % 2)) / 1024,
      v = 1 - (436 + 284 * Math.floor(random() * 2)) / 1024
    const coords = [u, v - 0.254, u + 0.335, v - 0.254, u + 0.335, v, u, v]
    for (const angle of [0.26, -0.49]) {
      const h = 0.46 + random() * 0.13
      flowers.quad(
        0xffffff,
        at(cx - 0.22, 0.087, -angle * 0.2),
        at(cx + 0.22, 0.087, angle * 0.2),
        at(cx + 0.22, h, angle * 0.24),
        at(cx - 0.22, h, -angle * 0.24),
        coords
      )
    }
  }
}

function timberBridge(group: T.Group, plan: LakePlan, solid: T.Material) {
  const body = new Batch(),
    glass = new Batch(),
    planks = new Batch(),
    flowers = new Batch()
  const random = randomSequence(890)
  // The four arms butt up to the square. The outer segments alternate dark and light board grain.
  for (const [i, a] of plan.arms.entries()) {
    const { x, z, w, d, top } = a
    const l = x - w / 2,
      r = x + w / 2,
      n = z - d / 2,
      s = z + d / 2
    body.box(granite, [x, top - 0.168, z], [w, 0.314, d])
    const u = w / 3.2,
      v = d / 3.2
    planks.ground(0xffffff, l, n, r, s, top, w > d ? [0, 0, u, 0, u, v, 0, v] : [0, 0, 0, u, v, u, v, 0])
    if (i === 0) {
      for (const side of [-1, 1])
        for (const edge of [-1, 1]) {
          body.box(
            0xb59980,
            [x + side * (w / 2 - 0.6), top - 0.52, z + edge * (d / 2 - 0.6)],
            [0.65, 0.76, 0.65]
          )
        }
      continue
    }
    const length = Math.max(w, d),
      count = Math.ceil(length / 5)
    for (let k = 0; k < count; k++) {
      const offset = ((k + 0.5) / count - 0.5) * length
      for (const sign of [-1, 1]) {
        body.box(
          granite,
          [
            x + (w > d ? offset : sign * (w * 0.5 - 0.4)),
            top - 0.52,
            z + (w > d ? sign * (d * 0.5 - 0.4) : offset),
          ],
          [0.43, 0.78, 0.43]
        )
      }
    }
  }
  // Brick-red timber rails with glazed insets and flower baskets in the shore photo.
  const pillars = new Set<string>()
  for (const e of plan.edges) {
    const horizontal = e.axis === 'x'
    const at = (v: number, h: number, lateral = 0): Point =>
      horizontal ? [v, deckY + h, e.across + e.side * lateral] : [e.across + e.side * lateral, deckY + h, v]
    const dims = (length: number, h: number, w: number): Point =>
      horizontal ? [length, h, w] : [w, h, length]
    const len = e.end - e.start,
      mid = (e.end + e.start) / 2
    body.box(bronze, at(mid, 0.084), dims(len, 0.168, 0.144))
    // Long timber capping and fine horizontal cables run along all four
    // approaches. Leave their rail ends clear at the crossing.
    body.box(wood, at(mid, 0.952), dims(len, 0.177, 0.155))
    body.box(0xd8815b, at(mid, 1.056), dims(len, 0.033, 0.19))
    body.box(bronze, at(mid, 0.854), dims(len, 0.026, 0.161))
    for (const y of [0.29, 0.43, 0.57, 0.71]) body.box(0x8e9796, at(mid, y), dims(len, 0.012, 0.012))
    const n = Math.ceil(len / cfg.lanxi.panelSpacing)
    for (let i = 0; i <= n; i++) {
      const t = e.start + (len * i) / n
      const end = i === 0 || i === n
      const w = end ? 0.14 : 0.065
      // Adjacent arms share a single corner post instead of coplanar brass caps.
      const offset = Math.sign(plan.square[e.axis] - t) * 0.084
      const post = at(t + (end ? offset : 0), 0.55)
      const key = post[0].toFixed(3) + '/' + post[2].toFixed(3)
      if (!pillars.has(key)) {
        body.box(wood, post, dims(w, 1.1, w))
        body.box(brass, [post[0], deckY + 1.101, post[2]], dims(w + 0.022, 0.032, w + 0.022))
        pillars.add(key)
      }
      if (!i) continue
      const t0 = t - len / n + 0.047,
        t1 = t - 0.047
      glass.quad(0x79c9bd, at(t0, 0.2, 0.02), at(t1, 0.2, 0.02), at(t1, 0.84, 0.02), at(t0, 0.84, 0.02))
      if (i % 2 && len > 4) {
        const center = (t0 + t1) / 2
        body.box(0x405453, at(center, 0.092, -0.074), dims(0.238, 0.098, 0.024))
        body.box(0xffefd4, at(center, 0.092, -0.091), dims(0.16, 0.05, 0.013))
      }
    }
    const baskets = Math.max(1, Math.round(len / cfg.lanxi.planterSpacing))
    for (let j = 0; j < baskets; j++)
      flowerBox(body, flowers, at(e.start + (len * (j + 0.5)) / baskets, 0.87, 0.155), horizontal, random)
  }
  mesh(group, 'ENV_LanxiBridge', body.finish(), solid)
  mesh(group, 'ENV_LanxiBoards', planks.finish(), new T.MeshLambertMaterial({ map: woodGrain() }), false)
  mesh(
    group,
    'ENV_LanxiPanels',
    glass.finish(),
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
    false
  )
  mesh(
    group,
    'ENV_Baskets',
    flowers.finish(),
    new T.MeshLambertMaterial({ map: detailsMap(), side: T.DoubleSide, alphaTest: 0.45 }),
    false
  )
}

function marbleBridge(group: T.Group, plan: LakePlan, solid: T.Material) {
  const b = new Batch()
  const { arch, steps, height } = plan
  const { span } = cfg.yixian
  // The arch intrados is a true opening. Each tread sits on the continuous curved stone shell.
  const underside = (x: number) =>
    surfaceY - 0.1 + Math.max(0, 1 - ((x - arch.x) / (span * 0.31)) ** 2) * 2.25
  const n = arch.z - arch.d / 2,
    s = arch.z + arch.d / 2
  for (const [i, step] of steps.entries()) {
    const { x, w, top: y } = step,
      l = x - w / 2,
      r = x + w / 2
    const bottomL = underside(l),
      bottomR = underside(r)
    b.quad(granite, [l, bottomL, n], [r, bottomR, n], [r, bottomR, s], [l, bottomL, s])
    for (const side of [-1, 1]) {
      const z = arch.z + (side * arch.d) / 2
      const p = side > 0 ? l : r,
        q = side > 0 ? r : l
      const a = underside(p),
        c = underside(q)
      b.quad(0xbeb9b3, [p, a, z], [q, c, z], [q, y - 0.075, z], [p, y - 0.075, z])
      b.quad(
        0xe8ddd0,
        [p, a, z + 0.006 * side],
        [q, c, z + 0.006 * side],
        [q, c + 0.135, z + 0.006 * side],
        [p, a + 0.135, z + 0.006 * side]
      )
    }
    b.box(stone, [x, y - 0.05, arch.z], [w, 0.1, arch.d + 0.09])
    if (i > 0 && i < steps.length - 1) {
      const h = Math.abs(y - steps[i - 1].top)
      if (h > 0.09)
        b.box(0xb5a79b, [l, Math.min(y, steps[i - 1].top) + h / 2, arch.z], [0.02, h, arch.d - 0.2])
    }
  }
  const rail = (start: number, end: number, z: number, count: number) => {
    for (let i = 0; i <= count; i++) {
      const x = start + ((end - start) * i) / count,
        y = height(x)
      if ((i % 3 === 0 || i === count) && (i !== 0 || start === arch.x - arch.w / 2)) {
        b.box(stone, [x, y + 0.488, z], [0.19, 1.237, 0.21])
        b.box(ivory, [x, y + 1.093, z], [0.244, 0.106, 0.254])
        b.box(0xf1e9df, [x, y + 1.168, z], [0.184, 0.066, 0.184])
      }
      if (!i) continue
      const x0 = x - (end - start) / count
      for (const [dy, w, color] of [
        [0.848, 0.125, ivory],
        [0.144, 0.253, stone],
        [0.542, 0.068, ivory],
      ]) {
        b.beam(color, [x0, height(x0) + dy, z], [x, y + dy, z], w, 0)
      }
      // The balustrade has a recessed stone panel below an open slot.
      const base = height(x0)
      for (const side of [-1, 1]) {
        const zz = z + side * 0.063
        const a = side > 0 ? x0 : x,
          d = side > 0 ? x : x0
        b.quad(
          0xe1ded2,
          [a, height(a) + 0.22, zz],
          [d, height(d) + 0.22, zz],
          [d, height(d) + 0.54, zz],
          [a, height(a) + 0.54, zz]
        )
      }
      if (i % 3 === 2) b.box(stone, [(x + x0) / 2, (y + base) / 2 + 0.68, z], [0.126, 0.239, 0.12])
    }
  }
  for (const side of [-1, 1]) {
    const zz = arch.z + side * (arch.d / 2 - 0.114)
    const left = arch.x - span / 2,
      right = arch.x + span / 2
    rail(arch.x - arch.w / 2, left, zz, 21)
    rail(left, right, zz, 36)
    rail(right, arch.x + arch.w / 2, zz, 21)
  }
  const pavilion = lakePavilion(b, plan.pavilion)
  mesh(group, 'ENV_YixianPavilion', pavilion.geometry, new T.MeshLambertMaterial({ map: pavilion.map }))
  mesh(group, 'ENV_YixianArch', b.finish(), solid)
}

function shore(
  group: T.Group,
  lake: Shore,
  opening: number,
  solid: T.Material,
  leafMat: T.Material,
  trees: number[][]
) {
  const b = new Batch()
  const { x, z, w, d } = lake
  for (const s of [-1, 1]) {
    for (const [dx, dz, l, h] of [
      [0, (s * d) / 2, w, 0.19],
      [(s * w) / 2, 0, 0.19, d],
    ]) {
      b.box(0xa39077, [x + dx, -0.36, z + dz], [l, 0.8, h])
      b.box(stone, [x + dx, 0.056, z + dz], [l + 0.066, 0.09, h + 0.066])
    }
  }
  const leaves = new Batch()
  fringe(b, leaves, lake, opening, surfaceY)
  willow(b, leaves, trees)
  mesh(group, 'ENV_Willow', leaves.finish(), leafMat)
  mesh(group, 'ENV_Bank', b.finish(), solid)
}
function water(scene: T.Scene, lake: Shore, plan: LakePlan, sky: T.Texture) {
  const { x, z, w, d } = lake
  const plane = new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2)
  const nearest = buildings
    .map((b) => {
      const dx = b.position[0],
        dz = b.position[2],
        hw = (b.rotation ? b.width : b.length) / 2,
        hd = (b.rotation ? b.length : b.width) / 2
      const gap = Math.hypot(
        Math.max(0, Math.abs(dx - x) - hw - w / 2),
        Math.max(0, Math.abs(dz - z) - hd - d / 2)
      )
      return {
        gap,
        rect: new T.Vector4(dx, dz, hw, hd),
        tint: new T.Vector4(...new T.Color(b.wall).toArray(), b.height),
      }
    })
    .sort((a, b) => a.gap - b.gap)
    .slice(0, 4)
  const crossings =
    lake === plan.lanxi
      ? new T.Vector4(plan.main.x, plan.cross.z, plan.main.w / 2, plan.cross.d / 2)
      : new T.Vector4(10000, plan.arch.z, 0, plan.arch.d / 2)
  const mat = AnimeWaterMaterial(
    sky,
    new T.Vector4(x, z, w / 2, d / 2),
    crossings,
    nearest.map((o) => o.rect),
    nearest.map((o) => o.tint)
  )
  return mesh(scene, 'ENV_Lake', plane, mat, false).position.set(x, surfaceY, z)
}

export function waterfront(scene: T.Scene, sky: T.Texture) {
  const plan = planLakes(layout.lakes, roads, cfg)
  const solid = new T.MeshLambertMaterial({ vertexColors: true })
  const lanxi = new T.Group(),
    yixian = new T.Group()
  scene.add(lanxi, yixian)
  mesh(scene, 'ENV_Grass', groundAround([plan.lanxi, plan.yixian]), AnimeGrassMaterial(), false)
  timberBridge(lanxi, plan, solid)
  marbleBridge(yixian, plan, solid)
  water(scene, plan.lanxi, plan, sky)
  water(scene, plan.yixian, plan, sky)
  const leaves = bankLeaves()
  shore(lanxi, plan.lanxi, plan.cross.z, solid, leaves, cfg.lanxi.willows)
  shore(yixian, plan.yixian, plan.arch.z, solid, leaves, cfg.yixian.willows)
  function update(cam: T.Camera, low: boolean, inside = false) {
    const near = (l: Shore) =>
      Math.hypot(cam.position.x - l.x, cam.position.z - l.z) < (low ? 108 : 168) + Math.max(l.w, l.d) / 2
    lanxi.visible = !inside && near(plan.lanxi)
    yixian.visible = !inside && near(plan.yixian)
  }
  const { court, seats } = plan.pavilion
  const benches = seats.map(({ x, z }) => ({
    x,
    z,
    y: court.top + 0.45,
    yaw: Math.atan2(x - court.x, z - court.z),
  }))
  return { boxes: plan.boxes, seats: benches, update }
}
