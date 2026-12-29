import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, initialAccount } from '../server/engine'
import { WEDGE, GEAR } from '../shared/balance'
import { assignMove, orderFor } from '../shared/combat'
import { ITEMS, skillsFor, type GameState, type Move } from '../shared/game'
import { interaction } from '../src/audio/interaction'
import { Route, chapterOne, ridge, district, capital, conclude, investigate, relay, roles } from './route-play'

// 沿正式路线插入装备委托。角色、道具和可用招式全部来自实际交互。
function expedition(fit: boolean) {
  const path = new Route()
  chapterOne(path)
  ridge(path)
  district(path, 'grove')
  district(path, 'harbor')
  district(path, 'salt')
  capital(path, 'ferry')
  const r = new Route()
  for (const a of path.actions) {
    if (a.type === 'interact') {
      if (a.id === 'groveRescue') {
        r.visit('Oak accept', 'Root copy front', 'Inn sign copy front', 'Floor copy front', 'Oak cape', 'Oak')
        r.act({ type: 'equip', id: 'groveCape', target: 'ranger' })
      }
      if (a.id === 'harborTow') {
        r.visit('Crab stitch', 'Cargo cloth', 'Pegs tie', 'Pegs', 'Tow practice light mask mirror')
        r.act({ type: 'equip', id: 'harborRing', target: 'mage' })
      }
      if (a.id === 'saltWind' && !r.state.flags.saltCoat) {
        r.visit('Shoes heel front back', 'Bench take', 'Rope weight heavy light equal', 'Bench')
        r.act({ type: 'equip', id: 'saltCoat', target: 'hero' })
      }
      if (a.id === 'capitalCanal') {
        r.visit('Door touch', 'Box left right give', 'Box')
        r.act({ type: 'equip', id: 'capitalCuff', target: 'hero' })
        if (fit) r.visit('Door fit')
      }
    }
    r.act(a)
  }
  return r
}

function before(r: Route, point: string) {
  const s = initialAccount()
  for (const a of r.actions) {
    if (point === 'capitalCanal' && a.type === 'interact' && a.id === point) return s
    advance(s, a)
    if (s.battle?.id === point) return s
  }
  assert.fail('没有经过' + point)
}

// 指令顺序为战士、游侠、法师、牧师。双人技替换搭档本轮的指令。
function turn(s: GameState, commands = '') {
  const parts = commands.split(' ')
  let moves: Move[] = []
  for (const [i, actor] of roles.entries()) {
    if (orderFor(s, moves, actor)) continue
    const [skill, target] = (parts[i] || 'guard').split('/')
    const k = skillsFor(s, actor).find((v) => v.id === skill && !v.disabled)
    assert.ok(k, s.battle?.id + '/' + actor + '/' + commands)
    moves = assignMove(s, moves, actor, { actor, skill, target: target ?? k.targets[0].id })
  }
  return advance(s, { type: 'turn', moves })
}

