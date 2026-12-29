import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, initialAccount, initialState } from '../server/engine'
import { actor, add, reward } from '../server/party'
import { claimEncounter, EXTRA_FIGHTS, FIGHTS, OBJECTIVES } from '../shared/balance'
import { ITEMS, type Action, type GameState, type Role } from '../shared/game'
import { REGIONS, type Story } from '../shared/journey'
import {
  Route, chapterOne, ridge, district, capital, conclude, investigate, relay, roles, orders
} from './route-play'

function assets(s: GameState) {
  return [s.gold, s.items.herb ?? 0, s.items.tea ?? 0]
}

function level(s: GameState, expected: number, xp: number) {
  assert.equal(s.party.length, 4)
  for (const a of s.party) assert.deepEqual([a.level, a.xp], [expected, xp], a.id)
}

test('北岭起和解与战斗共用一次结算，读档后再次申请也不增发', () => {
  assert.deepEqual(Object.keys(OBJECTIVES).sort(), Object.keys(EXTRA_FIGHTS).sort())
  for (const id of Object.keys(EXTRA_FIGHTS)) {
    const s = initialState()
    const f = FIGHTS[id]
    assert.equal(!!claimEncounter(s, id, reward, add), f.xp > 0)
    assert.equal(s.flags[id], true)
    assert.deepEqual(assets(s), [10 + f.gold, 3 + f.herb, 1])
    const saved = JSON.parse(JSON.stringify(s))
    assert.equal(claimEncounter(saved, id, reward, add), '')
    assert.deepEqual(saved, s)
  }
  assert.throws(() => claimEncounter(initialState(), '__proto__', reward, add))
})

// 保留旧版低经验边界，刻意清空库存。只有这个日出起点是构造值，往后全部提交实际指令。
function sparse(role: Role) {
  const s = initialState(role)
  s.party = [role, ...roles.filter((id) => id !== role)].map((id) => actor(id, 7, 51))
  s.map = 'tower'
  s.completed = true
  s.flags = { gate: true, bridge: true, dragon: true, named: true }
  s.items = {}
  s.gold = 0
  return s
}

// 按事件核算伤害，避免升级回满血掩盖实际消耗。
function measure(s: GameState, actions: Action[]) {
  const fights: Record<string, { rounds: number; hurt: number; guards: number }> = {}
  for (const a of actions) {
    const b = s.battle
    const events = advance(s, a)
    if (a.type !== 'turn') continue
    const row = (fights[b!.id] ??= { rounds: 0, hurt: 0, guards: 0 })
    row.rounds++
    const guards = a.moves.filter((m) => m.skill === 'guard').length
    row.guards += guards
    assert.ok(guards >= 1 && a.moves.length === 4, b!.id)
    for (const e of events) {
      assert.ok(e.mp >= 0 && e.kind !== 'item' && !e.fell, b!.id)
      if (e.hp < 0 && e.aim) row.hurt -= e.hp
    }
  }
  return fights
}

for (const low of [false, true])
  test((low ? '旧档低值' : '新号') + ' · 六种两地顺序、补第三地、三种专属和隐藏归途', (t) => {
    const results = new Map<string, string>()
    const stories: Story[] = ['watch', 'tide', 'road']
    for (const [i, [a, b]] of orders.entries()) {
      const role = roles[i % roles.length]
      const r = new Route(low ? sparse(role) : initialAccount())
      if (!low) {
        chapterOne(r, role)
        level(r.state, 8, 18)
        assert.deepEqual(assets(r.state), [348, 13, 1])
      }
      const dawn = structuredClone(r.state)
      const start = r.actions.length
      ridge(r)
      level(r.state, 10, low ? 6 : 58)
      assert.deepEqual(assets(r.state), low ? [70, 3, 0] : [418, 16, 1])
      district(r, a)
      level(r.state, low ? 11 : 12, low ? 91 : 18)
      district(r, b)
      level(r.state, 13, low ? 31 : 83)
      const ending = stories[i % stories.length]
      capital(r, ending === 'tide' || i === 3 ? 'relay' : 'ferry')
      level(r.state, low ? 14 : 15, low ? 146 : 43)
      const before = assets(r.state)
      assert.deepEqual(before, low ? [270, 9, 0] : [618, 22, 1])
      conclude(r, ending)
      assert.deepEqual(assets(r.state), before)
      const third = r.fork()
      third.act({ type: 'explore' })
      district(third, REGIONS.find((id) => id !== a && id !== b)!)
      level(third.state, 16, low ? 26 : 78)
      assert.deepEqual(assets(third.state), [before[0] + 60, before[1] + 2, before[2]])
      r.act({ type: 'replay', node: 'finale', story: ending })
      investigate(r)
      relay(r, b)
      relay(r, a)
      conclude(r, 'chorus')
      assert.deepEqual(assets(r.state), before)
      level(r.state, low ? 14 : 15, low ? 146 : 43)
      const report = measure(dawn, r.actions.slice(start))
      assert.equal(dawn.journey?.ending, 'chorus')
      for (const [id, row] of Object.entries(report))
        results.set(id + ' ' + JSON.stringify(row), id)
    }
    assert.equal(new Set(results.values()).size, 13)
    t.diagnostic([...results.keys()].join('；'))
  })

