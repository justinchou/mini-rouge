import { randomBytes, timingSafeEqual } from 'node:crypto'
import type { PoolConnection, RowDataPacket } from 'mysql2/promise'
import { check } from './errors'
import { digest, transaction } from './store'

const maxGap = 20_000
const day = 86_400_000
const offset = 8 * 3_600_000
const midnight = (ms: number) => Math.floor((ms + offset) / day) * day - offset

// 调用方已锁定玩家。同一账号的各端可能交错到达，按半开区间求并集，保留两端之间的空档。
async function credit(c: PoolConnection, id: number, from: number, to: number) {
  while (from < to) {
    const date = midnight(from)
    const end = Math.min(to, date + day)
    const overlap =
      'FROM adventure_activity_snapshots WHERE player_id=? AND day_at_ms=? AND ended_at_ms>=? AND started_at_ms<=?'
    const args = [id, date, from, end]
    const [[range]] = await c.execute<RowDataPacket[]>(
      'SELECT MIN(started_at_ms) AS first, MAX(ended_at_ms) AS last ' + overlap,
      args
    )
    if (range.first !== null) await c.execute('DELETE ' + overlap, args)
    await c.execute(
      'INSERT INTO adventure_activity_snapshots (player_id, day_at_ms, started_at_ms, ended_at_ms) VALUES (?,?,?,?)',
      [id, date, Math.min(from, range.first ?? from), Math.max(end, range.last ?? end)]
    )
    from = end
  }
}

type Pulse = { username?: unknown; stream?: unknown; elapsedMs?: unknown; end?: unknown }

export async function activity(token: string, { username, stream, elapsedMs, end }: Pulse) {
  check(token && typeof username === 'string', '请先登录', 401)
  check(
    stream === undefined
      ? elapsedMs === undefined && end === undefined
      : typeof stream === 'string' &&
          /^[0-9a-f]{32}$/.test(stream) &&
          typeof elapsedMs === 'number' &&
          Number.isSafeInteger(elapsedMs) &&
          elapsedMs >= 0 &&
          (end === undefined || typeof end === 'boolean'),
    '无效心跳'
  )
  return transaction(async (c) => {
    const [[player]] = await c.execute<RowDataPacket[]>(
      `SELECT p.id, p.username, s.id AS sid, p.state->>'$.flags.creating' AS creating
       FROM adventure_sessions s JOIN adventure_players p ON p.id=s.player_id
       WHERE s.token_hash=? AND s.expires_at_ms>? FOR UPDATE`,
      [digest(token), Date.now()]
    )
    check(player && player.username === username, '请重新登录', 401)
    check(player.creating !== 'true', '请先创建主角')
    const now = Date.now()
    const sid = player.sid
    if (stream === undefined) {
      await c.execute('DELETE FROM adventure_activity_cache WHERE session_id=? AND through_at_ms<?', [
        sid,
        now - maxGap
      ])
      const [[count]] = await c.execute<RowDataPacket[]>(
        'SELECT COUNT(*) AS n FROM adventure_activity_cache WHERE session_id=?',
        [sid]
      )
      check(count.n < 16, '同时游玩的窗口过多', 429)
      const key = randomBytes(16).toString('hex')
      await c.execute(
        `INSERT INTO adventure_activity_cache (session_id,stream_id,started_at_ms,through_at_ms,elapsed_ms)
         VALUES (?,?,?,?,0)`,
        [sid, key, now, now]
      )
      return { stream: key }
    }
    const [[last]] = await c.execute<RowDataPacket[]>(
      `SELECT started_at_ms,through_at_ms,elapsed_ms FROM adventure_activity_cache
       WHERE session_id=? AND stream_id=?`,
      [sid, stream]
    )
    check(last && now >= last.through_at_ms && now - last.through_at_ms <= maxGap, '请重新开始计时', 409)
    const elapsed = elapsedMs as number
    if (elapsed < last.elapsed_ms || (!end && elapsed === last.elapsed_ms)) return { ok: true }
    check(elapsed - last.elapsed_ms <= maxGap, '请重新开始计时', 409)
    // 客户端只报告本段连续前台游玩的累计值。既不能超出服务端实耗，也不能把重发间隔算入时长。
    const through =
      elapsed === last.elapsed_ms ? last.through_at_ms : Math.min(now, last.started_at_ms + elapsed)
    await credit(c, player.id, last.through_at_ms, through)
    if (end) {
      await c.execute('DELETE FROM adventure_activity_cache WHERE session_id=? AND stream_id=?', [
        sid,
        stream
      ])
    } else {
      await c.execute(
        'UPDATE adventure_activity_cache SET through_at_ms=?,elapsed_ms=? WHERE session_id=? AND stream_id=?',
        [through, elapsed, sid, stream]
      )
    }
    return { ok: true }
  })
}

export async function summary() {
  return transaction(async (c) => {
    const asOfMs = Date.now()
    const first = midnight(asOfMs) - 6 * day
    const [[config]] = await c.query<RowDataPacket[]>(
      'SELECT started_at_ms FROM adventure_activity_configs WHERE id=1'
    )
    const [[players]] = await c.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM adventure_players')
    const [[totals]] = await c.query<RowDataPacket[]>(
      'SELECT COALESCE(SUM(ended_at_ms - started_at_ms),0) AS ms FROM adventure_activity_snapshots'
    )
    const [[week]] = await c.execute<RowDataPacket[]>(
      'SELECT COUNT(DISTINCT player_id) AS n FROM adventure_activity_snapshots WHERE day_at_ms BETWEEN ? AND ?',
      [first, midnight(asOfMs)]
    )
    const [daily] = await c.execute<RowDataPacket[]>(
      `SELECT day_at_ms, COUNT(DISTINCT player_id) AS n, SUM(ended_at_ms - started_at_ms) AS ms
       FROM adventure_activity_snapshots WHERE day_at_ms BETWEEN ? AND ? GROUP BY day_at_ms`,
      [first, midnight(asOfMs)]
    )
    const days = Array.from({ length: 7 }, (_, i) => {
      const dayAtMs = first + i * day
      const row = daily.find((r) => r.day_at_ms === dayAtMs)
      const covered = config.started_at_ms < dayAtMs + day
      return {
        dayAtMs,
        active: covered ? (row?.n ?? 0) : null,
        playMs: covered ? Number(row?.ms ?? 0) : null
      }
    })
    return {
      asOfMs,
      startedAtMs: config.started_at_ms,
      accounts: players.n,
      playMs: Number(totals.ms),
      todayActive: days[6].active,
      weeklyActive: week.n,
      days
    }
  })
}

export const adminLifetime = 1800
const sessions = new Map<string, number>()
function credential() {
  const password = process.env.MINI_ROUGE_ADMIN_PASSWORD
  check(password && password.trim().length >= 24, '运营入口尚未启用', 403)
  return digest(password)
}

export function loginAdmin(password: unknown) {
  const expected = credential()
  check(
    typeof password === 'string' && timingSafeEqual(Buffer.from(digest(password)), Buffer.from(expected)),
    '运营口令错误',
    401
  )
  const token = randomBytes(32).toString('hex')
  if (sessions.size >= 64) sessions.delete(sessions.keys().next().value!)
  sessions.set(digest(token), Date.now() + adminLifetime * 1000)
  return token
}

export function logoutAdmin(token: string) {
  sessions.delete(digest(token))
}

export function requireAdmin(token: string) {
  credential()
  const expiry = sessions.get(digest(token))
  check(expiry && expiry > Date.now(), '请登录运营后台', 401)
  return expiry
}
