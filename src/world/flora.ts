import waterfront from '../../data/waterfront.json'
import { grade } from './elevation'
import * as T from 'three'
import { rng, asset, canvasMap, loader } from '../engine/assets'
import { wind } from '../shaders/materials'
import layout from '../../data/campus_layout.json'
import vegetation from '../../data/vegetation.json'
import roads from '../../data/roads.json'
import props from '../../data/props.json'
import buildings from '../../data/buildings.json'
import type { Box } from '../player/physics'

function foliageTexture(grass: boolean) {
  const random = rng(764)
  return canvasMap(512, 512, (c) => {
    if (grass) {
      for (let i = 0; i < 68; i++) {
        const x = random() * 512,
          dx = random() * 94 - 47,
          y = 120 + random() * 285
        c.fillStyle = ['#bace6e', '#eef396', '#f3ffd8', '#89bc63'][i % 4]
        c.beginPath()
        c.moveTo(x - 8, 512)
        c.quadraticCurveTo(x, 380, x + dx, y)
        c.lineTo(x + 7, 512)
        c.fill()
      }
      return
    }
    for (let j = 0; j < 65; j++) {
      const t = random() * Math.PI * 2,
        d = Math.sqrt(random()) * 176
      const x = 256 + Math.sin(t) * d,
        y = 256 + Math.cos(t) * d * 0.88
      for (let i = 0; i < 20; i++) {
        const a = t + random() * 4 - 2,
          k = random() * 67
        const f = 155 + Math.round(random() * 96)
        c.fillStyle = 'rgb(' + f + ',' + Math.min(255, f + 4) + ',' + (f - 14) + ')'
        c.beginPath()
        c.ellipse(
          x + Math.sin(a) * k,
          y + Math.cos(a) * k,
          7 + random() * 7,
          12 + random() * 13,
          -a,
          0,
          Math.PI * 2
        )
        c.fill()
      }
    }
  })
}

