import assert from 'node:assert/strict'
import test from 'node:test'
import { ROLES } from '../shared/game'
import { greeting } from '../src/audio/greetings'
import { guests, type Speaker } from '../src/dialogue'
import { cast } from '../src/models/npc/cast'

const context = {
  createBuffer(channels: number, length: number, rate: number) {
    assert.equal(channels, 1)
    assert.equal(rate, 24000)
    const pcm = new Float32Array(length)
    return { duration: length / rate, getChannelData: () => pcm }
  }
} as unknown as BaseAudioContext

test('每名队员、村民、路人和童年回忆各有两种短声，起落无截断', () => {
  for (const id of Object.keys({ ...cast, ...ROLES, ...guests }) as Speaker[]) {
    for (const turn of [0, 1]) {
      const clip = greeting(context, id, turn)
      assert.ok(clip.duration >= 0.2 && clip.duration <= 0.55, id)
      const samples = clip.getChannelData(0)
      const rms = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length)
      assert.ok(rms > 0.06 && rms < 0.6, id)
      assert.ok(
        samples.every((v) => Math.abs(v) <= 1),
        id
      )
      assert.ok(samples[0] === 0 && samples.at(-1) === 0, id)
    }
  }
})

test('村长讲笑话有一短一长两口气，平常交谈用单声', () => {
  const double = greeting(context, 'elder', 0, true)
  const single = greeting(context, 'elder', 0)
  assert.ok(double.duration < 0.55 && double.duration > single.duration + 0.08)
  const a = double.getChannelData(0)
  const peak = (from: number, to: number) => Math.max(...a.subarray(from * 24000, to * 24000).map(Math.abs))
  assert.ok(peak(0, 0.15) > 0.28)
  assert.ok(peak(0.19, 0.2) < 0.17)
  assert.ok(peak(0.27, 0.45) > 0.28)
})
