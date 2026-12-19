import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, initialState, initialAccount } from '../server/engine'
import { skillsFor, objective, quests, ROLES, type GameState, type Move, type Role } from '../shared/game'
import { begin } from '../server/battle'
import { join } from '../server/party'

const answers: Record<string, number[]> = {
  seal: [2, 0, 1],
  net: [2, 0, 1],
  sluice: [0, 0, 1],
  wheel: [0, 0],
  organ: [0, 1, 1, 0],
  star: [1, 2, 0],
  echo: [0, 0, 1, 1, 1]
}
function interact(s: GameState, id: string) {
  advance(s, { type: 'interact', id })
  let i = 0,
    limit = 30
  while (s.panel) {
    assert.ok(limit-- > 0, 'dialog loop ' + id)
    const p = s.panel
    if (s.flags.named) {
      const replaced = ROLES[s.party[0].id].name
      assert.ok(!JSON.stringify([p, quests(s)]).includes(replaced), '旧称呼残留 ' + id + ' ' + p.text)
      if (p.point === 'training') assert.equal(p.speaker, s.party.at(-1)?.name)
    }
    if (p.kind === 'puzzle') advance(s, { type: 'choose', id: String(answers[p.point][i++]) })
    else advance(s, p.choices.length ? { type: 'choose', id: p.choices[0].id } : { type: 'next' })
  }
}

test('不战斗也能拿回物件，错误答案给线索，和解奖励只能领取一次', () => {
  const routes = [
    ['forest', 'tracks', 'wolf', ['1', '2', '0']],
    ['mill', 'metMage', 'rat', ['1', '0', '2']],
    ['church', 'metHealer', 'ghost', ['2', '0', '1']]
  ] as const
  for (const [map, flag, id, answers] of routes) {
    const s = initialState()
    s.map = map
    interact(s, id)
    assert.equal(s.battle, null)
    s.flags[flag] = true
    advance(s, { type: 'interact', id })
    advance(s, { type: 'next' })
    advance(s, { type: 'choose', id: 'peace' })
    const prompt = s.panel!.text
    advance(s, { type: 'choose', id: '0' })
    assert.ok(s.panel!.text.length > prompt.length)
    for (const choice of answers) advance(s, { type: 'choose', id: choice })
    assert.ok(s.flags[id])
    assert.ok(s.flags['friend_' + id])
    assert.ok(s.gold > 10)
    advance(s, { type: 'next' })
    assert.throws(() => advance(s, { type: 'interact', id }))
  }
})

test('回音石机关后四人轮流带队，中途读档可继续，已带队同伴不可重复选择', () => {
  const s = initialState()
  s.map = 'tower'
  s.flags = { watcher: true, star: true }
  join(s, 'ranger')
  join(s, 'healer')
  join(s, 'mage')
  advance(s, { type: 'interact', id: 'echo' })
  for (const choice of answers.echo) advance(s, { type: 'choose', id: String(choice) })
  let state: GameState = s
  for (const id of ['mage', 'hero', 'healer', 'ranger']) {
    assert.equal(state.panel?.point, 'stairs')
    if (id !== 'mage') assert.throws(() => advance(state, { type: 'choose', id: 'mage' }))
    advance(state, { type: 'choose', id })
    state = JSON.parse(JSON.stringify(state))
    assert.ok(state.panel?.text)
    assert.ok(state.flags['led_' + id])
    advance(state, { type: 'next' })
  }
  advance(state, { type: 'next' })
  assert.equal(state.panel, null)
  assert.deepEqual(objective(state).ids, ['sentinel'])
})
function attacks(s: GameState): Move[] {
  return s.party
    .filter((p) => p.hp > 0)
    .map((p) => {
      const skill = skillsFor(s, p.id)[0]
      return { actor: p.id, skill: skill.id, target: skill.targets[0].id }
    })
}
function fight(s: GameState, basic = false) {
  const b = s.battle!
  assert.ok(b)
  let n = 0
  while (s.battle) {
    assert.ok(!b.defeated, 'defeat: ' + b.id + ' ' + JSON.stringify(s.party))
    assert.ok(n++ < 25)
    const moves = attacks(s)
    if (!basic)
      for (const m of moves) {
        const options = skillsFor(s, m.actor)
        const injured = s.party.find((a) => a.hp <= a.maxHp / 3)
        if (injured && options.some((a) => a.id === 'prayer' && !a.disabled)) {
          m.skill = 'prayer'
          m.target = injured.id
          continue
        }
        const skill = options.find(
          (a) => ['slash', 'arrow', 'glow', 'lightning', 'shoot', 'spark'].includes(a.id) && !a.disabled
        )
        if (skill) {
          m.skill = skill.id
          m.target = skill.targets[0].id
        }
      }
    const events = advance(s, { type: 'turn', moves })
    assert.ok(events.length > 0)
  }
  assert.equal(s.panel?.kind, 'victory')
  advance(s, { type: 'next' })
  return n
}

