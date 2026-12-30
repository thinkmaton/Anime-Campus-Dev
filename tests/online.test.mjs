import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createHash, randomBytes } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openDatabase, register, login } from '../server/accounts.mjs'
import { api } from '../server/api.mjs'

test('旧库原地增加角色性别，保留账号、密码、登录会话和投稿归属，重复启动不覆盖选择', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'campus-gender-'))
  const file = join(dir, 'campus.sqlite')
  let db = openDatabase(file)
  t.after(() => {
    if (db.isOpen) db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const password = randomBytes(20).toString('hex')
  const student = { handle: '旧库测试', year: '08', classroom: '14', name: '示例甲', password }
  const admin = { handle: '旧库管理', password, admin: true }
  const owner = await register(db, student)
  const manager = await register(db, admin, true)
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(randomBytes(32), owner.id, Date.now() + 60000)
  db.prepare(
    "INSERT INTO tracks(owner,category,title,rights,submitted,approved,samples) VALUES(?,'music','测试音','合成',0,?,?)"
  ).run(owner.id, manager.id, Buffer.alloc(48000))
  // Recreate the previous schema with existing accounts and dependent rows.
  db.exec('ALTER TABLE users DROP COLUMN gender')
  db.close()
  db = openDatabase(file)
  for (const data of [student, admin]) assert.equal((await login(db, data)).gender, 'male')
  assert.equal(db.prepare('SELECT owner FROM sessions').get().owner, owner.id)
  const track = db.prepare('SELECT owner,approved,length(samples) AS bytes FROM tracks').get()
  assert.deepEqual({ ...track }, { owner: owner.id, approved: manager.id, bytes: 48000 })
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
  assert.throws(() => db.exec("UPDATE users SET gender='other'"), /CHECK constraint failed/)
  db.prepare("UPDATE users SET gender='female' WHERE id=?").run(owner.id)
  db.close()
  db = openDatabase(file)
  assert.equal((await login(db, student)).gender, 'female')
  assert.equal((await login(db, admin)).gender, 'male')
})

test('终端创建与重设管理员密码，正在运行的后端立即生效且仅注销该管理员', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'campus-cli-'))
  const db = openDatabase(join(dir, 'campus.sqlite'))
  t.after(() => {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const run = (command, handle, password) => {
    const result = spawnSync(process.execPath, ['server/main.mjs', command, handle], {
      env: { ...process.env, CAMPUS_DATA: dir },
      input: password + '\n',
      encoding: 'utf8',
    })
    assert.ok(!(result.stdout + result.stderr).includes(password))
    return result.status
  }
  const password = randomBytes(22).toString('hex') + ' $!中文'
  const next = randomBytes(24).toString('base64url')
  const admin = { handle: '临时审核员Ａ', password, admin: true }
  const student = { handle: '示例账号', password, year: '08', classroom: '14', name: '示例乙' }
  const alumni = await register(db, student)
  assert.equal(run('admin', admin.handle, password), 0)
  const owner = await login(db, admin)
  const addSession = db.prepare('INSERT INTO sessions VALUES(?,?,?)')
  for (const id of [owner.id, owner.id, alumni.id]) addSession.run(randomBytes(32), id, Date.now() + 60000)
  assert.notEqual(run('reset-admin', student.handle, next), 0)
  assert.notEqual(run('reset-admin', '不存在', next), 0)
  assert.notEqual(run('reset-admin', admin.handle, '太短了'), 0)
  assert.equal(db.prepare('SELECT count(*) n FROM sessions').get().n, 3)
  assert.equal(run('reset-admin', '临时审核员a', next), 0)
  await assert.rejects(login(db, admin), { status: 401 })
  assert.equal((await login(db, { ...admin, password: next })).id, owner.id)
  assert.equal((await login(db, student)).id, alumni.id)
  assert.deepEqual(
    db
      .prepare('SELECT owner FROM sessions')
      .all()
      .map((s) => s.owner),
    [alumni.id]
  )
  assert.equal(db.prepare('SELECT count(*) n FROM users').get().n, 2)
})

