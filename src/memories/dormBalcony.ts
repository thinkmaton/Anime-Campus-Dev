import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { dormFixtures } from './dormFixtures'

type Fixtures = ReturnType<typeof dormFixtures>
type Put = (
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  shape?: number,
  rx?: number,
  ry?: number,
  rz?: number
) => void
type Block = (x: number, y: number, z: number, w: number, h: number, d: number, color?: number) => void
type Tile = (x: number, y: number, z: number, w: number, h: number, d: number) => void

const white = 0xfffcf0,
  silver = 0xb6cad4,
  steel = 0x668497,
  dark = 0x304555,
  jade = 0x338987,
  mint = 0x8fc5b9
const gold = 0xd69540,
  brass = 0xffd684,
  copper = 0x966135,
  quarterTurn = Math.PI / 2
const accents = [0x2d9087, 0xe48053, 0x4078a8]

// Bake grout and coloured chips into a repeating four-by-four tile sample.
// No photograph, external texture or individual tile meshes are required.
function tileMap(floor: boolean) {
  const size = 256,
    data = new Uint8Array(size * size * 4)
  let seed = 416
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function paint(x: number, y: number, color: number, light = 0) {
    const i = (y * size + x) * 4
    data[i] = (color >> 16) + light
    data[i + 1] = ((color >> 8) & 255) + light
    data[i + 2] = (color & 255) + light
    data[i + 3] = 255
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const border = Math.min(x % 64, y % 64)
      const shade = (((x >> 6) + (y >> 6) * 3) % 4) * 2
      if (border < 2) paint(x, y, floor ? 0x89574d : 0xadbfc2)
      else paint(x, y, floor ? 0xb7755c : 0xeff4ed, (border === 2 ? 7 : 0) - shade)
    }
  if (floor) {
    const colors = [0xf5cd9e, 0xdb9679, 0x895546, 0x9a6154, 0xe8ad88, 0xfddebc]
    for (let i = 0; i < 1900; i++) {
      const x = Math.floor(random() * (size - 6)),
        y = Math.floor(random() * (size - 6))
      const color = colors[Math.floor(random() * colors.length)],
        radius = 1 + random() * 3.6
      for (let dx = 0; dx < radius; dx++)
        for (let dy = 0; dy < radius; dy++) {
          if ((x + dx) % 64 > 2 && (y + dy) % 64 > 2 && dx + dy < 1.25 * radius) paint(x + dx, y + dy, color)
        }
    }
  }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// Project by physical dimensions so the grout lines continue across adjoining
// pieces of the counter and walls, then batch all ceramic work into one draw.
function tiles(group: T.Group) {
  const pieces: T.BoxGeometry[] = []
  const tile: Tile = (x, y, z, w, h, d) => {
    const piece = new T.BoxGeometry(w, h, d).translate(x, y, z)
    const { position: p, normal: n, uv } = piece.attributes
    for (let i = 0; i < p.count; i++) {
      const u = n.getX(i) ? p.getZ(i) : p.getX(i)
      const v = n.getY(i) ? p.getZ(i) : p.getY(i)
      uv.setXY(i, u / 0.48, v / 0.48)
    }
    pieces.push(piece)
  }
  function finish() {
    const walls = new T.Mesh(mergeGeometries(pieces), new T.MeshLambertMaterial({ map: tileMap(false) }))
    group.add(walls)
    const map = tileMap(true)
    map.repeat.set(3.5, 2.75)
    const floor = new T.Mesh(new T.PlaneGeometry(4.2, 3.29), new T.MeshLambertMaterial({ map }))
    floor.rotation.x = -quarterTurn
    floor.position.set(0, 0.005, -5.005)
    group.add(floor)
  }
  return { tile, finish }
}

function windowWall(put: Put, block: Block, fixtures: Fixtures) {
  // A 1.30 m opening to the left of the desk. The door is parked against
  // the left side of the opening. No pane or grille crosses the walk path.
  block(-1.82, 1.65, -3.4, 0.56, 3.3, 0.12, 0xfff4d9)
  block(0.93, 1.65, -3.4, 2.34, 3.3, 0.12)
  put(mint, 0.93, 0.48, -3.4, 2.34, 0.96, 0.12)
  put(0xfff4d9, 0.93, 3.05, -3.4, 2.34, 0.5, 0.12)
  put(0xfff4d9, 1.98, 1.88, -3.4, 0.24, 1.84, 0.12)
  put(0xfff4d9, -0.16, 1.88, -3.4, 0.16, 1.84, 0.12)
  block(-0.89, 2.84, -3.4, 1.3, 0.92, 0.12, 0xfdf3dd)
  for (const x of [-1.57, -0.21]) put(jade, x, 1.205, -3.4, 0.06, 2.41, 0.16)
  put(jade, -0.89, 2.37, -3.4, 1.36, 0.05, 0.16)
  put(silver, -0.89, 0.017, -3.4, 1.3, 0.032, 0.14)
  // A pair of folded, louvred leaves with a brass latch.
  block(-1.605, 1.16, -3.01, 0.15, 2.32, 0.66)
  for (const x of [-1.66, -1.555]) {
    put(jade, x, 1.175, -3.01, 0.045, 2.32, 0.645)
    put(0x92c8c4, x + 0.025, 1.61, -3.01, 0.018, 1.18, 0.52)
    for (let i = 0; i < 9; i++)
      put(mint, x + 0.036, 0.2 + i * 0.073, -3.01, 0.038, 0.054, 0.5, 0, 0, 0, -0.15)
  }
  put(copper, -1.516, 0.952, -2.79, 0.033, 0.15, 0.064)
  put(brass, -1.475, 0.99, -2.85, 0.034, 0.035, 0.18)
  // Deep sill and steel-framed sliding panes with an upper transom.
  put(white, 0.88, 0.96, -3.29, 2.09, 0.066, 0.54)
  for (let i = 0; i <= 6; i++)
    put(silver, -0.08 + i * 0.324, 1.88, -3.395, i % 3 ? 0.024 : 0.055, 1.86, 0.072)
  for (const y of [1.01, 2.37, 2.8]) put(white, 0.89, y, -3.38, 2.02, 0.061, 0.094)
  put(steel, 0.85, 1.6, -3.345, 0.041, 0.165, 0.025)
  put(steel, 0.88, 2.83, -3.243, 2.32, 0.027, 0.027)
  fixtures.curtains()
  // Air conditioning unit, vent and surface conduit.
  put(white, 0.68, 3.051, -3.175, 1.37, 0.348, 0.32)
  put(0xd1e2e2, 0.68, 3.072, -3.006, 1.31, 0.158, 0.023)
  put(dark, 0.68, 2.932, -3.011, 1.18, 0.069, 0.033)
  put(silver, 0.68, 2.917, -2.986, 1.19, 0.022, 0.077, 0, -0.27)
  put(0x4cc593, 1.25, 3.043, -2.99, 0.046, 0.015, 0.018)
  put(white, 1.715, 3.01, -3.274, 0.728, 0.062, 0.06)
}

function drain(put: Put, x: number, y: number, z: number) {
  put(steel, x, y, z, 0.128, 0.01, 0.128)
  put(silver, x, y + 0.006, z, 0.111, 0.01, 0.111, 1)
  for (let i = -2; i <= 2; i++)
    put(dark, x + i * 0.018, y + 0.013, z, 0.009, 0.004, 0.084 - 0.012 * Math.abs(i))
}

function washstand(put: Put, block: Block, tile: Tile, fixtures: Fixtures) {
  tile(-2.086, 1.65, -5, 0.027, 3.3, 3.08)
  // Tiled shared trough. The open lower bay exposes the traps and waste line.
  block(-1.753, 0.449, -4.84, 0.683, 0.898, 2.49)
  tile(-1.76, 0.629, -4.84, 0.637, 0.105, 2.49)
  tile(-1.466, 0.77, -4.84, 0.11, 0.224, 2.49)
  for (const z of [-6.03, -3.65]) {
    tile(-1.79, 0.766, z, 0.55, 0.216, 0.103)
    tile(-1.769, 0.287, z, 0.568, 0.574, 0.105)
  }
  put(0xc0d7d4, -1.791, 0.684, -4.84, 0.53, 0.005, 2.26)
  put(silver, -1.411, 0.882, -4.84, 0.018, 0.026, 2.492)
  put(white, -2.0, 0.262, -4.84, 0.088, 2.52, 0.088, 1, quarterTurn)
  put(white, -2.0, 0.134, -6.056, 0.088, 0.268, 0.088, 1)
  // Wall rack. Both rails are held out by triangular brackets.
  for (const y of [1.41, 1.93]) {
    for (let i = 0; i < 6; i++) put(silver, -2.045 + i * 0.038, y, -4.84, 0.015, 0.016, 2.35)
    put(steel, -1.851, y + 0.056, -4.84, 0.017, 0.021, 2.35)
    for (const z of [-5.99, -4.84, -3.69]) {
      put(steel, -1.97, y - 0.019, z, 0.23, 0.032, 0.031)
      put(silver, -1.97, y - 0.099, z, 0.25, 0.019, 0.022, 0, 0, 0, 0.63)
      put(steel, -1.851, y + 0.032, z, 0.016, 0.062, 0.019)
    }
  }
  for (let i = 0; i < 3; i++) {
    const z = -4.04 - i * 0.8,
      color = accents[i]
    drain(put, -1.78, 0.691, z)
    put(white, -1.78, 0.498, z, 0.071, 0.173, 0.071, 1)
    put(white, -1.89, 0.382, z, 0.072, 0.225, 0.072, 1, 0, 0, quarterTurn)
    put(white, -2, 0.338, z, 0.078, 0.16, 0.078, 1)
    // Brass wall flange, valve, cross handle and downturned spout.
    for (const [x, r, w, c] of [
      [-2.055, 0.12, 0.036, copper],
      [-2.03, 0.091, 0.022, brass],
      [-1.956, 0.048, 0.146, gold],
      [-1.817, 0.041, 0.134, brass],
    ]) {
      put(c, x, 1.129, z, r, w, r, 1, 0, 0, quarterTurn)
    }
    put(gold, -1.882, 1.125, z, 0.098, 0.106, 0.094, 2)
    put(brass, -1.882, 1.191, z, 0.038, 0.112, 0.038, 1)
    fixtures.tap(i + 1, z)
    put(gold, -1.75, 1.106, z, 0.053, 0.082, 0.053, 1)
    put(copper, -1.75, 1.069, z, 0.059, 0.025, 0.059, 1)
    // Two enamel tumblers and toothbrushes per tap, with soap on the top rack.
    for (const side of [-1, 1]) {
      const cup = z + side * 0.104
      put(side === 1 ? color : white, -1.959, 1.48, cup, 0.107, 0.123, 0.107, 1)
      put(silver, -1.959, 1.542, cup, 0.11, 0.01, 0.11, 1)
      put(dark, -1.959, 1.548, cup, 0.089, 0.007, 0.089, 1)
      put(color, -1.967, 1.608, cup, 0.016, 0.197, 0.017, 0, 0.184 * side)
      put(white, -1.953, 1.683, cup + 0.014 * side, 0.021, 0.052, 0.018, 0, 0.184 * side)
      put(white, -1.982, 2.042, cup, 0.092, 0.193, 0.092, 1)
      put(color, -1.982, 2.053, cup, 0.097, 0.088, 0.097, 1)
      put(color, -1.982, 2.151, cup, 0.047, 0.032, 0.047, 1)
    }
    const towel = z - 0.256
    put(color, -1.839, 1.664, towel, 0.042, 0.515, 0.202)
    put(white, -1.814, 1.46, towel, 0.011, 0.021, 0.202)
    put(white, -1.814, 1.493, towel, 0.011, 0.008, 0.202)
  }
  drain(put, -1.215, 0.011, -5.967)
  // Cotton mop, ferrule and hanging loop beside the outside drain.
  block(-1.857, 0.823, -6.286, 0.29, 1.64, 0.315)
  put(0xb2784d, -1.89, 0.912, -6.3, 0.04, 1.589, 0.04, 1, 0, 0, 0.16)
  put(jade, -2.001, 1.624, -6.3, 0.054, 0.18, 0.054, 1, 0, 0, 0.16)
  put(steel, -1.767, 0.156, -6.3, 0.091, 0.116, 0.091, 1)
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6
    put(
      j % 2 ? 0xc9c2a4 : 0x9b9d94,
      -1.765 + 0.065 * Math.cos(a),
      0.074,
      -6.3 + 0.065 * Math.sin(a),
      0.049,
      0.167,
      0.046,
      1,
      -Math.sin(a) * 0.6,
      0,
      Math.cos(a) * 0.6
    )
  }
}

