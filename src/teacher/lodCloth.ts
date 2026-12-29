import { BufferGeometry } from 'three'
import { MeshoptSimplifier as simplify } from 'meshoptimizer'

// Per piece rather than per dress. This keeps shoes, a hand on the book
// and the neckline from competing with large, heavily pleated surfaces.
const budgets: Record<string, number[]> = {
  Blouse_Skin: [3620, 1050, 291, 92],
  Blouse_Ruffles: [3830, 1000, 299, 87],
  Denim_Indigo: [1275, 505, 178, 76],
  Denim_Graphite: [1275, 505, 178, 76],
  Denim_Stitching: [0, 0, 0, 0],
  Sneaker_White: [562, 203, 53, 19],
  Boot_Wine: [567, 201, 52, 19],
  Neck: [312, 86, 32, 14],
  Varsity_ink: [4040, 1200, 342, 102],
  Varsity_stitch: [462, 104, 0, 0],
  Tiered_pleats: [714, 190, 62, 24],
  Notes_binding: [281, 89, 33, 11],
  Notes_Cover: [98, 27, 10, 4],
  Hands_Reading: [1390, 486, 135, 37],
  Cotton_print: [2330, 641, 183, 63],
  Ribbed_edges: [510, 120, 24, 0],
  Loose_sleeves: [2240, 688, 201, 62],
  Open_palms: [1620, 445, 119, 27],
  Satchel: [945, 295, 104, 37],
}

// Keep the actual chain, straps and bracelet continuous. A generic
// simplifier tends to remove links even before it reaches the target.
function chain(g: BufferGeometry, level: number) {
  if (level > 1) return null
  const ids: number[] = []
  const src = g.index!.array
  let begin = 0
  while (begin < src.length) {
    const first = src[begin],
      w = Math.max(src[begin + 1], src[begin + 2]) - first - 1
    let end = begin,
      last = first
    while (end < src.length && src[end] <= last) {
      last = Math.max(last, src[end + 1], src[end + 2])
      end += 3
    }
    const h = (end - begin) / 6 / w
    const inverted = src[begin + 1] > src[begin + 2]
    const pendant = w === 14 || w === 12
    const band = w === 6 && h >= 40
    const strap = w === 5
    const across = pendant ? (level ? 5 : 8) : band ? (level ? 3 : 4) : strap ? 1 : 0
    const rise = pendant ? (level ? 3 : 5) : band ? (level ? 14 : 22) : level ? 8 : 18
    const vertex = (i: number, j: number) =>
      first + Math.round((w * i) / across) + Math.round((h * j) / rise) * (w + 1)
    for (let j = 0; j < rise; j++)
      for (let i = 0; i < across; i++) {
        const a = vertex(i, j),
          b = vertex(i + 1, j),
          c = vertex(i, j + 1),
          d = vertex(i + 1, j + 1)
        if (inverted) ids.push(a, c, b, c, d, b)
        else ids.push(a, b, c, c, b, d)
      }
    begin = end
  }
  return ids
}

function panel(
  ids: number[],
  cols: number[],
  rows: number[],
  index: (x: number, y: number) => number,
  flip = false
) {
  for (let j = 1; j < rows.length; j++)
    for (let i = 1; i < cols.length; i++) {
      const a = index(cols[i - 1], rows[j - 1]),
        b = index(cols[i], rows[j - 1])
      const c = index(cols[i - 1], rows[j]),
        d = index(cols[i], rows[j])
      if (flip) ids.push(a, c, b, c, d, b)
      else ids.push(a, b, c, c, b, d)
    }
}
const range = (to: number, segments: number) =>
  Array.from({ length: segments + 1 }, (_, i) => Math.round((to * i) / segments))

