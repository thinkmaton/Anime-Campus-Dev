import * as T from 'three'
import { canvasMap, rng } from '../engine/assets'
import layout from '../../data/campus_layout.json'

// Eight nested, rounded contours outside the walkable rectangle. The profile evokes
// the wooded skyline in the 2022 aerials. Neither heights nor slopes are surveyed.
export function woodedHills(scene: T.Scene) {
  const [west, east, north, south] = layout.bounds
  const random = rng(4197)
  const base: number[] = [],
    shade: number[] = [],
    uv: number[] = [],
    triangles: number[] = []
  const edge: { x: number; z: number; dx: number; dz: number }[] = []
  for (const [sx, sz, ex, ez, n, a] of [
    [west, north, east, north, 60, -Math.PI / 2],
    [east, north, east, south, 86, 0],
    [east, south, west, south, 60, Math.PI / 2],
    [west, south, west, north, 86, Math.PI],
  ]) {
    for (let i = 0; i < n; i++)
      edge.push({
        x: sx + ((ex - sx) * i) / n,
        z: sz + ((ez - sz) * i) / n,
        dx: Math.cos(a),
        dz: Math.sin(a),
      })
    for (let i = 0; i < 8; i++) {
      const theta = a + (i * Math.PI) / 16
      edge.push({ x: ex, z: ez, dx: Math.cos(theta), dz: Math.sin(theta) })
    }
  }
  const N = edge.length,
    distances = [4, 15, 30, 46, 65, 83, 105, 134]
  const floor = new T.Color('#396e54'),
    bright = new T.Color('#96bf58'),
    col = new T.Color()
  const foliage = canvasMap(512, 512, (c) => {
    // A silhouette of overlapping broadleaf crowns, with cool shaded undersides.
    for (let group = 0; group < 11; group++) {
      const cx = 111 + random() * 290,
        cy = 122 + random() * 255
      for (let i = 0; i < 240; i++) {
        const a = random() * 6.283,
          r = Math.sqrt(random()) * 83
        const x = cx + Math.cos(a) * r,
          y = cy + Math.sin(a) * r * 0.85
        const v = Math.min(255, Math.floor(176 + random() * 38 - (y - cy) * 0.7))
        c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'
        c.beginPath()
        c.ellipse(x, y, 11 + random() * 9, 9 + random() * 6, a, 0, 6.29)
        c.fill()
      }
    }
  })
  const carpet = canvasMap(512, 512, (c) => {
    c.fillStyle = '#c7c7c7'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 6200; i++) {
      const a = random() * 512,
        b = random() * 512,
        l = i < 700 ? 18 : 4
      c.fillStyle = random() < 0.47 ? '#efffdc61' : '#529f933f'
      c.beginPath()
      c.ellipse(a, b, l, l * 0.72, random() * 3, 0, 6.29)
      c.fill()
    }
  })
  carpet.wrapS = carpet.wrapT = T.RepeatWrapping
  const makeMaterial = (map: T.Texture, vertexColors: boolean) => {
    const m = new T.MeshBasicMaterial({
      map,
      vertexColors,
      side: T.DoubleSide,
      alphaTest: vertexColors ? 0 : 0.44,
    })
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <fog_fragment>',
        T.ShaderChunk.fog_fragment.replace('fogDensity * fogDensity', '0.00001296')
      )
    }
    return m
  }
  const canopy = new T.InstancedMesh(new T.PlaneGeometry(1, 1), makeMaterial(foliage, false), N * 9)
  const o = new T.Object3D()
  let count = 0
  for (const [j, r] of distances.entries()) {
    for (const [i, { x, z, dx, dz }] of edge.entries()) {
      const a = (i * Math.PI * 2) / N
      // Offset the tree line so its lower edge does not trace the map rectangle.
      const offset = (1 + Math.sin(a * 18) * 0.55 + Math.cos(a * 41) * 0.29) * (j === 0 ? 6 : 3)
      const px = x + dx * (r + offset),
        pz = z + dz * (r + offset)
      const ridge =
        29 +
        9 * Math.sin(a * 8 + r * 0.013) +
        6 * Math.cos(a * 17 - r * 0.022) +
        4 * Math.sin(a * 37) +
        40 * Math.exp(-((px + 8) ** 2 + (pz - north) ** 2) / 14200) +
        24 * Math.exp(-((px - west) ** 2 + (pz + 113) ** 2) / 26500) +
        18 * Math.exp(-((px + 42) ** 2 + (pz - south) ** 2) / 15500)
      const y =
        j === 0 || j === 7 ? -1.7 : Math.max(1, ridge * Math.sin(((r - 4) * Math.PI) / 130) + 3 * random())
      const t = 0.22 + random() * 0.4 + 0.13 * Math.cos(a * 17) + Math.max(y, 0) / 290
      col.copy(floor).lerp(bright, t)
      base.push(px, y, pz)
      shade.push(col.r, col.g, col.b)
      uv.push(px / 51, pz / 51)
      if (j > 0) {
        const k = (j - 1) * N + i,
          l = (j - 1) * N + ((i + 1) % N)
        triangles.push(k, l, l + N, k, l + N, k + N)
      }
      if (j === 0) {
        // Three offset rows of low woodland understory hide the transition to the meadow.
        for (let k = 0; k < 3; k++) {
          const depth = 8 + offset * 0.4 + k * 4.5
          o.position.set(
            x + dx * depth + dz * 2 * k,
            k === 2 ? 1 + ridge * 0.17 : 1.2 + random() * 1.5 + k * 1.55,
            z + dz * depth - dx * 2 * k
          )
          o.rotation.set(-0.17, Math.atan2(-dx, -dz) + (random() - 0.5) * 0.72, random() * 0.34 - 0.17, 'YXZ')
          o.scale.set(14 + random() * 4, 10 + random() * 6, 1)
          o.updateMatrix()
          canopy.setMatrixAt(count, o.matrix)
          canopy.setColorAt(count++, col.multiplyScalar(1.08))
        }
      }
      if (j === 0 || j === 7) continue
      o.position.set(px, y + 1, pz)
      o.rotation.set(
        -0.16 - random() * 0.4,
        Math.atan2(-dx, -dz) + (random() - 0.5) * 1.4,
        random() * 0.65 - 0.325,
        'YXZ'
      )
      const size = 11 + random() * 10
      o.scale.set(size, size * (0.63 + random() * 0.35), 1)
      o.updateMatrix()
      canopy.setMatrixAt(count, o.matrix)
      canopy.setColorAt(count++, col.multiplyScalar(1.12))
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(base, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(triangles)
  const slopes = new T.Mesh(geo, makeMaterial(carpet, true))
  slopes.name = 'ENV_Foothills'
  canopy.name = 'ENV_Treeline'
  scene.add(slopes, canopy)
}