test('村口首战至少两轮，战败后无损重试，胜利及地图变更仅结算一次', () => {
  const s = initialState()
  interact(s, 'forestExit')
  assert.equal(s.map, 'village')
  interact(s, 'elder')
  interact(s, 'lamp')
  s.party[0].hp = 1
  interact(s, 'gate')
  advance(s, { type: 'turn', moves: attacks(s) })
  assert.equal(s.battle?.defeated, true)
  advance(s, { type: 'retry' })
  assert.equal(s.battle?.round, 1)
  assert.equal(s.party[0].hp, 1)
  advance(s, { type: 'turn', moves: attacks(s) })
  advance(s, { type: 'retreat' })
  assert.equal(s.map, 'village')
  assert.equal(s.party[0].hp, 70)
  interact(s, 'gate')
  assert.ok(fight(s) >= 2)
  assert.equal(s.party[0].level, 2)
  assert.throws(() => advance(s, { type: 'turn', moves: [] }))
  interact(s, 'gate')
  assert.equal(s.party[0].level, 2)
  advance(s, { type: 'interact', id: 'forestExit', position: { x: 1, z: 1 } })
  assert.equal(s.position, null)
  assert.equal(s.entry, 'toVillage')
  assert.throws(() => advance(s, { type: 'save', position: { x: 30.5, z: 1 } }))
  assert.throws(() => advance(s, { type: 'interact', id: 'dragon' }))
})
test('宝箱、购物、换装和使用道具有库存约束', () => {
  const s = initialState()
  interact(s, 'vChest')
  interact(s, 'vChest')
  assert.equal(s.items.tea, 3)
  assert.throws(() => advance(s, { type: 'interact', id: 'shop' }))
  interact(s, 'shopDoor')
  advance(s, { type: 'interact', id: 'shop' })
  assert.throws(() => advance(s, { type: 'buy', id: 'mail' }))
  assert.throws(() => advance(s, { type: 'buy', id: 'sword' }))
  advance(s, { type: 'buy', id: 'herb' })
  assert.equal(s.gold, 13)
  advance(s, { type: 'close' })
  interact(s, 'shopExit')
  s.items.blade = 1
  s.items.sword = 1
  advance(s, { type: 'equip', id: 'sword' })
  assert.equal(s.party[0].atk, 19)
  advance(s, { type: 'equip', id: 'blade' })
  assert.equal(s.party[0].atk, 23)
  assert.equal(s.items.sword, 1)
  assert.throws(() => advance(s, { type: 'use', id: 'herb' }))
  s.party[0].hp = 1
  advance(s, { type: 'use', id: 'herb', target: 'hero' })
  assert.equal(s.party[0].hp, 39)
  assert.equal(s.items.herb, 3)
})
test('错误答案可重试，机关中途关闭不会清除已完成步骤', () => {
  const s = initialState()
  s.map = 'forest'
  advance(s, { type: 'interact', id: 'net' })
  advance(s, { type: 'choose', id: '1' })
  assert.equal(s.puzzle.net, 0)
  advance(s, { type: 'choose', id: '2' })
  advance(s, { type: 'close' })
  advance(s, { type: 'interact', id: 'net' })
  assert.equal(s.puzzle.net, 1)
  advance(s, { type: 'choose', id: '0' })
  advance(s, { type: 'choose', id: '1' })
  while (s.panel) advance(s, s.panel.choices.length ? { type: 'choose', id: 'guard' } : { type: 'next' })
  assert.equal(s.party[1].id, 'ranger')
  assert.equal(s.party[1].def, 5)
  assert.ok(s.flags.ranger_guard)
  assert.throws(() => advance(s, { type: 'interact', id: 'net' }))
  s.items.herb = 1
  begin(s, 'boar')
  assert.throws(() =>
    advance(s, { type: 'turn', moves: [{ actor: 'hero', skill: 'attack', target: 'none' }] })
  )
  assert.throws(() =>
    advance(s, { type: 'turn', moves: s.party.map((p) => ({ skill: 'herb', actor: p.id, target: 'hero' })) })
  )
  assert.equal(s.items.herb, 1)
})

