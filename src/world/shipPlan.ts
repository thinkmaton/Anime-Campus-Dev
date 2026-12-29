import type { Box } from '../player/physics'
import type ship from '../../data/ship.json'
type Config = typeof ship
type Rect = { x: number; z: number; w: number; d: number }
const sq = (n: number) => n * n

/** Hull stations are shared by the physical deck and visible timber strakes. */
export function station(c: Config, t: number) {
  const bow = Math.min(1, Math.max(0, (t - 0.46) / 0.54))
  const stern = Math.max(0, 1 - t / 0.4)
  const radius = c.w * 0.5 * (1 - 0.954 * bow ** 1.84 - 0.176 * stern ** 2)
  const rail = c.deckY + 0.16 + 0.95 * bow ** 2 + 1.16 * stern ** 4
  return { z: c.z + (t - 0.5) * c.d, radius, rail }
}

/** Cut a footprint out of a water blocker. Keep every remaining rectangle solid.
 * A low deck placed over the original wall would block the boarding stairs. */
function cut(boxes: Box[], slot: Rect) {
  const left = slot.x - slot.w / 2,
    right = slot.x + slot.w / 2,
    top = slot.z - slot.d / 2,
    bottom = slot.z + slot.d / 2
  const add = (a: number, b: number, c: number, d: number, original: Box) => {
    if (b - a > 1e-6 && d - c > 1e-6)
      boxes.push({ x: (a + b) / 2, z: (c + d) / 2, w: b - a, d: d - c, h: original.h, y: original.y })
  }
  for (let i = boxes.length - 1; i >= 0; i--) {
    const box = boxes[i]
    if (box.h !== 4 || box.y !== 2) continue
    const x0 = box.x - box.w / 2,
      x1 = box.x + box.w / 2,
      z0 = box.z - box.d / 2,
      z1 = box.z + box.d / 2
    if (x1 <= left || x0 >= right || z1 <= top || z0 >= bottom) continue
    boxes.splice(i, 1)
    add(x0, x1, z0, Math.min(top, z1), box)
    add(x0, x1, Math.max(bottom, z0), z1, box)
    add(x0, Math.min(left, x1), Math.max(z0, top), Math.min(z1, bottom), box)
    add(Math.max(right, x0), x1, Math.max(z0, top), Math.min(z1, bottom), box)
  }
}

export function layoutShip(c: Config, waterBoxes: Box[]) {
  const { x, z, w, d, entryX, shoreZ, deckY, walkWidth, landingZ } = c
  const shore = { x, z: shoreZ + 4, w: 20, d: 11 }
  const end = landingZ + walkWidth / 2
  const stairs = Array.from({ length: c.steps }, (_, i) => {
    const depth = (shoreZ - end) / c.steps
    const height = (deckY * (i + 1)) / c.steps
    return { x: entryX, z: shoreZ - (i + 0.5) * depth, w: walkWidth, d: depth, h: height, y: height * 0.5 }
  })
  const landingLeft = entryX - walkWidth * 0.5
  const landing = {
    x: (landingLeft + x) / 2,
    z: landingZ,
    w: x - landingLeft,
    d: walkWidth,
    y: deckY * 0.5,
    h: deckY,
  }
  const stations = Array.from({ length: 55 }, (_, i) => station(c, i / 54))
  const masts = [-0.32, -0.09, 0.214].map((v, i) => ({
    x,
    z: z + v * d,
    h: [3.6, 8.15, 7.16][i],
    r: [0.08, 0.13, 0.11][i],
  }))
  const boxes: Box[] = []
  const rail = (x: number, z: number, w: number, d: number, foot = deckY, h = 1.15) =>
    boxes.push({ x, z, w, d, y: foot + h * 0.5, h })
  const deck = { x, z, w, d, h: deckY, y: deckY * 0.5 }
  for (const zone of [deck, landing, { x: entryX, z: (end + shoreZ) / 2, w: walkWidth, d: shoreZ - end }])
    cut(waterBoxes, zone)
  boxes.push(deck, landing, ...stairs)
  for (let j = 1; j < stations.length; j++) {
    const a = stations[j - 1],
      b = stations[j],
      center = (a.z + b.z) * 0.5
    const width = Math.min(a.radius, b.radius)
    // The lipped inner hull is intentionally solid up to deck height.
    for (const side of [-1, 1]) {
      if (side === -1 && Math.abs(center - landingZ) < walkWidth * 0.5) continue
      const inner = width - 0.078,
        outer = w / 2 + 0.05
      rail(x + (side * (inner + outer)) / 2, center, outer - inner, b.z - a.z, 0, deckY + 1.13)
    }
  }
  rail(x, z - d / 2, w, 0.19)
  rail(x, z + d / 2, 0.4, 0.25)
  for (const mast of masts) rail(mast.x, mast.z, mast.r * 2, mast.r * 2, deckY, mast.h)
  const insideX = entryX + walkWidth * 0.5
  rail(landingLeft, (end + shoreZ) / 2 - walkWidth / 2, 0.12, shoreZ - end + walkWidth, 0, deckY + 1.1)
  rail(insideX, (end + shoreZ) / 2, 0.12, shoreZ - end, 0, deckY + 1.1)
  rail((landingLeft + x - w * 0.47) / 2, landingZ - walkWidth / 2, x - w * 0.47 - landingLeft, 0.14)
  rail((insideX + x - w * 0.4) / 2, end, x - w * 0.4 - insideX, 0.14)
  const shoreChains = [
    [x - 8.7, landingLeft - 0.09],
    [insideX + 0.11, x + 7.3],
  ]
  for (const [l, r] of shoreChains) rail((l + r) * 0.5, shoreZ + 0.29, r - l, 0.19, 0, 0.86)
  const contains = (px: number, pz: number) =>
    (Math.abs(px - x) < w / 2 + 3.8 && pz >= z - d / 2 && pz < shoreZ + 2.5) ||
    sq(px - x) + sq(pz - shoreZ) < sq(10.8)
  return { shore, stairs, landing, shoreChains, stations, masts, boxes, contains }
}
