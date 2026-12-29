import assert from 'node:assert/strict'
import test from 'node:test'
import { begin, recover, turn } from '../server/battle'
import {
  assignCore, checkpoint, completeRegion, completeRelay, completeStory, initialState, readRecord
} from '../server/journey'
import { actor, add, join, rest, reward, wear } from '../server/party'
import { learn } from '../server/runes'
import {
  ACTIONS, claimEncounter, effectiveDefense, EXTRA_FIGHTS, FIGHTS, GEAR, OBJECTIVES, skillCost, threatAt,
  type ExtraFightId
} from '../shared/balance'
import { ITEMS, skillsFor, type GameState, type Role } from '../shared/game'
import {
  availableEndings, canVisitCapital, REGIONS, STORY_MAP, type Core, type Ending, type Region, type Story
} from '../shared/journey'
import { recruit } from '../shared/roles'

const roles: Role[] = ['hero', 'ranger', 'mage', 'healer']
const mill = ['rat', 'armor']
const church = ['ghost', 'guard']
const ridge = ['ridgeBirds', 'ridgeRivets', 'ridgeEscort'] as const
const locations = {
  harbor: ['harborCrab', 'harborTow'],
  grove: ['grovePounce', 'groveRescue'],
  salt: ['saltHerd', 'saltWind']
} as const
const endings: Record<Ending, ExtraFightId> = {
  watch: 'summitWatch', road: 'summitRoad', tide: 'summitTide', chorus: 'chorusDrum'
}

// 直接从战前建立队伍，首章用正式开战、选招和结算。覆盖先去磨坊与先到教堂两种相遇顺序。
test('四职业首章十战的敌组、结算与升级保持一致', () => {
  for (const role of roles) for (const earlyChurch of [false, true]) {
    const s = initialState(role)
    learn(s, 0, 'power')
    const middle = earlyChurch ? [...church, ...mill] : [...mill, ...church]
    for (const id of ['gate', 'wolf', 'boar', ...middle, 'watcher', 'sentinel', 'dragon']) {
      if (id === 'wolf' || id === middle[2] || id === 'watcher') {
        join(s, recruit(s, id === 'wolf' ? 'net' : (id === 'watcher') === earlyChurch ? 'mage' : 'healer'))
        learn(s, s.party.length - 1, 'power')
      }
      const f = FIGHTS[id]
      const before = s.gold
      rest(s)
      begin(s, id)
      assert.deepEqual(
        s.battle!.enemies.map((a) => [a.kind, a.name, a.maxHp, a.armor]),
        f.pack.map((m) => m.slice(0, 4))
      )
      while (s.battle) {
        assert.ok(!s.battle.defeated && s.battle.round <= 20, role + '/' + id)
        const moves = s.party.filter((a) => a.hp > 0).map((a) => {
          const list = skillsFor(s, a.id).filter((k) => !k.disabled)
          const hurt = s.party.find((p) => p.hp <= p.maxHp / 2)
          if (hurt && list.some((k) => k.id === 'prayer'))
            return { actor: a.id, skill: 'prayer', target: hurt.id }
          const skill = list.find((k) => ['slash', 'arrow', 'lightning', 'glow', 'shoot', 'spark'].includes(k.id))
            ?? list.find((k) => ['attack', 'untie'].includes(k.id))!
          return { actor: a.id, skill: skill.id, target: skill.targets[0].id }
        })
        turn(s, moves)
      }
      assert.equal(s.gold - before, f.gold)
      assert.equal(s.flags[id], true)
    }
    assert.equal(s.gold, 348)
    assert.equal(s.items.herb, 13)
    assert.ok(s.party.every((p) => p.level === 8 && p.xp === 18))
  }
})

