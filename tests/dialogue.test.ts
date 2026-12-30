import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, initialAccount, initialState } from '../server/engine'
import { show } from '../server/journey'
import { join } from '../server/party'
import { climb, meet } from '../server/paths'
import { refreshRescue } from '../server/story'
import { recruit } from '../shared/roles'
import { passages, speakerOnRight, spokenBy } from '../src/dialogue'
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
        assert.equal(
          passages(s)
            .map((part) => part.text)
            .join(''),
          p.text
        )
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
      elder0: 'elder',
      elder1: role,
      elder2: 'elder',
      elder10: '',
      seal0: '',
      seal3: 'childhood',
      seal4: 'chime',
      seal7: role,
      seal8: '',
      net0: recruit(s, 'net'),
      net1: role,
      net2: recruit(s, 'net'),
      bridge4: '',
      bridge5: '',
      metMage0: recruit(s, 'mage'),
      stairs0: 'towerGuard',
      metHealer0: recruit(s, 'healer'),
      hymn0: '',
      organ2: 'churchGuard',
      organ4: 'churchGuard',
      star0: '',
      ending0: role,
      ending1: recruit(s, 'net'),
      ending3: '',
      ending5: '',
      ending14: ''
    }))
      assert.deepEqual(voices.get(key), id ? [id] : [], key)
  }
})

test('同页多人、穿插动作和回访时不漏字，题字与书信静默', () => {
  const s = initialState('healer')
  s.party[0].name = '月·麦_01'
  join(s, 'ranger')
  for (const [title, text, expected] of [
    ['阿谷', '车上都是桥板。', ['ridgeCourier']],
    ['灯油铺', '掌柜重新包起灯芯。「刚才隔着一条街都看见他们在朝我招手。」', ['harborOilKeeper']],
    ['三张黑纸', '灯油铺掌柜用指尖挑起一块纸灰。「别弄湿了。」', ['harborOilKeeper']],
    ['谁家先开饭', '「糟糕，谁家是谁家？」', ['harborOilKeeper']],
    ['空筐排练', '三幅循环。「别只盯着要挨的那一下。」战中可看下轮预告。', ['groveQing']],
    ['第三下才收摊', '再敲第三下。\n「从今晚起，听到第三下才许收摊。」', ['harborKwai']],
    [
      '已送达',
      '禾婶「今天见面啦。」\n石伯「早！」禾婶忙着翻饼。阿谷「让我尝尝。」',
      ['ridgeHe', 'ridgeLetter', 'ridgeCourier']
    ],
    [
      '给面包坊的退信',
      '面包师「多来一个？」\n月·麦_01「它最小。」\n「那外面是谁？」\n「送它来的人。」',
      ['baker', 'healer', 'baker', 'healer']
    ],
    [
      '老梁和小霁',
      '小霁「爹，我想喝水。」\n老梁在空中转了转手腕。「我该给她拿哪只杯？」',
      ['saltJi', 'saltLiang']
    ],
    ['又到交班时', '「今天，两个人一起修钟……」石伯才刚开了个头，禾婶就笑弯了腰。', ['ridgeLetter']],
    ['回信', '诺尔指了指牌子上的「南岸」。\n小霁「我来。」她把信收好。', ['saltJi']],
    ['小小的信', '「明天换我讲。」\n禾婶认出自己的字。', []],
    ['落款', '诺尔在窗外举牌「再试一遍」。小栎用粉笔写下「谢谢。」', []],
    ['柜台', '上面写着「村长」。\n「请替我留一张椅子。」', []]
  ] as const) {
    show(s, 'ridgeAside', title, text)
    assert.deepEqual(spokenBy(s), expected, title)
    assert.equal(
      passages(s)
        .map((p) => p.text)
        .join(''),
      text
    )
  }
})

