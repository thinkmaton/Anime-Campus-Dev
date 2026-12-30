import { scholarsGarden } from './scholarsGarden'
import { campusStones } from './campusStones'
import { climbingWall } from './climbingWall'
import { northLake } from './northLake'
import { grade } from './elevation'
import {
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  type Scene,
  type Texture,
} from 'three'
import {
  Batch,
  footprint,
  offset,
  paint,
  type Footprint,
  type Placement,
  type Solid,
} from './outdoorsGeometry'
import { pave, type Walkway } from './outdoorsPaving'
import { banner, bench, detailsMap, flowerBed, lamppost, noticeboard } from './outdoorsProps'
import buildings from '../../data/buildings.json'
import { ripple } from '../shaders/materials'
import { aquatics, poolMaterial, gymEntrance, palms, type Basin } from './outdoorsAquatics'
import { goal, grandstand, hoop, sports } from './outdoorsSports'

interface Props {
  track: Footprint
  climbingWall: Footprint
  stands?: boolean
  pools: Basin[]
  poolWalk: Footprint
  gymPlaza: Footprint
  courts: { x: number; z: number; rotation?: number }[]
  lamps: number[][]
  benches: number[][]
  beds: number[][]
  boards: number[][]
}

function placement([x, z, rotation = 0]: number[]): Placement {
  return { x, z, rotation }
}