function stalls(put: Put, block: Block, tile: Tile, fixtures: Fixtures) {
  tile(2.083, 1.65, -5, 0.027, 3.3, 3.075)
  for (const z of [-3.51, -5, -6.49]) {
    block(1.304, 1.21, z, 1.544, 2.42, 0.093)
    tile(1.304, 1.21, z, 1.544, 2.42, 0.093)
    put(steel, 1.305, 2.44, z, 1.55, 0.049, 0.11)
  }
  for (const [i, z] of [-4.255, -5.745].entries()) {
    for (const end of [-1, 1]) {
      const p = z + end * 0.597
      block(0.576, 1.21, p, 0.092, 2.42, 0.285)
      tile(0.576, 1.21, p, 0.092, 2.42, 0.285)
      put(steel, 0.574, 1.114, z + end * 0.455, 0.098, 2.228, 0.04)
    }
    block(0.573, 2.32, z, 0.102, 0.185, 0.91, steel)
    for (const y of [0.335, 1.84]) put(silver, 0.59, y, z + 0.428, 0.046, 0.137, 0.046, 1)
    fixtures.stall(i + 1, z)
    // In both cubicles the flush pipe runs towards the parapet (local -Z).
    const x = 1.57
    put(white, x, 0.032, z, 0.508, 0.05, 0.806)
    put(0xc7d4d6, x, 0.061, z + 0.005, 0.269, 0.015, 0.616, 1)
    put(0x76949a, x, 0.07, z - 0.007, 0.213, 0.008, 0.517, 1)
    put(dark, x, 0.079, z - 0.145, 0.139, 0.02, 0.164, 1)
    put(white, x, 0.122, z - 0.34, 0.317, 0.225, 0.143, 2)
    for (const side of [-1, 1])
      for (let j = 0; j < 12; j++)
        put(0xafbdba, x + side * 0.186, 0.063, z + 0.283 - j * 0.042, 0.067, 0.016, 0.02)
    put(white, x, 0.648, z - 0.61, 0.076, 1.215, 0.076, 1)
    put(white, x, 0.09, z - 0.488, 0.076, 0.25, 0.076, 1, quarterTurn)
    block(x, 1.281, z - 0.605, 0.509, 0.332, 0.178, white)
    put(0xd5e3ea, x, 1.452, z - 0.605, 0.527, 0.034, 0.186)
    put(steel, x, 1.471, z - 0.57, 0.09, 0.015, 0.09, 1)
    fixtures.flush(i + 1, x, z)
    put(steel, 1.088, 0.895, z - 0.662, 0.211, 0.152, 0.079)
    put(white, 1.088, 0.859, z - 0.584, 0.127, 0.156, 0.127, 1, 0, 0, quarterTurn)
    put(white, 1.088, 0.791, z - 0.524, 0.141, 0.162, 0.008)
    drain(put, 1.042, 0.011, z - 0.221)
    if (i === 0) shower(put, block, z, fixtures)
  }
}