test('炉边换人，接话者随选择更新', () => {
  const s = initialState()
  s.party[0].name = '米'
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

test('主角与阿澜、朔、青禾同名时，按各地的通关顺序确定每句身份', () => {
  for (const role of ['healer', 'ranger'] as const) {
    const s = initialState(role)
    for (const id of roles) join(s, id)
    s.flags.ridgeOpen = true
    s.journey = { visited: [], nodes: [], regions: [], choices: {}, relays: [] }
    const visit = (id: string, ...choices: string[]) => {
      advance(s, { type: 'interact', id })
      for (const id of choices) advance(s, { type: 'choose', id })
      assert.equal(
        passages(s)
          .map((line) => line.text)
          .join(''),
        s.panel!.text
      )
      const result = spokenBy(s)
      advance(s, { type: s.panel!.canClose ? 'close' : 'next' })
      return result
    }

    s.map = 'harbor'
    s.flags.harborManifest = true
    s.party[0].name = '阿澜'
    assert.deepEqual(visit('harborStation'), ['harborSkipper'])
    assert.deepEqual(visit('harborDike', 'left', 'right', 'slant', 'spring'), [role, 'harborLan'])
    s.journey.regions.push('grove')
    s.journey.choices.grove = 'post'
    delete s.flags.harborSpring
    assert.deepEqual(visit('harborDike', 'gap2', 'spring'), ['harborLan'])

    s.map = 'salt'
    s.party[0].name = '朔'
    s.journey.regions.push('harbor')
    s.journey.choices.harbor = 'ship'
    assert.deepEqual(visit('saltShuo', 'spoon'), ['saltShuo', 'healer', 'ranger'])
    s.flags.saltHerd = s.flags.saltNeedle = true
    assert.deepEqual(visit('saltSignal'), ['healer'])
    assert.deepEqual(visit('saltPouch'), ['ranger'])
    assert.deepEqual(visit('saltNeedle', 'east', 'screen', 'day', 'se'), ['healer', 'ranger', 'saltShuo'])

    s.map = 'grove'
    s.party[0].name = '青禾'
    s.journey.regions = ['harbor', 'salt']
    s.journey.choices = { harbor: 'ship', salt: 'station' }
    s.flags.groveChild = s.flags.grovePounce = true
    assert.deepEqual(visit('groveBark', 'two', 'one'), ['groveQing', 'ranger', 'healer'])
    assert.deepEqual(visit('groveBark'), ['ranger', 'healer'])
    assert.deepEqual(visit('groveBirch'), ['groveQing', 'ranger', 'healer'])
  }
})

test('铜卫长的碑文、悬梯带队和和平路线区分动作与发言', () => {
  const s = initialState()
  for (const id of roles) join(s, id)
  s.party[0].name = '莉'
  s.map = 'tower'
  advance(s, { type: 'interact', id: 'sentinel' })
  assert.deepEqual(spokenBy(s), [])
  climb(s, 1, 'hero')
  assert.deepEqual(spokenBy(s), [])
  climb(s, 1, 'mage')
  assert.equal(s.panel!.speakerRole, 'mage')
  assert.deepEqual(
    passages(s).map((part) => part.speaker),
    [undefined, 'mage']
  )
  delete s.panel!.speakerRole
  assert.deepEqual(spokenBy(s), ['mage'])
  climb(s, 8)
  assert.deepEqual(spokenBy(s), ['towerGuard'])

  for (const [id, answers] of [
    ['wolf', ['1', '2', '0']],
    ['rat', ['1', '0', '2']]
  ] as const) {
    const path = initialState('ranger')
    path.party[0].name = '村长'
    path.map = id === 'wolf' ? 'forest' : 'mill'
    meet(path, id)
    advance(path, { type: 'next' })
    assert.deepEqual(spokenBy(path), [])
    for (const id of ['peace', ...answers]) advance(path, { type: 'choose', id })
    assert.deepEqual(spokenBy(path), ['ranger'])
  }
})

test('驿道邮戳和门楼规矩保留原文，装信后才听见豆青', () => {
  const s = initialState('mage')
  for (const id of roles) join(s, id)
  s.legacy = { endings: ['road'], keepsakes: [], nodes: {}, epilogues: {} }
  s.journey = { visited: [], nodes: [], regions: [], choices: {}, relays: [], story: 'road', score: true }
  s.map = 'postroad'
  s.flags.postroadBox = true
  advance(s, { type: 'interact', id: 'postroadQing' })
  advance(s, { type: 'choose', id: 'down' })
  assert.match(s.panel!.text, /收到的人，请先告诉我你在哪里/)
  assert.deepEqual(passages(s), [{ text: s.panel!.text }])
  assert.deepEqual(spokenBy(s), [])
  advance(s, { type: 'choose', id: 'carry' })
  assert.deepEqual(spokenBy(s), ['postroadQing'])
  advance(s, { type: 'next' })
  advance(s, { type: 'interact', id: 'postroadQing' })
  assert.deepEqual(spokenBy(s), ['postroadQing', 'postroadQing'])
  advance(s, { type: 'next' })

  s.flags.postroadRope = true
  advance(s, { type: 'interact', id: 'postroadGate' })
  advance(s, { type: 'choose', id: 'rules' })
  assert.match(s.panel!.text, /里街从拱内起算/)
  assert.deepEqual(passages(s), [{ text: s.panel!.text }])
  assert.deepEqual(spokenBy(s), [])
})

test('剧情人物使用各自身份，隐名时保留声音，书信没有人声', () => {
  const s = initialState()
  join(s, 'ranger')
  for (const [point, title, text, expected] of [
    [
      'ridgeAside',
      '第一班邮车',
      '铜卫「按例收桥。」\n石伯挥旗。阿谷「等等。」',
      ['ridgeGuard', 'ridgeCourier']
    ],
    ['harborTow', '逆潮引航台', '诺尔看着缆绳图「拉错一头，午饭就下海了。」', ['ranger']],
    ['saltAside', '沙尾村', '孩子们把旧信叠成了船。「今年车还来吗？」', ['sandKids']],
    ['saltAside', '不会漏的水袋', '摊主「替我送给东脊的送水人吧。」', ['saltVendor']],
    [
      'saltAside',
      '两张挨在一起的票',
      '老梁摘下帽子。「上回也是这样吗？」\n「这回多了一根松针！」',
      ['saltLiang', 'saltJi']
    ],
    ['groveAside', '药童往后缩了缩', '药童问「老陶的轮芯也带出来了吗？」', ['groveApprentice']],
    ['groveAside', '陶轮的配重', '药童说「他走得慢，我们就替他带一段」。', ['groveApprentice']],
    [
      'capitalAside',
      '工牌磨白的那一行',
      '「守护者，闻砚。同班，照月。」有人在牌后夹了张纸，「请把花放窗边」。',
      ['capitalWen']
    ],
    ['capitalAside', '两个针孔 · 发与收', '缆工 · 发四、收四。「人到了，船空着回来。」', []],
    [
      'summitBook',
      '封印台的交班簿',
      '「来了。」闻砚望向你身后。\n「再往前看一点。」',
      ['capitalWen', 'hero']
    ],
    ['summitAside', '封印台的交班簿', '背面是很小的字。「手离印前，下一只手先放上来。」', []],
    ['summitReceipt', '第一位过路人', '货郎从担子里抽出一只湿信封。「你寄给你自己的？」', ['summitReceipt']],
    [
      'summitAside',
      '第一位过路人',
      '「我得知道它能不能走到。」\n「能。邮费也是真的。」',
      ['hero', 'summitReceipt']
    ]
  ] as const) {
    show(s, point, title, text)
    assert.deepEqual(spokenBy(s), expected, title)
    assert.equal(
      passages(s)
        .map((p) => p.text)
        .join(''),
      text
    )
  }
  show(s, 'postroadBox', '闩上的大信箱', '「我不认得。」你差点以为是只会说话的信箱。')
  assert.equal(passages(s)[0].name, '???')
  assert.deepEqual(spokenBy(s), ['postroadQing'])
  show(s, 'groveRescue', '小栎送来的树皮', '小栎说「最后一个也得出来」。把肩铃留给哪一筐？')
  assert.deepEqual(
    passages(s).map((p) => p.text),
    ['小栎说', '「最后一个也得出来」。', '把肩铃留给哪一筐？']
  )
})

test('主角与同名人物交替发言，左右位置稳定', () => {
  const s = initialState('mage')
  s.party[0].name = '面包师'
  show(
    s,
    'ridgeBreakfast',
    '给面包坊的退信',
    '面包师「多来一个？」\n面包师「它最小。」\n「外面是谁？」\n「送它来的人。」'
  )
  const order = spokenBy(s)
  assert.deepEqual(order, ['baker', 'mage', 'baker', 'mage'])
  assert.deepEqual(
    order.map((id) => speakerOnRight(order, 'mage', id)),
    [false, true, false, true]
  )
  assert.equal(speakerOnRight(['ridgeHe', 'ridgeLetter'], 'hero', 'ridgeLetter'), true)
  const tent = '「六家人，六顶帐。剩下一顶谁背来的？」\n面包师「你。」\n「那可奇怪了。」'
  show(s, 'saltShuo', '六顶帐，两根杆', tent)
  assert.deepEqual(spokenBy(s), ['saltShuo', 'mage', 'saltShuo'])
  s.flags.saltCall = true
  show(s, 'saltShuo', '六顶帐，两根杆', '车底下伸出一只手。「等我把这个拧完！」\n' + tent)
  assert.deepEqual(spokenBy(s), ['saltLiang', 'saltShuo', 'mage', 'saltShuo'])
})
