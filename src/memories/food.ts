import * as T from 'three'
import { canvasMap } from '../engine/assets'
import { bowl, drinks, Spread, sticks, tableMaterial } from './foodTable'
import {
  braised,
  cucumber,
  cake,
  chocolate,
  dumplings,
  eggs,
  foilTray,
  pizza,
  rice,
  soup,
  sushi,
} from './foodDishes'

// Couples of desks make a long, two-sided buffet.
// Positions are reconstructed for a walk down the length of the tables.
function orange(t: Spread) {
  drinks(t, -0.342, 2.985, 4, 2, 'cacao')
  sticks(t, 0.39, 2.955)
  bowl(t, 0.085, 2.99, 0.082, 0.062, false, 6)
  pizza(t, -0.28, 2.603, true)
  drinks(t, 0.343, 2.52, 3, 2, 'tea')
  sticks(t, 0.064, 2.426)

  sushi(t, -0.188, 2.042)
  eggs(t, 0.229, 2.081)
  sticks(t, -0.495, 2.086)
  drinks(t, 0.473, 1.994, 1, 2, 'milk')
  dumplings(t, 0.295, 1.707)
  pizza(t, -0.285, 1.472)
  sticks(t, 0.036, 1.391)
  rice(t, 0.297, 1.251)
  sticks(t, -0.449, 1.097)
  cucumber(t, -0.196, 1.079)

  soup(t, 0, 0.783)
  foilTray(t, -0.427, 0.814, 'wings')
  drinks(t, 0.425, 0.8, 3, 2, 'milk')
  foilTray(t, 0.33, 0.4, 'taro')
  foilTray(t, -0.187, 0.368, 'ribs')
  bowl(t, -0.479, 0.297, 0.083, 0.059, false, 8)
  sticks(t, 0.488, 0.087)
  drinks(t, 0.113, 0.074, 4, 1, 'cacao')
  foilTray(t, -0.269, 0.016, 'wings')
}

// Fruit cake, a tray of chocolates, a clay pot,
// red tea cans and the nested stacks of disposable bowls at the near end.
function rose(t: Spread) {
  bowl(t, -0.435, 2.934, 0.083, 0.059, false, 7)
  sticks(t, -0.12, 2.946)
  drinks(t, 0.264, 2.974, 4, 2, 'tea')

  chocolate(t, -0.308, 2.58)
  drinks(t, 0.315, 2.553, 3, 2, 'tea')
  sticks(t, 0.059, 2.558)
  cake(t, 0.237, 2.135)
  sushi(t, -0.23, 2.126)
  sticks(t, 0.523, 2.025)
  foilTray(t, -0.32, 1.686, 'wings')
  foilTray(t, 0.132, 1.705, 'ribs')
  drinks(t, 0.43, 1.69, 2, 2, 'tea')
  soup(t, -0.19, 1.198, true)
  rice(t, 0.303, 1.212)
  sticks(t, -0.492, 1.185)
  pizza(t, 0.27, 0.677)
  drinks(t, -0.106, 0.672, 3, 2, 'tea')
  bowl(t, -0.44, 0.696, 0.077, 0.059, false, 6)
  foilTray(t, -0.295, 0.329, 'taro')
  sticks(t, 0.399, 0.217)
  drinks(t, 0.092, 0.202, 4, 1, 'milk')
}

function farEnd(t: Spread, side: number) {
  // Save a separate set of far-end meshes by emitting fewer segments here.
  sushi(t, 0.203 * side, -0.344, true)
  foilTray(t, -0.3 * side, -0.358, side > 0 ? 'ribs' : 'taro')
  sticks(t, -0.407 * side, -0.735)
  drinks(t, 0.319 * side, -0.846, 4, 2, side > 0 ? 'milk' : 'tea')
  bowl(t, -0.09 * side, -0.807, 0.082, 0.059, false, 8)
  if (side > 0) foilTray(t, 0.245, -1.213, 'wings')
  else braised(t, -0.32, -1.27)
  foilTray(t, -0.252 * side, -1.105, 'ribs')
  if (side < 0) pizza(t, 0.19, -1.683, true)
  else cake(t, -0.197, -1.679)
  sticks(t, 0.367 * side, -1.661)
  drinks(t, 0.019, -2.087, 4, 2, 'tea')
  bowl(t, 0.415 * side, -2.095, 0.079, 0.058, false, 6)
  foilTray(t, -0.37 * side, -2.326, 'wings')
  foilTray(t, 0.259 * side, -2.454, side > 0 ? 'ribs' : 'taro')
  sticks(t, -0.03, -2.743)
  if (side > 0) drinks(t, -0.338, -2.82, 4, 2, 'cacao')
  else chocolate(t, 0.34, -2.85)
  bowl(t, 0.279 * side, -2.927, 0.077, 0.065, false, 5)
}

function steam(parent: T.Group, low: boolean) {
  const n = low ? 20 : 44
  const positions = new T.BufferAttribute(new Float32Array(n * 3), 3)
  const tint = new T.BufferAttribute(new Float32Array(n * 4), 4)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', positions)
  geo.setAttribute('color', tint)
  const map = canvasMap(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#fffbecbd')
    g.addColorStop(1, '#fff9dd00')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })
  const mesh = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.223,
      map,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    })
  )
  mesh.name = 'ENV_汤锅蒸汽'
  mesh.frustumCulled = false
  parent.add(mesh)
  return (time: number) => {
    for (let i = 0; i < n; i++) {
      const phase = (time * 0.45 + ((i >> 1) * 2) / n) % 1
      const x = i % 2 ? -1.92 : 1.73,
        z = i % 2 ? 0.783 : 1.198
      const sway = time * 1.6 + phase * 6
      positions.setXYZ(
        i,
        x + 0.056 * Math.sin(sway) + 0.018 * Math.cos(i),
        0.981 + 0.36 * phase,
        z + 0.04 * Math.cos(sway)
      )
      const fade = Math.sin(phase * Math.PI) * (low ? 0.34 : 0.22)
      tint.setXYZW(i, 1, 1, 1, fade)
    }
    tint.needsUpdate = positions.needsUpdate = true
  }
}

export function banquet(parent: T.Group, low: boolean) {
  const material = tableMaterial(low)
  for (const side of [-1, 1]) {
    const table = new Spread(low)
    if (side < 0) orange(table)
    else rose(table)
    table.detail(true)
    farEnd(table, side)
    table.finish(parent, side * 1.92, material, low)
  }
  return steam(parent, low)
}
