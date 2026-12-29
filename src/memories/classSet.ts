import * as T from 'three'
import room from '../../data/class14.json'
import { canvasMap, rng } from '../engine/assets'
import { Batch } from '../world/outdoorsGeometry'
import { furniture } from './roomPlan'

const pi = Math.PI
const yaw = (y: number) => new T.Quaternion().setFromEuler(new T.Euler(0, y, 0))
const paint = () => new T.MeshLambertMaterial({ vertexColors: true })

function floor(meal: boolean) {
  const map = canvasMap(1024, 1280, (c) => {
    const rand = rng(133)
    c.fillStyle = '#eee3ca'
    c.fillRect(0, 0, 1024, 1280)
    for (let i = 0; i < 13; i++)
      for (let j = 0; j < 16; j++) {
        c.fillStyle = rand() < 0.5 ? '#ffffff18' : '#91857c0a'
        c.fillRect(i * 80, j * 80, 80, 80)
        c.strokeStyle = '#a2897f66'
        c.lineWidth = 1.2
        c.strokeRect(i * 80, j * 80, 80, 80)
      }
    const light = c.createRadialGradient(540, 640, 160, 540, 640, 730)
    light.addColorStop(0, '#ffde9300')
    light.addColorStop(0.7, '#533f591f')
    light.addColorStop(1, '#6e55606e')
    c.fillStyle = light
    c.fillRect(0, 0, 1024, 1280)
    c.save()
    c.transform(1, -0.28, 0, 1, 0, 125)
    for (const z of [238, 700]) {
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 3; i++) {
          c.fillStyle = ['#ffecb55e', '#fff7c878', '#fffde2b5'][i]
          c.fillRect(522 + i * 177, z + j * 94, 171, 89)
        }
    }
    c.restore()
    c.scale(1024 / room.width, 1280 / room.length)
    c.translate(room.width / 2, room.length / 2)
    c.shadowColor = '#674a51a8'
    c.shadowBlur = 19
    c.fillStyle = '#52465749'
    if (meal) for (const x of [-1.92, 1.92]) c.fillRect(x - 0.66, -3.14, 1.21, 6.37)
    else for (const z of room.seatZ) for (const x of room.seatX) c.fillRect(x - 0.39, z - 0.3, 0.69, 0.89)
    c.fillRect(-1.22, 4.12, 1.91, 0.66)
  })
  const mesh = new T.Mesh(
    new T.PlaneGeometry(room.width, room.length),
    new T.MeshLambertMaterial({ map, color: 0xeceafa })
  )
  mesh.rotation.x = -pi / 2
  mesh.receiveShadow = true
  return mesh
}

