import { createServer, type IncomingMessage } from 'node:http'
import { isIP } from 'node:net'
import pkg from '../package.json' with { type: 'json' }
import { ApiError, check } from './errors'
import { authenticate, db, lifetime, logout, migrate, readState, session } from './store'
import { activity, adminLifetime, loginAdmin, logoutAdmin, requireAdmin, summary } from './metrics'

const cookie = 'mini_rouge_session='
const adminCookie = 'mini_rouge_admin='
const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
const adminFlags = '; Path=/api/admin/; HttpOnly; SameSite=Strict' + secure + '; Max-Age='
const playerAttempts = new Map<string, number[]>()
const adminAttempts = new Map<string, number[]>()
function limitLogin(req: IncomingMessage, admin = false) {
  const attempts = admin ? adminAttempts : playerAttempts
  const ip = req.headers['x-real-ip']
  const key =
    process.env.TRUST_PROXY === '1' && typeof ip === 'string' && isIP(ip)
      ? ip
      : req.socket.remoteAddress || 'local'
  const now = Date.now()
  const recent = attempts.get(key)?.filter((t) => t > now - 60000) ?? []
  check(recent.length < (admin ? 6 : 24), '尝试次数过多，请稍后再试', 429)
  recent.push(now)
  // 按最近访问顺序保留有限个来源，避免公网地址长期累积。
  attempts.delete(key)
  if (attempts.size >= 4096) attempts.delete(attempts.keys().next().value!)
  attempts.set(key, recent)
}

async function body(req: IncomingMessage) {
  check(req.headers['content-type']?.split(';')[0] === 'application/json', '请使用 JSON 提交', 415)
  const bytes: Buffer[] = []
  let n = 0
  for await (const chunk of req) {
    n += chunk.length
    check(n <= 16384, '请求过长', 413)
    bytes.push(chunk)
  }
  const json = Buffer.concat(bytes).toString('utf8')
  try {
    const data = JSON.parse(json)
    if (data && typeof data === 'object' && !Array.isArray(data)) return data
  } catch {}
  throw new ApiError('无法读取请求', 400)
}

const server = createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  const reply = (data: unknown) => res.end(JSON.stringify(data))
  const [path, query] = (req.url ?? '').split('?')
  const cookies = req.headers.cookie?.split(/;\s*/)
  const readCookie = (name: string) => cookies?.find((x) => x.startsWith(name))?.slice(name.length) ?? ''
  const token = readCookie(cookie)
  try {
    if (req.method === 'GET') {
      if (path === '/api/admin/summary') {
        const expiresAtMs = requireAdmin(readCookie(adminCookie))
        reply({ ...(await summary()), expiresAtMs })
        return
      }
      if (path === '/api/health') {
        await db.query('SELECT 1')
        res.setHeader('X-Mini-Rouge-Version', 'v' + pkg.version)
        reply({ ok: true })
        return
      }
      if (path === '/api/state') {
        reply(await readState(token, new URLSearchParams(query).get('version')))
        return
      }
    }
    if (req.method === 'POST') {
      const origin = req.headers.origin
      check(
        !origin || origin === 'http://' + req.headers.host || origin === 'https://' + req.headers.host,
        '请从游戏页面发起请求',
        403
      )
      const data = await body(req)
      if (path === '/api/admin/login') {
        limitLogin(req, true)
        const key = loginAdmin(data.password)
        logoutAdmin(readCookie(adminCookie))
        res.setHeader('Set-Cookie', adminCookie + key + adminFlags + adminLifetime)
        reply({ ok: true })
        return
      }
      if (path === '/api/admin/logout') {
        logoutAdmin(readCookie(adminCookie))
        res.setHeader('Set-Cookie', adminCookie + adminFlags + '0')
        reply({ ok: true })
        return
      }
      if (path === '/api/activity') {
        reply(await activity(token, data))
        return
      }
      if (path === '/api/logout') {
        await logout(token, data.username)
        // 旧标签页的登出响应可能后到。只吊销本次令牌，避免覆盖其他标签刚登录的 Cookie。
        reply({ ok: true })
        return
      }
      if (path === '/api/login' || path === '/api/register') {
        limitLogin(req)
        const authToken = await authenticate(data.username, data.password, path === '/api/register')
        const result = await session(authToken)
        res.setHeader(
          'Set-Cookie',
          cookie + authToken + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + lifetime + secure
        )
        reply(result)
        return
      }
      if (path === '/api/action') {
        reply(await session(token, data))
        return
      }
    }
    throw new ApiError('没有这个入口', 404)
  } catch (err) {
    if (err instanceof ApiError) {
      res.statusCode = err.status
      reply({ error: err.message })
    } else {
      console.error('服务异常', (err as { code?: string }).code ?? 'unknown')
      res.statusCode = 500
      reply({ error: '保存服务暂时不可用，请稍后重试' })
    }
  }
})
await migrate()
server.listen(3190, '0.0.0.0', () => console.log('Mini Rouge API · 3190'))
process.on('SIGTERM', () => server.close(() => void db.end()))
