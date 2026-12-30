import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { openDatabase } from '../server/accounts.mjs'
import { api } from '../server/api.mjs'
import { presence } from '../server/presence.mjs'

const gate = { room: 'campus', x: 0, y: 0, z: 20, yaw: 0, speed: 0, pose: 'stand' }

async function fixture(t) {
  const db = openDatabase(':memory:')
  const origin = 'http://127.0.0.1:5173'
  const code = randomBytes(24).toString('hex')
  const server = api(db, origin, createHash('sha256').update(code).digest('hex')).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.close()
    db.close()
  })
  const root = 'http://127.0.0.1:' + server.address().port
  let pass
  async function post(body, token, status = 200, path = '/presence') {
    const headers = { Origin: origin, 'Content-Type': 'application/json' }
    if (pass) headers['X-Campus-Beta'] = pass
    if (token) headers.Authorization = 'Bearer ' + token
    const response = await fetch(root + path, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })
    assert.equal(response.status, status, path)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    return response.json()
  }
  pass = (await post({ code }, undefined, 200, '/beta')).token
  return { db, post }
}

test('游客和登录玩家共享世界坐标，切换回忆隔离，离开幂等，旧票据不会复活', async (t) => {
  const { post } = await fixture(t)
  const guest = await post(gate)
  assert.equal(guest.count, 1)
  assert.match(guest.self.name, /^游客 \d{4}$/)
  assert.equal(guest.self.guest, true)
  assert.notEqual(guest.self.id, guest.ticket)
  assert.deepEqual(guest.peers, [])

  const credentials = {
    handle: '联机测试',
    year: '08',
    classroom: '14',
    name: '示例甲',
    password: randomBytes(20).toString('hex'),
  }
  const { token } = await post(credentials, undefined, 200, '/register')
  const friend = await post(gate, token)
  assert.equal(friend.count, 2)
  assert.equal(friend.self.name, credentials.handle)
  assert.equal(friend.self.guest, false)
  assert.deepEqual(
    friend.peers.map((p) => p.id),
    [guest.self.id]
  )
  const move = { x: 2, y: 0.4, z: 19, yaw: 1, speed: 6, pose: 'jump' }
  await post({ ...gate, ...move, ticket: friend.ticket }, token)
  const poll = () => post({ ...gate, ticket: guest.ticket })
  const result = await poll()
  assert.deepEqual(result.peers, [
    {
      id: friend.self.id,
      name: credentials.handle,
      guest: false,
      gender: 'male',
      drive: 0,
      ...move,
    },
  ])
  const changedGuest = await post({ ...gate, gender: 'female', drive: 3.6, ticket: guest.ticket })
  assert.equal(changedGuest.self.gender, 'female')
  const signed = await post({ ...gate, gender: 'female', ticket: friend.ticket }, token)
  assert.equal(signed.self.gender, 'male')
  assert.equal(signed.peers[0].gender, 'female')
  assert.equal(signed.peers[0].drive, 3.6)
  const dorm = { ...gate, room: 'dorm', x: -117, y: 7.045, z: -203, pose: 'crouch' }
  await post({ ...dorm, ticket: friend.ticket }, token)
  assert.equal((await poll()).count, 1)
  const changed = await post({ ...dorm, ticket: guest.ticket })
  assert.equal(changed.peers[0].pose, 'crouch')
  assert.deepEqual(changed.self, guest.self)
  await post({ ticket: friend.ticket }, token, 200, '/presence/leave')
  await post({ ticket: friend.ticket }, token, 200, '/presence/leave')
  await post({ ...gate, ticket: friend.ticket }, token, 410)
  assert.equal((await post({ ...dorm, ticket: guest.ticket })).count, 1)
})

test('拒绝冒充其他会话、伪造公开身份及越界位置，登出及登录过期清除对应角色', async (t) => {
  const { db, post } = await fixture(t)
  const credentials = {
    handle: '测试乙',
    year: '08',
    classroom: '14',
    name: '示例乙',
    password: randomBytes(20).toString('hex'),
  }
  const { token } = await post(credentials, undefined, 200, '/register')
  const other = await post(credentials, undefined, 200, '/login')
  const guest = await post(gate)
  const actor = await post(gate, token)
  const step = { ...gate, ticket: actor.ticket }
  await post({ ...gate, ticket: guest.self.id }, undefined, 410)
  await post({ ...gate, ticket: guest.ticket }, token, 403)
  await post(step, undefined, 403)
  await post(step, other.token, 403)
  await post(step, 'invalid', 401)
  await post({ ticket: actor.ticket }, undefined, 403, '/presence/leave')
  for (const invalid of [
    { name: '伪造' },
    { guest: false },
    { id: actor.self.id },
    { admin: true },
    { x: '0' },
    { x: -312 },
    { y: null },
    { z: 330 },
    { speed: -1 },
    { speed: 11 },
    { drive: -1 },
    { drive: 8 },
    { drive: '3' },
    { pose: 'fly' },
    { room: 'unknown' },
  ])
    await post({ ...step, ...invalid }, token, 400)
  await post({ ...step, pose: 'x'.repeat(1024) }, token, 413)
  assert.equal((await post({ ...gate, ticket: guest.ticket })).count, 2)
  await post({}, token, 200, '/logout')
  assert.equal((await post({ ...gate, ticket: guest.ticket })).count, 1)
  await post(step, token, 401)
  const second = await post(gate, other.token)
  db.exec('UPDATE sessions SET expires=0')
  await post({ ...gate, ticket: second.ticket }, other.token, 401)
  assert.equal((await post({ ...gate, ticket: guest.ticket })).count, 1)
})

test('只回传同场景 80 米内最近 16 人，所有人停止更新 6 秒后票据过期', () => {
  let now = 0
  const online = presence(() => now)
  const observer = online.update(gate)
  const poll = () => online.update({ ...gate, ticket: observer.ticket })
  online.update({ ...gate, y: 81 })
  online.update({ ...gate, z: 100 })
  assert.deepEqual(
    poll().peers.map((p) => p.z),
    [100]
  )
  for (let x = 17; x > 0; x--) online.update({ ...gate, x })
  online.update({ ...gate, room: 'meal' })
  const crowded = poll()
  assert.equal(crowded.count, 20)
  assert.deepEqual(
    crowded.peers.map((p) => p.x),
    Array.from({ length: 16 }, (_, i) => i + 1)
  )
  now = 5999
  assert.equal(poll().count, 20)
  now = 6000
  assert.equal(poll().count, 1)
  now += 6000
  assert.throws(poll, { status: 410 })
})

test('按票据限流，拒绝非有限数值，活跃人数有上限', () => {
  let now = 0
  const online = presence(() => now)
  const { ticket } = online.update(gate)
  const poll = () => online.update({ ...gate, ticket })
  assert.throws(() => online.update({ ...gate, yaw: Infinity }), { status: 400 })
  for (let i = 1; i < 24; ++i) poll()
  assert.throws(poll, { status: 429 })
  now += 1000
  assert.equal(poll().count, 1)
  for (let i = 1; i < 96; ++i) online.update(gate)
  assert.throws(() => online.update(gate), { status: 503 })
  now += 6000
  assert.equal(online.update(gate).count, 1)
})
