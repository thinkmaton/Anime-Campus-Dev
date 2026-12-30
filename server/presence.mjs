import { randomBytes, randomInt, randomUUID } from 'node:crypto'
import { check } from './accounts.mjs'

const rooms = new Set(['campus', 'song', 'meal', 'square', 'meeting', 'dorm'])
const poses = new Set(['stand', 'jump', 'crouch', 'sit'])
const fields = new Set(['ticket', 'room', 'x', 'y', 'z', 'yaw', 'speed', 'pose', 'drive', 'gender'])
const ttl = 6000
const capacity = 96

// The standalone server does not need the campus assets. Match the world-space
// player bounds in data/campus_layout.json, also for the raised dorm interior.
function position(input) {
  const { room, x, y, z, yaw, speed, pose, drive = 0 } = input
  check(
    Object.keys(input).every((field) => fields.has(field)),
    400,
    '含无效的联机字段'
  )
  check(rooms.has(room) && poses.has(pose), 400, '场景或动作无效')
  check(
    [x, y, z, yaw, speed, drive].every(Number.isFinite) &&
      drive >= 0 &&
      drive <= 7.11 &&
      x >= -311 &&
      x <= 72 &&
      z >= -252 &&
      z <= 329 &&
      y >= 0 &&
      y <= 100 &&
      speed >= 0 &&
      speed <= 10,
    400,
    '位置或速度无效'
  )
  return {
    x,
    y,
    z,
    yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)),
    speed,
    pose,
    drive: pose === 'sit' || pose === 'jump' ? 0 : drive,
  }
}

export function presence(clock = Date.now) {
  // Public avatar IDs and private update tickets have independent lifetimes
  // from login sessions. No movement history is written to the database.
  const players = new Map()
  let guestNumber = randomInt(1000, 10000)
  function identity(user) {
    const id = randomUUID()
    if (user) return { id, name: user.handle, guest: false }
    let name
    do {
      name = '游客 ' + guestNumber
      guestNumber = guestNumber === 9999 ? 1000 : guestNumber + 1
    } while ([...players.values()].some((p) => p.self.name === name))
    return { id, name, guest: true }
  }
  function expire(now = clock()) {
    for (const [ticket, player] of players) {
      if (now >= player.expires) players.delete(ticket)
    }
  }
  function logout(session) {
    for (const [ticket, player] of players) {
      if (player.session === session) players.delete(ticket)
    }
  }
  function owner(ticket, session) {
    check(typeof ticket === 'string' && ticket.length > 0, 400, '联机凭据无效')
    const player = players.get(ticket)
    check(!player || player.session === session, 403, '联机身份已变更')
    return player
  }
  function leave(input, session) {
    check(Object.keys(input).length === 1, 400, '离开请求无效')
    if (owner(input.ticket, session)) players.delete(input.ticket)
    return {}
  }
  function update(input, session, user) {
    const state = position(input)
    const gender = user ? (user.gender ?? 'male') : (input.gender ?? 'male')
    check(gender === 'male' || gender === 'female', 400, '校服选项无效')
    const now = clock()
    expire(now)
    let { ticket } = input
    let me
    if (ticket === undefined) {
      check(players.size < capacity, 503, '联机人数已满，请稍后再试')
      ticket = randomBytes(24).toString('base64url')
      me = { session, self: identity(user), start: now, updates: 0 }
      players.set(ticket, me)
    } else {
      me = owner(ticket, session)
      check(me, 410, '联机已超时，请重新加入')
    }
    if (now - me.start >= 1000) {
      me.start = now
      me.updates = 0
    }
    check(++me.updates <= 24, 429, '位置同步过于频繁')
    me.expires = Math.min(now + ttl, user?.expires ?? Infinity)
    me.room = input.room
    me.self.gender = gender
    me.peer = { ...me.self, ...state }
    const nearby = []
    let count = 1
    for (const other of players.values()) {
      if (other === me || other.room !== me.room) continue
      count++
      const { x, y, z } = other.peer
      const d2 = (x - state.x) ** 2 + (y - state.y) ** 2 + (z - state.z) ** 2
      if (d2 <= 80 ** 2) nearby.push({ d2, peer: other.peer })
    }
    nearby.sort((a, b) => a.d2 - b.d2)
    return { ticket, self: me.self, count, peers: nearby.slice(0, 16).map((p) => p.peer) }
  }
  return { update, leave, logout, expire }
}
