import waterfront from '../data/waterfront.json'
import { waterfowl } from './world/waterfowl'
import { editions } from './ui/editions'
import { activities, dormSite, inClass, inSquare, inDormRoom, plazaFootprint } from './memories/campus'
import { entries } from './memories/album'
import { online } from './online/panel'
import { memoryMap } from './online/memoryMap'
import { presence } from './online/presence'
import { memories } from './memories/player'
import visits from '../data/visits.json'
import { createShip } from './world/ship'
import lookouts from '../data/lookouts.json'
import { historicAxis } from './world/terrace'
import { groundHeight } from './world/elevation'
import * as T from 'three'
import { environment } from './world/environment'
import { campus, buildingDistance } from './world/buildings'
import { flora } from './world/flora'
import { createOutdoors } from './world/outdoors'
import { basketball } from './world/basketball'
import { Player } from './player/physics'
import { observer } from './player/view'
import { seatedPose } from './player/camera'
import { playerIdentity } from './ui/playerIdentity'
import { controls } from './controls/input'
import { animate } from './systems/life'
import { sounds } from './systems/audio'
import { display, viewport } from './controls/viewport'
import { mount, $, prefs, save, qualities, dialog } from './ui/view'
import props from '../data/props.json'
import roads from '../data/roads.json'
import buildings from '../data/buildings.json'
import layout from '../data/campus_layout.json'

