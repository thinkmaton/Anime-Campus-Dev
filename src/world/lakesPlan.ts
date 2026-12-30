import type { Box } from '../player/physics'
import type { Footprint } from './outdoorsGeometry'
import type settings from '../../data/waterfront.json'

export type Shore = Footprint & { name: string }
type Road = Footprint & { type: string; id?: string }
export type BridgeEdge = { axis: 'x' | 'z'; start: number; end: number; across: number; side: number }
export type Surface = Footprint & { top: number }

const minX = (r: Footprint) => r.x - r.w / 2
const maxX = (r: Footprint) => r.x + r.w / 2
const minZ = (r: Footprint) => r.z - r.d / 2
const maxZ = (r: Footprint) => r.z + r.d / 2

/** One shared set of rectangles drives the bridge mesh, rail gaps and walkable surfaces.
 * Cutting the water into strips rather than a single solid keeps all four approaches open. */
export function planLakes(lakes: Shore[], roads: Road[], cfg: typeof settings) {
  const findLake = (name: string) => {
    const lake = lakes.find((l) => l.name === name)
    if (!lake) throw Error('未找到湖泊 ' + name)
    return lake
  }
  const deck = (id: string) => {
    const r = roads.find((r) => r.type === 'bridge' && r.id === id)
    if (!r) throw Error('未找到桥面 ' + id)
    return r
  }
  const lanxi = findLake(cfg.lanxi.lake),
    yixian = findLake(cfg.yixian.lake)
  const main = deck(cfg.lanxi.main),
    cross = deck(cfg.lanxi.cross),
    square = deck(cfg.lanxi.platform)
  const arch = deck(cfg.yixian.arch)
  const { deckY } = cfg
  const boxes: Box[] = []
  const edges: BridgeEdge[] = [],
    arms: Surface[] = [],
    steps: Surface[] = []
  const water = (x0: number, x1: number, z0: number, z1: number) => {
    if (x1 > x0 && z1 > z0)
      boxes.push({ x: (x0 + x1) / 2, y: 2, z: (z0 + z1) / 2, w: x1 - x0, h: 4, d: z1 - z0, water: true })
  }
  const slab = (list: Surface[], x0: number, x1: number, z0: number, z1: number, top = deckY) => {
    const dims = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 }
    list.push({ ...dims, top })
    boxes.push({ ...dims, y: top / 2, h: top })
  }
  const rail = (axis: 'x' | 'z', start: number, end: number, across: number, side: number) => {
    edges.push({ axis, start, end, across, side })
    const mid = (start + end) * 0.5,
      length = end - start
    const dims =
      axis === 'x' ? { x: mid, z: across, w: length, d: 0.14 } : { x: across, z: mid, w: 0.14, d: length }
    boxes.push({ ...dims, y: 0.62, h: 1.24 })
  }
  slab(arms, minX(square), maxX(square), minZ(square), maxZ(square))
  for (const sign of [-1, 1]) {
    const range = (a: Footprint, b: Footprint, axis: 'x' | 'z') => {
      const low = axis === 'x' ? minX : minZ,
        high = axis === 'x' ? maxX : maxZ
      return sign < 0 ? [low(a), low(b)] : [high(b), high(a)]
    }
    const [x0, x1] = range(lanxi, square, 'x'),
      [z0, z1] = range(lanxi, square, 'z')
    const [sx0, sx1] = range(square, main, 'x'),
      [sz0, sz1] = range(square, cross, 'z')
    slab(arms, x0, x1, minZ(cross), maxZ(cross))
    slab(arms, minX(main), maxX(main), z0, z1)
    water(minX(lanxi), minX(main), z0, z1)
    water(maxX(main), maxX(lanxi), z0, z1)
    water(minX(lanxi), minX(square), sz0, sz1)
    water(maxX(square), maxX(lanxi), sz0, sz1)
    for (const s of [-1, 1]) {
      rail('x', x0, x1, cross.z + s * (cross.d / 2 - 0.084), s)
      rail('z', z0, z1, main.x + s * (main.w / 2 - 0.084), s)
      rail('x', sx0, sx1, square.z + s * (square.d / 2 - 0.084), s)
      rail('z', sz0, sz1, square.x + s * (square.w / 2 - 0.084), s)
    }
  }

  // A walkable lakeside pavilion on the pool side of Yixian Lake. Its
  // exact siting and scale are gameplay estimates, not a measured plan.
  const west = minX(yixian)
  const court = { x: west + 8.3, z: yixian.z - 2.5, w: 6.4, d: 6.4, top: deckY }
  const link = { x: (west + minX(court)) / 2, z: court.z, w: minX(court) - west, d: 2.56, top: deckY }
  water(west, maxX(yixian), minZ(yixian), minZ(arch))
  water(west, maxX(yixian), maxZ(arch), minZ(court))
  water(west, minX(court), minZ(court), minZ(link))
  water(west, minX(court), maxZ(link), maxZ(court))
  water(maxX(court), maxX(yixian), minZ(court), maxZ(court))
  water(west, maxX(yixian), maxZ(court), maxZ(yixian))

  const rails: Footprint[] = []
  const columns: Footprint[] = []
  const seats: Footprint[] = [{ x: court.x + 2.62, z: court.z, w: 0.4, d: 4.64 }]
  const low = minZ(court) + 0.12,
    high = maxZ(court) - 0.12
  const left = minX(court) + 0.12,
    right = maxX(court) - 0.12
  rails.push({ x: right, z: court.z, w: 0.18, d: high - low })
  for (const side of [-1, 1]) {
    const start = side < 0 ? low : maxZ(link) - 0.12
    const end = side < 0 ? minZ(link) + 0.12 : high
    rails.push(
      { x: left, z: (start + end) / 2, w: 0.18, d: end - start },
      { x: court.x, z: side < 0 ? low : high, w: right - left, d: 0.18 },
      { x: link.x + 0.06, z: court.z + side * (link.d / 2 - 0.12), w: link.w + 0.12, d: 0.18 }
    )
    seats.push({ x: court.x, z: court.z + side * 2.62, w: 4.64, d: 0.4 })
    for (const dir of [-1, 1])
      columns.push({ x: court.x + dir * 2.04, z: court.z + side * 2.04, w: 0.52, d: 0.52 })
  }
  for (const surface of [court, link]) boxes.push({ ...surface, y: deckY / 2, h: deckY })
  for (const [fixtures, h] of [
    [rails, 1.05],
    [columns, 3.48],
    [seats, 0.45],
  ] as const)
    for (const fixture of fixtures) boxes.push({ ...fixture, y: deckY + h / 2, h })
  const pavilion = { court, link, rails, columns, seats }
  const { span, rise, stairs } = cfg.yixian
  const height = (x: number) =>
    deckY + rise * (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.abs(x - arch.x) / (span * 0.5))))
  const cuts = [
    minX(arch),
    ...Array.from({ length: stairs + 1 }, (_, i) => arch.x - span / 2 + (i * span) / stairs),
    maxX(arch),
  ]
  for (let i = 1; i < cuts.length; i++) {
    const start = cuts[i - 1],
      end = cuts[i]
    slab(steps, start, end, minZ(arch), maxZ(arch), height((start + end) / 2))
  }
  for (const [x, z, size] of [...cfg.lanxi.willows, ...cfg.yixian.willows])
    boxes.push({ x, z, w: size * 0.47, d: size * 0.47, h: 2.8 * size, y: 1.4 * size })
  return { lanxi, yixian, main, cross, square, arch, arms, edges, steps, boxes, height, pavilion }
}
export type LakePlan = ReturnType<typeof planLakes>
