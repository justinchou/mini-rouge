import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, initialAccount, initialState } from '../server/engine'
import { begin } from '../server/battle'
import { join } from '../server/party'
import { train } from '../server/runes'
import type { Action, GameState, Role } from '../shared/game'
import { pointName } from '../shared/roles'

test('新账号必须先创建主角，职业和姓名一并确认，失败不覆盖原存档', () => {
  const s = initialAccount()
  for (const command of [
    { type: 'save' },
    { type: 'rename', name: '星尘' },
    { type: 'interact', id: 'elder' },
    { type: 'create', role: '__proto__', name: '小满' },
    { type: 'restart', role: 'mage', name: '小满' }
  ])
    assert.throws(() => advance(s, command as Action))
  for (const name of ['', '  ', '<img>', '---', '莉娅', '1234567890123'])
    assert.throws(() => advance(s, { type: 'create', role: 'ranger', name }))
  assert.deepEqual(s, initialAccount())
  advance(s, { type: 'create', role: 'ranger', name: '  月·麦_01  ' })
  assert.equal(s.party[0].name, '月·麦_01')
  assert.equal(s.party[0].id, 'ranger')
  assert.equal(s.plays, 1)
  advance(s, { type: 'interact', id: 'shopDoor' })
  const prior = structuredClone(s)
  assert.throws(() => advance(s, { type: 'create', role: 'mage', name: '小满' }))
  assert.throws(() => advance(s, { type: 'restart', role: 'mage', name: '  ' }))
  assert.deepEqual(s, prior)
  advance(s, { type: 'restart', role: 'mage', name: '小满' })
  assert.equal(s.room, undefined)
  assert.equal(s.entry, '')
  assert.equal(s.plays, 2)
  assert.equal(pointName(s, 'mage'), '雷恩')
  assert.equal(pointName(s, 'healer'), '米娅')
})

test('改名只改变主角姓名和提示状态，旧档、房间与通关记录不动', () => {
  const s = initialState()
  s.party[0].job = '勇者'
  join(s, 'ranger')
  join(s, 'healer')
  s.lastFormation = ['ranger', 'hero', 'healer']
  s.flags = { net: true, healer: true, metHealer: true, baker: true }
  s.puzzle = { organ: 4 }
  s.position = { x: 1.25, z: -1.5 }
  s.room = 'inn'
  const before = structuredClone(s)
  advance(s, { type: 'renameLater' })
  assert.equal(s.flags.named, true)
  advance(s, { type: 'rename', name: '小满', position: { x: 0, z: 0 } })
  before.flags.named = true
  before.party[0].name = '小满'
  assert.deepEqual(s, before)
  s.completed = true
  advance(s, { type: 'rename', name: '朝霞' })
  assert.equal(s.completed, true)
  assert.equal(s.party[0].name, '朝霞')
  assert.equal(s.party[1].name, '诺尔')
})

test('旧档保留战斗、对话、训练和未解谜题，重试使用更名后的战前状态', () => {
  const s = initialState()
  advance(s, { type: 'interact', id: 'elder' })
  const rename = { type: 'rename', name: '小满' } as const
  assert.throws(() => advance(s, rename))
  while (s.panel) advance(s, { type: 'next' })
  advance(s, { type: 'interact', id: 'lamp' })
  advance(s, { type: 'choose', id: '2' })
  assert.throws(() => advance(s, rename))
  assert.equal(s.puzzle.seal, 1)
  advance(s, { type: 'close' })
  train(s, 'seal')
  assert.throws(() => advance(s, rename))
  advance(s, { type: 'choose', id: 'guard' })
  advance(s, { type: 'next' })
  join(s, 'ranger')
  begin(s, 'boar')
  const b = s.battle!
  delete b.formation
  b.round = 3
  const old = structuredClone(s)
  assert.throws(() => advance(s, rename))
  assert.deepEqual(s, old)
  b.defeated = true
  advance(s, { type: 'retreat' })
  advance(s, rename)
  begin(s, 'boar')
  s.battle!.defeated = true
  advance(s, { type: 'retry' })
  assert.equal(s.party[0].name, '小满')
  assert.equal(s.battle!.before.party[0].name, '小满')
  assert.equal(s.battle!.before.party[1].name, '诺尔')
})

function next(s: GameState) {
  const choice = s.panel!.choices[0]
  advance(s, choice ? { type: 'choose', id: choice.id } : { type: 'next' })
}

function speakers(s: GameState) {
  const memory = []
  while (s.panel) {
    memory.push(s.panel.speaker)
    next(s)
  }
  return memory
}

test('玩家和剧情音效同名时，只在真正的两声呼唤与三声回应触发声音', () => {
  for (const name of ['晨钟', '远山']) {
    const s = initialAccount()
    advance(s, { type: 'create', role: 'healer', name })
    advance(s, { type: 'interact', id: 'elder' })
    assert.ok(s.panel!.text.startsWith(name))
    next(s)
    assert.equal(s.panel!.speaker, name)
    assert.equal(s.panel!.cue, undefined)
    while (s.panel) next(s)
    advance(s, { type: 'interact', id: 'lamp' })
    for (const id of ['2', '0', '1']) advance(s, { type: 'choose', id })
    assert.ok(speakers(s).includes('童年的' + name))
    for (const role of ['ranger', 'mage', 'hero'] as Role[]) join(s, role)
    s.panel = { point: 'dragon', title: '', text: '', kind: 'victory', canClose: false, choices: [], step: 0 }
    const cues = []
    while (s.panel) {
      if (s.panel.cue) cues.push([s.panel.step, s.panel.cue])
      next(s)
    }
    assert.deepEqual(cues, [
      [3, 'call'],
      [5, 'answer']
    ])
  }
})
