import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { authenticate, db, migrate, session } from '../server/store.ts'
import { summary } from '../server/metrics.ts'

// 仅用于 scripts/verify.sh 独占的新测试数据库。
assert.equal(process.env.DB_HOST, 'db')
assert.equal(process.env.DB_NAME, 'mini_rouge_test')
try {
  const [[count]] = await db.query('SELECT COUNT(*) AS n FROM adventure_players')
  assert.equal(count.n, 0)
  const token = await authenticate('回滚验证', randomBytes(18).toString('hex'), true)
  const command = {
    username: '回滚验证',
    requestId: randomUUID(),
    version: 0,
    action: { type: 'create', role: 'mage', name: '小满' }
  }
  const saved = await session(token, command)
  const first = await summary()
  await migrate()
  assert.equal((await summary()).startedAtMs, first.startedAtMs)
  await migrate(true)
  const [tables] = await db.query("SHOW TABLES LIKE 'adventure_activity_%'")
  assert.equal(tables.length, 0)
  assert.deepEqual(await session(token), saved)
  assert.deepEqual(await session(token, command), saved)
  await migrate()
  assert.deepEqual(await session(token), saved)
  const restored = await summary()
  assert.ok(restored.startedAtMs > first.startedAtMs)
  assert.equal(restored.accounts, 1)
  assert.equal(restored.playMs, 0)
  console.log('002 重入、回滚、重新升级及旧账号保留通过')
} finally {
  await db.end()
}