function AnimeTreeMaterial(map: T.Texture) {
  const mat = new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: 0.38 })
  mat.onBeforeCompile = (s) => {
    s.uniforms.breeze = wind
    s.vertexShader =
      'uniform float breeze;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float p=instanceMatrix[3].x+position.z*.8+position.y;
      transformed.x+=min(position.y*.09,1.)*(.115*sin(1.6*breeze+p)+.055*cos(3.2*breeze+p*3.1));
      transformed.z+=min(position.y*.04,1.)*.1*cos(1.3*breeze+p);
    `
      )
  }
  return mat
}

function crown(style: 'broad' | 'pine' | 'bush' | 'grass' | 'far') {
  const random = rng(567)
  const pos: number[] = [],
    colors: number[] = [],
    tex: number[] = [],
    indices: number[] = []
  const col = new T.Color()
  function patch(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    tilt: number,
    spin: number,
    light: number
  ) {
    const k = pos.length / 3
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const dx = w * i * 0.5,
        dy = h * j * 0.5
      pos.push(
        x + dx * Math.cos(spin) + dy * Math.sin(tilt) * Math.sin(spin),
        y + dy * Math.cos(tilt),
        z - dx * Math.sin(spin) + dy * Math.sin(tilt) * Math.cos(spin)
      )
      const t = T.MathUtils.clamp(light + j * 0.11, 0, 1)
      col
        .set('#286954')
        .lerp(new T.Color('#73b84c'), t * t)
        .lerp(new T.Color('#daec66'), t ** 5 * 0.72)
      if (style === 'grass') col.set(j > 0 ? '#c2de87' : '#699e53')
      colors.push(...col.toArray())
      tex.push(i * 0.5 + 0.5, j * 0.5 + 0.5)
    }
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  if (style === 'grass') {
    for (let i = 0; i < 4; i++) patch(0, 0.225, 0, 1.6, 0.48, 0, i * 1.6, 0.7)
  } else if (style === 'pine') {
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 8; j++) {
        const a = j * 0.7854 + i * 0.8,
          r = 1.42 - i * 0.122
        patch(
          Math.sin(a) * r,
          2.95 + i * 0.73,
          Math.cos(a) * r,
          1.12 * r + 1.02,
          r + 1.72,
          -0.66,
          a,
          0.33 + random() * 0.55
        )
      }
  } else {
    const bush = style === 'bush',
      far = style === 'far'
    const groups = bush ? 4 : far ? 6 : 13
    for (let g = 0; g < groups; g++) {
      const a = g * 2.399,
        d = bush ? 0.46 : g < 8 ? 2.38 : g < 12 ? 1.41 : 0
      const cx = Math.sin(a) * d,
        cz = Math.cos(a) * d,
        cy = bush ? 0.87 + random() * 0.35 : 5.27 + g * 0.186 + random() * 0.64
      const radius = bush ? 0.72 : 1.58 + random() * 0.69
      for (let i = 0; i < (bush ? 8 : far ? 3 : 10); i++) {
        const angle = i * 2.39996,
          up = 2 * random() - 1,
          k = radius * Math.sqrt(1 - up * up) * random() ** 0.36
        const x = Math.sin(angle) * k,
          z = Math.cos(angle) * k
        const bright = 0.58 + up * 0.32 + ((0.65 * z - 0.8 * x) / radius) * 0.24 + random() * 0.13
        const size = radius * (far ? 2.34 : 1.2 + random() * 0.56)
        patch(cx + x, cy + up * radius * 0.63, cz + z, size, size * 0.86, random() * 2 - 1, angle, bright)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  geo.setIndex(indices)
  return geo
}

export async function flora(scene: T.Scene, solids: Box[]) {
  const random = rng(vegetation.seed),
    boxes: Box[] = []
  const trees = vegetation.trees.slice(),
    shrubs = vegetation.shrubs.slice(),
    grass: number[][] = []
  for (const b of buildings) if (b.courtyard?.tree) trees.push(b.courtyard.tree)
  for (const b of buildings)
    for (const [x, z, s] of b.academy?.trees ?? []) trees.push([x + b.position[0], z + b.position[2], s])
  const willowPlots = [...waterfront.lanxi.willows, ...waterfront.yixian.willows].map(([x, z]) => ({
    x,
    z,
    w: 4,
    d: 4,
  }))
  const occupied = [
    ...willowPlots,
    { x: -258, z: 222, w: 55, d: 41 },
    { x: -124.5, z: -230, w: 117, d: 38 },
    { x: -148.5, z: -197, w: 7, d: 28 },
    { x: -134.5, z: -192, w: 21, d: 4 },
    { x: -117, z: 157, w: 6, d: 34 },
    { x: -134, z: 99, w: 16, d: 11 },
    props.gymPlaza,
    ...props.pools,
    props.poolWalk,
    { x: 0, z: -55, w: 32, d: 65 },
    ...roads,
    ...layout.lakes,
    props.track,
    ...props.courts.map((p) => ({ ...p, w: 19, d: 32 })),
    ...buildings.map((b) => ({
      x: b.position[0],
      z: b.position[2],
      w: b.rotation ? b.width : b.length,
      d: b.rotation ? b.length : b.width,
    })),
    ...solids,
    ...layout.places.map((p) => ({ ...p, w: 4, d: 4 })),
    { x: 0, z: 0, w: 97, d: 56 },
  ]
  function clear(x: number, z: number, pad: number) {
    return !occupied.some((b) => Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad)
  }
  // Deliberate rows along boulevards; keep player routes and facility footprints clear.
  const insert = (x: number, z: number, s: number, pad: number) => {
    if (!clear(x, z, pad) || trees.some((t) => (x - t[0]) ** 2 + (z - t[1]) ** 2 < 28)) return
    trees.push([x, z, s])
  }
  for (const [x, z, s] of vegetation.lakeside) insert(x, z, s, 1.1)
  for (const [x0, z0, x1, z1, margin, spacing] of vegetation.avenues) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / spacing))
    for (let i = 0; i <= n; i++)
      for (const dir of [-1, 1]) {
        const x = x0 + ((x1 - x0) * i) / n + (x0 === x1 ? margin * dir : 0)
        const z = z0 + ((z1 - z0) * i) / n + (z0 === z1 ? margin * dir : 0)
        insert(x + random() * 0.55, z + random() * 0.55, 1.08 + random() * 0.28, 1.9)
      }
  }
  // Clipped hedges frame the terrace and the monument without obscuring the axis.
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 20; j++) shrubs.push([sign * (12.8 + 0.89 * j), -36.5, 0.67 + 0.13 * random()])
    for (let j = 0; j < 12; j++) shrubs.push([sign * 4.36, -44 - j * 1.17, 0.68 + 0.19 * random()])
    for (const z of [-46, -54, -62]) trees.push([sign * 6.85, z, 0.79 + random() * 0.1])
  }
  for (let i = 0; i < vegetation.scatter * 9 && trees.length < vegetation.scatter; i++) {
    const x = random() * 417 - 326,
      z = random() * 614 - 265
    if (!clear(x, z, 3.2) || trees.some((t) => (x - t[0]) ** 2 + (z - t[1]) ** 2 < 38)) continue
    trees.push([x, z, 0.79 + random() * 0.63])
    if (random() < 0.51) shrubs.push([x + 1, z - 1, 0.62 + random() * 0.58])
  }
  for (let i = 0; i < 3800; i++) {
    const x = random() * 384 - 312,
      z = random() * 578 - 252
    if (clear(x, z, 0.55)) grass.push([x, z, 0.48 + random() * 0.63])
  }
  for (const [x, z, s] of [...trees, ...vegetation.conifers]) {
    const diameter = 0.57 * s
    boxes.push({ x, z, y: grade(x, z) + 1.6, w: diameter, h: 3.2, d: diameter })
  }
  const leaf = AnimeTreeMaterial(foliageTexture(false))
  const grassMat = AnimeTreeMaterial(foliageTexture(true))
  const trunkModel = await loader.loadAsync(asset('models/flora-0.glb'))
  const trunk = trunkModel.scene.children[0] as T.Mesh
  trunk.updateMatrix()
  const bark = trunk.geometry.clone()
  // Quantized glTF positions require float conversion before baking the node transform.
  const attr = bark.getAttribute('position')
  const coords = new Float32Array(3 * attr.count)
  for (let i = 0; i < attr.count; i++)
    new T.Vector3()
      .fromBufferAttribute(attr, i)
      .applyMatrix4(trunk.matrix)
      .toArray(coords, 3 * i)
  bark.setAttribute('position', new T.BufferAttribute(coords, 3))
  bark.computeBoundingBox()
  bark.computeBoundingSphere()
  const batches: {
    mesh: T.InstancedMesh
    items: { x: number; z: number; m: T.Matrix4; color: T.Color }[]
    near: number
    far: number
  }[] = []
  const barkMaterial = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  function add(
    geo: T.BufferGeometry,
    mat: T.Material,
    points: number[][],
    near: number,
    far: number,
    cast: boolean
  ) {
    const mesh = new T.InstancedMesh(geo, mat, points.length)
    mesh.name = 'ENV_' + (geo === bark ? 'Trunk' : mat === grassMat ? 'Grass' : 'Canopy')
    mesh.castShadow = cast
    mesh.receiveShadow = geo === bark
    if (mat === leaf && cast) {
      // Use a more porous leaf silhouette for the sunlight passing through the canopy.
      const depth = new T.MeshDepthMaterial({
        depthPacking: T.RGBADepthPacking,
        map: leaf.map,
        alphaTest: 0.6,
      })
      depth.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          '#include <alphatest_fragment>',
          `
          #include <alphatest_fragment>
          vec2 cell=floor(vMapUv*21.);
          if(fract(52.982*fract(dot(cell,vec2(.06711,.00583))))<.72)discard;`
        )
      }
      mesh.customDepthMaterial = depth
    }
    scene.add(mesh)
    const items = points.map(([x, z, s], i) => {
      const m = new T.Matrix4().makeRotationY((x + z * 17) * 1.35)
      m.scale(new T.Vector3(s, s * (0.9 + Math.abs(Math.sin(z * 22)) * 0.18), s))
      m.setPosition(x, grade(x, z) + (points === shrubs && i < vegetation.shrubs.length ? 0.23 : 0), z)
      const color = new T.Color(0xffffff)
      if (mat === leaf)
        color
          .lerp(new T.Color(vegetation.palette[i % vegetation.palette.length]), 0.18 + (i % 3) * 0.09)
          .multiplyScalar(1.28)
      return { x, z, m, color }
    })
    batches.push({ mesh, items, near, far })
  }
  add(bark, barkMaterial, trees, 0, 54, true)
  add(
    new T.CylinderGeometry(0.12, 0.28, 6, 6, 1, true).translate(0, 3, 0),
    new T.MeshLambertMaterial({ color: '#795841' }),
    trees,
    54,
    188,
    false
  )
  add(
    new T.CylinderGeometry(0.115, 0.28, 7, 9).translate(0, 3.5, 0),
    new T.MeshLambertMaterial({ color: '#6f4c3d' }),
    vegetation.conifers,
    0,
    135,
    true
  )
  add(crown('broad'), leaf, trees, 0, 54, true)
  add(crown('far'), leaf, trees, 54, 188, false)
  add(crown('pine'), leaf, vegetation.conifers, 0, 135, true)
  add(crown('bush'), leaf, shrubs, 0, 78, true)
  add(
    new T.CylinderGeometry(0.081, 0.127, 1.12, 7).translate(0, 0.56, 0),
    new T.MeshLambertMaterial({ color: '#735745' }),
    shrubs,
    0,
    78,
    true
  )
  add(crown('grass'), grassMat, grass, 0, 46, false)
  const shade = canvasMap(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#19343dd0')
    g.addColorStop(0.22, '#36506d67')
    g.addColorStop(1, '#354f6100')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })
  const contact = new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })
  add(
    new T.PlaneGeometry(7, 7).rotateX(-Math.PI / 2).translate(0, 0.071, 0),
    contact,
    [...trees, ...vegetation.conifers],
    0,
    99,
    false
  )
  function update(x: number, z: number, low: boolean, inside = false) {
    for (const { mesh, items, near, far } of batches) {
      let n = 0
      const factor = inside ? 0.23 : low ? 0.64 : 1
      for (const item of items) {
        const dist = (item.x - x) ** 2 + (item.z - z) ** 2
        if (dist < (near * factor) ** 2 || dist >= (far * factor) ** 2) continue
        mesh.setMatrixAt(n, item.m)
        mesh.setColorAt(n, item.color)
        n++
      }
      mesh.count = n
      mesh.visible = n > 0
      if (n) {
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true
        mesh.computeBoundingSphere()
      }
    }
  }
  return { boxes, update }
}