// Keep the desk in Blender editable as one prototype. Its meshopt node carries a decode transform.
export function furnish(scene: T.Group, model: T.Group, meal: boolean, low: boolean) {
  scene.add(model, floor(meal))
  const desk = model.getObjectByName('PROP_Desk14') as T.Mesh
  model.updateMatrixWorld(true)
  const decode = desk.matrixWorld.clone()
  desk.removeFromParent()
  const tint = paint()
  const original = desk.material as T.Material
  model.traverse((o) => {
    if (o instanceof T.Mesh) o.material = tint
  })
  original.dispose()
  const b = new Batch(),
    rand = rng(143)
  const coords = furniture(room, meal)
  const desks = new T.InstancedMesh(desk.geometry, tint, coords.length)
  const cylinder = new T.CylinderGeometry(1, 1, 1, 10)
  const covers = [0x468ba6, 0x78c0b8, 0xd79476, 0xe9cf76, 0x9bafcb, 0xab7782]
  const stack = (x: number, y: number, z: number, n: number) => {
    for (let l = 0; l < n; l++) {
      const height = 0.01 + rand() * 0.025,
        q = yaw(rand() * 0.19 - 0.095)
      const col = covers[Math.floor(rand() * covers.length)]
      b.box(0xfbf6e5, [x, y + height * 0.5, z], [0.179, height, 0.207], q)
      b.box(col, [x, y + height, z], [0.189, 0.003, 0.214], q)
      b.box(0xfffbf3, [x, y + height + 0.002, z - 0.046], [0.108, 0.002, 0.056], q)
      y += height + 0.002
    }
  }
  const cup = (x: number, y: number, z: number, i: number) => {
    b.add(cylinder, [0x346680, 0xfff7f0, 0x92d2c5, 0xde7d77][i % 4], [x, y + 0.105, z], [0.036, 0.21, 0.036])
    b.add(cylinder, 0xe6e4d8, [x, y + 0.212, z], [0.038, 0.012, 0.038])
    b.add(cylinder, i % 2 ? 0x98384e : 0x3f5d69, [x, y + 0.231, z], [0.036, 0.027, 0.036])
  }
  coords.forEach(([x, z, a], i) => {
    const m = new T.Matrix4().makeRotationY(a).setPosition(x, 0, z)
    desks.setMatrixAt(i, m.multiply(decode))
    if (meal) {
      stack(x + Math.sin(a) * 0.4, 0.76, z, 3 + (i % 6))
      return
    }
    const dir = i % 2 ? 1 : -1
    stack(x + dir * 0.25, 0.76, z + 0.514, 2 + Math.floor(rand() * 6))
    b.box(0xece4d2, [x - dir * 0.05, 0.77, z + 0.37], [0.324, 0.019, 0.241])
    for (const sign of [-1, 1]) {
      const X = x - dir * 0.05 + sign * 0.081
      b.box(0xfffdf8, [X, 0.782, z + 0.37], [0.16, 0.006, 0.245])
      if (!low)
        for (let l = 0; l < 11; l++)
          b.box(
            l ? 0xb3bbbd : 0x899aab,
            [X, 0.7856, z + 0.28 + l * 0.016],
            [0.114 + rand() * 0.022, 0.0008, 0.002]
          )
    }
    b.box(
      i % 3 ? 0x374358 : 0xaa5a51,
      [x - 0.043, 0.791, z + 0.327],
      [0.007, 0.008, 0.147],
      yaw(rand() * 1.7)
    )
    if (i % 4 === 1) cup(x - dir * 0.277, 0.76, z + 0.56, i >> 2)
    if (i % 3 !== 0) {
      const X = x + dir * 0.326
      b.box(i % 4 ? 0x35415b : 0x73455a, [X, 0.372, z + 0.372], [0.094, 0.348, 0.276])
      b.box(0x202e47, [X, 0.476, z + 0.375], [0.116, 0.105, 0.284])
      b.box(i % 5 ? 0x7e9aaa : 0xcd914f, [X, 0.468, z + 0.23], [0.083, 0.021, 0.017])
      for (const dz of [0.267, 0.46]) b.box(0x2f364c, [X, 0.599, z + dz], [0.023, 0.192, 0.035])
    }
  })
  desks.castShadow = desks.receiveShadow = true
  scene.add(desks)
  stack(0.106, 1.046, 4.63, 5)
  cup(0.414, 1.046, 4.44, 1)
  // Fans with fixed wire guards and separate, instanced rotating blades.
  const rotor = new Batch()
  for (let i = 0; i < 3; i++) {
    const angle = (i * pi * 2) / 3
    rotor.box(
      0x607d92,
      [0.128 * Math.sin(angle), 0, 0.128 * Math.cos(angle)],
      [0.089, 0.014, 0.191],
      yaw(angle + 0.16)
    )
  }
  const fans = new T.InstancedMesh(rotor.finish(), tint, room.fans.length * 2)
  const flat = new T.Quaternion().setFromEuler(new T.Euler(pi / 2, 0, 0))
  const rim = new T.TorusGeometry(0.248, 0.009, 4, 24)
  for (const z of room.fans)
    for (const x of [-1.72, 1.72]) {
      b.add(cylinder, 0xbcb8ad, [x, 3.37, z], [0.107, 0.15, 0.107])
      for (const [h, r] of [
        [3.324, 1],
        [3.272, 0.96],
        [3.244, 0.74],
        [3.224, 0.5],
        [3.213, 0.28],
      ])
        b.add(rim, 0x8b969c, [x, h, z], [r, r, 1], flat)
      for (let i = 0; i < 12; i++)
        b.beam(
          0x99a1a3,
          [x, 3.204, z],
          [x + 0.25 * Math.sin((i * pi) / 6), 3.305, z + 0.25 * Math.cos((i * pi) / 6)],
          0.006,
          4
        )
      b.add(cylinder, 0xadaba1, [x, 3.215, z], [0.059, 0.046, 0.059])
    }
  const objects = new T.Mesh(b.finish(), tint)
  objects.castShadow = objects.receiveShadow = true
  scene.add(fans, objects)
  const m = new T.Matrix4()
  return (time: number) => {
    let i = 0
    for (const z of room.fans)
      for (const x of [-1.72, 1.72]) {
        fans.setMatrixAt(i++, m.makeRotationY(time * (6.2 + 0.21 * i)).setPosition(x, 3.29, z))
      }
    fans.instanceMatrix.needsUpdate = true
  }
}
