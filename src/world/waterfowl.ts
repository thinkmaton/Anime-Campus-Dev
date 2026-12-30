import * as T from 'three'
import type waterfront from '../../data/waterfront.json'
import type roadData from '../../data/roads.json'
import { duck } from './waterfowlModel.ts'

export function waterfowl(scene: T.Scene, roads: typeof roadData, cfg: typeof waterfront) {
  const bridge = roads.find((r) => r.id === cfg.lanxi.main)!
  const cx = bridge.x,
    north = bridge.z - bridge.d / 2,
    deck = cfg.deckY
  const clearance = 0.754,
    outer = bridge.w / 2 - 0.924
  const bites = 4,
    grainsPerBite = 6,
    meal = bites * grainsPerBite
  type Person = { x: number; y: number; z: number }
  type State = 'idle' | 'walk' | 'approach' | 'eat'
  const { clamp, smoothstep } = T.MathUtils

  function bird(side: number) {
    const white = side < 0,
      x = cx + side * 0.987,
      z = north + (white ? 1.68 : 1.477)
    return {
      ...duck(white),
      side,
      x,
      z,
      yaw: white ? 2.39 : 1.79,
      goalX: x,
      goalZ: z,
      wait: white ? 2.39 : 3.19,
      state: 'idle' as State,
      speed: 0,
      pecks: 0,
      age: 0,
      remaining: 0,
    }
  }
  type Bird = ReturnType<typeof bird>

  // The birds stay on their respective halves of the northern approach.
  // Keep the centre aisle free and stay inside the flower baskets.
  function apart(b: Bird, p: Person) {
    if (Math.abs(p.y - deck) > 0.86) return true
    return (b.x - p.x) ** 2 + (b.z - p.z) ** 2 >= clearance ** 2
  }
  function evade(b: Bird, player: Person, peers: readonly Person[]) {
    if (apart(b, player) && peers.every((p) => apart(b, p))) return false
    const oldX = b.x,
      oldZ = b.z
    let best = Infinity,
      x = oldX,
      z = oldZ
    function consider(px: number, pz: number) {
      const u = (px - cx) * b.side
      if (u < 0.736 || u > outer || pz < north + 0.76 || pz > north + 4.2) return
      const d = (px - oldX) ** 2 + (pz - oldZ) ** 2
      if (d >= best) return
      b.x = px
      b.z = pz
      if (apart(b, player) && peers.every((q) => apart(b, q))) {
        best = d
        x = px
        z = pz
      }
      b.x = oldX
      b.z = oldZ
    }
    // Select the shortest safe sidestep, including when approached at a railing.
    for (const p of [player, ...peers]) {
      if (apart(b, p)) continue
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16
        consider(p.x + 0.78 * Math.cos(a), p.z + 0.78 * Math.sin(a))
      }
    }
    if (best === Infinity) {
      for (let u = 0.75; u <= outer; u += 0.22)
        for (let s = 0.77; s < 4.2; s += 0.22) consider(cx + u * b.side, north + s)
    }
    b.x = x
    b.z = z
    return true
  }

  const group = new T.Group()
  group.name = 'LanxiDucks'
  group.visible = false
  scene.add(group)
  const pair = [bird(1), bird(-1)]
  const patch = new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2)
  const colors = new Float32Array(4 * patch.getAttribute('position').count)
  colors.set([1, 1, 1, 0.53])
  patch.setAttribute('color', new T.BufferAttribute(colors, 4))
  const shadow = new T.InstancedMesh(
    patch,
    new T.MeshBasicMaterial({
      color: 0x263c57,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    }),
    2
  )
  const food = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshLambertMaterial(), 2 * meal)
  food.instanceMatrix.setUsage(T.DynamicDrawUsage)
  shadow.instanceMatrix.setUsage(T.DynamicDrawUsage)
  food.frustumCulled = shadow.frustumCulled = false
  food.visible = false
  food.count = 0
  const matrix = new T.Matrix4()
  const shadowSize = new T.Vector3(0.28, 1, 0.431)
  const grainOffsets = Array.from({ length: meal * 2 }, (_, i) => {
    const a = i * 2.4,
      r = 0.152 * Math.sqrt(((i % meal) + 1) / meal)
    food.setColorAt(i, new T.Color([0xe9943b, 0xffde73, 0xffefa6][i % 3]))
    return { x: r * Math.sin(a), z: r * Math.cos(a), duration: 0.48 + (i % 7) * 0.03 }
  })
  for (const b of pair) group.add(b.mesh)
  group.add(shadow, food)
  const hand = new T.Vector3()
  let time = 0,
    feeding = false,
    nearby = false,
    start = 0,
    direction = 1
  function idle(b: Bird) {
    b.state = 'idle'
    b.wait = 0.96 + Math.random() * 2.1
    b.remaining = 0
    b.age = 0
  }
  function feed() {
    if (!nearby || feeding || !group.visible) return
    start = time
    feeding = true
    direction = hand.z < north + 2.35 ? -1 : 1
    const spot = clamp(hand.z - direction * 0.98, north + 0.172, north + 4.38)
    for (const b of pair) {
      b.state = 'approach'
      b.goalX = cx + b.side * (0.802 + Math.random() * 0.138)
      b.goalZ = clamp(spot - direction * 0.656, north + 0.8, north + 4.05)
      b.remaining = meal
      b.age = 0
    }
  }
  function updateBird(b: Bird, dt: number, player: Person, peers: readonly Person[], index: number) {
    const elapsed = time - start,
      t = time + index * 2.38
    if (b.state === 'idle' && (b.wait -= dt) <= 0) {
      b.goalX = cx + b.side * (0.78 + Math.random() * (outer - 0.81))
      b.goalZ = north + 0.89 + Math.random() * 2.55
      b.state = 'walk'
      b.age = 0
    }
    const dx = b.goalX - b.x,
      dz = b.goalZ - b.z,
      d = Math.hypot(dx, dz)
    const oldX = b.x,
      oldZ = b.z
    let peck = 0
    if (b.state === 'walk' || b.state === 'approach') {
      const feedingWalk = b.state === 'approach'
      const angle = d > 0.038 ? Math.atan2(dx, dz) : direction < 0 ? Math.PI : 0
      const turn = angle - b.yaw
      const limit = dt * (feedingWalk ? 7.5 : 4.6)
      const gap = Math.atan2(Math.sin(turn), Math.cos(turn))
      b.yaw += clamp(gap, -limit, limit)
      const step = Math.min(d, dt * (feedingWalk ? 1.08 : 0.488) * Math.max(0, Math.cos(gap)))
      if (d > 0) {
        b.x += (dx * step) / d
        b.z += (dz * step) / d
      }
      b.age += dt
      if (feedingWalk) {
        if (d < 0.04 && Math.abs(gap) < 0.07 && elapsed > 0.71) {
          b.state = 'eat'
          b.age = 0
        } else if (elapsed > 8) idle(b)
      } else if (d < 0.066 || b.age > 5.5) idle(b)
    }
    if (evade(b, player, peers)) {
      if (b.remaining) b.state = 'approach'
      else if (b.state === 'walk') idle(b)
    }
    if (b.state === 'eat') {
      const phase = (b.age += dt) / (0.72 + 0.041 * index)
      const cycle = phase % 1
      peck = smoothstep(cycle, 0, 0.38) * (1 - smoothstep(cycle, 0.49, 0.82))
      const left = Math.min(b.remaining, Math.max(0, bites - Math.floor(phase + 0.55)) * grainsPerBite)
      if (left < b.remaining) b.pecks++
      b.remaining = left
      if (phase >= bites) idle(b)
    }
    const travel = Math.min(dt * 1.76, Math.hypot(b.x - oldX, b.z - oldZ))
    b.speed += (Math.min(1, travel / Math.max(dt * 0.45, 0.001)) - b.speed) * (1 - Math.exp(-dt * 18))
    b.mesh.position.set(b.x, deck, b.z)
    b.mesh.rotation.y = b.yaw
    const flutter = feeding && elapsed < 0.676 ? Math.sin(elapsed * 4.64) : 0
    b.animate(t, travel, b.speed, peck, flutter)
    matrix
      .makeRotationY(b.yaw)
      .scale(shadowSize)
      .setPosition(b.x, deck + 0.009, b.z)
    shadow.setMatrixAt(index, matrix)
    for (let i = 0; i < b.remaining; i++) {
      const offset = grainOffsets[index * meal + i]
      const f = Math.min(1, elapsed / offset.duration)
      const land = b.goalZ + direction * 0.656
      const x = hand.x + (b.goalX + offset.x - hand.x) * f
      const z = hand.z + (land + offset.z - hand.z) * f
      const bounce = clamp((elapsed - offset.duration) / 0.215, 0, 1)
      const y = deck + 0.019 + (hand.y - deck) * (1 - f) + 1.3 * f * (1 - f) + 0.36 * bounce * (1 - bounce)
      matrix.makeScale(0.019, 0.016, 0.025).setPosition(x, y, z)
      food.setMatrixAt(food.count++, matrix)
    }
  }
  return {
    update(dt: number, player: Person, visible: boolean, peers: readonly Person[] = []) {
      const close = visible && Math.hypot(player.x - cx, player.z - north) < 48
      if (!close) {
        if (group.visible) {
          group.visible = nearby = feeding = false
          food.count = 0
          for (const b of pair) idle(b)
        }
        return
      }
      group.visible = true
      time += dt
      food.count = 0
      pair.forEach((b, i) => updateBird(b, dt, player, peers, i))
      feeding = pair.some((b) => b.state === 'eat' || b.state === 'approach')
      nearby =
        Math.abs(player.y - deck) < 0.65 &&
        Math.abs(player.x - cx) < bridge.w / 2 - 0.14 &&
        pair.some((b) => Math.hypot(b.x - player.x, b.z - player.z) < 4.86)
      if (!feeding) hand.set(player.x, player.y + 1.097, player.z)
      shadow.instanceMatrix.needsUpdate = true
      food.visible = food.count > 0
      if (food.visible) food.instanceMatrix.needsUpdate = true
    },
    get action() {
      return nearby && !feeding ? '投喂水鸟' : ''
    },
    feed,
    stats() {
      return {
        visible: group.visible,
        feeding,
        grains: food.count,
        birds: pair.map((b) => ({
          color: b.side === 1 ? 'black' : 'white',
          x: b.x,
          y: deck,
          z: b.z,
          yaw: b.yaw,
          state: b.state,
          pecks: b.pecks,
        })),
      }
    },
  }
}
