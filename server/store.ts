import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createPool, type RowDataPacket, type ResultSetHeader, type PoolConnection } from 'mysql2/promise'
import type { GameState, Command, ApiResponse } from '../shared/game'
import { check, ApiError } from './errors'
import { initialAccount, advance } from './engine'
import { refreshRescue } from './story'

const env = process.env
const production = env.NODE_ENV === 'production'
export const db = createPool({
  host: env.DB_HOST,
  port: Number(env.DB_PORT || 3306),
  database: env.DB_NAME,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  charset: 'utf8mb4_general_ci',
  serverPublicKey: env.DB_PUBLIC_KEY_B64 ? Buffer.from(env.DB_PUBLIC_KEY_B64, 'base64') : undefined,
  connectionLimit: production ? 4 : 8,
  timezone: '+08:00',
  dateStrings: true
})
// 连接器 timezone 控制时间转换，NOW() 和 FROM_UNIXTIME() 还需要单独设置会话时区。
db.on('connection', (connection) => connection.query("SET SESSION time_zone = '+08:00'"))

export async function migrate(down = false) {
  const versions = down ? ['002_activity'] : ['001_players', '002_activity']
  for (const version of versions) {
    const file = `./migrations/${version}.${down ? 'down' : 'up'}.sql`
    const sql = await readFile(new URL(file, import.meta.url), 'utf8')
    for (const stmt of sql.split(';')) if (stmt.trim()) await db.query(stmt)
  }
}

export async function transaction<T>(run: (c: PoolConnection) => Promise<T>) {
  const c = await db.getConnection()
  try {
    await c.beginTransaction()
    const result = await run(c)
    await c.commit()
    return result
  } catch (err) {
    await c.rollback()
    throw err
  } finally {
    c.release()
  }
}

export const digest = (s: string) => createHash('sha256').update(s).digest('hex')
// 单次 scrypt 需要约 32 MiB。小内存实例串行计算，允许少量突发登录排队。
const waiting: (() => void)[] = []
let hashing = false
async function derive(password: string, salt: string): Promise<Buffer> {
  if (production && hashing) {
    check(waiting.length < 6, '登录繁忙，请稍后再试', 429)
    await new Promise<void>((resolve) => waiting.push(resolve))
  }
  hashing = true
  try {
    return await new Promise<Buffer>((resolve, reject) =>
      scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (err, key) =>
        err ? reject(err) : resolve(key)
      )
    )
  } finally {
    const next = waiting.shift()
    if (next) next()
    else hashing = false
  }
}
export const lifetime = 30 * 86400

export async function authenticate(username: unknown, password: unknown, register: boolean) {
  check(
    typeof username === 'string' && /^[\p{Script=Han}a-zA-Z0-9_-]{2,24}$/u.test(username),
    '用户名为 2～24 位汉字、英文字母、数字、下划线或短横线'
  )
  check(
    typeof password === 'string' && Array.from(password).length >= 8 && Array.from(password).length <= 72,
    '密码长度为 8～72 个字符'
  )
  let player: RowDataPacket | undefined
  if (!register) {
    const [rows] = await db.execute<RowDataPacket[]>(
      'SELECT id, password_hash FROM adventure_players WHERE username=?',
      [username]
    )
    player = rows[0]
  }
  const [salt, expected] = player?.password_hash.split(':') ?? [randomBytes(16).toString('hex'), '']
  const key = await derive(password, salt)
  if (!register) check(player && timingSafeEqual(key, Buffer.from(expected, 'hex')), '用户名或密码错误', 401)
  const token = randomBytes(32).toString('hex')
  const now = Date.now()
  const expiry = now + lifetime * 1000
  await transaction(async (c) => {
    let id = player?.id
    if (register) {
      try {
        const [r] = await c.execute<ResultSetHeader>(
          'INSERT INTO adventure_players(username,password_hash,state) VALUES(?,?,?)',
          [username, salt + ':' + key.toString('hex'), JSON.stringify(initialAccount())]
        )
        id = r.insertId
      } catch (err) {
        if ((err as { code?: string })?.code === 'ER_DUP_ENTRY')
          throw new ApiError('这个用户名已经被使用', 409)
        throw err
      }
    }
    await c.execute('DELETE FROM adventure_sessions WHERE expires_at_ms<=? LIMIT 100', [now])
    await c.execute(
      'INSERT INTO adventure_sessions(player_id,token_hash,expires_at,expires_at_ms) VALUES(?,?,FROM_UNIXTIME(? / 1000),?)',
      [id, digest(token), expiry, expiry]
    )
  })
  return token
}

