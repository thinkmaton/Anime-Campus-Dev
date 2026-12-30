import { partitionClassroom } from './gallery'
import { campusRooms, librarySign } from './study'
import { auditorium } from './auditorium'
import { quietCorner } from './quiet'
import { dining } from './dining'
import { classroom } from './classroom'
import * as T from 'three'
import config from '../../data/buildings.json'
import room from '../../data/class14.json'
import { AnimeBuildingMaterial, AnimeGlassMaterial, studyLight } from '../shaders/materials'
import { asset, canvasMap, loader } from '../engine/assets'
import type { Box, Ramp } from '../player/physics'

type Seat = { x: number; y: number; z: number; yaw: number }
type Info = {
  seats?: Seat[]
  boxes: Box[]
  ramps: Ramp[]
  doors: { x: number; y: number; z: number; w: number; h: number; name: string }[]
  signs: {
    x: number
    y: number
    z: number
    w: number
    h: number
    text: string
    bg: string
    fg: string
    vertical?: boolean
    yaw?: number
  }[]
}
export type Door = {
  x: number
  y: number
  z: number
  name: string
  open: boolean
  hinge?: T.Group
  toggle: () => void
}
export function buildingDistance(b: (typeof config)[number], x: number, z: number) {
  const flipped = b.rotation % 180 !== 0
  return Math.hypot(
    Math.max(0, Math.abs(b.position[0] - x) - (flipped ? b.width : b.length) / 2),
    Math.max(0, Math.abs(b.position[2] - z) - (flipped ? b.length : b.width) / 2)
  )
}

