import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import test from 'node:test'
import { ROLES } from '../shared/game'
import { Greetings } from '../src/audio/greetings'
import { takes } from '../src/audio/voice-cues'
import { guests, type Speaker } from '../src/dialogue'
import { cast } from '../src/models/npc/cast'

const actors = Object.keys({ ...cast, ...ROLES, ...guests }) as Speaker[]
const context = {} as BaseAudioContext

test('每个角色一份声轨，每种情绪连续触发时交替使用实际片段', () => {
  const files = readdirSync(new URL('../src/audio/voices/', import.meta.url))
  assert.deepEqual(files.sort(), actors.map((id) => id + '.mp3').sort())
  const voices = new Greetings(context)
  for (const id of actors) {
    const heard = new Set<number>()
    for (const mood of ['neutral', 'warm', 'question', 'alarm', 'sad'] as const) {
      voices.reset()
      const offsets = new Set<number>()
      let last
      for (let i = 0; i < 7; i++) {
        const { offset, duration } = voices.choose(id, mood)
        assert.notEqual(offset, last, id + mood)
        assert.ok(duration >= 0.2 && duration <= 1.1, id)
        offsets.add(offset)
        heard.add(offset)
        last = offset
      }
      assert.ok(offsets.size >= 2, id + mood)
    }
    assert.equal(heard.size, 7, id)
  }
})

test('开场的疑问、担心和公鸡笑话各自优先使用对应表演，换人接话仍记得上一声', () => {
  const voices = new Greetings(context)
  const { ends } = takes.elder
  assert.equal(voices.choose('elder', 'question').offset, ends[1] / 1000)
  voices.choose('hero', 'question')
  assert.equal(voices.choose('elder', 'sad').offset, ends[3] / 1000)
  assert.equal(voices.choose('elder', 'warm').offset, ends[0] / 1000)
  voices.choose('hero', 'warm')
  assert.notEqual(voices.choose('elder', 'warm').offset, ends[0] / 1000)
  const subdued = new Set([0, ends[3] / 1000])
  for (let n = 0; n < 6; n++) assert.ok(subdued.has(voices.choose('elder', 'sad').offset))
})

test('并发发言合并请求，加载或解码失败时跳过该声音，下次交谈可恢复', async (t) => {
  const reply = { duration: 5 } as AudioBuffer
  let decodes = 0
  const voices = new Greetings({
    async decodeAudioData() {
      if (++decodes === 1) throw new Error('无效音频')
      return reply
    }
  } as unknown as BaseAudioContext)
  const request = t.mock.method(globalThis, 'fetch', async () => new Response(null))
  request.mock.mockImplementationOnce(async () => new Response(null, { status: 404 }))
  assert.equal(await voices.load('elder'), undefined)
  assert.equal(await voices.load('elder'), undefined)
  const first = voices.load('elder')
  assert.equal(first, voices.load('elder'))
  assert.equal(await first, reply)
  assert.equal(await voices.load('elder'), reply)
  assert.equal(request.mock.calls.length, 3)
})
