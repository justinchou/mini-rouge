import assert from 'node:assert/strict'
import test from 'node:test'
import { begin, recover, setFormation, turn } from '../server/battle'
import { initialState } from '../server/engine'
import { join } from '../server/party'
import { battleOrder, canArrange, defaultFormation } from '../shared/formation'
import type { GameState, Role } from '../shared/game'

function bridge() {
  const s = initialState('ranger')
  s.party[0].name = '小满'
  join(s, 'hero')
  for (const a of s.party) {
    a.level = 2
    a.def++
    a.atk += 6
  }
  begin(s, 'boar')
  return s
}
function round(s: GameState, skill = 'slash') {
  return turn(s, [
    { actor: 'hero', skill, target: skill === 'slash' ? 'boar0' : 'hero' },
    { actor: 'ranger', skill: 'arrow', target: 'boar0' }
  ])
}
test('吊桥战换位改变先手与实际承伤，保留主角身份', () => {
  for (const first of ['ranger', 'hero'] as Role[]) {
    const s = bridge()
    assert.ok(canArrange(s))
    for (const invalid of [[], ['ranger'], ['mage', 'hero'], ['hero', 'hero']])
      assert.throws(() => setFormation(s, invalid as Role[]))
    setFormation(s, first === 'hero' ? ['hero', 'ranger'] : ['ranger', 'hero'])
    assert.equal(s.party[0].name, '小满')
    assert.ok(s.battle!.enemies.every((e) => e.target === first))
    const reload = structuredClone(s)
    const events = round(reload)
    assert.equal(events[0].actor, first)
    assert.equal(events[0].hp + events[1].hp, first === 'hero' ? -61 : -65)
    assert.equal(events[2].hp + events[3].hp, first === 'hero' ? -24 : -26)
    assert.ok(events.slice(2).every((e) => e.target === first))
    assert.equal(events.find((e) => e.skill === 'arrow')?.armorAfter, 0)
    assert.ok(!canArrange(reload))
    assert.throws(() => setFormation(reload, ['hero', 'ranger']))
    assert.deepEqual(reload.lastFormation, s.battle!.formation)
    reload.battle!.defeated = true
    recover(reload, true)
    assert.ok(canArrange(reload))
    assert.deepEqual(reload.battle!.formation, s.battle!.formation)
    join(reload, 'mage')
    assert.deepEqual(defaultFormation(reload), [first, 'mage', s.battle!.formation![1]])
  }
})
test('后排战士掩护时，群攻保留每个原目标，施招者倒下后同伴自行承伤', () => {
  const s = bridge()
  setFormation(s, ['ranger', 'hero'])
  round(s, 'guard')
  const before = s.party[0].hp
  const hits = round(s, 'cover').filter((e) => e.actor === 'boar0')
  assert.equal(hits.length, 2)
  assert.equal(hits[0].group, hits[1].group)
  assert.deepEqual(
    hits.map((e) => e.aim),
    ['ranger', 'hero']
  )
  assert.ok(hits.every((e) => e.target === 'hero' && e.guarded))
  assert.equal(s.party[0].hp, before)
  const other = bridge()
  round(other, 'guard')
  other.party[1].hp = 1
  const charged = round(other, 'cover').filter((e) => e.actor === 'boar0')
  assert.ok(charged[0].fell)
  assert.equal(charged[1].target, 'ranger')
  assert.equal(charged[1].guarded, false)
})
test('教堂战按实际阵容提示雷鸣或破甲箭', () => {
  const s = initialState('mage')
  s.party[0].name = '晨钟'
  join(s, 'ranger')
  join(s, 'hero')
  begin(s, 'guard')
  assert.match(s.battle!.hint, /晨钟的雷鸣/)
  const legacy = initialState()
  join(legacy, 'ranger')
  begin(legacy, 'guard')
  assert.match(legacy.battle!.hint, /破甲箭/)
  assert.doesNotMatch(legacy.battle!.hint, /雷鸣/)
})
test('旧回合按原指令顺序与目标结算，下一战启用布阵', () => {
  const s = bridge()
  delete s.battle!.formation
  s.battle!.enemies[0].target = 'ranger'
  assert.ok(!canArrange(s))
  assert.deepEqual(battleOrder(s), s.party)
  assert.equal(round(s)[2].target, 'ranger')
  begin(s, 'armor')
  assert.ok(canArrange(s))
})
test('牧师唤醒与幼龙两处机关根据实际受益者和剩余耐久反馈', () => {
  const s = initialState('healer')
  join(s, 'mage')
  join(s, 'ranger')
  s.party[1].hp = 0
  begin(s, 'dragon')
  const first = turn(s, [
    { actor: 'ranger', skill: 'shoot', target: 'rope' },
    { actor: 'healer', skill: 'prayer', target: 'mage' }
  ])
  assert.equal(first.find((e) => e.skill === 'shoot')?.remaining, 8)
  assert.ok(first.find((e) => e.skill === 'prayer')?.revived)
  s.battle!.lock = 1
  const next = turn(s, [
    { actor: 'ranger', skill: 'untie', target: 'lock' },
    { actor: 'mage', skill: 'spark', target: 'lock' },
    { actor: 'healer', skill: 'guard', target: 'healer' }
  ])
  assert.equal(next[0].remaining, 0)
  assert.equal(next[1].target, 'rope')
  assert.equal(next[1].remaining, 5)
})
