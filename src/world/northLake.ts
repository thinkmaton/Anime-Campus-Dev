import * as T from 'three'
import type { Box } from '../player/physics'
import { ripple } from '../shaders/materials'
import { Batch, paint, randomSequence, type Point } from './outdoorsGeometry'
import { pave } from './outdoorsPaving'
import { willow, bankLeaves } from './lakesPlants'
import { lakesideDorms } from './northLakeDorms'

const cx = -122,
  cz = -225.8
// The guide confirms a rounded bank behind the dormitories. The second
// character in its lake label is unclear, so no name is carved here.
function bank(a: number, extra = 0): Point {
  const radius = 8.7 * (1 + 0.066 * Math.cos(3 * a) + 0.048 * Math.sin(5 * a))
  const dx = Math.cos(a),
    dz = Math.sin(a)
  const n = Math.hypot(dx / 37, dz / radius)
  return [cx + dx * 37 + (extra * dx) / (37 * n), 0, cz + dz * radius + (extra * dz) / (radius * n)]
}

function water() {
  // Project the two nearby facade planes into the ripples without a second
  // render pass. The bands use the same 3.5 m storey height as the blocks.
  return new T.ShaderMaterial({
    uniforms: { clock: ripple },
    vertexShader: `varying vec3 surface;
      void main(){
        surface=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec3 surface;uniform float clock;
      vec3 wall(vec3 sky, float across, float y, float width, float h){
        float inside=(1.-smoothstep(width-.5,width+.5,abs(across)))*(1.-smoothstep(h-.5,h+.6,y));
        float f=fract(y/3.5);
        vec3 tint=vec3(.47,.147,.071);
        if(abs(fract(across*.25+.5)-.5)<.29&&f>.29&&f<.81)tint=vec3(.066,.124,.14);
        if(f<.06)tint=vec3(.72,.74,.71);
        return mix(sky,tint,inside);
      }
      void main(){
        vec2 p=surface.xz;
        float t=clock*.68;
        float a=sin(p.y*3.9+t+sin(p.x*2.+t))+sin(p.y*7.3-p.x*.92-t);
        float q=sin(p.x*4.+a)*sin(p.y*17.+t+a);
        vec3 ray=normalize(surface-cameraPosition);
        vec3 sky=mix(vec3(.18,.386,.135),vec3(.55,.8,.95),smoothstep(.08,.37,-ray.y));
        float n=(surface.z+238.9)/max(.01,-ray.z);
        float w=(surface.x+165.75)/max(.01,-ray.x);
        float s=(-209.8-surface.z)/max(.01,ray.z);
        if(ray.z<-.05)sky=wall(sky,surface.x+n*ray.x+117.+.125*a,.114-n*ray.y+.31*a+.176*q,17.,14.5);
        if(ray.x<-.05)sky=wall(sky,surface.z+w*ray.z+230.+.125*a,.114-w*ray.y+.31*a+.176*q,14.7,18.);
        if(ray.z>.05)sky=wall(sky,surface.x+s*ray.x+117.+.125*a,.114-s*ray.y+.31*a+.176*q,28.6,18.);
        vec3 base=vec3(.04,.29,.186)+vec3(.011,.036,.024)*a;
        vec3 color=mix(base,sky,.57-.39*abs(ray.y));
        color+=vec3(.33,.42,.42)*smoothstep(2.29,3.,q+a);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  })
}

function blossoms() {
  const rand = randomSequence(465)
  return paint(384, 192, (c) => {
    function dot(x: number, y: number, w: number, h: number, color: string) {
      c.beginPath()
      c.fillStyle = color
      c.ellipse(x, y, w, h, rand() * Math.PI, 0, Math.PI * 2)
      c.fill()
    }
    for (let i = 0; i < 720; i++) {
      const x = 10 + rand() * 364,
        y = 28 + rand() * 151
      dot(x, y, 6 + rand() * 10, 4 + rand() * 6, y > 128 ? '#316348' : i % 3 ? '#448239' : '#80a541')
    }
    for (let i = 0; i < 75; i++) {
      const x = 16 + rand() * 352,
        y = 14 + rand() * 83
      const color = ['#9e298b', '#e966ac', '#ee89ba', '#c23e8c', '#fff0e1'][i % 5]
      for (let k = 0; k < 5; k++) dot(x + Math.sin(k * 1.256) * 6, y + Math.cos(k * 1.256) * 6, 6, 4, color)
      dot(x, y, 2.86, 2.45, '#ffcc67')
    }
  })
}

export function northLake() {
  const group = new T.Group()
  group.name = 'ENV_NorthLake'
  const boxes: Box[] = [],
    seats: { x: number; y: number; z: number; yaw: number }[] = []
  const stone = new Batch(),
    flowers = new Batch(),
    foliage = new Batch()
  const windows = lakesideDorms(group, boxes)
  function mesh(name: string, geometry: T.BufferGeometry, material: T.Material) {
    const item = new T.Mesh(geometry, material)
    item.name = name
    item.receiveShadow = true
    group.add(item)
    return item
  }
  const walk = pave([
    { x: -149, z: -198.45, w: 3.2, d: 29.9, type: 'path' },
    { x: -139.15, z: -192, w: 19.7, d: 3.2, type: 'path' },
    { x: -121.9, z: -213.4, w: 83, d: 3.4, type: 'path' },
    { x: -121.9, z: -236.45, w: 83, d: 2.3, type: 'path' },
    { x: -162, z: -224.7, w: 2.9, d: 23.6, type: 'path' },
    { x: -81.8, z: -224.7, w: 2.8, d: 23.6, type: 'path' },
    { x: -164, z: -230, w: 3.5, d: 4.4, type: 'plaza' },
    { x: -117, z: -237.65, w: 5.2, d: 2.3, type: 'plaza' },
  ])
  mesh('LakePath', walk.geometry, new T.MeshLambertMaterial({ map: walk.map, vertexColors: true }))
  const n = 96,
    outline = new T.Shape()
  const at = (p: Point, y: number): Point => [p[0], y, p[2]]
  const rand = randomSequence(569)
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n,
      b = ((i + 1) * 2 * Math.PI) / n
    const p = bank(a),
      q = bank(b),
      outer = bank(a, 0.357),
      next = bank(b, 0.357)
    if (i === 0) outline.moveTo(p[0], -p[2])
    else outline.lineTo(p[0], -p[2])
    stone.quad(0xb1a994, at(p, 0), at(q, 0), at(q, 0.263), at(p, 0.263))
    stone.quad(0xebe2d2, at(p, 0.263), at(q, 0.263), at(next, 0.263), at(outer, 0.263))
    stone.quad(0xcbbba1, at(outer, 0), at(outer, 0.263), at(next, 0.263), at(next, 0))
    const la = bank(a, 0.173),
      lb = bank(b, 0.173)
    stone.beam(0x5b655c, at(la, 0.928), at(lb, 0.928), 0.042, 0)
    if (i % 2 === 0) {
      stone.box(0x88816d, at(la, 0.644), [0.097, 0.79, 0.097])
      stone.box(0xe8d9b8, at(la, 1.04), [0.126, 0.045, 0.126])
    }
    boxes.push({
      x: (la[0] + lb[0]) / 2,
      y: 0.487,
      z: (la[2] + lb[2]) / 2,
      w: Math.abs(lb[0] - la[0]) + 0.261,
      d: Math.abs(lb[2] - la[2]) + 0.261,
      h: 0.974,
    })
    // Keep the centre view from the dorm balcony open between groups of azaleas.
    if (i % 9 < 6 && Math.abs(p[0] + 117) > 3.6) {
      for (const s of [0.36, 0.68]) {
        const l = bank(a, s),
          r = bank(b, s)
        const h = 0.54 + rand() * 0.3
        flowers.quad(0xffffff, at(l, 0.035), at(r, 0.035), at(r, h), at(l, h), [0, 0, 1, 0, 1, 1, 0, 1])
      }
    }
  }
  outline.closePath()
  const lake = mesh(
    'NorthLakeWater',
    new T.ShapeGeometry(outline).rotateX(-Math.PI / 2).translate(0, 0.106, 0),
    water()
  )
  const trees = [
    [-155.2, -216.46, 1.23],
    [-142.36, -216.6, 1.1],
    [-132, -215.96, 1.06],
    [-102.8, -216.03, 1.14],
    [-89.28, -216.54, 1.27],
    [-152.8, -233.68, 1.21],
    [-95.6, -234.04, 1.11],
  ]
  willow(stone, foliage, trees)
  for (const [x, z, s] of trees) boxes.push({ x, y: 1.68, z, w: 0.49 * s, d: 0.49 * s, h: 3.36 })
  // Raised viewing landings with clear central approach and flanking benches.
  for (const x of [-149, -94]) {
    stone.box(0xe5dcca, [x, 0.08, -215.24], [8.31, 0.16, 3.76])
    boxes.push({ x, y: 0.08, z: -215.24, w: 8.31, h: 0.16, d: 3.76 })
    for (const side of [-1, 1]) {
      const sx = x + side * 2.648,
        sz = -215.54
      stone.box(0xcca777, [sx, 0.604, sz], [2.084, 0.099, 0.506])
      for (const t of [-1, 1]) stone.box(0xaca48c, [sx + t * 0.766, 0.366, sz], [0.165, 0.406, 0.427])
      boxes.push({ x: sx, y: 0.41, z: sz, w: 2.084, h: 0.5, d: 0.506 })
      seats.push({ x: sx, y: 0.653, z: sz, yaw: 0 })
    }
  }
  const bankMesh = mesh(
    'LakeBank',
    stone.finish(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  )
  bankMesh.castShadow = true
  const leaves = mesh('LakeWillows', foliage.finish(), bankLeaves())
  const beds = mesh(
    'LakeAzaleas',
    flowers.finish(),
    new T.MeshBasicMaterial({ map: blossoms(), side: T.DoubleSide, alphaTest: 0.46 })
  )
  return {
    group,
    boxes,
    seats,
    update(x: number, z: number) {
      const distance = Math.hypot(x - cx, z - cz)
      group.visible = distance < 176
      windows.visible = distance < 134
      bankMesh.visible = leaves.visible = distance < 118
      beds.visible = distance < 84
      lake.visible = distance < 149
    },
  }
}