test('战败重试回到备战时的消耗与伤势，撤回村庄恢复全队', () => {
  const s = initialState()
  s.party[0].hp = 1
  const before = structuredClone(s.party)
  begin(s, 'gate')
  turn(s, [{ actor: 'hero', skill: 'tea', target: 'hero' }])
  assert.equal(s.items.tea, undefined)
  assert.ok(s.battle?.defeated)
  recover(s, true)
  assert.deepEqual(s.party, before)
  assert.equal(s.items.tea, 1)
  assert.equal(s.battle?.round, 1)
  turn(s, [{ actor: 'hero', skill: 'attack', target: 'gate0' }])
  recover(s, false)
  assert.equal(s.battle, null)
  assert.equal(s.party[0].hp, s.party[0].maxHp)
  assert.equal(s.items.tea, 1)
  assert.equal(s.gold, 10)
})

function party(role: Role, low: boolean) {
  const s = initialState(role)
  for (const point of ['net', 'mage', 'healer'] as const) join(s, recruit(s, point))
  s.party = s.party.map((p) => low ? actor(p.id, 7, 51) : actor(p.id, 8, 18))
  s.items = {}
  s.gold = 0
  return s
}

function claim(s: GameState, id: ExtraFightId) {
  return claimEncounter(s, id, reward, add)
}

test('北岭起每个遭遇只结算一次，读档后再次申请也不增发', () => {
  assert.deepEqual(Object.keys(OBJECTIVES).sort(), Object.keys(EXTRA_FIGHTS).sort())
  for (const id of Object.keys(EXTRA_FIGHTS) as ExtraFightId[]) {
    const s = party('mage', true)
    const f = FIGHTS[id]
    const text = claim(s, id)
    assert.equal(s.flags[id], true)
    assert.equal(s.gold, f.gold)
    assert.equal(s.items.herb ?? 0, f.herb)
    assert.equal(!!text, f.xp > 0)
    const fromSave: GameState = JSON.parse(JSON.stringify(s))
    assert.equal(claim(fromSave, id), '')
    assert.deepEqual(fromSave, s)
    assert.ok(f.pack.every(([, , hp, armor, attack]) => hp > 0 && armor >= 0 && attack >= 0))
  }
  const untouched = initialState()
  assert.throws(() => claimEncounter(untouched, '__proto__', reward, add))
  assert.deepEqual(untouched, initialState())
})

function orders() {
  return REGIONS.flatMap((a) =>
    REGIONS.filter((b) => b !== a).map((b) => [a, b, REGIONS.find((c) => c !== a && c !== b)!] as const)
  )
}

function visit(s: GameState, region: Region) {
  s.map = region
  for (const id of locations[region]) claim(s, id)
  completeRegion(s, region, ({ harbor: 'ship', grove: 'post', salt: 'roam' } as const)[region])
}

function reachCapital(role: Role, low: boolean, a: Region, b: Region) {
  const s = party(role, low)
  for (const id of ridge) claim(s, id)
  assert.equal(s.gold, 70)
  assert.equal(s.items.herb, 3)
  assert.ok(s.party.every((p) => p.level === 10 && p.xp === (low ? 6 : 58)))
  s.flags.ridgeOpen = true
  visit(s, a)
  assert.equal(canVisitCapital(s), false)
  visit(s, b)
  assert.equal(canVisitCapital(s), true)
  assert.equal(s.gold, 190)
  assert.ok(s.party.every((p) => p.level === 13 && p.xp === (low ? 31 : 83)))
  s.map = 'capital'
  claim(s, 'capitalLock')
  claim(s, 'capitalEcho')
  checkpoint(s, 'capital')
  assert.equal(s.gold, 270)
  assert.equal(s.items.herb, 9)
  assert.ok(s.party.every((p) => low ? p.level === 14 && p.xp === 146 : p.level === 15 && p.xp === 43))
  return s
}

const cores: Core[] = ['ferry', 'relay']