test('校友唯一性、角色隔离、私有试听、通过、驳回及下架', async (t) => {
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
  const password = randomBytes(20).toString('hex')
  const data = {
    handle: '虚构玩家Ａ',
    year: '2008届',
    classroom: '014班',
    name: '示例甲',
    password,
    admin: true,
  }
  const admin = { handle: '审核测试', password, admin: true }
  await register(db, admin, true)
  const { token: pass } = await call('/beta', 200, { code })
  function headers(token) {
    return {
      'X-Campus-Beta': pass,
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    }
  }
  async function call(path, status, body, token) {
    const response = await fetch(root + path, {
      method: body ? 'POST' : 'GET',
      headers: { ...(path === '/beta' ? {} : headers(token)), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    assert.equal(response.status, status, path)
    if (response.ok && response.headers.get('content-type') === 'audio/wav')
      return Buffer.from(await response.arrayBuffer())
    return response.json()
  }
  assert.equal((await fetch(root + '/tracks', { headers: { Origin: 'https://example.org' } })).status, 403)
  await call('/register', 400, { ...data, password: 'x' })
  await call('/register', 400, { ...data, gender: null })
  await call('/register', 400, { ...data, gender: 'other' })
  const user = await call('/register', 200, { ...data, gender: 'female' })
  assert.equal(user.admin, false)
  assert.equal(user.gender, 'female')
  assert.equal(user.display, '虚构玩家A（08届14班示例甲）')
  await call('/register', 409, { ...data, handle: '虚构玩家a', name: '示例乙' })
  await call('/register', 409, { ...data, handle: '另一个', year: '08', classroom: '14', name: ' 示 例甲 ' })
  const row = db.prepare('SELECT * FROM users WHERE admin=0').get()
  assert.equal(row.password, undefined)
  assert.equal(row.digest.length, 64)
  assert.notDeepEqual(row.digest, db.prepare('SELECT digest FROM users WHERE admin=1').get().digest)
  await call('/login', 401, data)
  await call('/login', 401, { ...admin, password: password + 'x' })
  const manager = await call('/login', 200, admin)
  const alumni = await call('/login', 200, { ...data, admin: false })
  assert.equal(alumni.display, user.display)
  assert.equal(alumni.gender, 'female')
  assert.equal(manager.gender, 'male')
  const edit = '/profile/gender'
  await call(edit, 401, { gender: 'male' })
  await call(edit, 401, { gender: 'male' }, 'expired')
  await call(edit, 400, { gender: 'female', admin: true }, user.token)
  await call(edit, 400, { gender: 'male', id: row.id }, manager.token)
  await call(edit, 400, { gender: 1 }, user.token)
  assert.deepEqual(await call(edit, 200, { gender: 'female' }, manager.token), { gender: 'female' })
  assert.deepEqual(await call(edit, 200, { gender: 'male' }, user.token), { gender: 'male' })
  const pose = { room: 'campus', x: 0, y: 0, z: 20, yaw: 0, speed: 0, pose: 'stand' }
  const avatar = await call('/presence', 200, pose, manager.token)
  assert.equal(avatar.self.gender, 'female')
  assert.equal(avatar.self.name, admin.handle)
  const other = await call('/presence', 200, pose, alumni.token)
  assert.equal(other.self.gender, 'male')
  assert.equal(other.peers[0].gender, 'female')
  assert.equal((await call('/login', 200, admin)).gender, 'female')
  assert.equal((await call('/login', 200, { ...data, admin: false, gender: 'female' })).gender, 'male')
  assert.deepEqual(await call('/tracks', 200), [])
  await call('/pending', 403)
  await call('/pending', 403, undefined, user.token)
  async function upload(token, status, consent = true, category = 'memory', length = 48000) {
    const meta = { category, title: '测试波形', rights: '合成', consent }
    const res = await fetch(root + '/tracks', {
      method: 'POST',
      body: Buffer.alloc(length),
      headers: {
        ...headers(token),
        'Content-Type': 'application/octet-stream',
        'X-Track': Buffer.from(JSON.stringify(meta)).toString('base64'),
      },
    })
    assert.equal(res.status, status)
    return (await res.json()).id
  }
  await upload(null, 401)
  await upload(manager.token, 403)
  await upload(user.token, 400, false)
  await upload(user.token, 400, true, 'invalid')
  await upload(user.token, 400, true, 'music', 96)
  const id = await upload(user.token, 200)
  const path = '/tracks/' + id
  assert.deepEqual(await call('/tracks', 200), [])
  await call(path, 404)
  await call(path, 404, undefined, user.token)
  assert.equal((await call('/pending', 200, undefined, manager.token))[0].rights, '合成')
  const raw = await call(path, 200, undefined, manager.token)
  assert.equal(raw.toString('ascii', 0, 4), 'RIFF')
  assert.equal(raw.length, 48044)
  const approve = { action: 'approve', verified: true }
  await call(path, 403, approve, user.token)
  await call(path, 400, { action: 'approve' }, manager.token)
  await call(path, 200, approve, manager.token)
  await call(path, 409, approve, manager.token)
  assert.deepEqual(await call(path, 200), raw)
  const range = (value) => fetch(root + path, { headers: { ...headers(), Range: 'bytes=' + value } })
  const probe = await range('0-1')
  assert.equal(probe.status, 206)
  assert.equal(probe.headers.get('content-range'), 'bytes 0-1/48044')
  assert.equal(await probe.text(), 'RI')
  assert.equal((await range('48044-')).status, 416)
  assert.deepEqual(await call('/tracks', 200), [
    { title: '测试波形', category: 'memory', id, author: user.display, rights: null },
  ])
  await call(path, 200, { action: 'remove' }, manager.token)
  await call(path, 404)
  const rejected = await upload(user.token, 200, true, 'music')
  await call('/tracks/' + rejected, 200, { action: 'reject' }, manager.token)
  assert.deepEqual(await call('/pending', 200, undefined, manager.token), [])
  await call('/logout', 200, {}, manager.token)
  await call(edit, 401, { gender: 'male' }, manager.token)
  await call('/pending', 403, undefined, manager.token)
})
