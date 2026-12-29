import { BufferGeometry } from 'three'

// Each Quilt.sheet emits a private rectangular vertex range. Recover the
// grid dimensions and winding before selecting a subset of the original
// vertices. This keeps the indices independent of head tilt and clothing.
function patches(g: BufferGeometry) {
  const indices = g.index!.array
  const grids: { first: number; w: number; h: number; flip: boolean }[] = []
  let end = -1
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    if (a > end) grids.push({ first: a, w: Math.max(b, c) - a - 2, h: 0, flip: b > c })
    end = Math.max(end, a, b, c)
    grids[grids.length - 1].h++
  }
  for (const p of grids) {
    p.h /= 2 * p.w
    if (!Number.isInteger(p.h)) throw Error('Unexpected T01 hair patch')
  }
  return grids
}

const evenly = (end: number, count: number) =>
  Array.from({ length: count + 1 }, (_, j) => Math.round((end * j) / count))

// In hair.ts each side contains the swept patch, folded rim, hairline
// strand and two overlaps. The viewer's right adds a fine forehead lock.
const sides = [
  { crown: 1, front: 6, right: false },
  { crown: 14, front: 20, right: true },
]
const parting = 13,
  forehead = 19,
  nape = 27,
  back = 32

export function hairLevel(name: string, geometry: BufferGeometry, level: number): BufferGeometry | null {
  const accents = name === 'Flyaways'
  if (accents && level > 0) return null
  const grids = patches(geometry)
  const ids: number[] = []
  function index(k: number, x: number, y: number) {
    const { first, w, h } = grids[k]
    if (x < 0 || y < 0 || x > w || y > h) throw Error('T01 hair grid changed at patch ' + k)
    return first + (w + 1) * y + x
  }
  function panel(xs: number[], ys: number[], at: (x: number, y: number) => number, flip: boolean) {
    for (let j = 1; j < ys.length; j++)
      for (let i = 1; i < xs.length; i++) {
        const a = at(xs[i - 1], ys[j - 1]),
          b = at(xs[i], ys[j - 1]),
          c = at(xs[i - 1], ys[j]),
          d = at(xs[i], ys[j])
        if (flip) ids.push(a, d, b, a, c, d)
        else ids.push(a, b, d, a, d, c)
      }
  }
  function draw(k: number, cols: number | number[], rows: number | number[]) {
    const { w, h, flip } = grids[k]
    panel(
      typeof cols === 'number' ? evenly(w, cols) : cols,
      typeof rows === 'number' ? evenly(h, rows) : rows,
      (x, y) => index(k, x, y),
      flip
    )
  }
  if (accents) {
    // Keep short streaks of reflected light and the fine forehead wisps.
    grids.forEach(({ w, h }, i) => {
      if (w === 1 && h <= 3) draw(i, 1, h)
      if (w === 5 && h === 22) draw(i, 3, 9)
      if (w === 5 && h === 26) draw(i, [1, 4], 9)
    })
  } else {
    if (grids.length !== 51) throw Error('Unexpected T01 hairstyle')
    const crownCols = evenly(104, [25, 14, 8, 5][level])
    const crownRows = [
      [0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 24, 28, 32],
      [0, 2, 5, 8, 11, 14, 18, 23, 28, 32],
      [0, 4, 8, 13, 19, 24, 30],
      [0, 6, 13, 19, 27],
    ][level]
    // Bridge both banks of the part, using the outermost point of the
    // central nape lock. Removing the inner cap otherwise exposes skin.
    const backRows = crownRows.filter((t) => t <= 23)
    panel(
      [0, 1, 2],
      backRows,
      (x, t) => (x === 1 ? index(nape + 2, 0, Math.round(6 + t * 0.5)) : index(sides[x / 2].crown, 104, t)),
      false
    )
    // A continuous panel under the individual locks catches the spaces
    // between the tips. At a distance the same panel becomes the surface.
    const rearCols = evenly(18, [10, 13, 9, 4][level])
    const drapeRows = [
      [3, 10, 16, 22, 24],
      [0, 5, 9, 12, 16, 20, 24],
      [0, 5, 10, 15, 21, 25],
      [0, 9, 19, 24],
    ][level]
    panel(rearCols, drapeRows, (i, t) => index(back + i, level === 0 ? 4 : 0, t), false)
    if (level < 2) {
      draw(parting, 2, level === 0 ? 36 : 18)
      draw(forehead, 3, level === 0 ? 12 : 7)
    }
    for (const { crown, front, right } of sides) {
      // Join the two roots directly when the part is too thin to see.
      panel(
        crownCols,
        crownRows,
        (x, y) => index(y === 0 && level >= 2 ? sides[0].crown : crown, x, y),
        right
      )
      if (level < 2) {
        draw(
          crown + 1,
          1,
          crownRows.filter((y) => y <= 21)
        )
        if (level === 0) draw(crown + 2, 3, 10)
        for (const k of [3, 4]) draw(crown + k, 3, level === 0 ? 6 : 4)
      }
      if (level === 0) {
        for (let k = 0; k < 7; k++)
          draw(front + k, 6, [0, 3, 6, 9, 12, 15, 17, 19, 21, 23, 25, 27, 28, 29, 31])
      } else if (level === 1) {
        for (const k of [0, 1, 2, 3, 6]) draw(front + k, 4, [0, 5, 10, 15, 19, 23, 26, 29, 31])
      } else {
        // Take the silhouette from several curls around one shared
        // cross section. Their ring order reverses on the opposite side.
        const rows = level === 2 ? [0, 5, 10, 15, 19, 23, 27] : [0, 7, 18, 27]
        const outline =
          level === 2
            ? [
                [0, 2],
                [0, 0],
                [2, 0],
                [3, 0],
                [3, 8],
                [3, 5],
                [1, 5],
                [0, 5],
                [0, 2],
              ]
            : [
                [0, 2],
                [2, 0],
                [3, 8],
                [0, 5],
                [0, 2],
              ]
        panel(
          outline.map((_, i) => i),
          rows,
          (i, y) => {
            const [lock, col] = outline[i]
            if (!y) return index(crown, Math.round(104 * (0.34 + (i / (outline.length - 1)) * 0.25)), 21)
            return index(front + lock, right ? 10 - col : col, y)
          },
          right
        )
      }
    }
    if (level === 0) {
      for (const i of [0, 4]) draw(nape + i, 3, 5)
      for (let i = 0; i < 19; i++) draw(back + i, 4, [0, 6, 10, 14, 17, 20, 22, 24, 26, 28])
    } else if (level === 1) {
      for (let i = 0; i < 19; i += 2) draw(back + i, 3, [0, 7, 13, 19, 24, 28])
    }
  }
  // The exporter remaps the selected indices to a compact vertex stream.
  const result = new BufferGeometry()
  for (const [key, attr] of Object.entries(geometry.attributes)) result.setAttribute(key, attr)
  result.setIndex(ids)
  return result
}