// Sample the sole and the upper at matching stations. If the sole is
// independently pruned the feet appear to hover above the shadow.
function trainers(level: number) {
  const ids: number[] = []
  const along = [
    [0, 1, 3, 5, 8, 11, 14, 17, 19, 21],
    [0, 3, 8, 14, 18, 21],
    [0, 4, 8, 15, 21],
  ][level - 1]
  const welt = level === 1 ? [0, 2, 3, 10] : [0, 10]
  const arc = range(20, [8, 4, 2][level - 1])
  for (const s of [0, 1]) panel(ids, along, welt, (i, j) => 340 * s + j * 22 + i, !!s)
  panel(ids, [0, 1], along, (i, j) => 340 * i + j)
  panel(ids, arc, along, (i, j) => 1108 + 42 * j + i, true)
  return ids
}

function ruffles(level: number) {
  const ids: number[] = []
  const close = level === 1
  const far = level === 3
  const main = range(120, far ? 10 : close ? 40 : 18)
  panel(
    ids,
    main,
    far ? [0, 22, 44] : close ? [0, 6, 10, 13, 17, 23, 30, 36, 42, 44] : [0, 13, 25, 37, 44],
    (i, j) => j * 121 + i
  )
  const arm = range(84, far ? 8 : close ? 24 : 14)
  for (const s of [0, 1]) {
    const first = 121 * (45 + 6 + 7) + s * 85 * (23 + 6 + 9)
    panel(
      ids,
      arm,
      far ? [0, 12, 22] : close ? [0, 4, 9, 14, 18, 21, 22] : [0, 12, 19, 22],
      (i, j) => first + j * 85 + i
    )
  }
  return ids
}

// Sleeves keep the edge loops on either side of the contrasting fabric.
// Never interpolate a black elbow directly into the white cuff or yoke.
function varsity(geo: BufferGeometry, level: number) {
  const ids: number[] = []
  const last = geo.getAttribute('position').count
  const sleeve = last - 2 * 29 * 68
  const stripe = sleeve - 65 * 2
  const collar = stripe - 53 * 7
  const body = 65 * 53
  const top = range(64, [32, 20, 12, 7][level])
  const heights =
    level === 3
      ? [0, 19, 37, 49, 52]
      : level === 2
        ? [0, 7, 14, 23, 33, 40, 46, 52]
        : range(52, level ? 12 : 18)
  panel(ids, top, heights, (i, j) => i + 65 * j)
  const hem = level === 3 ? [0, 14] : level === 2 ? [0, 4, 5, 8, 9, 14] : [0, 3, 4, 5, 6, 7, 8, 9, 10, 14]
  panel(ids, range(64, [28, 16, 10, 7][level]), hem, (i, j) => body + i + 65 * j)
  if (level < 3) {
    panel(
      ids,
      range(52, [27, 14, 8][level]),
      level === 0 ? [0, 1, 2, 3, 4, 5, 6] : level === 1 ? [0, 2, 4, 5, 6] : [0, 4, 5],
      (i, j) => collar + i + 53 * j
    )
    if (level <= 1) panel(ids, range(64, level === 0 ? 42 : 21), [0, 1], (i, j) => stripe + i + 65 * j)
  }
  const row = [
    [
      0, 3, 5, 7, 8, 10, 12, 13, 16, 21, 25, 28, 32, 35, 38, 40, 43, 46, 49, 52, 55, 57, 58, 59, 60, 61, 62,
      63, 64, 66, 67,
    ],
    [0, 4, 7, 8, 12, 13, 19, 25, 31, 36, 41, 48, 55, 57, 58, 59, 60, 61, 62, 63, 64, 66, 67],
    [1, 7, 8, 12, 13, 24, 32, 38, 45, 56, 67],
    [2, 16, 32, 41, 66],
  ][level]
  for (let arm = 0; arm < 2; arm++)
    panel(ids, range(28, [16, 8, 5, 4][level]), row, (i, j) => sleeve + arm * 29 * 68 + i + 29 * j)
  if (level <= 1) {
    const src = geo.index!.array
    const extras = src.slice(64 * 66 * 6, src.length - (28 * 67 * 2 + 64 + 52 * 6) * 6)
    ids.push(...collapse(geo, extras, level ? 175 : 730, 'Varsity_ink', level))
  }
  return ids
}

