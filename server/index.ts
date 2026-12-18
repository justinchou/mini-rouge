import { createServer, type IncomingMessage } from 'node:http'
import { ApiError, check } from './errors'
import { authenticate, db, lifetime, logout, migrate, session } from './store'

const cookie = 'mini_rouge_session='
const attempts = new Map<string, number[]>()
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
  const path = req.url?.split('?')[0]
  const token =
    req.headers.cookie
      ?.split(/;\s*/)
      .find((x) => x.startsWith(cookie))
      ?.slice(cookie.length) ?? ''
  try {
    if (req.method === 'GET') {
      if (path === '/api/health') {
        await db.query('SELECT 1')
        reply({ ok: true })
        return
      }
      if (path === '/api/state') {
        reply(await session(token))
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
      if (path === '/api/logout') {
        await logout(token)
        res.setHeader('Set-Cookie', cookie + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=0')
        reply({ ok: true })
        return
      }
      const data = await body(req)
      if (path === '/api/login' || path === '/api/register') {
        const key = req.socket.remoteAddress || 'local'
        const now = Date.now()
        const recent = attempts.get(key)?.filter((t) => t > now - 60000) ?? []
        check(recent.length < 24, '尝试次数过多，请稍后再试', 429)
        recent.push(now)
        attempts.set(key, recent)
        const authToken = await authenticate(data.username, data.password, path === '/api/register')
        const result = await session(authToken)
        res.setHeader(
          'Set-Cookie',
          cookie + authToken + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + lifetime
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