test('数值模型覆盖四职业、六顺序、两个起点、两种机芯与补第三地，终章只记进度', () => {
  for (const role of roles) for (const [a, b, c] of orders()) for (const low of [true, false]) {
    const city = reachCapital(role, low, a, b)
    for (const core of cores) for (const third of [true, false]) {
      const s = structuredClone(city)
      assignCore(s, core)
      if (third) {
        visit(s, c)
        assert.equal(s.gold, 330)
        assert.equal(s.items.herb, 11)
        assert.ok(s.party.every((p) => p.level === 16 && p.xp === (low ? 26 : 78)))
      }
      const valid = availableEndings(s)
      assert.deepEqual(valid, ['watch', core === 'relay' ? 'tide' : 'road'])
      for (const ending of valid) {
        const copy = structuredClone(s)
        assert.equal(claim(copy, endings[ending]), '')
        assert.deepEqual([copy.gold, copy.items, copy.party], [s.gold, s.items, s.party])
      }
    }
  }
})

test('无第三地，三专属 × 两机芯 × 六接力顺序均能开启万家应答，不额外产出资源', () => {
  let cases = 0
  for (const [a, b] of orders()) for (const story of Object.keys(STORY_MAP) as Story[]) for (const core of cores) {
    const s = reachCapital('healer', true, a, b)
    assignCore(s, core)
    const before = structuredClone(s)
    s.legacy!.endings.push(story)
    s.journey!.story = story
    s.journey!.score = true
    s.map = STORY_MAP[story]
    if (story === 'watch') claim(s, 'outpostLamp')
    completeStory(s, story)
    s.map = 'capital'
    readRecord(s)
    for (const region of [a, b]) {
      assert.ok(!availableEndings(s).includes('chorus'))
      s.map = region
      if (region === 'grove') claim(s, 'relayGroveBattle')
      completeRelay(s, region)
      assert.throws(() => completeRelay(s, region))
    }
    assert.ok(availableEndings(s).includes('chorus'))
    claim(s, 'chorusDrum')
    assert.deepEqual([s.gold, s.items, s.party], [before.gold, before.items, before.party])
    cases++
  }
  assert.equal(cases, 36)
})

test('四套防具换装不叠加，技能折扣与逐击格挡各有代价', (t) => {
  const gear = Object.values(GEAR).flat()
  const s = party('hero', true)
  for (const item of gear) {
    // 数值可单独验证，关卡注册由关卡测试另查。
    if (!ITEMS[item.id]) {
      ITEMS[item.id] = item
      t.after(() => { delete ITEMS[item.id] })
    }
    assert.deepEqual(ITEMS[item.id], item)
    add(s, item.id)
  }
  const [front, ranger, mage] = s.party
  const base = front.def
  wear(s, 'harborRing', mage.id)
  for (const id of ['lightning', 'prayer', 'glow']) assert.equal(skillCost(mage, id, 3), 2)
  assert.equal(skillCost(mage, 'cover', 2), 2)
  wear(s, 'groveCape', ranger.id)
  assert.equal(skillCost(ranger, 'towArrow', ACTIONS.towArrow.cost), 2)
  assert.equal(skillCost(ranger, 'arrow', 3), 2)
  assert.equal(skillCost(ranger, 'glow', 3), 3)
  assert.equal(skillCost(ranger, 'steady', ACTIONS.steady.cost), 0)
  assert.equal(skillCost(mage, 'mist', ACTIONS.mist.cost), 0)
  wear(s, 'saltCoat', front.id)
  assert.equal(effectiveDefense(front, false), base + 4)
  assert.equal(effectiveDefense(front, true), base + 12)
  wear(s, 'capitalCuff', front.id)
  assert.equal(s.items.saltCoat, 1)
  assert.equal(front.def, base + 2)
  assert.equal(effectiveDefense(front, true), base + 2)
  front.hp = front.maxHp / 2
  assert.equal(effectiveDefense(front, false), base + 12)
  front.hp++
  assert.equal(effectiveDefense(front, false), base + 2)
  add(s, 'mail')
  wear(s, 'mail', front.id)
  assert.equal(effectiveDefense(front, true), base + 7)
  assert.equal(s.items.capitalCuff, 1)
  assert.throws(() => wear(s, 'harborRing', front.id))
})

