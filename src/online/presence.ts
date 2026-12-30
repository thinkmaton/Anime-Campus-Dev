import type { PerspectiveCamera, Scene } from 'three'
import type { Player } from '../player/physics'
import type { entries } from '../memories/album'
import { classSite, dormSite, squareSite, inClass, inDormRoom, inSquare } from '../memories/campus'
import layout from '../../data/campus_layout.json'
import { $, prefs } from '../ui/view'
import { betaToken, apiURL } from './access'
import { account, expireBeta, expireSession, playerGender, type Gender, type Session } from './client'
import { avatars } from './avatars'
import './presence.css'

type Room = 'campus' | (typeof entries)[number]['id']
type Identity = { id: string; name: string; guest: boolean; gender: Gender }
type Seat = { x: number; y: number; z: number; yaw: number }
type Frame = {
  now: number
  dt: number
  room?: Room | 'loading'
  yaw: number
  seat?: Seat
  crouched: boolean
  paused: boolean
  show: boolean
}
type Pose = 'stand' | 'jump' | 'crouch' | 'sit'
export type Peer = Identity & {
  x: number
  y: number
  z: number
  yaw: number
  speed: number
  drive: number
  pose: Pose
}
type Snapshot = { ticket: string; self: Identity; count: number; peers: Peer[] }
type Connection = {
  pass: string
  session?: Session
  ticket?: string
  pending: boolean
  next: number
  failures: number
}
const gate = layout.places.find((p) => p.id === layout.spawn)!
// Preferred offsets are measured along the local aisles, relative to the
// player's actual arrival. Keep the teacher, lead singer and table ends clear.
const arrivals: Record<Room, [number, number][]> = {
  campus: [
    [1.1, -4.3],
    [-1.1, -4.3],
    [1.1, -2.3],
    [-1.1, -2.3],
  ],
  song: [
    [-2.74, 0.46],
    [-1.22, 0.34],
    [1.33, 0.31],
    [2.75, 0.42],
    [0, -2.2],
  ],
  meal: [
    [0.28, -2.48],
    [-0.34, -1.31],
    [0.19, -3.74],
    [-1.77, -0.12],
    [1.75, -0.08],
  ],
  square: [
    [3.18, -2.14],
    [2.04, -1.08],
    [4.12, -1.15],
    [1.04, -2.61],
  ],
  meeting: [
    [-1.02, 1.94],
    [1.24, 1.9],
    [0, -2.31],
    [2.14, -0.66],
    [0, -3.48],
  ],
  dorm: [
    [0.42, -2.17],
    [-0.42, -2.17],
    [0.42, -1.07],
    [-0.42, -1.07],
  ],
}
// If the preferred places fill up, try the centre and flanking aisles. Every
// candidate, including these fallback positions, must pass the live collision check.
const overflow: [number, number][] = []
for (const dz of [-1, 1, -2, 2, -3, 3, -4, 4]) {
  for (const dx of [-0.45, 0.45, 0, -2.13, 2.13]) overflow.push([dx, dz])
}

function spaceAtEntrance(player: Player, room: Room, peers: Peer[]) {
  if (!player.grounded || Math.hypot(player.vx, player.vz) > 0.01) return false
  if (room === 'campus' && Math.hypot(player.x - gate.x, player.z - gate.z) > 0.01) return false
  const occupied: { x: number; z: number }[] = peers.filter((other) => Math.abs(other.y - player.y) < 1.6)
  const overlaps = (spot: { x: number; z: number }) => (other: { x: number; z: number }) =>
    Math.hypot(spot.x - other.x, spot.z - other.z) < 0.8
  const overlap = occupied.filter(overlaps(player)).length
  if (!overlap) return false
  const site = room === 'dorm' ? dormSite : room === 'square' ? squareSite : classSite
  const inside = room === 'dorm' ? inDormRoom : room === 'square' ? inSquare : inClass
  const arrival = site.local(player)
  const options = [...arrivals[room], ...overflow]
  // Multiple clients can arrive in the same poll before anyone has published
  // their corrected position. Reserve one free slot per earlier arrival that
  // is still at the anchor in the server snapshot.
  let reserved = overlap - 1
  for (const [dx, dz] of options) {
    const spot =
      room === 'campus'
        ? { x: gate.x + dx, z: gate.z + dz, y: player.y }
        : site.world(arrival.x + dx, arrival.z + dz)
    if (room !== 'campus' && !inside(spot, -0.26)) continue
    if (occupied.some(overlaps(spot)) || !player.canWalkTo(spot.x, spot.z)) continue
    if (reserved-- > 0) {
      occupied.push(spot)
      continue
    }
    player.teleport(spot.x, spot.z, player.y)
    return true
  }
  return false
}

