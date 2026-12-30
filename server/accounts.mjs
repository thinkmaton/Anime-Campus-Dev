import { DatabaseSync } from 'node:sqlite'
import { promisify } from 'node:util'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const derive = promisify(scrypt)
const genderColumn = "gender TEXT NOT NULL DEFAULT 'male' CHECK(gender IN ('male','female'))"
export function check(condition, status, message) {
  if (!condition) throw Object.assign(new Error(message), { status })
}

export function openDatabase(file) {
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA busy_timeout=4000;
    PRAGMA foreign_keys=ON;
    PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, login TEXT NOT NULL UNIQUE, handle TEXT NOT NULL,
      year TEXT, classroom INTEGER, name TEXT, salt BLOB NOT NULL, digest BLOB NOT NULL,
      admin INTEGER NOT NULL DEFAULT 0, ${genderColumn}, UNIQUE(year,classroom,name)
    );
    CREATE TABLE IF NOT EXISTS sessions (
      digest BLOB PRIMARY KEY, owner INTEGER NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tracks (
      id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER NOT NULL REFERENCES users(id),
      category TEXT NOT NULL CHECK(category IN ('music','memory')), title TEXT NOT NULL,
      rights TEXT NOT NULL, submitted INTEGER NOT NULL, approved INTEGER REFERENCES users(id),
      reviewed INTEGER, samples BLOB NOT NULL
    );
    CREATE INDEX IF NOT EXISTS track_owner ON tracks(owner);
  `)
  // The CLI and API can start together. Serialize the schema check and alter;
  // preserve user IDs, password hashes, sessions and audio ownership in place.
  db.exec('BEGIN IMMEDIATE')
  try {
    if (!db.prepare("SELECT 1 FROM pragma_table_info('users') WHERE name='gender'").get()) {
      db.exec('ALTER TABLE users ADD COLUMN ' + genderColumn)
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    db.close()
    throw error
  }
  return db
}

export function checkedGender(value) {
  check(value === 'male' || value === 'female', 400, '请选择男生校服或女生校服')
  return value
}

export function clean(value) {
  return typeof value === 'string' ? value.normalize('NFKC').trim() : ''
}

function credentials(input) {
  const handle = clean(input.handle)
  check(/^[\p{L}\p{N}_-]{1,24}$/u.test(handle), 400, '账号 ID 请用 1–24 个中英文、数字、下划线或短横线')
  const password = input.password
  check(
    typeof password === 'string' && password.length >= 10 && password.length <= 128,
    400,
    '密码长度须为 10–128 位'
  )
  return { handle, login: handle.toLowerCase(), password }
}

function hash(password, salt) {
  return derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
}

export function display(user) {
  return user.admin
    ? user.handle
    : user.handle + '（' + user.year + '届' + user.classroom + '班' + user.name + '）'
}

export async function register(db, input, admin = false) {
  const { handle, login, password } = credentials(input)
  const gender = checkedGender(input.gender === undefined ? 'male' : input.gender)
  let year = null,
    classroom = null,
    name = null
  if (!admin) {
    year = clean(input.year).replace(/届$/, '')
    const number = clean(input.classroom).replace(/班$/, '')
    name = clean(input.name).replace(/\s+/gu, '')
    check(
      /^(?:19|20)?\d{2}$/.test(year) && /^\d{1,3}$/.test(number) && +number > 0 && +number <= 99,
      400,
      '请填写毕业届别和 1–99 班'
    )
    year = year.slice(-2)
    classroom = Number(number)
    check(/^[\p{L}·]{1,32}$/u.test(name), 400, '请填写姓名')
  }
  const salt = randomBytes(16)
  const digest = await hash(password, salt)
  const user = db
    .prepare(
      `INSERT INTO users(login,handle,year,classroom,name,salt,digest,admin,gender)
    VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING id,handle,year,classroom,name,admin,gender`
    )
    .get(login, handle, year, classroom, name, salt, digest, Number(admin), gender)
  check(user, 409, '账号 ID 或该届、班级、姓名组合已注册')
  return user
}

export async function login(db, input) {
  const { login, password } = credentials(input)
  const user = db.prepare('SELECT * FROM users WHERE login=?').get(login)
  const digest = await hash(password, user?.salt ?? randomBytes(16))
  check(
    user &&
      timingSafeEqual(user.digest, digest) &&
      !!user.admin === (input.admin === true) &&
      db.prepare('SELECT 1 FROM users WHERE id=? AND digest=?').get(user.id, digest),
    401,
    '账号、密码或登录类型有误'
  )
  return user
}

// Only the server operator can invoke this from the CLI. Never accept a role
// change or create a missing account while recovering a password.
export async function resetAdminPassword(db, input) {
  const { login, password } = credentials(input)
  const salt = randomBytes(16)
  const digest = await hash(password, salt)
  db.exec('BEGIN IMMEDIATE')
  try {
    const admin = db
      .prepare('UPDATE users SET salt=?, digest=? WHERE login=? AND admin=1 RETURNING id')
      .get(salt, digest, login)
    check(admin, 404, '没有找到指定的管理员账号')
    db.prepare('DELETE FROM sessions WHERE owner=?').run(admin.id)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