test('三地防具、王城袖盾自然取得一次，实战按穿戴人减耗、减伤，失手后原地恢复', () => {
  const r = expedition(false)
  for (const item of Object.values(GEAR).flat()) {
    const s = r.state
    assert.deepEqual(ITEMS[item.id], item)
    assert.equal((s.items[item.id] ?? 0) + s.party.filter((a) => a.armor === item.id).length, 1)
  }
  const s = before(r, 'harborTow')
  const original = structuredClone(s.battle!.before)
  const first = turn(s, 'lamp loosen lightning')
  const hook = first.find((e) => e.skill === 'hook')!
  assert.ok(hook.hp < 0)
  assert.equal(first.find((e) => e.skill === 'lightning')!.mp, -3)
  const spare = structuredClone(s)
  const herbs = spare.items.herb
  const tea = turn(spare, 'mirror/west tea/mage').find((e) => e.skill === 'tea')!
  assert.equal(tea.targetMp, 0)
  assert.match(tea.text, /魔力已满，留住了星露茶/)
  assert.equal(spare.items.tea, 1)
  const doses = turn(spare, 'herb/' + hook.target + ' herb/' + hook.target).filter((e) => e.skill === 'herb')
  assert.deepEqual(doses.map((e) => e.hp), [-hook.hp, 0])
  assert.match(doses[1].text, /生命已满，留住了回春草/)
  assert.equal(spare.items.herb, herbs - 1)
  const second = turn(s, 'guard tea/mage mirror/west')
  assert.equal(second.find((e) => e.skill === 'tea')!.targetMp, 3)
  assert.equal(s.battle!.field!.misses, 1)
  assert.equal(turn(s, 'herb/' + hook.target).find((e) => e.skill === 'herb')!.hp, -hook.hp)
  assert.ok(s.battle!.defeated && !s.items.tea)
  const ashore = structuredClone(s)
  advance(ashore, { type: 'retreat' })
  assert.equal(ashore.map, 'harbor')
  assert.deepEqual(ashore.items, original.items)
  assert.ok(ashore.party.every((a) => a.hp === a.maxHp && a.mp === a.maxMp))
  advance(s, { type: 'retry' })
  assert.deepEqual({ items: s.items, party: s.party }, original)
  assert.equal(turn(s, 'cover guard guard mist').find((e) => e.skill === 'mist')!.partner, 'mage')
  assert.equal(turn(s, 'guard towArrow/bow').find((e) => e.skill === 'towArrow')!.mp, -2)
  turn(s, 'ring/stern')
  turn(s, 'dock')
  assert.equal(s.panel?.kind, 'victory')

  const salt = before(r, 'saltWind')
  const hero = salt.party[0]
  assert.equal(hero.armor, 'saltCoat')
  const strike = turn(salt, 'cover stake/north').find((e) => e.skill === 'claw')!
  assert.equal(strike.hp, -Math.round((39 - hero.def - 8) * 0.32))

  const lock = before(r, 'capitalLock')
  const front = lock.party[0]
  assert.equal(front.armor, 'capitalCuff')
  assert.equal(lock.items.saltCoat, 1)
  let wounded = false
  while (!wounded) {
    assert.ok(lock.battle && lock.battle.round <= 26)
    const low = front.hp * 2 <= front.maxHp
    const threat = lock.battle.field!.threat
    const events = turn(lock, threat === '回灌' ? 'plug' : threat === '兽爪' ? 'attack' : '')
    const claw = events.find((e) => e.skill === 'paw' && e.target === front.id)
    if (!claw) continue
    assert.equal(claw.hp, -(45 - front.def - (low ? 10 : 0)))
    wounded = low
  }
  assert.ok(front.hp > 0)
})

test('值班室明示价格，关闭、缺钱、购后回看及读档不多扣。楔子收钱与敲紧声只响一次', () => {
  const route = expedition(false)
  const s = before(route, 'capitalCanal')
  const gold = s.gold
  advance(s, { type: 'interact', id: 'capitalDoor' })
  assert.match(s.panel!.text, /240 金/)
  advance(s, { type: 'close' })
  assert.equal(s.gold, gold)
  const poor = new Route(structuredClone(s))
  poor.act({ type: 'travel', map: 'village' })
  poor.visit('shopDoor')
  poor.act({ type: 'interact', id: 'shop' })
  while (poor.state.gold >= WEDGE.price) poor.act({ type: 'buy', id: 'cape' })
  poor.act({ type: 'close' })
  poor.visit('shopExit')
  poor.act({ type: 'travel', map: 'capital' })
  poor.act({ type: 'interact', id: 'capitalDoor' })
  assert.throws(() => advance(poor.state, { type: 'choose', id: 'fit' }))
  assert.ok(!poor.state.items[WEDGE.id])

  for (let i = 0; i < 2; i++) {
    const a = i ? { type: 'interact', id: 'capitalDoor' } as const : { type: 'choose', id: 'fit' } as const
    if (!i) advance(s, { type: 'interact', id: 'capitalDoor' })
    const prev = structuredClone(s)
    advance(s, a)
    const sounds: string[] = []
    interaction((name) => sounds.push(name), prev, s, a)
    if (!i) assert.deepEqual(sounds, ['bronze', 'cog', 'iron', 'pin'])
    else assert.ok(!sounds.includes('cog'))
    assert.equal(s.gold, gold - WEDGE.price)
    assert.equal(s.items[WEDGE.id], 1)
    assert.throws(() => advance(s, { type: 'choose', id: 'fit' }))
    advance(s, { type: 'next' })
    Object.assign(s, JSON.parse(JSON.stringify(s)))
  }
  advance(s, { type: 'equip', id: 'saltCoat', target: 'hero' })
  advance(s, { type: 'equip', id: 'capitalCuff', target: 'healer' })
  const v = new Route(s)
  v.visit('Canal wood', 'Mud lift', 'Fish left', 'Gauge third', 'Boatman corks', 'Lock near start')
  assert.equal(skillsFor(s, 'hero').find((k) => k.id === 'attack')!.name, '攻击')
  assert.match(skillsFor(s, 'healer').find((k) => k.id === 'attack')!.description, /220/)
  assert.match(turn(s, 'drain guard guard attack').find((e) => e.actor === 'healer')!.text, /拆机楔/)
})