function jeans(level: number) {
  const ids: number[] = []
  const y = level === 3 ? [0, 26, 53, 74, 85] : [0, 6, 21, 31, 43, 53, 70, 74, 78, 85]
  for (let leg = 0; leg < 2; leg++)
    panel(ids, range(32, level === 3 ? 5 : 7), y, (i, j) => 33 * (86 * leg + j) + i, !leg)
  return ids
}
export function clothLevel(name: string, geo: BufferGeometry, level: number) {
  if (name === 'Blouse_Details') return chain(geo, level)
  const id = name.replace(/_[LR]$/, '')
  const budget = budgets[id]?.[level]
  if (budget === undefined) throw Error('Missing LOD for ' + name)
  if (!budget) return null
  const source = geo.index!.array
  // The turned-back ruffle hems and all the separate eyelets on a shoe
  // set a hard lower bound on edge collapse. Stop emitting these layers
  // when they are smaller than a pixel, preserving the outside panels.
  if (id.startsWith('Denim_') && level >= 2) return jeans(level)
  if (name === 'Blouse_Ruffles' && level >= 1) return ruffles(level)
  if (id === 'Sneaker_White' && level >= 1) return trainers(level)
  if (id === 'Boot_Wine' && level >= 2) {
    const ids: number[] = []
    panel(
      ids,
      range(44, level === 2 ? 8 : 5),
      level === 2 ? [0, 3, 7, 11, 14, 20] : [0, 7, 12, 20],
      (i, j) => 45 * j + i
    )
    return ids
  }
  // A planar book cover only needs regular samples for its printed UVs.
  // General edge collapse can leave nearly collinear page-edge triangles.
  if (id === 'Notes_Cover') {
    const ids: number[] = []
    panel(ids, range(18, [7, 4, 2, 1][level]), range(20, [7, 3, 2, 1][level]), (i, j) => 19 * j + i)
    return ids
  }
  if (id === 'Varsity_ink') return varsity(geo, level)
  return collapse(geo, source, budget, id, level)
}
function collapse(
  geo: BufferGeometry,
  source: ArrayLike<number>,
  budget: number,
  name: string,
  level: number
) {
  const { position: p, normal, uv, color } = geo.attributes
  const values = new Float32Array(p.count * 8)
  for (let i = 0; i < p.count; i++)
    values.set(
      [
        uv.getX(i),
        uv.getY(i),
        normal.getX(i),
        normal.getY(i),
        normal.getZ(i),
        color.getX(i),
        color.getY(i),
        color.getZ(i),
      ],
      8 * i
    )
  const uvWeight = /Varsity_stitch|Notes_Cover/.test(name) ? 0.07 : 0.008
  const lit = level < 2 ? 0.011 : 0.002
  const colorWeight = /Varsity_ink/.test(name) ? 0.049 : 0.021
  const [ids] = simplify.simplifyWithAttributes(
    Uint32Array.from(source),
    p.array as Float32Array,
    3,
    values,
    8,
    [uvWeight, uvWeight, lit, lit, lit, colorWeight, colorWeight, colorWeight],
    null,
    budget * 3,
    1,
    []
  )
  if (!ids.length) throw Error('Lost ' + name + ' ' + level)
  // A collapsed closed strip may put both sides on the same three
  // vertices. These garments are double-sided. Export each face once.
  const unique: number[] = []
  const sets = new Set<number>()
  for (let i = 0; i < ids.length; i += 3) {
    const a = ids[i],
      b = ids[i + 1],
      c = ids[i + 2]
    const x = Math.min(a, b, c),
      z = Math.max(a, b, c),
      y = a + b + c - x - z
    const key = (x * p.count + y) * p.count + z
    if (!sets.has(key)) unique.push(a, b, c)
    sets.add(key)
  }
  return unique
}