export async function logout(token: string, username: unknown) {
  check(token && typeof username === 'string', '请先登录', 401)
  const [result] = await db.execute<ResultSetHeader>(
    `DELETE s FROM adventure_sessions s JOIN adventure_players p ON p.id=s.player_id
     WHERE s.token_hash=? AND CAST(p.username AS BINARY)=CAST(? AS BINARY)`,
    [digest(token), username]
  )
  check(result.affectedRows === 1, '当前账号已切换，请重新登录', 401)
}

function validate(cmd: Command) {
  check(
    cmd && typeof cmd === 'object' && Number.isSafeInteger(cmd.version) && cmd.version >= 0,
    '缺少存档版本'
  )
  check(typeof cmd.requestId === 'string' && /^[a-zA-Z0-9_:.\-]{1,96}$/.test(cmd.requestId), '无效请求号')
  const a = cmd.action
  check(a && typeof a === 'object' && typeof a.type === 'string', '操作格式错误')
}

// 轮询时只比较已认证玩家的版本。即使版本相同也返回用户名，以识别其他标签页切换账号。
export async function readState(token: string, knownVersion: string | null) {
  if (knownVersion === null) return session(token)
  check(token, '请先登录', 401)
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT p.username,p.version FROM adventure_sessions s JOIN adventure_players p ON p.id=s.player_id
     WHERE s.token_hash=? AND s.expires_at_ms>?`,
    [digest(token), Date.now()]
  )
  check(rows[0], '登录已过期，请重新登录', 401)
  const { username, version } = rows[0]
  if (String(version) === knownVersion) return { username, version }
  return session(token)
}

// 对同一玩家串行提交。一笔事务内检查请求号、写存档和记录操作。
// 重试成功的旧指令时返回最新存档，避免重放动画或把客户端回退到过时状态。
export async function session(token: string, cmd?: Command): Promise<ApiResponse> {
  check(token, '请先登录', 401)
  if (cmd !== undefined) validate(cmd)
  const [sessions] = await db.execute<RowDataPacket[]>(
    'SELECT player_id FROM adventure_sessions WHERE token_hash=? AND expires_at_ms>?',
    [digest(token), Date.now()]
  )
  const id = sessions[0]?.player_id
  check(id, '登录已过期，请重新登录', 401)
  return transaction(async (c) => {
    const [rows] = await c.execute<RowDataPacket[]>(
      'SELECT username,state,version FROM adventure_players WHERE id=?' + (cmd ? ' FOR UPDATE' : ''),
      [id]
    )
    check(rows[0], '玩家不存在', 401)
    const { username, version } = rows[0]
    const state: GameState = rows[0].state
    refreshRescue(state)
    if (!cmd) return { username, state, events: [] }
    check(cmd.username === username, '当前账号已切换，请重新登录', 401)
    const hash = digest(JSON.stringify([cmd.version, cmd.action]))
    const [prior] = await c.execute<RowDataPacket[]>(
      'SELECT input_hash FROM adventure_action_logs WHERE player_id=? AND request_id=?',
      [id, cmd.requestId]
    )
    if (prior.length) {
      check(prior[0].input_hash === hash, '重复的请求号，请重新载入', 409)
      return { username, state, events: [] }
    }
    check(version === cmd.version, '另一台设备已保存新进度，请重新载入', 409)
    const events = advance(state, cmd.action)
    state.version = version + 1
    await c.execute('UPDATE adventure_players SET version=?,state=? WHERE id=?', [
      state.version,
      JSON.stringify(state),
      id
    ])
    await c.execute(
      'INSERT INTO adventure_action_logs (player_id,request_id,input_hash,version) VALUES(?,?,?,?)',
      [id, cmd.requestId, hash, state.version]
    )
    return { username, state, events }
  })
}