function shower(put: Put, block: Block, z: number, fixtures: Fixtures) {
  const rail = z + 0.225
  put(silver, 2.004, 1.774, rail, 0.039, 1.002, 0.039, 1)
  for (const y of [1.283, 2.128]) {
    put(steel, 2.057, y, rail, 0.117, 0.033, 0.117, 1, 0, 0, quarterTurn)
    put(silver, 2.023, y, rail, 0.05, 0.081, 0.05, 1, 0, 0, quarterTurn)
  }
  put(silver, 1.982, 1.283, rail, 0.137, 0.106, 0.137, 1, 0, 0, quarterTurn)
  block(1.993, 1.283, rail, 0.155, 0.154, 0.158)
  fixtures.shower(rail)
  // Overhead pipe terminating in a perforated, chrome-edged rain head.
  put(silver, 1.837, 2.26, rail, 0.04, 0.37, 0.04, 1, 0, 0, quarterTurn)
  put(steel, 1.67, 2.22, rail, 0.048, 0.088, 0.048, 1)
  put(silver, 1.67, 2.17, rail, 0.211, 0.054, 0.211, 1)
  put(dark, 1.67, 2.141, rail, 0.188, 0.011, 0.188, 1)
  for (let j = 0; j < 14; j++) {
    const a = (j * Math.PI) / 7
    put(white, 1.67 + Math.cos(a) * 0.069, 2.135, rail + Math.sin(a) * 0.069, 0.011, 0.012, 0.011, 1)
  }
}