test('每个地区主线单场所得足以同时买回春草和星露茶，特殊故事不产生额外收益', () => {
  const price = ITEMS.herb.price + ITEMS.tea.price
  assert.equal(price, 13)
  for (const chapter of [ridge, ...Object.values(locations), ['capitalLock', 'capitalEcho']]) {
    assert.ok(chapter.every((id) => FIGHTS[id].gold >= price))
  }
  for (const id of [...Object.values(endings), 'outpostLamp', 'relayGroveBattle']) {
    const f = FIGHTS[id]
    assert.equal(f.xp + f.gold + f.herb, 0)
  }
})

// 验算关卡稿中的零魔力排班和最坏集中伤害，不在这里实现战斗状态机。
// 每列写出本拍的预告、所需的基础操作名和会打到队员的敌人下标。空闲者可防御。
type Beat = [string, string, number?]
const plans: Partial<Record<ExtraFightId, Beat[]>> = {
  ridgeRivets: [
    ['左机拔板', '压板 拨杆', 1], ['右机拔板', '压板 拨杆', 0], ['左机拔板', '压板']
  ],
  ridgeEscort: [
    ['挥杆', '拉索 拉索', 0], ['收桥', '卡盘 拉索 拉索'], ['横风', '卡盘 拉索 拉索'], ['收桥', '卡盘 拉索 拉索']
  ],
  harborTow: [
    ['飞钩', '举灯 放缆', 0], ['首浪', '照东槽 压舷'], ['尾浪', '套尾'], ['回卷', '套首 别轮'], ['首浪', '靠泊']
  ],
  groveRescue: [
    ['高扫', '扶高 收高'], ['锁轮', '拨齿 收高'], ['低扫', '扶低 收低'],
    ['高扫', '收低'], ['低扫', '扶低 收低'], ['低扫', '收低']
  ],
  saltWind: [
    ['钳击', '扶北', 0], ['沙袭', '锁北 扶南 护灯'], ['钳击', '锁南 扶西', 0],
    ['沙袭', '锁西 护灯'], ['钳击', '掀帘 托梁', 0]
  ],
  capitalLock: [
    ['兽爪', '开闸', 0], ['反压', '扳上 扳下 开闸'], ['回灌', '塞右 开闸'], ['兽爪', '拖艇', 0]
  ],
  capitalEcho: [
    ['上轴扫击', '看模', 1], ['抢印', '撑杆 摘带 压模'], ['重新张紧', '锁下'], ['上轴扫击', '手摇'], ['抢印', '等']
  ],
  summitWatch: [
    ['撞门', '游侠接印 挡门 报岗'], ['灭灯', '战士接印 护焰 答岗'], ['震索', '牧师接印 扣索 报岗'],
    ['灭灯', '法师接印 护焰 答岗'], ['撞门', '交班']
  ],
  summitRoad: [
    ['冲刷', '运桩 压袋'], ['松缆', '压桩 绷缆'], ['撞船', '运梁 推钩'],
    ['冲刷', '落梁 压袋'], ['松缆', '运板 绷缆'], ['撞船', '下板 推钩']
  ],
  summitTide: [
    ['假回', '发问 隔片'], ['浪头', '收真回 放水'], ['夹链', '开闸 带首 挑齿'],
    ['假回', '带末 隔片'], ['浪头', '关闸 放水']
  ],
  relayGroveBattle: [
    ['割缆', '垫木 固尾'], ['摆钩', '挡钩 送环'], ['割缆', '垫木 收绳'], ['摆钩', '挡钩 交索']
  ],
  outpostLamp: [
    ['风', '挡灯 接短旗'], ['雪', '扫轨 接双尾'], ['结冰', '暖扣 接长旗'], ['风', '挡灯 递牌']
  ],
  chorusDrum: [
    ['抢拍', '压槌 切西'], ['侧风', '撑挡 切北'], ['抢拍', '压槌 切东'], ['飞石', '护片 交光']
  ]
}