// 村口战后第一次有能力买职业武器。临场出招仍由 chapterOne 根据当前法力、存活者和伤势选定。
class ShopRoute extends Route {
  override act(a: Action) {
    if (a.type === 'interact' && a.id === 'forestExit') {
      const target = this.state.party[0].id
      const id = { hero: 'sword', ranger: 'bow', mage: 'staff', healer: 'wand' }[target]
      this.visit('shopDoor')
      super.act({ type: 'interact', id: 'shop' })
      super.act({ type: 'buy', id })
      assert.equal(this.state.gold, 3)
      assert.throws(() => advance(this.state, { type: 'buy', id: 'herb' }), /金币不足/)
      super.act({ type: 'close' })
      this.visit('shopExit')
      super.act({ type: 'equip', id, target })
    }
    super.act(a)
  }
}

test('主角四职业实购并穿戴，比较首章十战与裸装的轮数', (t) => {
  for (const role of roles) {
    const base = new Route()
    const bought = new ShopRoute()
    chapterOne(base, role)
    chapterOne(bought, role)
    const [a, b] = [base, bought].map((r) => r.stats['首章'].rounds)
    assert.equal(bought.state.party[0].atk - base.state.party[0].atk, 6)
    assert.deepEqual(assets(bought.state), [323, 13, 1])
    assert.ok(b <= a)
    t.diagnostic(role + ' 裸装 ' + a + ' 轮，购入武器 ' + b + ' 轮')
  }
  assert.equal(ITEMS.herb.price + ITEMS.tea.price, 13)
})

test('星露茶可同轮接在耗魔之后，两人给同伴用药，只消耗真正补到的份数', () => {
  const path = new Route()
  chapterOne(path)
  const r = new Route()
  for (const a of path.actions) {
    if (a.type === 'interact' && a.id === 'forestExit') r.visit('vChest')
    r.act(a)
    if (r.state.battle?.id === 'wolf') break
  }
  const s = r.state
  assert.equal(s.items.tea, 3)
  const slash = { actor: 'hero', skill: 'slash', target: 'wolf0' } as const
  const tea = { actor: 'ranger', skill: 'tea', target: 'hero' } as const
  advance(s, { type: 'turn', moves: [slash, { actor: 'ranger', skill: 'guard', target: 'ranger' }] })
  const cups = advance(s, { type: 'turn', moves: [tea, { ...tea, actor: 'hero' }] })
  assert.deepEqual(cups.filter((e) => e.skill === 'tea').map((e) => e.targetMp), [3, 0])
  assert.equal(s.items.tea, 2)
  const refill = advance(s, { type: 'turn', moves: [tea, slash] })
  assert.equal(refill.find((e) => e.skill === 'tea')!.targetMp, 3)
  assert.equal(s.items.tea, 1)
  const needed = s.party[0].maxHp - s.party[0].hp
  assert.ok(needed > 38 && needed <= 76)
  const herbs = s.items.herb
  const pair = advance(s, {
    type: 'turn',
    moves: s.party.map(({ id }) => ({ actor: id, skill: 'herb', target: 'hero' }))
  })
  assert.deepEqual(pair.filter((e) => e.skill === 'herb').map((e) => e.hp), [38, needed - 38])
  assert.equal(s.items.herb, herbs - 2)
})

test('北岭和三地动物从上场前分岔，基础攻防可胜，战斗与和解领取同额报酬', (t) => {
  const fights: Record<string, string> = {
    ridgeBirds: 'Birds fight',
    harborCrab: 'Crab block fight',
    grovePounce: 'Pounce look basket hold try fight',
    saltHerd: 'Herd cloth fight'
  }
  const r = new Route(sparse('mage'))
  ridge(r)
  for (const region of REGIONS) district(r, region)
  const ref = new Route(sparse('mage'))
  for (const a of r.actions) {
    if (a.type === 'interact' && fights[a.id]) {
      const sample = ref.fork()
      sample.visit(fights[a.id])
      const s = sample.state
      const { gold, items } = structuredClone(s)
      const combat = sample.fork()
      let rounds = 0
      while (s.battle) {
        assert.ok(++rounds <= 18 && !s.battle.defeated, a.id)
        const threat = s.battle.field!.threat
        sample.round(
          threat === '直冲' ? 'lure attack attack attack'
            : threat === '蓄跳' ? 'branch attack attack attack'
            : threat === '绷索' ? 'slacken attack attack attack'
            : 'attack attack attack attack'
        )
      }
      assert.ok(s.flags[a.id])
      assert.equal(s.gold - gold, FIGHTS[a.id].gold)
      assert.equal(s.items.herb - (items.herb ?? 0), 1)
      let fast = 0
      while (combat.state.battle) {
        assert.ok(++fast <= 5 && !combat.state.battle.defeated, a.id)
        combat.round('slash arrow lightning glow')
      }
      assert.deepEqual(assets(combat.state), assets(s))
      assert.ok(fast <= rounds)
      t.diagnostic(a.id + ' 基础 ' + rounds + ' 轮，职业技能 ' + fast + ' 轮')
      delete fights[a.id]
    }
    ref.act(a)
  }
  assert.deepEqual(fights, {})
})
