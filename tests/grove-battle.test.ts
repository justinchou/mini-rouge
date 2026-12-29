import test from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../server/battle'
import { advance } from '../server/engine'
import { team, turn } from './grove-play'

test('肩铃只记录成功撤离的一次，失败重试前一轮的铃声不进入手记', () => {
  const s = team()
  s.map = 'grove'
  s.puzzle.groveBell = 1
  begin(s, 'groveRescue')
  turn(s, 'haul/high')
  assert.equal(s.battle!.field?.chime, 1)
  turn(s)
  turn(s)
  turn(s)
  assert.ok(s.battle!.defeated)
  assert.equal(s.puzzle.groveChime, undefined)
  advance(s, { type: 'retry' })
  turn(s, 'haul/high', 'brace/high')
  turn(s, 'haul/high', 'cog')
  turn(s, 'haul/low', 'brace/low')
  turn(s, 'haul/low')
  turn(s, 'haul/low', 'brace/low')
  turn(s, 'haul/low')
  assert.ok(s.flags.groveRescue)
  assert.equal(s.puzzle.groveChime, 0)
})
