import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, type Point } from './outdoorsGeometry.ts'

// The two birds have independently animated bones, with a single skinned
// draw per bird. Coordinates are in metres, facing forward along local +Z.
export function duck(white: boolean) {
  const bodyColor = white ? 0xfff7df : 0x302e42
  const crown = white ? 0xffffee : 0x253542
  const wing = white ? 0xf4e2c5 : 0x494352
  const down = white ? 0xe0c8b2 : 0x211f31
  const accent = white ? 0xfff8e5 : 0x347577
  const bill = white ? 0xffac36 : 0xec883f
  const web = white ? 0xf69435 : 0xce6c38
  const bones: T.Bone[] = [],
    pieces: Batch[] = []
  function joint(name: string, point: Point, parent?: T.Bone) {
    const b = new T.Bone()
    b.name = name
    b.position.set(...point)
    parent?.add(b)
    pieces.push(new Batch())
    bones.push(b)
    return b
  }
  const root = joint('Base', [0, 0, 0])
  const body = joint('Body', [0, 0.3, 0], root)
  const neck = joint('Neck', [0, 0.064, 0.139], body)
  const head = joint('Head', [0, 0.286, 0.051], neck)
  const eyes = joint('Eyes', [0, 0.022, 0.067], head)
  const oval = new T.SphereGeometry(1, 16, 10)
  const detail = new T.SphereGeometry(1, 9, 6)
  const bead = new T.SphereGeometry(1, 7, 4)
  function ellipsoid(b: T.Bone, color: number, at: Point, scale: Point, rx = 0, ry = 0, geo = detail) {
    pieces[bones.indexOf(b)].add(
      geo,
      color,
      at,
      scale,
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, 0))
    )
  }
  ellipsoid(body, bodyColor, [0, 0.314, -0.025], [0.205, 0.195, 0.331], 0.086, 0, oval)
  ellipsoid(body, bodyColor, [0, 0.329, 0.125], [0.168, 0.171, 0.198], 0, 0, oval)
  ellipsoid(body, down, [0, 0.358, -0.326], [0.115, 0.044, 0.158], 0.31)
  for (const s of [-1, 1]) {
    ellipsoid(body, wing, [s * 0.065, 0.395, -0.319], [0.065, 0.034, 0.135], 0.357, -s * 0.14, bead)
  }
  ellipsoid(neck, bodyColor, [0, 0.487, 0.161], [0.101, 0.199, 0.108], 0.155)
  if (!white) ellipsoid(neck, 0x36827b, [0, 0.552, 0.171], [0.099, 0.094, 0.104], 0.15)
  ellipsoid(head, crown, [0, 0.65, 0.19], [0.145, 0.148, 0.153], -0.03, 0, oval)
  ellipsoid(head, bodyColor, [0, 0.605, 0.248], [0.126, 0.093, 0.111])
  // Layer the mandibles and taper the top into a broad, flattened spoon.
  ellipsoid(head, 0x88462a, [0, 0.595, 0.386], [0.074, 0.015, 0.091], 0.036)
  ellipsoid(head, web, [0, 0.588, 0.387], [0.07, 0.014, 0.088], 0.036)
  ellipsoid(head, bill, [0, 0.611, 0.381], [0.076, 0.024, 0.096], 0.104)
  ellipsoid(head, bill, [0, 0.621, 0.336], [0.078, 0.035, 0.058], 0.305)
  for (const s of [-1, 1]) {
    ellipsoid(head, 0x844628, [s * 0.033, 0.642, 0.358], [0.006, 0.005, 0.01], 0.16, 0, bead)
    const a = s * 0.88
    ellipsoid(eyes, white ? 0x7d543a : 0xcfa66c, [s * 0.103, 0.672, 0.284], [0.037, 0.047, 0.017], 0, a)
    ellipsoid(eyes, 0x181d30, [s * 0.11, 0.672, 0.292], [0.031, 0.041, 0.018], 0, a)
    ellipsoid(eyes, 0xfffffd, [s * 0.121, 0.687, 0.306], [0.009, 0.011, 0.008], 0, a, bead)
    ellipsoid(eyes, 0xf2b679, [s * 0.121, 0.656, 0.301], [0.011, 0.005, 0.008], 0, a, bead)
    ellipsoid(head, white ? 0xffcaa1 : 0x467676, [s * 0.119, 0.624, 0.262], [0.036, 0.011, 0.016], 0, a, bead)
    ellipsoid(head, crown, [s * 0.037, 0.77, 0.121], [0.022, 0.024, 0.085], 0.412, -s * 0.12, bead)
  }
  const limbs = [-1, 1].map((s) => {
    const pinion = joint('Wing' + s, [s * 0.132, 0.094, 0.116], body)
    ellipsoid(pinion, wing, [s * 0.153, 0.334, -0.068], [0.076, 0.13, 0.257], -0.108, s * 0.069, oval)
    for (let j = 0; j < 5; j++) {
      const z = -0.21 + 0.052 * j
      ellipsoid(
        pinion,
        j % 2 === 0 ? wing : bodyColor,
        [s * (0.192 + 0.004 * j), 0.325, z],
        [0.022, 0.053, 0.102],
        -0.3 - j * 0.059,
        s * 0.101,
        bead
      )
    }
    ellipsoid(pinion, accent, [s * 0.219, 0.366, -0.064], [0.016, 0.034, 0.104], -0.214, 0, bead)
    const foot = joint('Foot' + s, [s * 0.078, 0.036, 0], root)
    const x = s * 0.078
    const part = pieces.at(-1)!
    part.beam(web, [x, 0.023, -0.011], [x, 0.212, -0.058], 0.037, 7)
    // Three toes joined by a triangular membrane.
    for (let j = -1; j <= 1; j++)
      part.beam(web, [x, 0.021, -0.025], [x + 0.066 * j, 0.015, 0.13 - 0.028 * Math.abs(j)], 0.018, 5)
    part.quad(web, [x, 0.024, -0.024], [x - 0.065, 0.015, 0.101], [x, 0.015, 0.13], [x + 0.065, 0.015, 0.101])
    return { s, pinion, foot }
  })
  const meshes = pieces.slice(1).map((part, i) => {
    const geo = part.finish()
    const count = geo.getAttribute('position').count
    const indices = new Uint16Array(count * 4),
      weights = new Float32Array(count * 4)
    for (let v = 0; v < count; v++) {
      indices[v * 4] = i + 1
      weights[v * 4] = 1
    }
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    return geo
  })
  const geometry = mergeGeometries(meshes)
  geometry.computeVertexNormals()
  const mesh = new T.SkinnedMesh(
    geometry,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  )
  mesh.name = white ? 'WhiteDuck' : 'BlackDuck'
  mesh.add(root)
  mesh.bind(new T.Skeleton(bones))
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  let phase = white ? 0 : Math.PI
  function animate(t: number, travel: number, pace: number, peck: number, flutter: number) {
    phase += travel * 18
    const swing = Math.sin(phase) * pace
    const breath = Math.sin(t * 3.2) * 0.004
    body.position.y = 0.3 + breath + Math.abs(swing) * 0.017 - 0.029 * peck
    body.rotation.x = 0.35 * peck - 0.023 * Math.abs(swing)
    body.rotation.z = 0.098 * swing
    neck.rotation.x = 1.375 * peck + 0.069 * swing
    head.rotation.y = Math.sin(t * 1.47) * (1 - peck) * (0.41 - 0.32 * pace)
    head.rotation.x = -1.294 * peck + 0.056 * Math.sin(t * 2.83) * (1 - peck)
    eyes.scale.y = 0.07 + 0.93 * T.MathUtils.smoothstep(t % 4.57, 0, 0.116)
    for (const { s, pinion, foot } of limbs) {
      const lift = Math.max(0, Math.cos(phase) * s) * pace
      foot.position.set(s * 0.078, 0.036 + lift * 0.052, s * swing * 0.092)
      foot.rotation.x = lift * 0.186
      pinion.rotation.z = s * (0.028 + 0.027 * Math.sin(t * 3.4) + flutter * (0.52 + 0.24 * Math.sin(t * 22)))
    }
  }
  return { mesh, animate }
}
