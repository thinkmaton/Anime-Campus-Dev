import { CylinderGeometry, TorusGeometry, MeshLambertMaterial } from 'three'
import { Batch, type Solid, type Footprint, type Point, type Placement } from './outdoorsGeometry.ts'

export interface Basin extends Footprint {
  lanes: number
}

function block(x: number, z: number, w: number, d: number, h: number): Solid {
  return { x, z, w, d, y: h / 2, h }
}

// Both basins, the poolside dais and the short north service building share a dry mesh.
// Dimensions are compressed estimates from the 00:26, 00:54 and 03:14 aerials.
export function aquatics(pools: Basin[], walk: Footprint) {
  const structure = new Batch()
  const water = new Batch()
  const boxes: Solid[] = []
  const plants: Placement[] = []
  const arch = new TorusGeometry(0.32, 0.034, 5, 8, Math.PI)
  const white = 0xfffae8,
    blue = 0x357fbd,
    metal = 0xabbac7,
    grey = 0xc0c9cb
  for (const pool of pools) {
    const { x, z, w, d, lanes } = pool
    const n = z - d / 2,
      s = z + d / 2,
      l = x - w / 2,
      r = x + w / 2
    boxes.push(block(x, z, w, d, 1.6))
    // U coordinates span the number of lanes. The practice pool has no lane markings.
    const u = lanes || -1
    water.ground(lanes ? 0x42c5e2 : 0x7adddf, l, n, r, s, 0.072, [0, 0, u, 0, u, 1, 0, 1])
    for (const side of [-1, 1]) {
      const end = z + side * (d / 2 + 0.22),
        edge = x + side * (w / 2 + 0.22)
      structure.box(white, [x, 0.099, end], [w + 0.88, 0.065, 0.44])
      structure.box(white, [edge, 0.099, z], [0.44, 0.065, d])
      structure.box(grey, [x, 0.071, end + side * 0.32], [w + 1.48, 0.036, 0.165])
      structure.box(grey, [edge + side * 0.32, 0.071, z], [0.165, 0.036, d])
      // Stainless ladder arcs emerge above the side coping.
      for (const sign of [-1, 1]) {
        const at = z + sign * (d / 2 - 2.3)
        for (const dz of [-0.31, 0.31]) {
          structure.add(arch, metal, [edge - side * 0.15, 0.59, at + dz])
          for (const index of [-1, 1]) {
            const px = edge - side * 0.15 + index * 0.32
            structure.beam(metal, [px, 0.08, at + dz], [px, 0.59, at + dz], 0.068, 6)
          }
        }
        boxes.push(block(edge, at, 0.4, 0.7, 0.91))
      }
    }
    if (!lanes) continue
    const pitch = w / lanes
    for (let i = 0; i < lanes; i++) {
      const lane = l + pitch * (i + 0.5)
      // Starting blocks on the north side, away from the access path.
      structure.box(white, [lane, 0.302, n - 0.63], [0.42, 0.48, 0.5])
      structure.box(blue, [lane, 0.584, n - 0.63], [0.72, 0.08, 0.76])
      boxes.push(block(lane, n - 0.63, 0.72, 0.624, 0.624))
      if (i === 0) continue
      const rope = l + pitch * i
      for (const side of [-1, 1]) {
        structure.box(0xe06051, [rope, 0.105, z + side * (d / 2 - 2.45)], [0.072, 0.066, 4.9])
      }
      structure.box(
        i === 1 || i === lanes - 1 ? 0x65b86a : 0xffe090,
        [rope, 0.105, z],
        [0.072, 0.066, d - 9.8]
      )
    }
    // Low four-step pool bleachers on the west and a red equipment shed on the north.
    for (let j = 0; j < 4; j++) {
      const px = l - 3.3 - j * 0.56,
        height = 0.23 * (j + 1)
      structure.box(0xbf765c, [px, height * 0.5, z], [0.56, height, d - 4])
      structure.box(j % 2 === 0 ? 0xecbb98 : 0xe6a479, [px, height - 0.021, z], [0.59, 0.052, d - 3.96])
      boxes.push(block(px, z, 0.56, d - 4, height))
    }
    const rear = n - 6.1
    structure.box(0xb45342, [x, 1.64, rear], [w, 3.28, 5.5])
    structure.box(0xe3cbb5, [x, 0.24, rear], [w + 0.11, 0.48, 5.64])
    structure.box(0x688c88, [x, 3.42, rear], [w + 0.95, 0.32, 6.6])
    structure.box(0xb0c2ae, [x, 3.59, rear], [w + 0.97, 0.04, 6.63])
    for (let i = -3; i <= 3; i++) {
      const door = i === 0
      const xx = x + i * 3.43,
        zz = rear + 2.89
      structure.box(white, [xx, door ? 1.26 : 1.9, zz], [2.4, door ? 2.51 : 1.24, 0.29])
      structure.box(
        door ? 0x417785 : 0x6eb2ca,
        [xx, door ? 1.21 : 1.9, zz + 0.14],
        [2.18, door ? 2.36 : 1.05, 0.065]
      )
      structure.box(white, [xx, door ? 1.21 : 1.9, zz + 0.18], [0.055, door ? 2.36 : 1.05, 0.03])
    }
    boxes.push(block(x, rear, w, 6.1, 3.58))
  }
  const [main, practice] = pools
  const terrace: Footprint[] = [walk]
  for (const p of pools) terrace.push({ ...p, w: p.w + 5, d: p.d + 8 })
  // Attach the paths to the gym and block tree scatter on the pool deck.
  const left = main.x - main.w / 2 - 5.56
  const east = walk.x + walk.w / 2
  const bottom = main.z + main.d / 2 + 4
  terrace.push(
    { x: left + 1.55, z: main.z, w: 3.1, d: main.d + 8 },
    { x: (east + main.x) / 2, z: practice.z, w: east - main.x, d: practice.d + 8 },
    {
      x: (main.x + east) / 2,
      z: (bottom + walk.z + walk.d / 2) / 2,
      w: east - main.x,
      d: walk.z + walk.d / 2 - bottom,
    }
  )
  for (const p of terrace) boxes.push(block(p.x, p.z, p.w, p.d, 0.033))
  // Palms on the western lake path and in front of the pool's low seating.
  // The east-west arch bridge and both pool entries keep a clear walking line.
  const palmAt = (x: number, z: number) => {
    plants.push({ x, z, rotation: x * 0.9 + z })
    structure.box(white, [x, 0.068, z], [1.38, 0.108, 1.38])
    structure.box(0x8ab65d, [x, 0.132, z], [1.19, 0.072, 1.19])
    boxes.push(block(x, z, 0.45, 0.45, 6.74))
  }
  for (let i = 0; i < 7; i++) palmAt(walk.x - walk.w / 2 + 0.8, main.z - main.d / 2 + 10 + i * 7.7)
  for (let i = 0; i < 3; i++) palmAt(main.x + main.w / 2 - 6 - i * 6, bottom + 1.6)
  // A line of low railings behind the seats leaves the full 2.7 m aisle open.
  const posts = 20
  const fenceX = left + 0.28,
    extent = main.d - 4
  for (let i = 0; i <= posts; i++) {
    const z = main.z + extent * (i / posts - 0.5)
    structure.box(metal, [fenceX, 1.435, z], [0.06, 1.04, 0.06])
  }
  for (const y of [1.42, 1.93]) structure.box(metal, [fenceX, y, main.z], [0.063, 0.065, extent])
  boxes.push(block(fenceX, main.z, 0.072, extent, 1.97))
  return { dry: structure.finish(), water: water.finish(), boxes, terrace, plants }
}

