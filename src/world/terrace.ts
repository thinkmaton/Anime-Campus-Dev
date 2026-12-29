import { limestoneRelief } from './relief'
import * as T from 'three'
import { canvasMap, rng } from '../engine/assets'
import { AnimeGrassMaterial } from '../shaders/materials'
import { Batch, type Point } from './outdoorsGeometry'
import { grade, terrace, terraceCollision } from './elevation'
import { palms } from './outdoorsAquatics'

/** Stone plinth, carved dates and a stylised pale limestone relief, ringed by red bedding plants. */
function memorial(scene: T.Scene, batch: Batch) {
  const { height: y, monumentZ: z } = terrace
  const granite = 0x8c7977,
    light = 0xfff4dd
  batch.box(0xddd3bb, [0, y + 0.095, z], [3, 0.19, 3])
  batch.box(0x5d6255, [0, y + 0.21, z], [2.85, 0.08, 2.85])
  batch.add(
    new T.CylinderGeometry(1.09, 1.3, 2.26, 4, 1, false, Math.PI / 4),
    granite,
    [0, y + 1.36, z],
    [1, 1, 1]
  )
  batch.box(0x6f6064, [0, y + 2.46, z], [1.61, 0.052, 1.61])
  batch.box(granite, [0, y + 2.81, z], [1.61, 0.676, 1.61])
  const inscription = canvasMap(512, 128, (c) => {
    c.font = '54px Georgia,serif'
    c.textAlign = 'center'
    c.fillStyle = '#ffde91'
    c.fillText('1866   —   1925', 256, 83)
  })
  const letters = new T.Mesh(
    new T.PlaneGeometry(1.56, 0.39),
    new T.MeshBasicMaterial({ map: inscription, alphaTest: 0.3 })
  )
  letters.position.set(0, y + 2.81, z + 0.81)
  scene.add(letters)
  batch.box(light, [0, y + 3.23, z], [1.65, 0.16, 1.62])
  // Tapered, roughly dressed stone. Project the oval relief from its sloping front.
  const left: Point = [-0.79, y + 3.31, z + 0.786],
    right: Point = [0.79, y + 3.31, z + 0.786]
  const topLeft: Point = [-0.61, y + 4.35, z + 0.15],
    topRight: Point = [0.61, y + 4.4, z + 0.15]
  batch.quad(light, left, right, topRight, topLeft)
  batch.quad(light, topLeft, topRight, [0.61, y + 4.4, z - 0.68], [-0.61, y + 4.35, z - 0.68])
  batch.quad(
    light,
    [0.79, y + 3.31, z - 0.78],
    [-0.79, y + 3.31, z - 0.78],
    [-0.61, y + 4.35, z - 0.68],
    [0.61, y + 4.4, z - 0.68]
  )
  for (const s of [-1, 1]) {
    const a: Point = [0.79 * s, y + 3.31, z - 0.78],
      b: Point = [0.61 * s, y + 4.35, z - 0.68]
    if (s < 0) batch.quad(light, a, left, topLeft, b)
    else batch.quad(light, right, a, b, topRight)
  }
  limestoneRelief(batch, y, z)
  const random = rng(422),
    bud = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 220; i++) {
    const s = (i % 2) * 2 - 1,
      t = (random() - 0.5) * 2.72,
      d = s * (1 + random() * 0.3)
    batch.add(
      bud,
      [0xbc2151, 0xd83e58, 0xa32649, 0x8d273b, 0x507c43][i % 5],
      [i % 4 < 2 ? d : t, y + 0.32 + random() * 0.13, z + (i % 4 < 2 ? t : d)],
      [0.125, 0.165, 0.126]
    )
  }
}
export function historicAxis(scene: T.Scene) {
  const data = terraceCollision()
  const { base, stairs, boxes } = data,
    { height: h } = terrace
  const stone = new Batch(),
    edge = 0xe5d5bb
  const random = rng(123)
  const buds = new T.IcosahedronGeometry(1, 0)
  stone.box(0xa9a18d, [base.x, h / 2 - 0.024, base.z], [base.w, h - 0.048, base.d])
  stone.box(edge, [base.x, h - 0.091, base.z], [base.w + 0.08, 0.17, base.d + 0.08])
  const lawnMat = AnimeGrassMaterial()
  lawnMat.map!.repeat.set(base.w / 16, base.d / 16)
  const lawn = new T.Mesh(new T.PlaneGeometry(base.w, base.d), lawnMat)
  lawn.position.set(base.x, h, base.z)
  lawn.rotation.x = -Math.PI / 2
  lawn.receiveShadow = true
  scene.add(lawn)
  for (const { startX: x, startZ: z, dx, dz, count, run, width } of stairs) {
    const depth = run / count
    for (let i = 0; i < count; i++) {
      const top = h * (1 - i / count),
        dist = depth * (i + 0.5)
      stone.box(
        i % 2 ? 0xc4b69e : 0xcdbcaa,
        [x + dx * dist, top / 2, z + dz * dist],
        [dx ? depth : width, top, dz ? depth : width]
      )
      stone.box(
        0xf2e1c4,
        [x + dx * (dist + depth * 0.46), top - 0.018, z + dz * (dist + depth * 0.46)],
        [dx ? 0.066 : width, 0.038, dz ? 0.066 : width]
      )
    }
    for (const side of [-1, 1]) {
      const v = side * (width / 2 + 0.09),
        px = x + dz * v,
        pz = z + dx * v
      stone.beam(edge, [px, h + 0.17, pz], [px + dx * run, 0.17, pz + dz * run], 0.27, 0)
      if (width > 12) {
        // A sloping lawn and a low red flower border frame the ceremonial flight.
        const a = px + side * 0.1,
          b = px + side * 4.1
        const near: Point = [a, 0.055, pz + run],
          far: Point = [b, 0.055, pz + run]
        const up: Point = [a, h, pz],
          end: Point = [b, h, pz]
        if (side > 0) stone.quad(0x7fb854, near, far, end, up)
        else stone.quad(0x7fb854, far, near, up, end)
        const outer: Point = [b, -0.01, pz],
          low: Point = [b, -0.01, pz + run]
        if (side < 0) stone.quad(0x649952, outer, low, far, end)
        else stone.quad(0x649952, low, outer, end, far)
        stone.beam(0x607740, [a + side * 0.35, h, pz], [a + side * 0.35, 0.056, pz + run], 0.49, 0)
        for (let j = 0; j < 137; j++) {
          const u = random()
          const color = [0xaa143b, 0x882546, 0xe5425e, 0xd6254a, 0x668b41][j % 5]
          stone.add(
            buds,
            color,
            [a + side * (0.14 + random() * 0.48), h * (1 - u) + 0.26 + random() * 0.11, pz + run * u],
            [0.176, 0.15, 0.184]
          )
        }
        boxes.push({ x: px + side * 2.13, z: pz + run * 0.5, y: h / 2, w: 3.96, d: run, h })
      }
    }
  }
  memorial(scene, stone)
  const mesh = new T.Mesh(stone.finish(), new T.MeshLambertMaterial({ vertexColors: true }))
  mesh.name = 'ENV_HistoricalSteps'
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
  const row = [
    [-9, -62],
    [9, -62],
    [-10, -53],
    [10, -53],
    [-14, -70],
    [14, -70],
    [-167.9, -62],
    [-167.5, -65],
    [-167, -68],
    [-169, -72],
  ]
  const palmsMesh = new T.InstancedMesh(
    palms(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    row.length
  )
  row.forEach(([x, z], i) => {
    const y = grade(x, z),
      s = 0.94 + 0.18 * Math.sin(i * 3.7)
    const m = new T.Matrix4()
      .makeRotationY(i * 2.93)
      .scale(new T.Vector3(s, s, s))
      .setPosition(x, y, z)
    palmsMesh.setMatrixAt(i, m)
    boxes.push({ x, y: y + 2.5, z, w: 0.28, d: 0.28, h: 5 })
  })
  palmsMesh.castShadow = palmsMesh.receiveShadow = true
  scene.add(palmsMesh)
  return { ...data, palms: palmsMesh }
}
