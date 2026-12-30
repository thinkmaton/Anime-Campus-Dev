import * as T from 'three'
import dorm from '../../data/dorm.json'
import type { WalkPlan } from './walk'
import { dormBalcony } from './dormBalcony'
import { bunks } from './dormBeds'
import { dormFixtures } from './dormFixtures'

export type DormAction = {
  id: string
  x: number
  y: number
  z: number
  reach: number
  label: () => string
  use: (player: { x: number; y: number; z: number }) => string | void
}

// All static furniture shares three instanced geometries. Dimensions in local metres.
export function bedroom(group: T.Group) {
  const walk: WalkPlan = {
    bounds: [-2.1, 2.1, -6.65, 3.4],
    boxes: [],
    ramps: [],
    spawn: dorm.spawn,
    people: [],
  }
  const steel = 0x668497,
    trim = 0xe4e4d8,
    sand = 0xfce8bd,
    dark = 0x21334b,
    teal = 0x318983
  const batches = [
    new T.BoxGeometry(),
    new T.CylinderGeometry(0.5, 0.5, 1, 24),
    new T.SphereGeometry(0.5, 12, 8),
  ]
  const parts = batches.map(() => [] as { color: number; matrix: T.Matrix4 }[])
  function put(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    shape = 0,
    rx = 0,
    ry = 0,
    rz = 0
  ) {
    const matrix = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
      new T.Vector3(w, h, d)
    )
    parts[shape].push({ color, matrix })
  }
  function block(x: number, y: number, z: number, w: number, h: number, d: number, color?: number) {
    walk.boxes.push({ x, y, z, w, h, d })
    if (color !== undefined) put(color, x, y, z, w, h, d)
  }
  const fixtures = dormFixtures(group, walk.boxes)
  // The building owns the floor slab, side walls, ceiling and corridor doorway.
  // Only the tile finish and furniture belong to this room.
  for (let i = -3; i <= 3; i++)
    for (let j = -5; j <= 5; j++) {
      const sun = j < 0 && j >= -4 && i >= j * 0.55 && i <= 2 + j * 0.55
      const tint = Math.abs(i) === 3 ? 0xdfd5c7 : sun ? 0xffedca : (i + j) % 2 ? 0xeee3d5 : 0xeadfcf
      put(tint, i * 0.6, 0.001, j * 0.61, 0.594, 0.004, 0.604)
    }
  for (const side of [-1, 1]) {
    put(0xfcf9ee, side * 2.088, 1.64, 0, 0.018, 3.27, 6.72)
    put(0xb88652, side * 2.079, 0.055, 0, 0.035, 0.105, 6.76)
    put(trim, side * 1.457, 3.191, 0, 0.028, 0.026, 6.69)
    // Hollow steel lockers. The two leaves on each bank swing into the room.
    block(side * 1.76, 1.04, 3.01, 0.56, 2.08, 0.69)
    put(dark, side * 2.025, 1.04, 3.01, 0.03, 2.08, 0.69)
    for (const z of [2.68, 3.01, 3.34]) put(steel, side * 1.76, 1.04, z, 0.56, 2.08, 0.026)
    for (const y of [0.03, 1.04, 2.05]) put(trim, side * 1.76, y, 3.01, 0.56, 0.06, 0.68)
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 2; k++) {
        const y = 0.06 + j * 1.01,
          z = 2.845 + k * 0.33
        for (let i = 0; i < 3; i++) {
          const tint = [0xe4af6d, 0x6090ab, 0xfbf6e6][(i + j + k) % 3]
          put(tint, side * 1.73, y + 0.052 + i * 0.105, z, 0.39, 0.1, 0.26)
          put(0xfff9ee, side * 1.528, y + 0.057 + i * 0.105, z, 0.015, 0.017, 0.23)
        }
        if (j && k) put(0xd07c41, side * 1.73, 1.51, z, 0.246, 0.246, 0.246, 2)
      }
    fixtures.locker(side)
    // Stacked travelling cases with handles above the lockers.
    for (let i = 0; i < 2; i++) {
      const y = 2.2 + i * 0.23
      put(i ? 0xa97651 : dark, side * 1.76, y, 3, 0.46, 0.21, 0.64)
      put(i ? 0xe1b377 : steel, side * 1.76, y + 0.02, 3, 0.47, 0.022, 0.65)
      put(0x564033, side * 1.495, y, 3, 0.035, 0.024, 0.15)
      for (const z of [2.93, 3.07]) put(0xe5c792, side * 1.515, y, z, 0.05, 0.04, 0.025)
    }
    for (const z of dorm.bunks) block(1.59 * side, 1.16, z, 1, 2.32, 2.08)
  }
  bunks(group, put)
  dormBalcony(group, put, block, fixtures)
  // Suspended lights with diffusers and a fan bracket.
  for (const z of [-1.78, 1.76]) {
    put(steel, 0, 3.28, z, 0.27, 0.035, 1.26)
    for (const dx of [-0.06, 0.06]) put(0xfffef5, dx, 3.21, z, 0.066, 1.12, 0.066, 1, Math.PI / 2)
    for (const dz of [-0.59, 0.59]) put(trim, 0, 3.22, z + dz, 0.25, 0.085, 0.058)
  }
  put(trim, 0, 3.02, 0, 0.13, 0.22, 0.13, 1)
  put(0xeaf0de, 0, 2.798, 0, 0.22, 0.06, 0.22, 2)
  put(steel, 0, 3.09, 0, 0.05, 0.4, 0.05, 1)
  put(0xc2c7c8, 0, 2.88, 0, 0.27, 0.16, 0.27, 1)
  const fan = new T.Group()
  const blade = new T.Mesh(
    new T.BoxGeometry(0.17, 0.028, 0.66),
    new T.MeshLambertMaterial({ color: 0xd7dedc })
  )
  for (let i = 0; i < 3; i++) {
    const b = blade.clone(),
      a = (i * 2 * Math.PI) / 3
    b.rotation.y = a
    b.position.set(Math.sin(a) * 0.39, 0, Math.cos(a) * 0.39)
    fan.add(b)
  }
  fan.position.y = 2.87
  group.add(fan)
  // Writing desk, books, potted plant and cassette stereo
  // Offset the desk toward +X so a shoulder-width route remains on the left.
  block(0.24, 0.69, -2.65, 1.48, 1.38, 0.79)
  put(0xe4a267, 0.24, 0.87, -2.65, 1.48, 0.085, 0.79)
  put(0xffcc8c, 0.24, 0.864, -2.251, 1.47, 0.054, 0.014)
  for (const x of [-0.44, 0.92]) put(0xb87848, x, 0.43, -2.65, 0.09, 0.86, 0.68)
  put(0x98613e, 0.24, 0.71, -2.65, 1.32, 0.24, 0.69)
  for (const x of [-0.085, 0.565]) {
    put(0xd9955d, x, 0.715, -2.297, 0.63, 0.2, 0.029)
    put(0x764533, x, 0.737, -2.266, 0.17, 0.025, 0.035)
  }
  for (let j = 0; j < 4; j++) {
    const x = 1.08 + j * 0.047
    const h = 0.27 + (j % 3) * 0.04
    put([teal, dark, sand, 0xf39c77][j], x, 1 + h / 2, -3.1, 0.047, h, 0.15, 0, 0, 0, -0.06)
    put(0xffecbd, x + 0.004, 1.068, -3.023, 0.034, 0.023, 0.01)
  }
  put(0xdf7959, 0.68, 1.02, -2.58, 0.2, 0.23, 0.2, 1)
  for (let i = 0; i < 7; i++)
    put(
      i % 2 ? 0x60ae5a : 0x348762,
      0.68 + Math.cos(i) * 0.11,
      1.23,
      -2.58 + Math.sin(i) * 0.1,
      0.105,
      0.37,
      0.09,
      2,
      0.8 * Math.sin(i),
      0,
      -0.87 * Math.cos(i)
    )
  const { y, z } = dorm.speaker
  put(dark, 0, y, z, 0.97, 0.436, 0.31)
  put(0xc9693d, 0, y, z + 0.153, 0.94, 0.399, 0.02)
  for (const x of [-0.293, 0.293]) {
    for (const [i, r] of [0.35, 0.313, 0.259, 0.208, 0.104, 0.08].entries())
      put(
        [sand, dark, steel, dark, steel, 0x303d51][i],
        x,
        y,
        z + 0.17 + i * 0.007,
        r,
        0.018,
        r,
        1,
        Math.PI / 2
      )
    put(dark, x, 1.416, z, 0.032, 0.16, 0.045)
  }
  put(dark, 0, 1.49, z, 0.61, 0.038, 0.045)
  put(dark, 0, y, z + 0.17, 0.212, 0.282, 0.02)
  put(0xffde83, 0, y + 0.091, z + 0.185, 0.183, 0.05, 0.018)
  put(steel, 0, y - 0.035, z + 0.185, 0.175, 0.102, 0.018)
  for (const x of [-0.044, 0.044]) put(dark, x, y - 0.035, z + 0.203, 0.05, 0.016, 0.05, 1, Math.PI / 2)
  for (let i = 0; i < 5; i++)
    put(i ? sand : 0xf16641, (i - 2) * 0.041, y - 0.116, z + 0.19, 0.033, 0.029, 0.032)
  const material = new T.MeshLambertMaterial()
  batches.forEach((geo, j) => {
    const mesh = new T.InstancedMesh(geo, material, parts[j].length)
    parts[j].forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, new T.Color(color))
    })
    group.add(mesh)
  })
  return {
    walk,
    interactions: fixtures.interactions,
    stop: fixtures.stop,
    update(time: number, _level?: number, eye?: T.Vector3) {
      fan.rotation.y = time * 3.4
      fixtures.update(time, eye)
    },
  }
}