test('带楔两轮拆石鳃可省扳双阀，排水、回灌和拖艇依然要操作', () => {
  for (const fit of [false, true]) {
    const path = expedition(fit)
    const s = before(path, 'capitalLock')
    for (let i = 0; i < 2; i++) turn(s, 'attack drain lightning glow')
    assert.equal(s.battle!.field!.progress, fit ? 2 : 1)
    assert.equal(!s.battle!.enemies[0].hp, fit)
    turn(s, 'plug drain')
    assert.equal(s.battle!.field!.progress, fit ? 3 : 2)
    if (fit) {
      turn(s, 'tow')
      assert.equal(s.panel?.kind, 'victory')
    }
    const echo = before(path, 'capitalEcho')
    const [lower, belt] = echo.battle!.enemies
    const atk = echo.party[0].atk
    for (const target of [lower, belt]) {
      const hit = turn(structuredClone(echo), 'attack/' + target.id).find((e) => e.actor === 'hero')!
      assert.equal(-hit.hp, atk - target.armor + (fit && target === lower ? WEDGE.power : 0))
    }
    const slash = turn(echo, 'slash').find((e) => e.actor === 'hero')!
    assert.equal(-slash.hp, Math.round(1.85 * atk) - Math.floor(lower.armor / 2))
  }
})

test('守夜、新路、潮门和隐藏战可集中拆机，仍须本人完成最后操作，换职保留装备', () => {
  const first = expedition(true)
  const night = first.fork()
  conclude(night, 'watch')
  const s = before(night, 'summitWatch')
  turn(s, 'attack door lightning seal')
  turn(s, 'attack seal flame launch')
  turn(s, 'attack guard lightning seal')
  assert.equal(s.battle!.enemies[0].hp, 0)
  assert.equal(s.battle!.field!.misses, 0)
  turn(s, 'guard seal flame launch')
  turn(s, 'guard handover')
  assert.equal(s.panel?.kind, 'victory')

  const road = first.fork()
  conclude(road, 'road')
  const v = before(road, 'summitRoad')
  turn(v, 'attack send/pile lightning bags')
  turn(v, 'attack build lightning tension')
  turn(v, 'attack send/beam lightning')
  assert.equal(v.battle!.enemies[0].hp, 0)
  turn(v, 'guard build') // 漏挡水流，材料仍在。
  assert.equal(v.battle!.field!.misses, 1)
  assert.ok(v.battle!.field!.delivered)
  turn(v, 'build')
  turn(v, 'send/plank')
  turn(v, 'build bags')
  assert.equal(v.panel?.kind, 'victory')

  const resume = night.fork()
  resume.act({ type: 'explore' })
  resume.visit('Door')
  assert.equal(resume.state.gold, 678 - WEDGE.price)
  assert.equal(resume.state.items[WEDGE.id], 1)
  assert.equal(resume.state.party[0].armor, 'capitalCuff')
  const fresh = night.fork()
  fresh.act({ type: 'replay', node: 'start', story: 'watch', role: 'mage', name: '朔雨' })
  assert.equal(fresh.state.gold, 10)
  assert.equal(fresh.state.items[WEDGE.id], undefined)
  night.act({ type: 'replay', node: 'capital', story: 'watch', role: 'mage', name: '朔雨' })
  assert.equal(night.state.items[WEDGE.id], 1)
  assert.equal(night.state.party[0].armor, 'capitalCuff')
  assert.equal(night.state.gold, 678 - WEDGE.price)
  capital(night, 'relay')
  const tide = night.fork()
  conclude(tide, 'tide')
  const t = before(tide, 'summitTide')
  turn(t, 'slash ask attack isolate')
  turn(t, 'slash collect/late attack flow')
  turn(t, 'slash lead attack open')
  assert.equal(t.battle!.enemies[0].hp, 0)
  assert.equal(t.battle!.field!.misses, 0)
  turn(t, 'follow isolate')
  turn(t, 'flow close')
  assert.equal(t.panel?.kind, 'victory')

  investigate(night)
  relay(night, 'harbor')
  relay(night, 'grove')
  conclude(night, 'chorus')
  const c = before(night, 'chorusDrum')
  turn(c, 'slash cut/west attack mute')
  turn(c, 'slash cut/north attack wing')
  turn(c, 'slash cut/east attack')
  assert.equal(c.battle!.enemies[0].hp, 0)
  turn(c, 'shield light')
  assert.equal(c.panel?.kind, 'victory')
  assert.ok(!c.flags.chorusAnswered && !c.journey?.ending)
  assert.equal(night.state.journey!.ending, 'chorus')
})