export function createOutdoors(scene: Scene, roads: Walkway[], props: Props) {
  const group = new Group()
  group.name = 'ENV_Campus'
  scene.add(group)
  const boxes: Solid[] = []
  const garden = scholarsGarden(),
    stones = campusStones(),
    climbing = climbingWall(props.climbingWall),
    north = northLake()
  group.add(garden.group, stones.group, north.group, climbing.group)
  boxes.push(...garden.boxes, ...stones.boxes, ...north.boxes, ...climbing.boxes)
  const solid = new MeshLambertMaterial({ vertexColors: true })
  const art = new MeshLambertMaterial({
    map: detailsMap(),
    vertexColors: true,
    side: DoubleSide,
    alphaTest: 0.4,
  })
  const clusters: { mesh: InstancedMesh; matrices: Matrix4[]; distance: number }[] = []
  function instances(
    name: string,
    geo: BufferGeometry,
    points: Placement[],
    distance: number,
    mat: Material = solid
  ) {
    if (!points.length) return
    const mesh = new InstancedMesh(geo, mat, points.length)
    mesh.name = name
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.castShadow = mat === solid || name === 'ENV_Palm'
    mesh.receiveShadow = true
    const matrices = points.map((p) =>
      new Matrix4().makeRotationY(p.rotation).setPosition(p.x, grade(p.x, p.z), p.z)
    )
    clusters.push({ mesh, matrices, distance })
    group.add(mesh)
  }

  function ground(name: string, data: { geometry: BufferGeometry; map: Texture }) {
    const mat = new MeshLambertMaterial({
      map: data.map,
      vertexColors: true,
      polygonOffset: true,
      polygonOffsetUnits: -3,
    })
    const mesh = new Mesh(data.geometry, mat)
    mesh.name = name
    mesh.receiveShadow = true
    if (name === 'ENV_Paving') scene.add(mesh)
    else group.add(mesh)
  }
  const gym = buildings.find((b) => b.id === 'gym')!
  const court = gymEntrance(props.gymPlaza, gym)
  const swim = aquatics(props.pools, props.poolWalk)
  const surfaces: Walkway[] = [
    ...roads,
    { ...props.gymPlaza, type: 'plaza' },
    ...swim.terrace.map((p) => ({ ...p, type: 'plaza' })),
  ]
  ground('ENV_Paving', pave(surfaces))
  const gymFacade = new Mesh(court.geometry, solid)
  gymFacade.name = 'ENV_Qingling'
  const plaque = new Mesh(
    new PlaneGeometry(1.08, 3.96),
    new MeshBasicMaterial({
      map: paint(128, 512, (c) => {
        c.fillStyle = '#a3382d'
        c.fillRect(0, 0, 128, 512)
        c.lineWidth = 3
        c.strokeStyle = '#e8ad60'
        c.strokeRect(5, 5, 118, 502)
        c.font = 'bold 92px "Kaiti SC",STKaiti,serif'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.shadowColor = '#69271f'
        c.shadowOffsetY = 3
        c.fillStyle = '#ffe49f'
        for (const [i, ch] of [...gym.name].entries()) c.fillText(ch, 64, 109 + i * 148)
      }),
    })
  )
  plaque.rotation.y = Math.PI / 2
  plaque.position.set(gym.position[0] + gym.length / 2 + 0.94, 5.49, gym.position[2] + 10.25)
  gymFacade.add(plaque)
  const poolside = new Mesh(swim.dry, solid)
  poolside.name = 'ENV_Poolside'
  const pool = new Mesh(swim.water, poolMaterial(ripple))
  pool.name = 'ENV_Swimming'
  gymFacade.castShadow = gymFacade.receiveShadow = true
  poolside.castShadow = poolside.receiveShadow = true
  pool.receiveShadow = true
  group.add(gymFacade, poolside, pool)
  const green = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
  instances('ENV_Palm', palms(), [...court.plants, ...swim.plants], 142, green)
  boxes.push(...swim.boxes, ...court.boxes)
  const athletic = sports(
    props.track,
    props.courts.map((p) => ({ ...p, rotation: p.rotation ?? 0 }))
  )
  ground('ENV_Athletics', athletic)
  instances('PROP_Hoop', hoop(), athletic.hoops, 123)
  const glass = new Batch()
  glass.quad(0xbfe5ff, [-0.88, 3, -2.2], [0.88, 3, -2.2], [0.88, 4.04, -2.2], [-0.88, 4.04, -2.2])
  instances(
    'PROP_Backboard',
    glass.finish(),
    athletic.hoops,
    82,
    new MeshBasicMaterial({
      vertexColors: true,
      side: DoubleSide,
      transparent: true,
      opacity: 0.33,
      depthWrite: false,
    })
  )
  instances('PROP_Goal', goal(), athletic.goals, 158)
  for (const p of athletic.hoops) {
    boxes.push(footprint(p, 1.04, 0.36, 1.76), footprint(offset(p, 0, -0.54), 0.51, 2.35, 0.51))
  }
  for (const p of athletic.goals) {
    for (const side of [-1, 1]) boxes.push(footprint(offset(p, side * 3.66, 0.83), 0.13, 2.5, 1.79))
    boxes.push(footprint(offset(p, 0, 1.36), 7.33, 2.5, 0.12))
  }
  if (props.stands !== false) {
    const stand = grandstand(props.track)
    const mesh = new Mesh(stand.geometry, solid)
    mesh.position.set(stand.base.x, 0, stand.base.z)
    mesh.rotation.y = stand.base.rotation
    mesh.name = 'ENV_Grandstand'
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    boxes.push(...stand.boxes)
  }

  const lamps = props.lamps.map(placement)
  const benches = props.benches.map(placement)
  const boards = props.boards.map(placement)
  const beds = props.beds.map(placement)
  instances('PROP_Lamp', lamppost(), lamps, 115)
  instances('INT_Bench', bench(), benches, 80)
  const seats = benches.map((p) => ({ x: p.x, y: grade(p.x, p.z) + 0.49, z: p.z, yaw: p.rotation + Math.PI }))
  seats.push(...garden.seats, ...north.seats)
  const signs = lamps.filter((_, i) => i % 3 === 0)
  const fabric = banner()
  instances('PROP_BannerMount', fabric.solid, signs, 88)
  instances('PROP_Banner', fabric.artwork, signs, 88, art)
  const board = noticeboard()
  instances('PROP_Noticeboard', board.solid, boards, 90)
  instances('PROP_Notices', board.artwork, boards, 90, art)
  const bed = flowerBed()
  instances('PROP_Planter', bed.solid, beds, 90)
  instances('PROP_Flowers', bed.artwork, beds, 65, art)

  // Soft contact darkening remains on low settings with sun shadows disabled.
  const contacts = new Batch()
  function prop(p: Placement, w: number, h: number, d: number) {
    const body = footprint(p, w, h, d)
    body.y += grade(p.x, p.z)
    boxes.push(body)
    const a = body.w * 0.78 + 0.2,
      b = body.d * 0.78 + 0.2
    contacts.ground(0xffffff, p.x - a, p.z - b, p.x + a, p.z + b, grade(p.x, p.z) + 0.056)
  }
  for (const p of benches) prop(p, 2.1, 0.89, 0.65)
  for (const p of lamps) prop(p, 0.32, 4.5, 0.32)
  for (const p of boards) prop(p, 3.01, 2.26, 0.28)
  for (const p of beds) prop(p, 3.6, 0.5, 1.4)
  const shade = paint(64, 64, (ctx) => {
    const gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
    gradient.addColorStop(0, 'rgba(27,40,65,.35)')
    gradient.addColorStop(1, 'rgba(27,40,65,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 64, 64)
  })
  const contactMesh = new Mesh(
    contacts.finish(),
    new MeshBasicMaterial({
      map: shade,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetUnits: -4,
    })
  )
  contactMesh.name = 'ENV_ContactShadows'
  group.add(contactMesh)

  // Repack the visible instance prefix only after crossing a 5 m threshold.
  let lastX = Infinity,
    lastZ = Infinity,
    lastLow = false
  function update(x: number, z: number, low: boolean) {
    if (lastLow === low && (lastX - x) ** 2 + (lastZ - z) ** 2 < 25) return
    lastX = x
    lastZ = z
    lastLow = low
    stones.update(x, z)
    climbing.update(x, z, low)
    north.update(x, z)
    garden.group.visible = Math.hypot(x + 258, z - 222) < (low ? 55 : 85)
    const range = low ? 165 : 215
    gymFacade.visible = (x - props.gymPlaza.x) ** 2 + (z - props.gymPlaza.z) ** 2 < range ** 2
    poolside.visible = pool.visible =
      (x - props.pools[0].x) ** 2 + (z - props.pools[0].z) ** 2 < (range + 20) ** 2
    for (const { mesh, matrices, distance } of clusters) {
      const radius = distance * (low ? 0.64 : 1)
      let count = 0
      for (const matrix of matrices) {
        const e = matrix.elements
        if ((e[12] - x) ** 2 + (e[14] - z) ** 2 <= radius ** 2) mesh.setMatrixAt(count++, matrix)
      }
      mesh.count = count
      mesh.visible = count > 0
      if (count) {
        mesh.instanceMatrix.needsUpdate = true
        mesh.computeBoundingSphere()
      }
    }
  }
  update(0, 0, false)
  // The north wing occludes the stadium, pools and roadside prop batches.
  // Keep the courtyard ground visible through the classroom doors.
  function indoors(inside: boolean) {
    group.visible = !inside
  }
  return { boxes, seats, update, indoors }
}
