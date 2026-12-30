import * as T from 'three'
import buildings from '../../data/buildings.json'
import room from '../../data/class14.json'
import dorm from '../../data/dorm.json'
import plaza from '../../data/zhesheng.json'
import { place, type Position } from './placement'
import type { Box } from '../player/physics'
import { solids, type WalkPlan } from './walk'
import type { DormAction } from './dorm'

export const classSite = place(room.campus, buildings),
  dormSite = place(dorm.campus, buildings),
  squareSite = place(plaza, buildings)
export const plazaFootprint = squareSite.obstacle({
  x: 0,
  y: 0,
  z: 0,
  w: plaza.size[0],
  d: plaza.size[1],
  h: 1,
})
type Activity = {
  walk: WalkPlan
  interactions?: DormAction[]
  stop?: () => void
  speaker?: () => { level: number; mouth: number }
  update: (time: number, level: number, eye: T.Vector3, camera: T.Camera) => void
}
export type Lesson = 'quiet' | 'song' | 'meal' | 'meeting'
type Zone = ReturnType<typeof place>
type Key = Lesson | 'square' | 'dorm'
export function inClass(p: Position, pad = 0) {
  return (
    Math.abs(p.y - classSite.y) < 1.16 &&
    Math.abs(p.x - classSite.x) < room.length / 2 + pad &&
    Math.abs(p.z - classSite.z) < room.width / 2 + pad
  )
}
export function inSquare(p: Position, pad = 0) {
  return (
    Math.abs(p.x - squareSite.x) < plazaFootprint.w / 2 + pad &&
    Math.abs(p.z - squareSite.z) < plazaFootprint.d / 2 + pad
  )
}
export function inDormRoom(p: Position, pad = 0) {
  const { x, y, z } = dormSite.local(p)
  return Math.abs(y) < 1.18 && Math.abs(x) < 2.1 + pad && z > -6.65 - pad && z < 3.4 + pad
}
function release(scene: T.Group) {
  const materials = new Set<T.Material>(),
    geometries = new Set<T.BufferGeometry>()
  scene.traverse((o) => {
    if (o instanceof T.DirectionalLight) o.dispose()
    if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line) {
      if (o instanceof T.InstancedMesh) o.dispose()
      geometries.add(o.geometry)
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m)
    }
  })
  const maps = new Set<T.Texture>()
  for (const m of materials) {
    for (const item of Object.values(m)) if (item instanceof T.Texture) maps.add(item)
    m.dispose()
  }
  maps.forEach((t) => t.dispose())
  geometries.forEach((g) => g.dispose())
  scene.removeFromParent()
  scene.clear()
}

// One campus scene and one live collision array. Swap a group's geometry and
// colliders together. Late results after a map jump never recreate a departed zone.
export function activities(scene: T.Scene, boxes: Box[], dirty: () => void) {
  const fixed = boxes.length
  const eye = new T.Vector3()
  function reindex() {
    boxes.length = fixed
    boxes.push(...classroom.boxes, ...square.boxes, ...bedroom.boxes)
    dirty()
  }
  function region(site: Zone) {
    let group: T.Group | undefined,
      content: Activity | undefined,
      requested = '',
      serial = 0
    let pending: Promise<void> = Promise.resolve()
    const zoneBoxes: Box[] = []
    function clear() {
      content?.stop?.()
      if (group) release(group)
      group = content = undefined
      zoneBoxes.length = 0
    }
    function request(key: Key | '', low: boolean) {
      const name = key ? key + Number(low) : ''
      if (requested === name) return pending
      requested = name
      const token = ++serial
      if (!key) {
        clear()
        reindex()
        return (pending = Promise.resolve())
      }
      const next = new T.Group()
      next.name = 'ENV_' + key
      next.position.set(site.x, site.y, site.z)
      next.rotation.y = site.angle
      async function load(key: Key) {
        try {
          const built =
            key === 'dorm'
              ? (await import('./dorm')).bedroom(next)
              : key === 'square'
                ? (await import('./square')).square(next, low)
                : await (await import('./room')).classroom(next, key, low)
          if (token !== serial) {
            release(next)
            return
          }
          clear()
          group = next
          content = built
          scene.add(group)
          zoneBoxes.push(...solids(built.walk).map(site.obstacle))
          reindex()
        } catch (e) {
          release(next)
          if (token === serial) {
            requested = ''
            throw e
          }
        }
      }
      return (pending = load(key))
    }
    return {
      request,
      boxes: zoneBoxes,
      get data() {
        return content
      },
      update(time: number, level: number, cam: T.Camera) {
        if (!content) return
        site.local(cam.position, eye)
        content.update(time, level, eye, cam)
        if (content.interactions) {
          // Furniture updates its local boxes in place. The player and camera
          // share the corresponding world boxes, including moving door leaves.
          for (const [i, box] of content.walk.boxes.entries()) {
            Object.assign(zoneBoxes[i], site.obstacle(box))
          }
        }
      },
    }
  }
  const classroom = region(classSite),
    bedroom = region(dormSite),
    square = region(squareSite)
  let lesson: Lesson | 'dorm' = 'quiet'
  function stream(x: number, z: number, low: boolean) {
    const classDistance = Math.hypot(x - classSite.x, z - classSite.z)
    const squareDistance = Math.hypot(x - squareSite.x, z - squareSite.z)
    return Promise.all([
      bedroom.request(Math.hypot(x - dormSite.x, z - dormSite.z) < 40 ? 'dorm' : '', false),
      classroom.request(classDistance < 35 && lesson !== 'dorm' ? lesson : '', low),
      square.request(squareDistance < 76 ? 'square' : '', low),
    ])
  }
  return {
    stream,
    dormRoom: () => bedroom.data,
    setLesson(key: Lesson | 'dorm') {
      if (lesson === 'dorm' && key !== 'dorm') bedroom.data?.stop?.()
      lesson = key
    },
    update(time: number, t: number, level: number, cam: T.Camera) {
      if (classroom.data || square.data) cam.updateMatrixWorld()
      if (lesson === 'quiet') classroom.update(time, 0, cam)
      else classroom.update(t, level, cam)
      square.update(time, 0, cam)
      bedroom.update(time, 0, cam)
    },
    stats() {
      return {
        class14: !!classroom.data,
        lesson,
        plaza: !!square.data,
        npcs: square.data?.walk.people.length ?? 0,
        participants: (classroom.data?.walk.people.length ?? 0) + (classroom.data?.speaker ? 1 : 0),
        speaker: classroom.data?.speaker?.(),
      }
    },
  }
}
