import * as T from 'three'

type Ring = [
  height: number,
  halfWidth: number,
  halfDepth: number,
  x?: number,
  z?: number,
  tint?: number,
  joint?: number,
]
type XYZ = [number, number, number]

// All measurements are in the standing bind pose, facing local -Z.
export function student() {
  const root = new T.Group()
  root.name = 'Student'
  const bones: T.Bone[] = [],
    positions: number[] = [],
    colors: number[] = []
  const indices: number[] = [],
    joints: number[] = [],
    weights: number[] = []
  const color = new T.Color()
  function joint(name: string, parent: number, x: number, y: number, z = 0) {
    const b = new T.Bone()
    b.name = name
    b.position.set(x, y, z)
    if (parent >= 0) bones[parent].add(b)
    return bones.push(b) - 1
  }
  function vertex(b: number, tint: number, x: number, y: number, z: number) {
    positions.push(x, y, z)
    color.setHex(tint).toArray(colors, colors.length)
    joints.push(b, 0, 0, 0)
    weights.push(1, 0, 0, 0)
    return positions.length / 3 - 1
  }
  // Cross sections shape the clothing. A low exponent makes a soft square section.
  function loft(b: number, base: number, rows: Ring[], count = 8, exponent = 1) {
    const start = positions.length / 3
    const curve = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), exponent)
    for (const [y, w, d, x = 0, z = 0, c = base, k = b] of rows) {
      for (let j = 0; j < count; j++) {
        const a = ((j + (exponent < 1 ? 0.5 : 0)) * 2 * Math.PI) / count
        const i = vertex(k, c, x + w * curve(Math.sin(a)), y, z + d * curve(Math.cos(a)))
        if (i >= start + count) {
          const next = i + (j === count - 1 ? 1 - count : 1)
          indices.push(i - count, next - count, i, i, next - count, next)
        }
      }
    }
    const last = start + (rows.length - 1) * count
    for (let i = 1; i < count - 1; i++)
      indices.push(start, start + i + 1, start + i, last, last + i, last + i + 1)
  }
  function block(b: number, c: number, center: XYZ, size: XYZ, tilt = 0) {
    const [cx, cy, cz] = center,
      [w, h, d] = size
    const rx = Math.cos(tilt),
      ry = Math.sin(tilt)
    const start = positions.length / 3
    for (const z of [-d / 2, d / 2])
      for (const y of [-h / 2, h / 2])
        for (const x of [-w / 2, w / 2]) {
          vertex(b, c, cx + rx * x - ry * y, cy + rx * y + ry * x, cz + z)
        }
    for (const i of [
      0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 2, 6, 7, 2, 7, 3, 0, 1, 5, 0, 5,
      4,
    ]) {
      indices.push(start + i)
    }
  }

  const hip = joint('Hips', -1, 0, 0.88)
  const chest = joint('Spine', hip, 0, 0.105)
  const head = joint('Head', chest, 0, 0.46)
  const shirt = 0xf9fcff,
    ice = 0xd6e4f4,
    navy = 0x243858,
    denim = 0x344f73,
    skin = 0xffc59d
  loft(
    hip,
    navy,
    [
      [0.812, 0.128, 0.056],
      [0.85, 0.167, 0.097],
      [0.967, 0.155, 0.09],
    ],
    10
  )
  loft(
    chest,
    shirt,
    [
      [0.905, 0.185, 0.104, 0, 0, 0xafc0d8],
      [0.923, 0.19, 0.113, 0, 0, ice],
      [0.967, 0.17, 0.11],
      [1.032, 0.176, 0.101, 0, 0, ice],
      [1.14, 0.163, 0.097],
      [1.31, 0.196, 0.111],
      [1.365, 0.201, 0.098],
      [1.404, 0.139, 0.082],
      [1.421, 0.074, 0.06],
    ],
    10
  )
  loft(head, skin, [
    [1.38, 0.058, 0.06],
    [1.478, 0.048, 0.05, 0, -0.004, 0xd28c7d],
    [1.529, 0.069, 0.067],
  ])
  loft(chest, ice, [
    [1.39, 0.091, 0.074],
    [1.415, 0.082, 0.068, 0, 0, shirt],
    [1.442, 0.072, 0.064],
  ])
  loft(
    head,
    skin,
    [
      [1.462, 0.045, 0.049, 0, -0.047],
      [1.486, 0.073, 0.078, 0, -0.022],
      [1.551, 0.097, 0.095, 0, -0.019],
      [1.631, 0.099, 0.098, 0, -0.02],
      [1.69, 0.075, 0.071, 0, -0.02],
    ],
    12
  )
  // Close-cut hair. The first three rings follow the nape, arc over each
  // ear and taper into the temple. The inset rim ends inside the skull.
  const around = 24
  const crown = positions.length / 3
  const fade = [0x675b60, 0x5c5262, 0x615465]
  const sheen = [0x262838, 0x303346, 0x292c3e, 0x313247, 0x28293a]
  for (let i = 0; i < around; i++) {
    const a = (i * 2 * Math.PI) / around
    const side = Math.sin(a),
      back = Math.cos(a)
    const ear = T.MathUtils.smoothstep(0.46 - Math.abs(back - 0.17), 0, 0.46)
    const front = T.MathUtils.smoothstep(-back, 0.24, 0.76)
    const line = 1.507 + 0.051 * T.MathUtils.smoothstep(0.72 - back, 0, 0.72) + 0.033 * ear + 0.087 * front
    const width = 0.091 + 0.014 * T.MathUtils.smoothstep(line, 1.5, 1.55) - 0.003 * front
    const ring = (y: number, w: number, d: number, tint: number) =>
      vertex(head, tint, side * w, y, back * d - 0.019)
    ring(line + 0.002, width - 0.015, width - 0.019, 0x312838)
    ring(line, width, width - 0.002, fade[i % 3])
    ring(Math.max(line + 0.013, 1.552), 0.106 - 0.005 * front, 0.105 - 0.006 * front, 0x383749)
    ring(1.609 + 0.058 * front, 0.107 - 0.009 * front, 0.106 - 0.009 * front, 0x202130)
    ring(1.654 + 0.023 * front, 0.104 - 0.01 * front, 0.103 - 0.01 * front, sheen[i % sheen.length])
    ring(1.69, 0.089, 0.087, 0x292b3e)
    ring(1.714, 0.064, 0.064, 0x222436)
    ring(1.726, 0.034, 0.034, 0x262637)
  }
  const top = vertex(head, 0x252638, 0, 1.729, -0.019)
  const rows = (top - crown) / around
  for (let i = 0; i < around; i++) {
    const start = crown + i * rows,
      next = crown + ((i + 1) % around) * rows
    for (let j = 0; j < rows - 1; j++) {
      const a = start + j,
        b = next + j
      indices.push(a, b, a + 1, a + 1, b, b + 1)
    }
    indices.push(start + rows - 1, next + rows - 1, top)
  }
  // The pack, shoulder straps, raised front pocket and brass pulls move with the spine.
  loft(
    chest,
    navy,
    [
      [0.947, 0.131, 0.067, 0, 0.16, 0x192942],
      [0.97, 0.157, 0.082, 0, 0.16],
      [1.253, 0.155, 0.076, 0, 0.158, denim],
      [1.31, 0.136, 0.068, 0, 0.158, 0x405c7d],
      [1.33, 0.117, 0.042, 0, 0.157, denim],
    ],
    8,
    0.22
  )
  loft(
    chest,
    denim,
    [
      [0.985, 0.115, 0.017, 0, 0.245, navy],
      [1.002, 0.135, 0.034, 0, 0.241],
      [1.113, 0.135, 0.034, 0, 0.24, 0x52728d],
      [1.129, 0.118, 0.023, 0, 0.238],
    ],
    8,
    0.22
  )
  block(chest, 0x182a43, [0, 1.105, 0.275], [0.234, 0.008, 0.006])
  block(chest, 0xe2b583, [0.101, 1.089, 0.281], [0.012, 0.033, 0.005], -0.19)
  block(chest, 0xc58b60, [0, 1.214, 0.241], [0.072, 0.039, 0.013])
  block(chest, 0xffe8b9, [0, 1.215, 0.25], [0.038, 0.007, 0.003])
  block(chest, navy, [0, 1.359, 0.143], [0.075, 0.014, 0.017])

  const limbs: { s: number; arm: number; elbow: number; thigh: number; knee: number; foot: number }[] = []
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'L' : 'R'
    const arm = joint('Arm.' + side, chest, s * 0.189, 0.348)
    const elbow = joint('Elbow.' + side, arm, s * 0.042, -0.279)
    const thigh = joint('Thigh.' + side, hip, s * 0.087, 0)
    const knee = joint('Knee.' + side, thigh, 0, -0.403)
    const foot = joint('Ankle.' + side, knee, 0, -0.388)
    limbs.push({ s, arm, elbow, thigh, knee, foot })
    loft(
      head,
      skin,
      [
        [1.526, 0.008, 0.009, s * 0.093, -0.004],
        [1.55, 0.015, 0.018, s * 0.101, -0.005],
        [1.571, 0.009, 0.012, s * 0.099, -0.004],
      ],
      6
    )
    block(chest, navy, [s * 0.034, 1.336, 0.143], [0.014, 0.055, 0.017], s * 0.12)
    loft(
      chest,
      navy,
      [
        [1.16, 0.022, 0.019, s * 0.153, 0.118],
        [1.35, 0.025, 0.033, s * 0.131, 0.08],
        [1.406, 0.023, 0.048, s * 0.121, 0],
        [1.412, 0.02, 0.025, s * 0.12, 0, denim],
      ],
      6,
      0.35
    )
    loft(
      chest,
      0x223854,
      [
        [0.976, 0.017, 0.048, s * 0.15, 0.159],
        [1.111, 0.025, 0.049, s * 0.154, 0.158],
        [1.124, 0.021, 0.045, s * 0.155, 0.157, 0x6183a0],
      ],
      6,
      0.42
    )
    loft(arm, shirt, [
      [1.135, 0.068, 0.074, s * 0.227, 0, ice],
      [1.149, 0.069, 0.075, s * 0.226, 0, denim],
      [1.157, 0.069, 0.075, s * 0.226],
      [1.29, 0.069, 0.077, s * 0.213],
      [1.357, 0.05, 0.058, s * 0.19],
      [1.371, 0.029, 0.033, s * 0.18],
    ])
    loft(arm, skin, [
      [0.665, 0.013, 0.021, s * 0.232, -0.034, 0xe2a080, elbow],
      [0.692, 0.031, 0.034, s * 0.234, -0.033, skin, elbow],
      [0.733, 0.029, 0.043, s * 0.236, -0.033, skin, elbow],
      [0.778, 0.021, 0.027, s * 0.234, -0.021, skin, elbow],
      [0.926, 0.035, 0.038, s * 0.233, -0.003, skin, elbow],
      [1.016, 0.038, 0.04, s * 0.231, 0, skin, elbow],
      [1.067, 0.033, 0.036, s * 0.23, 0, 0xf1b58d],
      [1.179, 0.046, 0.049, s * 0.223],
    ])
    loft(
      elbow,
      skin,
      [
        [0.683, 0.009, 0.014, s * 0.215, -0.071],
        [0.715, 0.013, 0.017, s * 0.218, -0.063],
        [0.745, 0.009, 0.011, s * 0.221, -0.054],
      ],
      5
    )
    const x = s * 0.088
    loft(thigh, navy, [
      [0.107, 0.065, 0.069, x, 0.002, 0x1d2c46, knee],
      [0.14, 0.068, 0.064, x, 0, denim, knee],
      [0.176, 0.063, 0.061, x, -0.002, navy, knee],
      [0.36, 0.067, 0.072, x, 0, navy, knee],
      [0.44, 0.065, 0.072, x, -0.007, navy, knee],
      [0.49, 0.07, 0.082, x, -0.005, denim],
      [0.527, 0.071, 0.078, x, 0.003],
      [0.742, 0.083, 0.091, x],
      [0.877, 0.084, 0.094, x],
    ])
    loft(
      foot,
      shirt,
      [
        [0.021, 0.054, 0.125, x, -0.043, 0x344661],
        [0.042, 0.059, 0.129, x, -0.044, ice],
        [0.062, 0.058, 0.128, x, -0.044],
        [0.086, 0.054, 0.105, x, -0.03],
        [0.099, 0.045, 0.057, x, 0, denim],
        [0.149, 0.037, 0.037, x, -0.003],
      ],
      8,
      0.65
    )
    block(foot, denim, [x, 0.081, 0.077], [0.052, 0.031, 0.008])
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh = new T.SkinnedMesh(geo, new T.MeshLambertMaterial({ vertexColors: true }))
  mesh.name = 'Student_Uniform'
  mesh.add(bones[hip])
  mesh.bind(new T.Skeleton(bones))
  mesh.frustumCulled = false
  root.add(mesh)

  // The campus sun shadow is cached. This small contact patch follows the feet
  // without baking a stale player silhouette into that map.
  const patch = new T.CircleGeometry(0.41, 24).rotateX(-Math.PI / 2)
  const rgba = new Float32Array(patch.attributes.position.count * 4)
  rgba.set([1, 1, 1, 0.41])
  patch.setAttribute('color', new T.BufferAttribute(rgba, 4))
  const shadow = new T.Mesh(
    patch,
    new T.MeshBasicMaterial({
      color: 0x314369,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    })
  )
  shadow.position.y = 0.061
  shadow.scale.z = 0.65
  root.add(shadow)

  let phase = 0,
    clock = 0
  function move(speed: number, grounded: boolean, dt: number) {
    clock += dt
    shadow.visible = grounded
    const stride = grounded ? Math.min(1, speed * 0.24) : 0.4
    if (grounded) phase += dt * Math.min(14, speed * 2.95)
    const swing = grounded ? Math.sin(phase) * stride : 0.4
    bones[hip].position.y = 0.88 - 0.026 * stride * Math.sin(phase) ** 2
    bones[chest].position.y = 0.105 + 0.004 * Math.sin(clock * 2)
    bones[chest].rotation.set(-0.021 - 0.09 * stride, -swing * 0.08, 0.022 * swing)
    bones[head].rotation.set(0.02 + 0.05 * stride, 0.045 * swing, -0.015 * swing)
    for (const { s, arm, elbow, thigh, knee, foot } of limbs) {
      const lift = grounded ? Math.max(0, s * Math.cos(phase)) * stride : s > 0 ? 0.47 : 0.88
      bones[thigh].rotation.x = s * swing * 0.49 + lift * 0.32
      bones[knee].rotation.x = -lift * 0.76
      bones[foot].rotation.x = -s * swing * 0.36 + lift * 0.26
      bones[arm].rotation.set(-0.047 - s * swing * 0.43, 0, s * 0.03)
      bones[elbow].rotation.x = 0.09 + stride * 0.3
    }
  }
  return { root, move }
}