// At grazing angles the water shifts towards sky blue. Lane-floor markings are
// foreshortened with the water, with a narrow, animated caustic interference.
export function poolMaterial(time: { value: number }) {
  const mat = new MeshLambertMaterial({ vertexColors: true })
  mat.onBeforeCompile = (s) => {
    s.uniforms.poolTime = time
    s.vertexShader =
      'varying vec2 poolUv; varying vec2 poolXZ;\n' +
      s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\npoolUv=uv;poolXZ=position.xz;')
    s.fragmentShader =
      'varying vec2 poolUv; varying vec2 poolXZ;uniform float poolTime;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p=poolXZ;
      float t=poolTime*.69;
      float a=sin(p.x*2.5+sin(p.y*2.7+t)+t)+cos(p.y*3.4+p.x*1.9+sin(t+p.x)-t);
      float b=sin(p.x*6.3+sin(p.y*2.9+t))*sin(p.y*4.+p.x*1.7-t);
      float mark=abs(fract(poolUv.x+.008*a+.004*b)-.5);
      float ends=abs(poolUv.y-.5);
      if(poolUv.x>0. && ends<.456 && (mark<.036||(mark<.19&&ends>.451))){
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.014,.15,.35),.8);
      }
      float rim=smoothstep(.81,1.,1.-abs(normalize(vViewPosition).y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.94,1.),rim*.52);
      diffuseColor.rgb+=vec3(.046,.072,.07)*(a+.4*b)+.28*smoothstep(1.73,2.,a+b*.28);
      `
      )
  }
  return mat
}

export function palms() {
  const tree = new Batch()
  tree.add(new CylinderGeometry(0.14, 0.24, 6.74, 9), 0xb08b66, [0, 3.37, 0])
  for (let i = 0; i < 6; i++) {
    tree.add(new CylinderGeometry(0.175 + i * 0.022, 0.19 + i * 0.022, 0.18, 8), 0x976f53, [
      0,
      6.3 - i * 1.13,
      0,
    ])
  }
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39996
    const c = Math.cos(a),
      s = Math.sin(a)
    const span = 2.5 + 0.51 * Math.cos(i * 2.1)
    function part(t: number, width: number): Point {
      const len = t * span
      return [
        c * len - s * width,
        6.5 +
          Math.sin(t * Math.PI) * (0.92 + 0.41 * Math.sin(i * 0.51)) -
          (0.16 + 1.1 * Math.sin(i)) * t -
          Math.abs(width) * 0.48,
        s * len + c * width,
      ]
    }
    for (let k = 0; k < 9; k++) {
      const t = k / 9,
        u = (k + 1) / 9
      for (const side of [-1, 1]) {
        const w = 0.03 + Math.sin(t * Math.PI) * 0.43
        const leaf = side === 1 ? (i % 2 ? 0x46885a : 0x599d4a) : i % 2 ? 0x97c959 : 0x7cba58
        const p = part(t, 0),
          q = part(u, 0),
          r = part(u + 0.09, w * side * 0.86),
          v = part(t + 0.13, w * side)
        if (side < 0) tree.quad(leaf, p, q, r, v)
        else tree.quad(leaf, v, r, q, p)
      }
    }
  }
  return tree.finish()
}

// The east entrance and palm court correspond to the westward sight line at 01:26.
export function gymEntrance(plaza: Footprint, gym: { position: number[]; length: number;open?:boolean }) {
  const b = new Batch()
  const boxes: Solid[] = []
  const plants: Placement[] = []
  const wall = gym.position[0] + gym.length / 2
  const center = gym.position[2]
  const { x, z, w, d } = plaza
  const cream = 0xfff3db,
    stone = 0xd6cbb7,
    red = 0xb34736
  const stepWidth = 17.4
  for (let i = 0; i < 12; i++) {
    const top = (i + 1) * 0.186
    const px = wall + 1.9 + (11 - i) * 0.34
    b.box(stone, [px, top / 2, center], [0.34, top, stepWidth])
    b.box(cream, [px + 0.155, top - 0.023, center], [0.044, 0.05, stepWidth])
    boxes.push(block(px, center, 0.34, stepWidth, top))
  }
  b.box(stone, [wall + 0.865, 1.116, center], [1.73, 2.232, stepWidth])
  boxes.push(block(wall + 0.875, center, 1.75, stepWidth, 2.232))
  // Cream stone stringers divide the east steps into three broad runs. The
  // outer pair are narrow kerbs while the centre pair carry geometric relief.
  for (const side of [-1, 1]) {
    for (const dist of [3.24, 8.57]) {
      const zz = center + side * dist
      const width = dist < 4 ? 0.78 : 0.28
      const slope = (t: number, dy: number, dz = 0): Point => [
        wall + 5.8 - t * 4.12,
        0.28 + t * 2.25 + dy,
        zz + dz,
      ]
      for (const shift of [-1, 0, 1]) {
        const start = slope(0, shift ? 0.087 : 0, shift * (width / 2 - 0.043))
        const end = slope(1, shift ? 0.087 : 0, shift * (width / 2 - 0.043))
        b.beam(cream, start, end, shift ? 0.086 : 0.25, 0)
      }
      if (dist < 4) {
        for (const dz of [-0.215, 0.215]) b.beam(stone, slope(0, -0.059, dz), slope(1, -0.059, dz), 0.28, 0)
        for (let j = 0; j < 8; j++) {
          const t = (j + 0.5) / 8
          for (const s of [-1, 1]) {
            const tip = slope(t, 0.169, s * 0.214)
            for (const d of [-0.045, 0.045]) b.beam(0xe8d9bd, tip, slope(t + d, 0.169), 0.059, 0)
          }
        }
      }
      b.box(cream, [wall + 5.69, 0.29, zz], [0.33, 0.58, width + 0.09])
      b.box(stone, [wall + 5.69, 0.566, zz], [0.39, 0.079, width + 0.12])
      for (let i = 0; i < 8; i++) {
        const px = wall + 5.56 - i * 0.525
        const y = 0.53 + 0.286 * i
        boxes.push(block(px, zz, 0.525, width, y))
      }
    }
    b.box(red, [wall + 0.48, 4.73, center + side * 10.25], [0.88, 9.46, 2.5])
    b.box(stone, [wall + 0.52, 0.34, center + side * 10.25], [1, 0.68, 2.65])
  }
  if(gym.open){
    for(const side of [-1,1]){
      b.box(0x364653,[wall+.19,5.45,center+side*5.0875],[.22,6.51,8.175])
      boxes.push(block(wall+.25,center+side*5.055,.52,8.11,8.58))
    }
    b.box(0x364653,[wall+.19,6.78,center],[.22,3.85,2])
  }else{
    b.box(0x364653, [wall + 0.19, 5.45, center], [0.22, 6.51, 18.35])
    boxes.push(block(wall+.25,center,.52,18.22,8.58))
  }
  b.box(cream, [wall + 0.44, 5.36, center - 9], [0.21, 6.38, 0.138])
  for (let bay = -4; bay <= 4; bay++) {
    const zz = center + bay * 2.0
    if(gym.open && !bay){
      b.box(0x8cc2d1,[wall+.33,6.665,zz],[.12,3.63,1.96])
      b.box(cream,[wall+.44,5.36,zz+1],[.21,6.38,.138])
      continue
    }
    b.box(bay % 2 ? 0x67aabd : 0x8cc2d1, [wall + 0.33, 5.36, zz], [0.12, 6.24, 1.96])
    b.box(cream, [wall + 0.44, 5.36, zz + 1], [0.21, 6.38, 0.138])
    b.box(cream, [wall + 0.44, 3.57, zz], [0.19, 2.74, 0.094])
    for (const side of [-1, 1]) {
      const handle = zz + side * 0.16
      b.beam(0xd6c78e, [wall + 0.536, 3.09, handle], [wall + 0.536, 3.65, handle], 0.056, 8)
      for (const y of [3.14, 3.6]) b.box(0x93876b, [wall + 0.478, y, handle], [0.114, 0.046, 0.042])
    }
  }
  for (const y of [4.91, 6.62, 8.16]) b.box(cream, [wall + 0.42, y, center], [0.14, 0.117, 18.5])
  b.box(red, [wall + 0.88, 8.95, center], [1.81, 1.54, 23.6])
  b.box(0x993933, [wall + 0.88, 8.22, center], [1.94, 0.165, 23.72])
  // Projecting canopy, white soffit ribs and sheltered door piers follow the
  // axes of the three stair runs. Nothing extends into the plaza route.
  b.box(cream, [wall + 1.54, 8.12, center], [3.1, 0.174, 22.36])
  b.box(red, [wall + 3.06, 8.13, center], [0.19, 0.34, 22.53])
  b.box(stone, [wall + 1.585, 8.328, center], [3.19, 0.075, 22.56])
  for (const side of [-1, 1]) {
    for (const dz of [3, 9]) {
      const z = center + side * dz
      b.box(cream, [wall + 0.56, 5.105, z], [0.51, 5.88, 0.52])
      b.box(stone, [wall + 0.559, 2.461, z], [0.65, 0.457, 0.67])
      b.box(cream, [wall + 0.56, 2.74, z], [0.678, 0.106, 0.709])
      b.box(stone, [wall + 0.715, 7.738, z], [0.88, 0.27, 0.712])
      b.box(cream, [wall + 1.746, 7.89, z], [2.62, 0.29, 0.398])
      b.beam(cream, [wall + 0.804, 7.35, z], [wall + 1.722, 7.88, z], 0.262, 0)
      boxes.push(block(wall + 0.557, z, 0.668, 0.7, 8.04))
    }
  }
  b.box(0x708784, [wall + 0.55, 10.82, center], [1.07, 1.92, 23.54])
  for (let i = -7; i < 8; i++) b.box(0x364653, [wall + 1.12, 10.8, center + 1.52 * i], [0.12, 1.02, 1.37])
  for (const side of [-1, 1]) boxes.push(block(wall + 0.5, center + side * 10.25, 1, 2.64, 9.46))
  const gardenX = wall + 6.72
  const middle = (gardenX + x + w / 2) / 2
  const radius = 2.44
  b.add(new CylinderGeometry(radius + 0.12, radius + 0.2, 0.34, 32), 0xc3a68a, [middle, 0.17, z])
  b.add(new CylinderGeometry(radius, radius, 0.045, 32), 0x8a653b, [middle, 0.36, z])
  b.add(new CylinderGeometry(0.66, 0.73, 0.64, 20), 0x86a53c, [middle, 0.67, z])
  const ring = new TorusGeometry(0.69, 0.26, 7, 16).rotateX(-Math.PI / 2)
  for (let i = 0; i < 5; i++) {
    const a = (2 * Math.PI * i) / 5
    b.add(ring, i % 2 ? 0x74ab4d : 0x83b63c, [middle + 1.31 * Math.cos(a), 0.68, z + 1.31 * Math.sin(a)])
  }
  b.add(new TorusGeometry(radius - 0.08, 0.13, 6, 32).rotateX(-Math.PI / 2), 0x52833e, [middle, 0.44, z])
  for (let i = 0; i < 16; i++) {
    const a = (2 * Math.PI * i) / 16
    boxes.push(block(middle + 1.93 * Math.cos(a), z + 1.93 * Math.sin(a), 1.02, 1.02, 1.1))
  }
  for (const side of [-1, 1]) {
    const zz = z + side * (d / 2 - 1)
    for (let i = 0; i < 4; i++) {
      const px = gardenX + i * 3.45
      plants.push({ x: px, z: zz, rotation: px })
      b.box(0xfff4da, [px, 0.093, zz], [1.55, 0.12, 1.55])
      b.box(0x9fc26e, [px, 0.167, zz], [1.41, 0.035, 1.41])
      boxes.push(block(px, zz, 0.45, 0.45, 6.7))
    }
  }
  boxes.push(block(x, z, w, d, 0.033))
  return { geometry: b.finish(), boxes, plants }
}
