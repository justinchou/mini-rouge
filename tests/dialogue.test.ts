import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, initialAccount, initialState } from '../server/engine'
import { show } from '../server/journey'
import { join } from '../server/party'
import { refreshRescue } from '../server/story'
import { recruit } from '../shared/roles'
import { passages, spokenBy } from '../src/dialogue'
import { chapterOne, roles, Route } from './route-play'

test('四种开局按实际职业发言，童年、初遇、训练、委托和结局分开处理', () => {
  for (const role of roles) {
    const path = new Route()
    chapterOne(path, role)
    const s = initialAccount()
    const voices = new Map<string, string[]>()
    for (const action of path.actions) {
      advance(s, action.type === 'create' ? { ...action, name: '村长' } : action)
      const p = s.panel
      if (!p) continue
      const ids = spokenBy(s)
      if (p.kind === 'victory' || p.kind === 'puzzle') assert.deepEqual(ids, [])
      if (p.kind === 'dialog' || p.kind === 'ending') {
        assert.equal(passages(s).map((part) => part.text).join(''), p.text)
        assert.doesNotMatch(p.text, /\[object Object\]/)
        voices.set(p.point + p.step, ids)
        if (p.point === 'training') assert.deepEqual(ids, [s.party[p.step].id])
        if (p.speaker === '???' || p.speaker === '长椅底下') assert.ok(passages(s)[0].hidden)
        if (p.speaker && p.point !== 'training') {
          const old = structuredClone(s)
          delete old.panel!.speakerRole
          refreshRescue(old)
          assert.deepEqual(spokenBy(old), ids, p.point + p.step)
        }
        if (p.text.includes('加入队伍。')) assert.deepEqual(ids, [])
      }
    }
    for (const [key, id] of Object.entries({
      elder0: 'elder', elder1: role, elder2: 'elder', elder10: '',
      seal0: '', seal3: 'childhood', seal4: 'chime', seal7: role, seal8: '',
      net0: recruit(s, 'net'), net1: role, net2: recruit(s, 'net'),
      bridge4: '', bridge5: '', metMage0: recruit(s, 'mage'),
      metHealer0: recruit(s, 'healer'), hymn0: '', star0: '',
      ending0: role, ending1: recruit(s, 'net'), ending3: '', ending5: '', ending14: ''
    })) assert.deepEqual(voices.get(key), id ? [id] : [], key)
  }
})

test('同页多人、穿插动作和回访时不漏字，题字与书信静默', () => {
  const s = initialState('healer')
  s.party[0].name = '月·麦_01'
  join(s, 'ranger')
  for (const [title, text, expected] of [
    ['阿谷', '车上都是桥板。', ['ridgeCourier']],
    ['已送达', '禾婶「今天见面啦。」\n石伯「早！」禾婶忙着翻饼。阿谷「让我尝尝。」', ['ridgeHe', 'ridgeLetter', 'ridgeCourier']],
    ['给面包坊的退信', '面包师「多来一个？」\n月·麦_01「它最小。」\n「那外面是谁？」\n「送它来的人。」', ['baker', 'healer', 'baker', 'healer']],
    ['老梁和小霁', '小霁「爹，我想喝水。」\n老梁在空中转了转手腕。「我该给她拿哪只杯？」', ['saltJi', 'saltLiang']],
    ['又到交班时', '「今天，两个人一起修钟……」石伯才刚开了个头，禾婶就笑弯了腰。', ['ridgeLetter']],
    ['回信', '诺尔指了指牌子上的「南岸」。\n小霁「我来。」她把信收好。', ['saltJi']],
    ['小小的信', '「明天换我讲。」\n禾婶认出自己的字。', []],
    ['落款', '诺尔在窗外举牌「再试一遍」。小栎用粉笔写下「谢谢。」', []],
    ['柜台', '上面写着「村长」。\n「请替我留一张椅子。」', []]
  ] as const) {
    show(s, 'ridgeAside', title, text)
    assert.deepEqual(spokenBy(s), expected, title)
    assert.equal(passages(s).map((p) => p.text).join(''), text)
  }
})

test('炉边换人，接话者随选择更新', () => {
  const s = initialState()
  join(s, 'healer')
  join(s, 'ranger')
  s.room = 'inn'
  advance(s, { type: 'interact', id: 'hearth' })
  assert.deepEqual(spokenBy(s), [])
  for (const id of ['healer', 'ranger']) {
    advance(s, { type: 'choose', id })
    assert.deepEqual(spokenBy(s), [id])
  }
})