export function dormBalcony(group: T.Group, put: Put, block: Block, fixtures: Fixtures) {
  windowWall(put, block, fixtures)
  const { tile, finish } = tiles(group)
  washstand(put, block, tile, fixtures)
  stalls(put, block, tile, fixtures)
  // Full-width parapet and a white tubular railing on the open section.
  block(0, 0.693, -6.59, 4.2, 1.386, 0.12)
  tile(0, 0.38, -6.59, 4.2, 0.76, 0.12)
  put(white, 0, 0.786, -6.59, 4.2, 0.052, 0.148)
  for (let j = 0; j <= 16; j++) {
    const w = j % 4 === 0 ? 0.051 : 0.023
    put(white, -2.04 + j * 0.158, 1.079, -6.58, w, 0.553, w)
  }
  for (const y of [0.868, 1.346]) put(white, -0.778, y, -6.58, 2.586, 0.051, 0.051)
  // Overhead drying pole and fluorescent strip.
  put(silver, -0.657, 2.638, -5.961, 0.042, 2.602, 0.042, 1, 0, 0, quarterTurn)
  for (const x of [-1.828, 0.494]) put(white, x, 2.974, -5.961, 0.027, 0.656, 0.027)
  put(steel, -0.433, 3.25, -4.652, 0.246, 0.095, 1.197)
  put(white, -0.433, 3.19, -4.652, 0.194, 0.034, 1.141)
  finish()
}