test('裸装下限验证基础操作的行动位、首轮与循环威胁、战前满血集中承伤', (t) => {
  for (const [key, beats] of Object.entries(plans)) {
    const id = key as ExtraFightId
    const level = id === 'outpostLamp' ? 5 : id.startsWith('ridge') ? 7 : id.startsWith('capital') || id === 'relayGroveBattle' ? 13 :
      id.startsWith('summit') || id.startsWith('chorus') ? 14 : 10
    const weakest = actor('mage', level)
    let slots = 0
    for (const [i, [expected, actions, enemy]] of beats.entries()) {
      const count = actions.split(' ').length
      slots = Math.max(slots, count)
      assert.ok(count <= 3, id + ' 至少保留一个自由位')
      assert.equal(threatAt(id, i + 1, id === 'groveRescue' && i > 3), expected)
      if (enemy !== undefined) {
        const power = FIGHTS[id].pack[enemy][4]
        weakest.hp -= Math.max(1, power - weakest.def)
        assert.ok(weakest.hp > 0, id + ' 集中受击')
      }
    }
    t.diagnostic(id + ' ' + beats.length + ' 轮，最多 ' + slots + ' 人，法师余血 ' + weakest.hp)
  }
  assert.equal(threatAt('harborTow', 8), '首浪')
  assert.equal(threatAt('groveRescue', 11, true), '低扫')
  assert.equal(OBJECTIVES.ridgeEscort.goal * OBJECTIVES.ridgeEscort.pull, 8)
  assert.equal(OBJECTIVES.groveRescue.goal * OBJECTIVES.groveRescue.steps, 6)
  assert.equal(OBJECTIVES.saltWind.wind.join(''), '西北南')
})

// 忽略破甲与中断收益，动物每轮都保留初始护甲。敌方奇偶轮轮换，受威胁者优先防御。
test('动物遭遇数值模型按初始甲值、普攻和防御估算四职业无药余量', (t) => {
  for (const id of ['ridgeBirds', 'harborCrab', 'grovePounce', 'saltHerd'] as const) {
    const rounds: number[] = []
    const health: number[] = []
    for (const role of roles) {
      const s = party(role, true)
      if (id !== 'ridgeBirds') for (const event of ridge) claim(s, event)
      rest(s)
      const foes = FIGHTS[id].pack.map(([, , hp, armor, power]) => ({ hp, armor, power }))
      const front = s.party.filter((a) => a.id === 'hero' || a.id === 'ranger')
      const rear = s.party.filter((a) => !front.includes(a))
      for (let round = 1; ; round++) {
        assert.ok(round <= 18, id + ' 超过预期轮数')
        const threat = threatAt(id, round)
        const victims = threat === '飞扑' ? [rear[0]]
          : threat === '绷索' ? [front[0]]
          : threat === '直冲' ? [front[0], rear[0]]
          : []
        for (const a of s.party) {
          const foe = foes.find((e) => e.hp > 0)
          if (!foe) break
          if (!victims.includes(a)) foe.hp -= Math.max(2, a.atk - foe.armor)
        }
        if (foes.every((e) => e.hp <= 0)) {
          rounds.push(round)
          health.push(Math.min(...s.party.map((p) => p.hp)))
          break
        }
        if (id === 'ridgeBirds') {
          // 即使每轮俯冲都命中同一个人。
          front[0].hp -= Math.max(1, foes[0].power - front[0].def)
        }
        for (const p of victims) {
          const raw = foes[0].power * (threat === '直冲' ? 1 : 1.85)
          p.hp -= Math.max(1, Math.round((raw - p.def) * 0.32))
        }
        assert.ok(s.party.every((a) => a.hp > 0), role + '/' + id + ' 减员')
      }
    }
    t.diagnostic(id + ' ' + Math.min(...rounds) + '～' + Math.max(...rounds) + ' 轮，最低余血 ' + Math.min(...health))
  }
})