const lineups: Record<Role, Role[]> = {
  hero: ['hero', 'ranger', 'mage', 'healer'],
  ranger: ['ranger', 'hero', 'mage', 'healer'],
  mage: ['mage', 'ranger', 'hero', 'healer'],
  healer: ['healer', 'ranger', 'mage', 'hero']
}
for (const start of ['hero', 'ranger', 'mage', 'healer', 'legacy'] as const)
  for (const extra of [false, true]) {
    test('完整通关 ' + start + ' 开局，' + (extra ? '额外探索' : '主线最低资源'), () => {
      const legacy = start === 'legacy'
      const expected = legacy ? ['hero', 'ranger', 'healer', 'mage'] : lineups[start]
      let s = legacy ? initialState() : initialAccount()
      if (!legacy) advance(s, { type: 'create', role: start, name: '小满' })
      let rounds = 0
      function play(...ids: string[]) {
        for (const id of ids) {
          if (!extra)
            assert.ok(
              objective(s).ids.includes(id) || ['toTower', 'dragon'].includes(id),
              id + ' 当前指引 ' + objective(s).text
            )
          interact(s, id)
          assert.deepEqual(
            s.party.map((a) => a.id),
            expected.slice(0, s.party.length)
          )
          if (s.battle) rounds += fight(s)
          s = JSON.parse(JSON.stringify(s))
        }
      }
      play('elder', 'lamp', 'gate', 'forestExit', 'net', 'tracks', 'wolf')
      if (extra) {
        play('stump', 'mushroom', 'fChest', 'toVillage', 'lamp', 'vChest', 'well', 'forestExit')
        advance(s, { type: 'equip', id: 'bow' })
        advance(s, { type: 'equip', id: 'mail', target: s.party[0].id })
      }
      play('boar', 'bridge')
      const mill = () => {
        play('toMill', 'mage', 'rat', 'sluice', 'wheel')
        if (extra) {
          play('mChest', 'flour', 'crate')
          for (const p of s.party) {
            if (p.hp < p.maxHp) advance(s, { type: 'use', id: 'herb', target: p.id })
            if (p.mp < p.maxMp) advance(s, { type: 'use', id: 'tea', target: p.id })
          }
        }
        play('armor', 'mage', 'millBack')
      }
      const church = () => {
        play('toChurch', 'healer', 'ghost', 'hymn', 'organ')
        if (extra) play('cChest', 'bell', 'candle')
        play('guard', 'healer', 'churchBack')
      }
      if (legacy) {
        // 模拟升级前已经走到教堂门内的存档，原路回望森林后可继续。
        s.map = 'church'
        s.entry = 'churchBack'
        interact(s, 'churchBack')
        church()
      } else {
        interact(s, 'toChurch')
        assert.equal(s.map, 'forest')
        mill()
      }
      assert.equal(s.party[2].id, expected[2])
      interact(s, 'toTower')
      assert.equal(s.map, 'forest')
      if (legacy) mill()
      else church()
      if (extra) play('toVillage', 'bakerDoor', 'baker', 'bakerExit', 'forestExit')
      assert.equal(s.party.length, 4)
      assert.equal(s.party[3].level, s.party[0].level)
      play('toTower', 'watcher', 'altar', 'echo')
      if (extra) play('altar', 'tChest')
      play('sentinel')
      assert.ok(rounds >= 10)
      interact(s, 'dragon')
      assert.ok(s.battle)
      const moves = attacks(s)
      advance(s, { type: 'turn', moves })
      assert.equal(s.battle.rope, 7)
      const snapshot: GameState = JSON.parse(JSON.stringify(s))
      assert.equal(snapshot.battle?.round, 2)
      assert.deepEqual(snapshot.battle?.enemies, s.battle.enemies)
      if (extra) {
        const mage = s.party.find((p) => p.id === 'mage')!
        mage.hp = 0
        for (const p of s.party) p.mp = 0
        restOfBattle(s)
      } else fight(s)
      assert.equal(s.panel?.kind, 'ending')
      let steps = 0
      while (s.panel) {
        assert.ok(steps++ < 20)
        advance(s, s.panel.choices.length ? { type: 'choose', id: 'ring' } : { type: 'next' })
      }
      assert.ok(s.completed)
      advance(s, { type: 'restart', role: 'healer', name: '春晓' })
      assert.equal(s.plays, 2)
      assert.equal(s.completed, false)
      assert.equal(s.party.length, 1)
      assert.equal(s.party[0].name, '春晓')
      assert.equal(s.lastFormation, undefined)
    })
  }
function restOfBattle(s: GameState) {
  for (const a of s.party) a.hp = a.hp === 0 ? 0 : a.maxHp
  fight(s, true)
}