mount()
const canvas = $('world') as HTMLCanvasElement
let timer = 0
function notify(message: string, fatal = false) {
  clearTimeout(timer)
  $('msg').textContent = message
  $('msg').hidden = false
  if (fatal) {
    const retry = document.createElement('button')
    retry.textContent = '　重新加载'
    retry.onclick = () => location.reload()
    $('msg').append(retry)
  } else timer = window.setTimeout(() => ($('msg').hidden = true), 3100)
}
function failed(e: unknown) {
  console.error(e)
  notify('资源加载失败，请检查网络和 WebGL 2 支持。' + (e instanceof Error ? e.message : ''), true)
}
async function init() {
  let count = 0
  const progress = () => {
    $('editionTitle').textContent = '校园加载中 ' + Math.round((++count * 100) / (buildings.length + 4)) + '%'
  }
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(60, viewport.width / viewport.height, 0.12, 1250)
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  canvas.addEventListener('webglcontextlost', () => notify('图形上下文已中断。', true))
  renderer.info.autoReset = false
  let scale = 1,
    quality = -1,
    mode = 'home',
    active = false,
    ready = false,
    third = false,
    paused = false
  const isLive = () => mode === 'play' && ready
  const audio = sounds()
  let origin = 'home'
  const input = controls(canvas, () => isLive() || mode === 'memory', press)
  const network = online(input.clear, renderer)
  const edition = editions(network, notify)
  const dormEntry = entries.findIndex((entry) => entry.id === 'dorm')
  let visitedDorm = false
  let wasInside = false,
    walked = false,
    mapOverMemory = false
  function showAlbum() {
    origin = mode
    menu('album')
  }
  function exploreMemory(i: number, fromCorridor = false) {
    walked = mode === 'classChoice'
    if (fromCorridor) origin = 'play'
    if (i === dormEntry) {
      if (!dormDoor.open) dormDoor.toggle()
    }
    mode = 'memory'
    paused = true
    input.clear()
    panels()
    audio.start()
    observe(cam, player, input.yaw, input.pitch, false, 0)
    void memory.open(i, walked || fromCorridor)
  }
  function size() {
    cam.aspect = viewport.width / viewport.height
    cam.fov = cam.aspect < 1 ? 72 : 61
    cam.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, [1, 1.32, 1.7][prefs.quality]) * scale)
    renderer.setSize(viewport.width, viewport.height, false)
  }
  const screenMode = display(() => {
    input.clear()
    size()
  })
  // These controls also work while models are still downloading.
  $('audio').onclick = $('playAudio').onclick = audio.toggle
  $('ui').addEventListener('click', (event) => {
    if (!(event.target as Element).closest('[data-orient]')) return
    audio.start()
    void screenMode.toggle()
  })
  size()
  const env = await environment(scene, renderer)
  await document.fonts.load('32px Brush')
  progress()
  const outdoor = createOutdoors(
    scene,
    roads.filter((r) => r.type !== 'bridge'),
    props
  )
  const axis = historicAxis(scene)
  const ship = createShip(scene, env.boxes)
  const life = animate(scene)
  const ducks = waterfowl(scene, roads, waterfront)
  const [trees, models] = await Promise.all([
    flora(scene, [
      { ...ship.shore, y: 0, h: 1 },
      plazaFootprint,
      ...outdoor.boxes,
      ...axis.boxes.slice(1),
      ...axis.ramps.map((r) => ({ ...r, y: 1, h: 2 })),
    ]),
    campus(scene, env.texture, progress, env.dirty),
  ])
  progress()
  const boxes = [...models.boxes, ...outdoor.boxes, ...trees.boxes, ...env.boxes, ...axis.boxes]
  const player = new Player(boxes, [...models.ramps, ...axis.ramps], layout.bounds)
  const courts = basketball(scene, cam, player, notify)
  const observe = observer(scene, boxes)
  const identity = playerIdentity(cam, notify)
  const peerMap = memoryMap()
  const multiplayer = presence(scene, cam, player, notify)
  const events = activities(scene, boxes, env.dirty)
  const dormDoor = models.doors.find((d) => d.name === 'INT_door_dorm')!
  const memory = memories(
    () => menu(walked ? 'classChoice' : 'album'),
    () => menu('map'),
    notify,
    input,
    player,
    cam,
    audio,
    network,
    events,
    dormDoor,
    events.setLesson,
    () => stream(true)!
  )
  function leaveMapVisit() {
    if (!mapOverMemory) return
    mapOverMemory = false
    memory.close(false)
    audio.mix(1)
    active = true
    wasInside = false
  }
  function leaveOnFoot() {
    memory.close(false)
    audio.mix(1)
    audio.start()
    sittingAt = undefined
    third = false
    mode = 'play'
    active = true
    paused = false
    wasInside = false
    panels()
    stream(true)?.catch(failed)
    describe()
  }
  const seats = [...outdoor.seats, ...models.seats, ...env.seats]
  let sittingAt: ReturnType<typeof seatedPose> | undefined
  let visibleAvatar: T.Vector3 | undefined
  const arrival = (i: number) => {
    leaveMapVisit()
    visitedDorm = false
    const stop = visits[i]
    const [x, z, yaw, pitch, y] = stop.arrival ?? stop.view
    sittingAt = undefined
    third = false
    player.teleport(x, z, y)
    input.look(yaw, pitch)
    $('place').textContent = stop.name
    wait = 0
    stream(true)?.catch(failed)
    menu('play')
  }
  const target = { x: 0, z: 0 }
  let lastX = Infinity,
    lastZ = Infinity,
    wait = 0
  let lookout = 0,
    reducePlaza = false
  function stream(force = false) {
    const view = lookouts[lookout]
    const x = mode === 'air' ? view.target[0] : player.x
    const z = mode === 'air' ? view.target[2] : player.z
    if (!force && (x - lastX) ** 2 + (z - lastZ) ** 2 < 12) return
    lastX = x
    lastZ = z
    const low = prefs.quality === 0
    const reduced = low || (prefs.quality === 1 && matchMedia('(pointer:coarse)').matches)
    reducePlaza = mode !== 'air' && reduced && inSquare(player, 45)
    outdoor.update(x, z, low || reducePlaza)
    trees.update(x, z, low || reducePlaza, mode !== 'air' && inClass(player))
    env.dirty()
    return Promise.all([models.update(x, z, low), events.stream(x, z, reduced)])
  }
  const spawn = layout.places.findIndex((p) => p.id === layout.spawn)
  function warp(i: number) {
    leaveMapVisit()
    visitedDorm = false
    const p = layout.places[i]
    sittingAt = undefined
    third = false
    player.teleport(p.x, p.z, p.y ?? groundHeight(p.x, p.z, axis.ramps))
    input.look(p.yaw, p.pitch)
    $('place').textContent = p.name
    return stream(true)!
  }
  progress()
  await warp(spawn)
  const prompt = $('action')
  let interact = () => {}
  function actions() {
    let label = ''
    const near = (p: { x: number; z: number }) => Math.hypot(player.x - p.x, player.z - p.z)
    if (sittingAt) {
      label = '起身'
      interact = () => {
        sittingAt = undefined
        input.clear()
      }
    } else if (ducks.action) {
      label = ducks.action
      interact = ducks.feed
    } else if (courts.action) {
      label = courts.action
      interact = courts.use
    } else if (inClass(player)) {
      label = '选择 14 班回忆'
      interact = () => menu('classChoice')
    } else if (inDormRoom(player) && dormSite.local(player).z >= -3.4) {
      label = '宿舍听歌'
      interact = () => exploreMemory(dormEntry, true)
    } else {
      const door = models.doors.find((d) => near(d) < 2.55 && Math.abs(player.y - d.y) < 1)
      let seat: (typeof seats)[number] | undefined
      let dist = 1.86
      for (const s of seats) {
        if (Math.abs(player.y - s.y) > 0.75) continue
        const d = near(s)
        if (d < dist) {
          seat = s
          dist = d
        }
      }
      if (door) {
        label = door.open ? '关门' : '开门'
        interact = () => {
          if (
            (door.open && Math.abs(player.z - door.z) < 0.34 && Math.abs(player.x - door.x) < 1.18) ||
            (!door.open &&
              Math.abs(player.x - door.x + 0.87) < 0.39 &&
              player.z <= door.z + 0.25 &&
              player.z > door.z - 2)
          ) {
            notify('请先退开一步')
            return
          }
          door.toggle()
        }
      } else if (seat) {
        label = '坐下休息'
        interact = () => {
          sittingAt = seatedPose(seat)
          player.vx = player.vz = 0
          input.look(seat.yaw, 0.026)
        }
      } else {
        const sign = props.boards.find(([x, z]) => Math.hypot(player.x - x, player.z - z) < 3)
        if (sign) {
          label = '查看导览'
          interact = () => menu('map')
        } else interact = () => {}
      }
    }
    const text = label ? 'E　' + label : ''
    if (prompt.textContent !== text) {
      prompt.textContent = text
      prompt.classList.toggle('feeding', interact === ducks.feed)
      $('hud').classList.toggle('seated', !!sittingAt)
    }
    prompt.hidden = !label
  }
  // Resolve the action on the input edge as well as on rendered frames.
  // A quick second tap should stand up even before the next animation frame.
  function trigger() {
    if (!isLive()) return
    actions()
    interact()
    if (isLive()) actions()
  }
  function panels() {
    $('air').hidden = mode !== 'air'
    $('intro').hidden = active || mapOverMemory || mode === 'air' || mode === 'memory'
    $('hud').hidden = !isLive() && mode !== 'memory'
    $('hud').classList.toggle('inMemory', mode === 'memory')
    if (mode === 'memory') $('cross').hidden = false
    $('homeTools').hidden = mode !== 'home'
    $('overlay').hidden = mode === 'home' || isLive() || mode === 'air' || mode === 'memory'
  }
  function fly(i: number) {
    leaveMapVisit()
    lookout = (i + lookouts.length) % lookouts.length
    const view = lookouts[lookout]
    mode = 'air'
    paused = false
    input.clear()
    observe(cam, player, 0, 0, false, 0)
    $('airIndex').textContent =
      '空中导览   ' + String(lookout + 1).padStart(2, '0') + ' / ' + String(lookouts.length).padStart(2, '0')
    $('airTitle').textContent = view.title
    panels()
    stream(true)?.catch(failed)
  }
  function menu(page: string) {
    if (mode === 'memory' && page === 'map') {
      mapOverMemory = true
      memory.overlay(true)
    } else if (mode === 'memory') {
      memory.close()
      wasInside = inClass(player, 0.16)
      visitedDorm = inDormRoom(player, 0.16)
      audio.mix(1)
      stream(true)?.catch(failed)
      describe()
    }
    if (!ready) return
    if (mode === 'air') {
      mode = 'play'
      stream(true)?.catch(failed)
      visibleAvatar = observe(cam, player, input.yaw, input.pitch, third, 0, courts.hands, sittingAt)
    }
    if (page === 'play' || page === 'home') {
      mode = page
      active = page === 'play'
      paused = false
      input.clear()
      if (active) {
        audio.start()
        input.lock()
      } else {
        warp(spawn).catch(failed)
        document.exitPointerLock?.()
      }
      panels()
      return
    }
    mode = page
    paused = active || mapOverMemory
    input.clear()
    if (document.pointerLockElement) document.exitPointerLock()
    panels()
    dialog(page, player.x, player.z, input.yaw, active)
  }
  function back() {
    if (mode === 'memory') return menu(walked ? 'classChoice' : 'album')
    if (mode === 'classChoice') return menu('play')
    if (mode === 'album') return menu(origin)
    if (mode === 'rooms') return menu('map')
    if (mode === 'map' && mapOverMemory) {
      mode = 'memory'
      mapOverMemory = false
      panels()
      memory.overlay(false)
      return
    }
    if (mode === 'pause' || mode === 'map') menu(active ? 'play' : 'home')
    else menu(active ? 'pause' : 'home')
  }
  function enter(place?: number) {
    if (!ready) return
    if (place !== undefined) warp(place).catch(failed)
    wait = 5.8
    menu('play')
  }
  function land() {
    const index = layout.places.findIndex((p) => p.id === lookouts[lookout].place)
    mode = 'play'
    enter(index)
  }
  function press(code: string) {
    if (!edition.selected) return
    if (code === 'KeyR' && (isLive() || mode === 'home' || mode === 'pause')) return showAlbum()
    if (mode === 'memory' && code === 'KeyN') return peerMap.toggle()
    if (mode === 'memory' && code === 'KeyM') return menu('map')
    if (mode === 'memory' && code !== 'KeyP') return memory.key(code)
    if (!ready) return
    if (mode === 'air') {
      if (code === 'Enter' || code.startsWith('Arrow'))
        document.activeElement instanceof HTMLElement && document.activeElement.blur()
      if (code === 'Escape' || code === 'KeyM') menu('map')
      if (code === 'ArrowRight' || code === 'KeyD') fly(lookout + 1)
      if (code === 'ArrowLeft' || code === 'KeyA') fly(lookout - 1)
      if (code === 'Enter') land()
      return
    }
    if (code === 'KeyP') {
      prefs.stats = !prefs.stats
      save()
    }
    if (code === 'Escape') {
      if (isLive()) menu('pause')
      else if (mode !== 'home') back()
    }
    if (code === 'KeyM') {
      if (mode === 'map' || mode === 'rooms') back()
      else if (isLive() || mode === 'home') menu('map')
    }
    if (!isLive()) return
    if (code === 'KeyF') third = !third
    if (code === 'KeyE') trigger()
  }
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || document.pointerLockElement !== canvas || network.open) return
    if (mode === 'memory') memory.key('KeyE')
    else if (isLive() && (courts.action || ducks.action)) trigger()
  })
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && isLive()) menu('pause')
  })
  document.addEventListener('visibilitychange', () => {
    if (mode === 'memory') memory.visibility()
    if (document.hidden && isLive()) menu('pause')
  })
  async function full() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      notify('当前浏览器不支持全屏，可使用横屏模式')
    }
  }
  $('ui').addEventListener('click', (e) => {
    if (!ready) return
    if (!edition.selected) {
      if ((e.target as Element).closest('#full')) void full()
      return
    }
    const el = (e.target as HTMLElement).closest<HTMLElement>('button,[data-place]')
    if (!el) {
      if (e.target === $('overlay')) back()
      return
    }
    if (el.dataset.scene !== undefined) return exploreMemory(+el.dataset.scene)
    if (el.dataset.room !== undefined) return arrival(Number(el.dataset.room))
    if (el.dataset.place !== undefined) return enter(+el.dataset.place)
    if (el.dataset.q !== undefined) {
      prefs.quality = +el.dataset.q
      prefs.tested = true
      scale = 1
      save()
      for (const btn of document.querySelectorAll<HTMLElement>('[data-q]'))
        btn.setAttribute('aria-pressed', String(btn === el))
      return
    }
    const handlers: Record<string, () => void> = {
      memories: showAlbum,
      classAlbum: () => (inClass(player) ? menu('classChoice') : showAlbum),
      pauseAlbum: showAlbum,
      fly: () => fly(lookout),
      airNext: () => fly(lookout + 1),
      airPrev: () => fly(lookout - 1),
      airMap: () => menu('map'),
      land,
      play: () => enter(spawn),
      continue: () => menu('play'),
      pause: () => menu('pause'),
      close: back,
      settings: () => menu('settings'),
      options: () => menu('settings'),
      help: () => menu('help'),
      manual: () => menu('help'),
      map: () => menu('map'),
      exploreMap: () => menu('map'),
      atlas: () => menu('map'),
      rooms: () => menu('rooms'),
      backMap: () => menu('map'),
      home: () => menu('home'),
      reset: () => enter(spawn),
      action: trigger,
      hand: trigger,
      camera: () => press('KeyF'),
      screen: full,
      full,
    }
    if (['memories', 'exploreMap', 'fly', 'full'].includes(el.id)) audio.start()
    handlers[el.id]?.()
  })
  $('ui').oninput = (e) => {
    const input = e.target as HTMLInputElement
    if (input.id === 'volume') {
      prefs.volume = Number(input.value)
      prefs.muted = !prefs.volume
      audio.start()
    } else if (input.dataset.option) Object.assign(prefs, { [input.dataset.option]: input.checked })
    save()
  }
  function describe() {
    let dist = Infinity,
      title = ''
    for (const b of buildings) {
      const d = buildingDistance(b, player.x, player.z)
      if (d < dist && d < 14) {
        dist = d
        title = b.name
      }
    }
    const nearby = layout.places.find((p) => Math.hypot(player.x - p.x, player.z - p.z) < 5)
    for (const lake of layout.lakes) {
      if (Math.abs(player.x - lake.x) <= lake.w / 2 && Math.abs(player.z - lake.z) <= lake.d / 2) {
        title =
          lake.name === '逸仙湖'
            ? '逸仙湖拱桥'
            : Math.abs(player.z - lake.z) < 6
              ? '兰溪湖十字桥'
              : '兰溪湖 · 状元桥'
      }
    }
    if (
      props.pools.some(
        (p) => Math.abs(player.x - p.x) < p.w / 2 + 5 && Math.abs(player.z - p.z) < p.d / 2 + 5
      )
    )
      title = '游泳池'
    if (Math.abs(player.x + 258) < 27 && Math.abs(player.z - 222) < 20)
      title =
        Math.abs(player.x + 258) < 10 && player.z >= 226 && player.z <= 239 ? '书香园 · 香山书房' : '书香园'
    if (Math.abs(player.x + 122) < 60 && player.z < -211) title = '北区宿舍湖畔'
    if (Math.abs(player.x + 213) < 7 && Math.abs(player.z + 70.5) < 4) title = '逸仙湖 · 水榭'
    if (player.x >= -151 && player.x <= -93 && player.z >= -83.5 && player.z < -70) title = '图书馆'
    const wall = props.climbingWall
    if (
      player.x >= wall.x - 1.5 * wall.w &&
      player.x < wall.x + wall.w / 2 &&
      Math.abs(player.z - wall.z) <= wall.d / 2
    )
      title = '攀岩墙'
    if (nearby) title = nearby.name
    if (props.courts.some((p) => Math.abs(player.x - p.x) < 9.5 && Math.abs(player.z - p.z) < 16))
      title = '篮球场'
    if (ship.contains(player.x, player.z)) title = '纪中号'
    for (const b of buildings) {
      const c = b.academy
      if (!c && !b.residence) continue
      const x = player.x - b.position[0],
        z = player.z - b.position[2]
      if (Math.abs(z) > b.width / 2 || Math.abs(x) > b.length / 2) continue
      const floor = Math.max(
        0,
        Math.min(b.floors - 1, Math.round((player.y - b.position[1]) / b.floorHeight))
      )
      if (b.residence || floor > 0) {
        title =
          c?.platform && floor === 1 && x >= 8 && z > -3.8
            ? '花影流年 · 二楼'
            : b.name + ' · ' + '一二三四五'[floor] + '楼'
      } else if (!c) {
        continue
      } else if (c.auditorium && Math.abs(x - c.auditorium[0]) < 6 && Math.abs(z - c.auditorium[2]) < 6)
        title = '高二 · 阶梯室'
      else if (Math.abs(x) < c.roomHalf && z < c.rearDepth - b.width / 2)
        title = (
          { science: '理科楼 · 物理课堂', arts: '文科楼 · 语文课堂', senior2: '高二教室' } as Record<
            string,
            string
          >
        )[c.subject]
      else title = b.name
    }
    if (!title) {
      const front = buildings.find(
        (b) =>
          b.id === 'laboratory' &&
          Math.abs(player.x - b.position[0]) < b.length * 0.42 &&
          player.z > b.position[2] &&
          player.z - b.position[2] < b.width * 0.5 + 23
      )
      if (front) title = front.name
    }
    if (!title) {
      for (const p of layout.places) {
        const d = Math.hypot(player.x - p.x, player.z - p.z)
        if (d < dist) {
          dist = d
          title = p.name
        }
      }
      if (dist > 49) title = '校园步道'
      if (
        Math.abs(player.x - props.track.x) < props.track.w / 2 &&
        Math.abs(player.z - props.track.z) < props.track.d / 2
      )
        title = '田径场'
    }
    if (inSquare(player)) title = '哲生广场'
    if (inClass(player)) title = '高二（14）班 · 二楼'
    $('classAlbum').hidden = !inClass(player)
    $('place').textContent = title
  }
  let fps = 0,
    frames = 0,
    start = performance.now(),
    then = start,
    passed = 0,
    elapsed = 0
  function sample(now: number) {
    frames++
    if (now - start < 1000) return
    fps = (frames * 1000) / (now - start)
    frames = 0
    start = now
    if (document.hidden || (paused && mode !== 'memory')) return
    passed++
    if (!prefs.tested && passed >= 3) {
      if (fps < 28) prefs.quality = 0
      else if (fps < 47) prefs.quality = Math.min(1, prefs.quality)
      prefs.tested = true
      save()
    }
    if (passed % 3 === 0) {
      const old = scale
      if (fps < 29) scale = Math.max(0.69, scale - 0.1)
      if (fps > 54) scale = Math.min(1, scale + 0.06)
      if (old !== scale) size()
    }
    const { render, memory } = renderer.info
    $('stats').textContent = `${fps.toFixed(1)} FPS  ·  ${(1000 / fps).toFixed(1)} ms
Draw Calls ${render.calls}   Triangles ${render.triangles}
Geometry ${memory.geometries}   Texture ${memory.textures}
${mode === 'memory' ? '14 班-忆往昔' : $('place').textContent + ' · ' + models.loaded + ' 栋'} · ${qualities[prefs.quality]}画质
DPR ${renderer.getPixelRatio().toFixed(2)} · ${models.pending ? '加载中 ' + models.pending : '已就绪'}`
  }
  function frame(now: number) {
    const dt = Math.min(0.08, Math.max(0, (now - then) / 1000))
    then = now
    elapsed += dt
    if (quality !== prefs.quality) {
      quality = prefs.quality
      size()
      stream(true)?.catch(failed)
    }
    if (scene.fog instanceof T.FogExp2) scene.fog.density = mode === 'air' ? 0.00455 : 0.006
    if (mode === 'memory') {
      memory.move(dt)
      if (memory.finished) leaveOnFoot()
      else stream()?.catch(failed)
    } else if (mode === 'air') {
      const a = lookouts[lookout]
      const zoom = cam.aspect < 1 ? 1.55 : 1
      cam.position.set(a.from[0], a.from[1] * zoom, a.from[2])
      cam.lookAt(a.target[0], a.target[1], a.target[2])
    } else if (active && !paused) {
      if (!sittingAt) {
        const nearby = inClass(player, 0.95) || inSquare(player)
        player.radius = nearby ? 0.2 : 0.28
        if (nearby) input.turn(dt)
        input.motion(target, nearby ? 2.8 : 3.6)
        player.step(dt, target.x, target.z, input.jump, input.yaw)
        if (player.grounded) audio.walk(dt, Math.hypot(player.vx, player.vz))
        stream()?.catch(failed)
      } else input.turn(dt)
      visibleAvatar = observe(cam, player, input.yaw, input.pitch, third, dt, courts.hands, sittingAt)
      if (!visitedDorm && inDormRoom(player, -0.065)) {
        visitedDorm = true
        exploreMemory(dormEntry, true)
      } else if (!inDormRoom(player, 0.2)) visitedDorm = false
      if (!wasInside && inClass(player, -0.065)) {
        player.vx = player.vz = 0
        wasInside = true
        describe()
        menu('classChoice')
      } else if (!inClass(player, 0.2)) wasInside = false
      if (frames % 9 === 0) describe()
      wait -= dt
      $('keys').style.opacity = wait > 0 ? '1' : '0'
    } else if (!active && !mapOverMemory) {
      observe(cam, player, 0, 0, false, 0)
      const narrow = cam.aspect < 1
      cam.position.set(narrow ? -1.1 : -4 + 0.24 * Math.sin(elapsed * 0.13), 1.66, narrow ? 16 : 20.7)
      cam.lookAt(narrow ? 0 : -1.65, narrow ? 3.45 : 4.1, 0)
    }
    if (!paused) {
      const inside = buildings.some(
        (b) =>
          b.open &&
          Math.abs(cam.position.x - b.position[0]) < b.length / 2 &&
          Math.abs(cam.position.z - b.position[2]) < b.width / 2
      )
      life(dt, cam, inside || mode === 'air')
    }
    events.update(elapsed, memory.t, memory.level, cam)
    const inMemory = mode === 'memory' || mapOverMemory
    const onCampus = active && !inMemory && mode !== 'air'
    const step = isLive() ? dt : 0
    courts.update(step, input.yaw, input.pitch, onCampus, third)
    ducks.update(step, player, onCampus, multiplayer.peers)
    if (isLive()) {
      actions()
      const hint = third ? '切至第一人称' : '切至第三人称'
      if ($('viewHint').textContent !== hint) $('viewHint').textContent = hint
    }
    const room = inMemory ? (memory.room ?? 'loading') : active && mode !== 'air' ? 'campus' : undefined
    const seat = inMemory ? undefined : sittingAt
    multiplayer.frame({
      now,
      dt,
      room,
      yaw: input.yaw,
      seat,
      crouched: inMemory && memory.crouched,
      paused: (!isLive() && mode !== 'memory') || network.open,
      show: isLive() || mode === 'memory',
    })
    identity.update(multiplayer.self, isLive() ? visibleAvatar : undefined, !!seat)
    peerMap.update(now, mode === 'memory' ? memory.room : undefined, player, input.yaw, multiplayer.peers)
    $('cross').hidden = mode !== 'memory' && third
    ship.update(cam, quality === 0 || reducePlaza)
    const upstairs = mode !== 'air' && !sittingAt && inClass(player)
    // Both rows of palms are behind the south wing when inside Class 14.
    axis.palms.visible = !upstairs
    models.indoors(upstairs)
    outdoor.indoors(upstairs)
    env.update(cam, quality, upstairs)
    renderer.info.reset()
    renderer.render(scene, cam)
    $('stats').hidden = !prefs.stats
    sample(now)
  }
  frame(then)
  ready = true
  progress()
  $('startText').textContent = '开始探索'
  ;($('play') as HTMLButtonElement).disabled = false
  edition.ready()
  renderer.setAnimationLoop(frame)
  if (new URLSearchParams(location.search).has('qa')) {
    Object.assign(window, {
      campusQA: {
        async visit(x: number, z: number, yaw: number, pitch: number, y = groundHeight(x, z, axis.ramps)) {
          leaveMapVisit()
          visitedDorm = false
          if (mode === 'memory') leaveOnFoot()
          mode = 'play'
          active = true
          paused = false
          sittingAt = undefined
          third = false
          wait = 0
          input.clear()
          panels()
          player.teleport(x, z, y)
          input.look(yaw, pitch)
          describe()
          await stream(true)
        },
        stats() {
          return {
            fps,
            mode,
            edition: edition.selected,
            events: events.stats(),
            audio: audio.stats(),
            multiplayer: multiplayer.stats(),
            basketball: courts.stats(),
            waterfowl: ducks.stats(),
            view: { ...viewport, aspect: cam.aspect },
            memory: mode === 'memory' || mapOverMemory ? memory.stats() : undefined,
            quality,
            scale,
            x: player.x,
            y: player.y,
            z: player.z,
            yaw: input.yaw,
            third,
            boarding: !!sittingAt,
            eyeY: cam.position.y,
            avatar: visibleAvatar && isLive() ? { ...visibleAvatar } : undefined,
            loaded: models.loaded,
            pending: models.pending,
            ...renderer.info.render,
            ...renderer.info.memory,
            doors: models.doors.map((d) => [d.name, d.open, d.hinge?.rotation.y]),
          }
        },
      },
    })
  }
}
init().catch(failed)
