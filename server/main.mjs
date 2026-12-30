import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { text } from 'node:stream/consumers'
import { openDatabase, register, resetAdminPassword } from './accounts.mjs'
import { api, serverVersion } from './api.mjs'

const action = process.argv[2]
if (action === 'version') {
  // Synchronous stdout keeps the CLI safe to pipe, even in a read-only deployment.
  writeFileSync(1, serverVersion + '\n')
  process.exit(0)
}

process.umask(0o077)
const dir = process.env.CAMPUS_DATA || '.local/campus'
mkdirSync(dir, { recursive: true, mode: 0o700 })
const betaFile = join(dir, 'beta.sha256')
function codeHash() {
  if (process.env.CAMPUS_BETA_HASH !== undefined) return process.env.CAMPUS_BETA_HASH
  if (!statSync(betaFile, { throwIfNoEntry: false })?.isFile()) return undefined
  return readFileSync(betaFile, 'utf8').replace(/\r?\n$/, '')
}
if (action === 'set-beta') {
  if (process.argv.length !== 3 || process.stdin.isTTY) throw Error('请仅通过标准输入传入内测码')
  if (process.platform !== 'win32' && (statSync(dir).mode & 0o077) !== 0)
    throw Error('请使用仅服务账号可访问的数据目录')
  const code = (await text(process.stdin)).replace(/\r?\n$/, '')
  if (!code.trim() || /[\r\n]/.test(code) || Buffer.byteLength(code) > 512)
    throw Error('请输入单行非空内测码，最多 512 字节')
  // Replace atomically, even when rotating an existing code. No plaintext
  // or partially written digest is left on disk.
  const hash = createHash('sha256').update(code).digest('hex')
  const temp = betaFile + '.' + randomBytes(8).toString('hex')
  writeFileSync(temp, hash, { flag: 'wx', mode: 0o600 })
  try {
    renameSync(temp, betaFile)
  } catch (error) {
    unlinkSync(temp)
    throw error
  }
  console.log('内测码摘要已保存。重启后端生效，环境变量优先。')
} else if (action === 'admin' || action === 'reset-admin') {
  if (process.stdin.isTTY) throw Error('请通过标准输入安全传入密码，见 docs/ONLINE.md')
  const db = openDatabase(join(dir, 'campus.sqlite'))
  const password = (await text(process.stdin)).replace(/\r?\n$/, '')
  const input = { handle: process.argv[3], password }
  if (action === 'reset-admin') {
    await resetAdminPassword(db, input)
    console.log('管理员密码已更新，原有会话已退出')
  } else {
    await register(db, input, true)
    console.log('管理员账号已创建')
  }
  db.close()
} else {
  if (action) throw Error('未知命令，见 docs/ONLINE.md')
  const origins = process.env.CAMPUS_ORIGIN ?? 'http://127.0.0.1:5173'
  const trustLoopbackProxy = process.env.CAMPUS_TRUST_LOOPBACK_PROXY === '1'
  const port = Number(process.env.CAMPUS_PORT || 8787)
  const db = openDatabase(join(dir, 'campus.sqlite'))
  const server = api(db, origins, codeHash(), trustLoopbackProxy)
  server.listen(port, '127.0.0.1', () => console.log('校园 API 仅监听本机端口', server.address().port))
}
