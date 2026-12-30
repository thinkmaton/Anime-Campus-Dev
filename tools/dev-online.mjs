import { createHash, randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { createServer } from 'vite'
import { openDatabase, register } from '../server/accounts.mjs'
import { api, serverVersion } from '../server/api.mjs'

const host = '127.0.0.1'
const randomCode = () => randomBytes(12).toString('base64url')

// Keep all fixtures outside the deployable server. The real registration,
// authentication, moderation and presence handlers run against a fresh database.
export async function startOnlineDev({ port = 5174 } = {}) {
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error('请用 --port 指定 1 到 65535 之间的前端端口')
  const origin = 'http://' + host + ':' + port
  const code = randomCode()
  const db = openDatabase(':memory:')
  const accounts = []
  let web, service, closing
  async function shutdown() {
    try {
      await Promise.all([
        web?.close(),
        service?.listening && new Promise((resolve) => service.close(resolve)),
      ])
    } finally {
      db.close()
    }
  }
  const close = () => (closing ??= shutdown())
  try {
    for (const [handle, name, gender] of [
      ['dev-a', '测试甲', 'male'],
      ['dev-b', '测试乙', 'female'],
      ['dev-admin', null, 'male'],
    ]) {
      const admin = name === null
      const password = randomCode()
      await register(db, { handle, password, name, year: '00', classroom: '1', gender }, admin)
      accounts.push({ handle, password, admin })
    }

    // The maintainer might already be forwarding 8787 to ECS. Bind a new
    // loopback socket and give Vite only its address, never any login data.
    service = api(db, origin, createHash('sha256').update(code).digest('hex'))
    service.listen(0, host)
    await once(service, 'listening')
    const endpoint = 'http://' + host + ':' + service.address().port
    web = await createServer({
      envFile: false,
      envPrefix: [],
      cacheDir: 'node_modules/.vite-online-local',
      clearScreen: false,
      server: { host, port, strictPort: true },
      define: { 'import.meta.env.VITE_CAMPUS_API': JSON.stringify(endpoint) },
    })
    await web.listen()
    return { url: origin + '/', endpoint, code, accounts, close }
  } catch (error) {
    await close()
    throw error
  }
}

async function main() {
  const { values } = parseArgs({ options: { port: { type: 'string' } } })
  const port = values.port === undefined ? 5174 : Number(values.port)
  const dev = await startOnlineDev({ port })
  process.once('SIGINT', dev.close)
  console.log('\n本机联机测试   ' + dev.url)
  console.log('本机 API       ' + dev.endpoint)
  console.log('后端版本       ' + serverVersion)
  console.log('\n选择「内测版」，输入本次内测码   ' + dev.code)
  for (const { handle, password, admin } of dev.accounts)
    console.log((admin ? '管理员' : '校友  ') + '   ' + handle.padEnd(12) + '密码   ' + password)
  console.log('\n两个窗口分别登录 dev-a 和 dev-b，点击「开始探索」即可同场。')
  console.log('按 Ctrl+C 退出。内存数据库、内测码和测试密码随之失效。\n')
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  main().catch((error) => {
    console.error('本机联机启动失败，' + error.message)
    if (/already in use|EADDRINUSE/i.test(error.message))
      console.error('可以换一个空闲端口，例如 npm run dev:online -- --port 5175')
    process.exitCode = 1
  })
