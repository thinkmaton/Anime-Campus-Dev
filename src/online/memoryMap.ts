import { $, prefs } from '../ui/view'
import { classSite, dormSite, squareSite } from '../memories/campus'
import type { Position } from '../memories/placement'
import type { Peer } from './presence'
import room from '../../data/class14.json'
import square from '../../data/zhesheng.json'
import dorm from '../../data/dorm.json'
import { stage, mottoWall } from '../memories/squarePlan'

// The room stays fixed when the camera turns. Markers share the same local
// coordinates and heading convention as the activity's collision geometry.
export function memoryMap() {
  const button = document.createElement('button')
  button.id = 'roomPlayers'
  button.hidden = true
  button.setAttribute('aria-expanded', 'false')
  button.title = '同场玩家位置 · N 展开或收起'
  const canvas = document.createElement('canvas')
  canvas.width = 392
  canvas.height = 272
  button.append(canvas)
  $('presenceStatus').after(button)
  const g = canvas.getContext('2d')!
  let large = false,
    last = -Infinity,
    scene = '',
    lastCount = 0
  function toggle() {
    if (button.hidden) return
    large = !large
    button.setAttribute('aria-expanded', String(large))
    last = -Infinity
  }
  button.onclick = toggle
  function update(
    now: number,
    id: string | undefined,
    player: Position,
    yaw: number,
    peers: readonly Peer[]
  ) {
    if (!id || !peers.length || !prefs.multiplayer || $('presenceStatus').hidden) {
      if (!button.hidden) {
        button.hidden = true
        large = false
        button.setAttribute('aria-expanded', 'false')
      }
      scene = ''
      return
    }
    if (scene === id && peers.length === lastCount && now - last < 50) return
    lastCount = peers.length
    scene = id
    last = now
    button.hidden = false
    const hint = '同场位置，自己为黄色箭头，其他玩家 ' + peers.length + ' 人'
    if (button.getAttribute('aria-label') !== hint) button.setAttribute('aria-label', hint)
    const site = id === 'dorm' ? dormSite : id === 'square' ? squareSite : classSite
    const w = id === 'dorm' ? 4.2 : id === 'square' ? square.size[0] : room.length
    const d = id === 'dorm' ? 10.05 : id === 'square' ? square.size[1] : room.width
    const center = id === 'dorm' ? -1.625 : 0
    const scale = Math.min(322 / w, 200 / d)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, 392, 272)
    g.translate(196, 134)
    const rect = (x: number, z: number, width: number, depth: number, color: string) => {
      g.fillStyle = color
      g.fillRect((x - width / 2) * scale, (z - center - depth / 2) * scale, width * scale, depth * scale)
    }
    rect(0, center, w, d, '#ffffff19')
    g.strokeStyle = '#f2fff988'
    g.lineWidth = 3
    g.strokeRect((-w * scale) / 2, (-d * scale) / 2, w * scale, d * scale)
    const light = '#d4f0e051'
    if (id === 'dorm') {
      for (const sign of [-1, 1]) for (const z of dorm.bunks) rect(1.59 * sign, z, 1, 2, light)
      rect(0.24, -2.65, 1.48, 0.79, light)
      rect(1.3, -5, 1.56, 3.03, light)
      rect(-1.75, -4.84, 0.7, 2.5, light)
    } else if (id === 'square') {
      rect(stage.x, stage.z, 13, 4, light)
      rect(mottoWall.x, mottoWall.z, 1.2, mottoWall.width, light)
    } else {
      if (id === 'meal') for (const x of [-1.92, 1.92]) rect(x, 0, 1.35, 6.2, light)
      else for (const z of room.seatZ) for (const x of room.seatX) rect(x, z, 0.6, 0.42, light)
      rect(0, 4.51, 5.1, 0.43, light)
    }
    const marker = (p: Position, angle: number, mine: boolean, label: string) => {
      const point = site.local(p)
      return { x: point.x * scale, y: (point.z - center) * scale, angle, mine, label }
    }
    const points = [marker(player, yaw, true, '我'), ...peers.map((p) => marker(p, p.yaw, false, p.name))]
    for (const { x, y, angle, mine } of points.slice().reverse()) {
      g.save()
      g.translate(x, y)
      g.rotate(site.angle - angle)
      // The same metre covers fewer pixels on the outdoor plan.
      if (id === 'square') g.scale(0.75, 0.75)
      g.fillStyle = mine ? '#ffdc62' : '#62f4d6'
      g.strokeStyle = '#103047'
      g.lineWidth = 3
      g.beginPath()
      if (mine) {
        g.moveTo(0, -17)
        g.lineTo(12, 12)
        g.lineTo(0, 7)
        g.lineTo(-12, 12)
      } else {
        g.arc(0, 0, 10, 0, Math.PI * 2)
        g.moveTo(-4, -9)
        g.lineTo(0, -16)
        g.lineTo(4, -9)
      }
      g.closePath()
      g.stroke()
      g.fill()
      g.restore()
    }
    // Reserve all markers before labelling. Near the stage or in a narrow
    // aisle skip a crowded label instead of obscuring another player.
    if (!large) return
    g.font = 'bold 23px sans-serif'
    g.textAlign = 'left'
    const used = points.map(({ x, y }) => ({ x: x - 15, y: y - 16, w: 30, h: 32 }))
    for (const { x, y, label, mine } of points) {
      const letters = Array.from(label)
      const name = letters.length > 7 ? letters.slice(0, 6).join('') + '…' : label
      const width = Math.ceil(g.measureText(name).width) + 8
      const left = x - width - 15,
        right = x + 15
      const choices = x < 0 ? [left, right] : [right, left]
      for (const dy of [0, -29, 29]) {
        const ty = y + dy - 14
        if (ty < -125 || ty + 29 > 125) continue
        const tx = choices.find(
          (t) =>
            t >= -186 &&
            t + width <= 186 &&
            used.every((a) => t + width <= a.x || a.x + a.w <= t || ty + 29 <= a.y || a.y + a.h <= ty)
        )
        if (tx === undefined) continue
        used.push({ x: tx, y: ty, w: width, h: 29 })
        g.fillStyle = mine ? '#ffdf80' : 'white'
        g.lineWidth = 6
        g.strokeStyle = '#11384f'
        g.strokeText(name, tx + 4, ty + 22)
        g.fillText(name, tx + 4, ty + 22)
        break
      }
    }
  }
  return { update, toggle }
}
