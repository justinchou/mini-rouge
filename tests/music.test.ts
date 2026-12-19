import assert from 'node:assert/strict'
import test from 'node:test'
import { bosses, regional, scoreFor } from '../src/score'
import { initialState } from '../server/engine'
import { begin } from '../server/battle'

test('普通战共享旋律并按地图编曲，五场首领战各有独立主题', () => {
  const tracks = Object.values(regional)
  assert.equal(tracks.length, 5)
  assert.equal(new Set(tracks.map((t) => t.melody)).size, 1)
  assert.equal(new Set(tracks.map((t) => t.voice + t.pulse)).size, 5)
  const ids = ['boar', 'armor', 'guard', 'sentinel', 'dragon']
  assert.equal(new Set(ids.map((id) => JSON.stringify(bosses[id].melody))).size, 5)
  for (const id of ids) assert.equal(scoreFor('forest', id), bosses[id])
  for (const track of [...tracks, ...Object.values(bosses)]) {
    assert.equal(track.melody.length, track.bass.length)
    assert.ok(track.melody.every((bar) => bar.length === 8))
  }
})

test('试敲不得拖延开战，剧情快进时两声呼唤先于三声回应', async () => {
  const starts: number[] = []
  const param = {
    setValueAtTime() {},
    exponentialRampToValueAtTime() {},
    linearRampToValueAtTime() {},
    setTargetAtTime() {},
    cancelScheduledValues() {}
  }
  function node() {
    return {
      connect: () => node(),
      disconnect() {},
      gain: param,
      frequency: param,
      setPeriodicWave() {},
      start: (time: number) => starts.push(time),
      stop() {}
    }
  }
  let tick!: () => void
  let now = 0
  class Context {
    state = 'running'
    sampleRate = 8000
    get currentTime() {
      return now
    }
    createGain = node
    createOscillator = node
    createDynamicsCompressor = node
    createBufferSource = node
    createBiquadFilter = node
    createPeriodicWave() {
      return {}
    }
    createBuffer() {
      return { getChannelData: () => new Float32Array(1) }
    }
  }
  // 单个 node:test 文件在独立进程中监听 Web Audio 调度时间。
  Object.assign(globalThis, {
    window: {
      AudioContext: Context,
      setInterval: (f: () => void) => {
        tick = f
      }
    },
    document: { addEventListener() {} },
    AudioContext: Context,
    localStorage: { getItem: () => null, setItem() {} }
  })
  const { resume, music, sound } = await import('../src/music')
  resume()
  const s = initialState()
  music('explore', s)
  for (let i = 0; i < 5; i++) sound('bell', true)
  starts.length = 0
  now = 1
  begin(s, 'gate')
  music('battle', s)
  tick()
  assert.ok(starts.length && starts[0] < 1.1)
  starts.length = 0
  music('battle', s)
  tick()
  assert.equal(starts.length, 0)
  s.battle = null
  music('rescue', s)
  now = 2
  sound('bell')
  sound('reply')
  const chimes = [...new Set(starts)]
  assert.equal(chimes.length, 5)
  assert.ok(chimes[2] - chimes[1] > 1)
  music('ending', s)
  starts.length = 0
  now = chimes[4]
  tick()
  assert.equal(starts.length, 0)
  now += 1
  tick()
  assert.ok(starts.length > 0)
})