export async function campus(scene: T.Scene, sky: T.Texture, onProgress: () => void, dirty: () => void) {
  const seats: Seat[] = []
  const boxes: Box[] = [],
    ramps: Ramp[] = [],
    doors: Door[] = []
  const wall = AnimeBuildingMaterial(),
    glass = AnimeGlassMaterial(sky)
  const entries = await Promise.all(
    config.map(async (b) => {
      const response = await fetch(asset('models/' + b.id + '.json'))
      if (!response.ok) throw Error('缺少碰撞数据 ' + b.name)
      const meta: Info = await response.json()
      const zone = new T.Group()
      zone.position.fromArray(b.position)
      zone.rotation.y = T.MathUtils.degToRad(b.rotation)
      zone.name = b.id
      const c = Math.round(Math.cos(zone.rotation.y)),
        s = Math.round(Math.sin(zone.rotation.y))
      const move = <A extends { x: number; z: number; w: number; d: number }>(a: A) => ({
        ...a,
        x: zone.position.x + a.x * c + a.z * s,
        z: zone.position.z + a.z * c - a.x * s,
        w: c ? a.w : a.d,
        d: c ? a.d : a.w,
      })
      function registerSeats(group: Seat[]) {
        for (const s of group) {
          const pos = new T.Vector3(s.x, s.y, s.z)
            .applyAxisAngle(new T.Vector3(0, 1, 0), zone.rotation.y)
            .add(zone.position)
          seats.push({ x: pos.x, y: pos.y, z: pos.z, yaw: s.yaw + zone.rotation.y })
        }
      }
      registerSeats(meta.seats ?? [])
      boxes.push(...meta.boxes.map((a) => ({ ...move(a), y: a.y + zone.position.y })))
      for (const ramp of meta.ramps) {
        const r = move(ramp)
        if (!c) r.axis = ramp.axis === 'x' ? 'z' : 'x'
        if ((ramp.axis === 'x' ? c - s : c + s) < 0) [r.from, r.to] = [r.to, r.from]
        r.from += zone.position.y
        r.to += zone.position.y
        ramps.push(r)
      }
      const classroomMaterial = b.academy
        ? studyLight(
            zone.position.clone().add(new T.Vector3(0, 0, -b.width / 2)),
            b.academy.roomHalf,
            b.academy.rearDepth
          )
        : wall
      const leaves = meta.doors.map((d) => {
        const box = move({ ...d, y: zone.position.y + d.y + d.h / 2, d: 0.1 })
        boxes.push(box)
        const position = move({ ...d, x: d.x + d.w / 2, d: 0.1 })
        const door: Door = {
          name: d.name,
          x: position.x,
          y: zone.position.y + d.y,
          z: position.z,
          open: false,
          toggle() {
            door.open = !door.open
            Object.assign(
              box,
              move({
                x: d.x + (door.open ? 0 : d.w / 2),
                z: d.z - (door.open ? d.w / 2 : 0),
                y: zone.position.y + d.y + d.h / 2,
                w: door.open ? 0.1 : d.w,
                h: d.h,
                d: door.open ? d.w : 0.1,
              })
            )
            if (door.hinge) door.hinge.rotation.y = door.open ? Math.PI / 2 : 0
            dirty()
          },
        }
        door.toggle()
        doors.push(door)
        return { door, d }
      })
      const plaques = new T.Group()
      plaques.visible = false
      for (const sign of meta.signs) {
        const texture = canvasMap(sign.vertical ? 192 : 1024, sign.vertical ? 1024 : 180, (ctx) => {
          if (sign.vertical) {
            ctx.font = 'bold 158px "Kaiti SC", STKaiti, serif'
            ctx.textBaseline = 'middle'
            ctx.textAlign = 'center'
            ctx.fillStyle = sign.fg
            ctx.shadowColor = '#522b24'
            ctx.shadowOffsetX = 5
            ctx.shadowOffsetY = 8
            const letters = Array.from(sign.text)
            letters.forEach((letter, i) => ctx.fillText(letter, 96, ((i + 0.5) * 1024) / letters.length))
            return
          }
          if (b.kind !== 'arts') {
            ctx.fillStyle = sign.bg
            ctx.fillRect(0, 0, 1024, 180)
          }
          ctx.shadowOffsetY = 3
          ctx.shadowColor = '#67361773'
          ctx.fillStyle = sign.fg
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.font = '143px Brush, "Kaiti SC", STKaiti, serif'
          if (b.kind === 'arts') {
            ctx.font = 'bold 86px sans-serif'
            ctx.fillText(sign.text, 512, 101, 988)
            return
          }
          if (sign.text.length > 6) {
            ctx.font = 'bold 128px "Kaiti SC",serif'
            ctx.fillText(sign.text, 512, 95, 974)
            return
          }
          const advance = Math.min(192, 980 / sign.text.length)
          ;[...sign.text].forEach((ch, i) =>
            ctx.fillText(ch, 512 + (i - (sign.text.length - 1) / 2) * advance, 94)
          )
        })
        const p = new T.Mesh(
          new T.PlaneGeometry(sign.w, sign.h),
          new T.MeshBasicMaterial({ map: texture, alphaTest: b.kind === 'arts' || sign.vertical ? 0.34 : 0 })
        )
        p.position.set(sign.x, sign.y, sign.z)
        p.rotation.y = sign.yaw ?? 0
        plaques.add(p)
      }
      const interior =
        b.id === 'canteen'
          ? dining(b.width, b.length, b.windows.bays)
          : b.kind === 'reading'
            ? new T.Group()
            : b.academy
              ? campusRooms(b)
              : b.open && b.kind === 'teaching'
                ? classroom(b.width, b.length, b.windows.bays)
                : null
      function furnish(props: ReturnType<typeof quietCorner>, offset: number[]) {
        const [x, y, z] = offset
        props.group.position.set(x, y, z)
        interior!.add(props.group)
        for (const b of props.boxes)
          boxes.push({
            ...b,
            x: b.x + x + zone.position.x,
            y: b.y + y + zone.position.y,
            z: b.z + z + zone.position.z,
          })
        registerSeats(props.seats.map((s) => ({ ...s, x: s.x + x, y: s.y + y, z: s.z + z })))
      }
      if (b.kind === 'reading') {
        furnish(quietCorner('arts'), [0, 0, 0])
        librarySign(interior!)
      }
      if (b.academy?.platform) furnish(quietCorner('science'), b.academy.platform)
      if (b.academy?.auditorium) furnish(auditorium(), b.academy.auditorium)
      if (interior) {
        interior.visible = false
        zone.add(interior)
      }
      zone.add(plaques)
      scene.add(zone)
      onProgress()
      return {
        b,
        zone,
        classroomMaterial,
        interior,
        plaques,
        leaves,
        level: -1,
        request: -1,
        promise: Promise.resolve(),
        model: null as T.Group | null,
      }
    })
  )
  const academy = entries.find((e) => e.b.id === 'senior2')!
  let gallery: ReturnType<typeof partitionClassroom>
  function indoors(inside: boolean) {
    gallery?.(inside)
    // Ground-floor props are fully occluded by the gallery slab upstairs.
    if (academy.interior) academy.interior.visible = academy.level === 0 && !inside
  }
  let pending = 0
  function setLevel(entry: (typeof entries)[number], level: number) {
    if (entry.request === level) return entry.promise
    entry.request = level
    const { zone, b, plaques, leaves } = entry
    const dispose = (group: T.Group) => {
      group.removeFromParent()
      group.traverse((m) => {
        if (m instanceof T.Mesh) m.geometry.dispose()
      })
    }
    if (level < 0) {
      if (entry.model) dispose(entry.model)
      if (entry.interior) entry.interior.visible = false
      if (entry === academy) gallery = undefined
      entry.model = null
      entry.level = -1
      plaques.visible = false
      return (entry.promise = Promise.resolve())
    }
    pending++
    return (entry.promise = loader
      .loadAsync(asset('models/' + b.id + '-' + level + '.glb'))
      .then((gltf) => {
        const model = gltf.scene
        if (entry.request !== level) return dispose(model)
        if (entry === academy) gallery = undefined
        model.traverse((m) => {
          if (m instanceof T.Mesh) {
            if (entry === academy && m.name === 'LOD0_Interior_senior2')
              gallery = partitionClassroom(m, room.campus.offset[1] - 0.22)
            const old = m.material
            m.material =
              old.name === 'Glass' ? glass : m.name.includes('Interior') ? entry.classroomMaterial : wall
            old.dispose()
            m.castShadow = level < 2
            m.receiveShadow = true
          }
        })
        for (const { door, d } of leaves) {
          const item = model.getObjectByName(d.name)
          door.hinge = undefined
          if (!item) continue
          const hinge = new T.Group()
          hinge.position.set(d.x, d.y, d.z)
          model.add(hinge)
          hinge.attach(item)
          hinge.rotation.y = door.open ? Math.PI / 2 : 0
          door.hinge = hinge
        }
        if (entry.model) dispose(entry.model)
        zone.add(model)
        entry.model = model
        entry.level = level
        plaques.visible = level <= 1
        if (entry.interior) entry.interior.visible = level === 0
        dirty()
      })
      .catch((error) => {
        entry.request = -2
        throw new Error(b.name + ' 加载失败 · ' + error)
      })
      .finally(() => pending--))
  }
  function update(x: number, z: number, low: boolean) {
    return Promise.all(
      entries.map((e) => {
        const d = buildingDistance(e.b, x, z),
          r = low ? 0.72 : 1
        const thresholds = [25 * r, 80 * r, 148 * r, 245 * r]
        let level = thresholds.findIndex((t, i) => d < t + (e.level === i ? 5 : 0))
        if ((e.b.kind === 'arts' || e.b.kind === 'waterside') && d < 100 && level > 1) level = 1
        if (e.b.open && d < 30) level = 0
        if (e.b.id === 'yixian' && d < 126 && level > 1) level = 1
        return setLevel(e, level)
      })
    )
  }
  return {
    boxes,
    ramps,
    doors,
    seats,
    indoors,
    update,
    get pending() {
      return pending
    },
    get loaded() {
      return entries.filter((e) => e.model).length
    },
  }
}