function send(connection: Connection, body: object, leave = false) {
  const headers = new Headers({ 'Content-Type': 'application/json', 'X-Campus-Beta': connection.pass })
  if (connection.session) headers.set('Authorization', 'Bearer ' + connection.session.token)
  return fetch(apiURL(leave ? '/presence/leave' : '/presence'), {
    method: 'POST',
    headers,
    credentials: 'omit',
    redirect: 'error',
    keepalive: leave,
    signal: AbortSignal.timeout(3000),
    body: JSON.stringify({ ticket: connection.ticket, ...body }),
  })
}
function depart(connection: Connection) {
  // Logout already removed the signed session. Do not reuse its token.
  if (
    connection.pass === betaToken &&
    connection.ticket &&
    (!connection.session || connection.session === account)
  ) {
    void send(connection, {}, true).catch(() => {})
  }
}

export function presence(
  scene: Scene,
  camera: PerspectiveCamera,
  player: Player,
  notify: (message: string) => void
) {
  const others = avatars(scene, camera)
  const panel = $('presenceStatus'),
    countLabel = $('presenceCount'),
    nearest = $('nearestPlayer')
  const arrow = nearest.querySelector('svg')!,
    meters = nearest.querySelector('span')!
  let connection: Connection | undefined
  let room: Room | undefined,
    self = '',
    count = 0,
    nearby: readonly Peer[] = []
  let status: 'offline' | 'connecting' | 'online' | 'retrying' = 'offline'
  let yaw = 0,
    pose: Pose = 'stand',
    speed = 0,
    arrival = -1,
    suspended = false
  let seat: Seat | undefined

  function clear() {
    player.setPeers([])
    others.clear()
    count = 0
    nearby = []
    nearest.hidden = true
  }
  function disconnect() {
    if (connection) depart(connection)
    connection = undefined
    room = undefined
    self = ''
    clear()
    status = 'offline'
    panel.hidden = true
  }
  function indicate() {
    if (panel.dataset.state !== status) panel.dataset.state = status
    const label =
      status === 'online' ? '同场 ' + count + ' 人' : status === 'retrying' ? '单人 · 重连中' : '联机中'
    if (countLabel.textContent !== label) countLabel.textContent = label
    const nearestPeer = nearby[0]
    if (nearest.hidden !== !nearestPeer) nearest.hidden = !nearestPeer
    if (nearestPeer) {
      const dx = nearestPeer.x - player.x,
        dz = nearestPeer.z - player.z
      const d = Math.round(Math.hypot(dx, nearestPeer.y - player.y, dz))
      const value = d ? d + ' m' : '身边'
      if (meters.textContent !== value) meters.textContent = value
      arrow.style.transform = 'rotate(' + (Math.atan2(dx, -dz) + yaw) + 'rad)'
    }
  }

  // At most one update in flight. Coalesce input into the latest position while
  // waiting. A delayed response must never put a player back in a previous room.
  async function poll(c: Connection, target: Room) {
    c.pending = true
    const started = performance.now()
    try {
      const sentX = player.x,
        sentZ = player.z,
        sentArrival = player.teleportCount
      const response = await send(c, {
        room: target,
        x: seat?.x ?? player.x,
        y: seat?.y ?? player.y,
        z: seat?.z ?? player.z,
        yaw: seat?.yaw ?? yaw,
        pose,
        speed,
        drive: seat || document.hidden || paused ? 0 : player.drive,
        gender: playerGender(),
      })
      if (response.status === 403 && (await response.json().catch(() => null))?.reason === 'beta') {
        expireBeta(c.pass)
        return
      }
      if (response.status === 401 && c.session && c.session === account) {
        expireSession(c.session)
        notify('登录已过期，将以游客身份继续漫游')
        return
      }
      if (response.status === 410 || response.status === 403) c.ticket = undefined
      if (!response.ok) throw Error()
      const data: Snapshot = await response.json()
      const joining = !c.ticket
      c.ticket = data.ticket
      if (connection !== c) {
        if (joining) depart(c)
        return
      }
      if (room !== target || c.session !== account) return
      // Home and same-scene teleports can also put two clients at exactly
      // the same point. A response sent before that teleport is obsolete.
      if (sentArrival !== player.teleportCount) {
        c.next = 0
        return
      }
      const moved =
        arrival !== sentArrival &&
        !seat &&
        Math.hypot(player.x - sentX, player.z - sentZ) < 0.01 &&
        spaceAtEntrance(player, target, data.peers)
      arrival = player.teleportCount
      self = data.self.name
      status = 'online'
      count = data.count
      nearby = data.peers
      player.setPeers(data.peers, moved ? player.x : sentX, moved ? player.z : sentZ)
      others.sync(data.peers)
      c.failures = 0
      c.next = moved ? 0 : started + (count === 1 && speed === 0 && pose === 'stand' ? 300 : 100)
    } catch {
      if (connection !== c || target !== room) return
      clear()
      status = 'retrying'
      c.next = performance.now() + Math.min(5000, 500 * 2 ** Math.min(c.failures++, 4))
    } finally {
      c.pending = false
    }
  }
  function tick(now: number) {
    if (connection && room && !connection.pending && now >= connection.next) void poll(connection, room)
  }
  // A browser may suspend animation frames for a covered window. Keep its
  // character stationary until the page actually leaves or the server times out.
  let paused = false
  const heartbeat = window.setInterval(() => {
    if (connection && document.hidden) {
      speed = 0
      tick(performance.now())
    }
  }, 1500)
  function hide() {
    suspended = true
    disconnect()
  }
  function resume() {
    suspended = false
  }
  window.addEventListener('pagehide', hide)
  window.addEventListener('pageshow', resume)
  if (import.meta.hot)
    import.meta.hot.dispose(() => {
      window.clearInterval(heartbeat)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', resume)
      hide()
    })

  return {
    frame(state: Frame) {
      const { room: target, now, dt, show } = state
      if (!betaToken || !prefs.multiplayer || !target || suspended) {
        if (connection) disconnect()
        return
      }
      if (connection && (connection.session !== account || connection.pass !== betaToken)) disconnect()
      // Retain the visitor's ticket across a short scene load. Suppress
      // outgoing updates until the new location and floor are ready.
      if (target === 'loading') {
        if (room) {
          room = undefined
          clear()
          panel.hidden = true
        }
        return
      }
      if (!connection)
        connection = { pass: betaToken, session: account, next: 0, pending: false, failures: 0 }
      if (room !== target) {
        clear()
        room = target
        arrival = -1
        status = 'connecting'
        connection.next = 0
      }
      yaw = state.yaw
      seat = state.seat
      paused = state.paused
      pose = seat ? 'sit' : !player.grounded ? 'jump' : state.crouched ? 'crouch' : 'stand'
      speed = state.paused || seat ? 0 : Math.hypot(player.vx, player.vz)
      tick(now)
      if (panel.hidden !== !show) panel.hidden = !show
      if (show) indicate()
      others.update(dt)
    },
    get self() {
      return self
    },
    get peers(): readonly Peer[] {
      return nearby
    },
    stats() {
      return { status, room: room ?? '', self, count, gender: playerGender(), peers: others.stats() }
    },
  }
}
