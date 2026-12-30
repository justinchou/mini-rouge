import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, initialState } from '../server/engine'
import { show } from '../server/journey'
import { dialogueEmotion } from '../src/audio/dialogue-emotion'
import { passages } from '../src/dialogue'

test('村长从疑问、担心到讲公鸡笑话，主角取名不改变语气', () => {
  const state = initialState()
  state.party[0].name = '救命'
  advance(state, { type: 'interact', id: 'elder' })
  for (const expected of ['question', 'question', 'sad', 'warm']) {
    const [line] = passages(state)
    assert.equal(dialogueEmotion(line.speaker!, line.text, state.panel!), expected, line.text)
    advance(state, { type: 'next' })
  }
})

test('只判断当前发言，动作、署名和另一人的问句不影响回应', () => {
  const state = initialState()
  state.party[0].name = '当心'
  show(
    state,
    'ridgeAside',
    '还是这里',
    '三道车辙重合得像一条。\n阿谷「好消息，我没走错路。」\n当心「坏消息呢？」\n「路走错了。」'
  )
  const reactions = passages(state).flatMap(({ speaker, text }) =>
    speaker ? [dialogueEmotion(speaker, text, state.panel!)] : []
  )
  assert.deepEqual(reactions, ['warm', 'question', 'neutral'])
})

test('警告、安抚、惊喜和遗忘各有语气，提及呼救、否定和省略号不触发惊叫', () => {
  const panel = { point: 'note', step: 0 }
  assert.equal(dialogueEmotion('healer', '当心头顶！风一吹，歪着的晨钟就晃起来了。', panel), 'alarm')
  assert.equal(dialogueEmotion('hero', '别怕，小家伙。等这一声过去，我们就来帮你解绳子。', panel), 'neutral')
  assert.equal(dialogueEmotion('healer', '是活人！太好了。', panel), 'warm')
  assert.equal(dialogueEmotion('ranger', '下一个倒霉蛋就不必拼命喊救命了。', panel), 'neutral')
  assert.equal(dialogueEmotion('ridgeLetter', '「我想不起那个笑话了。」', panel), 'sad')
  assert.equal(dialogueEmotion('saltJi', '「爹每次忘了，我就再讲一回。你知道吗？」', panel), 'question')
  assert.equal(dialogueEmotion('capitalWen', '「照月。可是她的声音呢？」', panel), 'sad')
  assert.equal(dialogueEmotion('postroadQing', '「……这是第三个？」', panel), 'question')
})
