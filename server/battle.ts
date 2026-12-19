import {
  ITEMS,
  skillsFor,
  type Enemy,
  type Monster,
  type Role,
  type GameState,
  type Move,
  type Actor,
  type BattleEvent
} from '../shared/game'
import { check } from './errors'
import { consume, reward, add, rest } from './party'
import { battleOrder, canArrange, defaultFormation, frontCount } from '../shared/formation'

type Mob = [Monster, string, number, number, number]
type Fight = { name: string; hint: string; xp: number; gold: number; pack: Mob[] }

const fights: Record<string, Fight> = {
  gate: {
    name: '村口的粮袋',
    hint: '',
    xp: 25,
    gold: 18,
    pack: [['rat', '偷粮鼠', 65, 0, 10]]
  },
  wolf: {
    name: '月下狼影',
    hint: '夜行狼擅长突袭，留意下一回合被盯上的队员。',
    xp: 16,
    gold: 18,
    pack: [['wolf', '夜行狼', 161, 2, 16]]
  },
  boar: {
    name: '吊桥守卫',
    hint: '',
    xp: 35,
    gold: 22,
    pack: [
      ['boar', '铁鬃野猪', 195, 9, 17],
      ['rat', '栗子鼠', 61, 1, 8]
    ]
  },
  rat: {
    name: '粮仓巡游',
    hint: '集中攻击同一只，击倒后剩下的攻击会转向下一只。',
    xp: 18,
    gold: 21,
    pack: [
      ['rat', '白面鼠', 144, 3, 11],
      ['rat', '黑麦鼠', 126, 2, 13]
    ]
  },
  armor: {
    name: '铜甲兽的执念',
    hint: '铜甲反射剑光，先用破甲箭。野兽低头时会冲撞全队。',
    xp: 48,
    gold: 36,
    pack: [
      ['armor', '铜甲兽', 277, 13, 19],
      ['rat', '麦穗鼠', 98, 2, 10]
    ]
  },
  ghost: {
    name: '烛光捉迷藏',
    hint: '幽灯每隔几轮会爆发灵火，注意保留魔力。',
    xp: 18,
    gold: 21,
    pack: [
      ['ghost', '幽灯', 174, 2, 19],
      ['ghost', '灯芯', 102, 0, 10]
    ]
  },
  guard: {
    name: '惊醒的守卫',
    hint: '先用破甲箭削弱守卫的铜甲，再合力攻击。',
    xp: 48,
    gold: 36,
    pack: [
      ['guard', '铜像守卫', 272, 16, 19],
      ['ghost', '幽灯', 89, 1, 11]
    ]
  },
  watcher: {
    name: '报时的钟灵',
    hint: '当两只钟灵一起攻击时，掩护能替队友挡下大部分伤害。',
    xp: 55,
    gold: 39,
    pack: [
      ['watcher', '长针', 422, 8, 25],
      ['watcher', '短针', 321, 5, 23]
    ]
  },
  sentinel: {
    name: '最后一道试炼',
    hint: '守卫每次蓄力后都会全力攻击，及时用祈愿恢复生命。',
    xp: 60,
    gold: 50,
    pack: [
      ['sentinel', '铜卫长', 609, 21, 31],
      ['watcher', '钟灵', 294, 3, 17]
    ]
  },
  dragon: {
    name: '听见你的声音',
    hint: '救出幼龙！选中绳结与卡扣，先用穿绳箭和解扣电光。',
    xp: 80,
    gold: 77,
    pack: [['dragon', '幼龙 · 束缚', 22, 0, 31]]
  }
}

function targets(s: GameState, e: Enemy) {
  const order = battleOrder(s)
  const alive = order.filter((a) => a.hp > 0)
  if (!s.battle?.formation || ['ghost', 'watcher'].includes(e.kind)) return alive
  const front = order.slice(0, frontCount(order.length)).filter((a) => a.hp > 0)
  return front.length ? front : alive
}

export function setFormation(s: GameState, order: Role[]) {
  check(canArrange(s), '只能在开战前调整阵型')
  check(
    Array.isArray(order) && order.length === s.party.length && s.party.every((a) => order.includes(a.id)),
    '请选择所有已入队的伙伴'
  )
  s.battle!.formation = order.slice()
  forecast(s)
}

function forecast(s: GameState) {
  const b = s.battle!
  const alive = s.party.filter((p) => p.hp > 0)
  b.enemies.forEach((e, i) => {
    e.charge = (b.round + 1 + i) % 3 === 0
    const all = e.kind !== 'dragon' && e.charge && alive.length > 1 && e.maxHp > 120
    const options = targets(s, e)
    e.target = all ? 'all' : options[(b.round + i - 1) % options.length].id
    e.intent = e.kind === 'dragon' ? (e.charge ? '低头冲锋' : '慌乱挥爪') : e.charge ? '蓄力重击' : '攻击'
  })
  if (b.id === 'dragon')
    b.hint =
      '绳结 ' +
      b.rope +
      '　卡扣 ' +
      b.lock +
      '　' +
      (b.enemies[0].charge ? '小心冲锋！战士可以掩护队友。' : '用松解或专属技能解除束缚。')
}

export function begin(s: GameState, id: string) {
  const f = fights[id]
  check(f && !s.flags[id], '该战斗已完成')
  const enemies = f.pack.map(([kind, name, hp, armor], i): Enemy => ({
    id: id + i,
    kind,
    name,
    hp,
    maxHp: hp,
    armor,
    target: 'hero',
    charge: false,
    intent: ''
  }))
  s.panel = null
  s.battle = {
    formation: defaultFormation(s),
    id,
    name: f.name,
    hint: f.hint,
    round: 1,
    enemies,
    defeated: false,
    rope: id === 'dragon' ? 11 : 0,
    lock: id === 'dragon' ? 11 : 0,
    before: structuredClone({ party: s.party, items: s.items })
  }
  if (id === 'gate') {
    const skill = { hero: '旭日斩', ranger: '破甲箭', mage: '雷鸣', healer: '圣辉' }[s.party[0].id]
    s.battle.hint = '选择攻击或' + skill + '。看见敌人蓄力，可以防御蓄魔。'
  }
  if (id === 'boar')
    s.battle.hint =
      '先用破甲箭削弱铁鬃。' +
      (s.party.some((a) => a.id === 'hero') ? '战士可以掩护队友。' : '冲锋时可以防御。')
  if (id === 'guard') {
    const mage = s.party.find((a) => a.id === 'mage')
    if (mage) s.battle.hint = mage.name + '的雷鸣能击穿铜甲。让魔法师先出手，伙伴再合力攻击。'
  }
  forecast(s)
}

export function recover(s: GameState, retry: boolean) {
  const b = s.battle
  check(b?.defeated, '当前无法重试')
  s.items = b.before.items
  s.party = b.before.party
  s.battle = null
  if (retry) begin(s, b.id)
  else {
    rest(s)
    s.map = 'village'
    s.entry = ''
    s.position = null
  }
}

function victory(s: GameState) {
  const b = s.battle!,
    f = fights[b.id]
  const text = reward(s, f.xp, f.gold)
  add(s, 'herb')
  const recovered = ['wolf', 'rat', 'ghost'].includes(b.id)
  if (recovered) rest(s)
  s.flags[b.id] = true
  s.battle = null
  const ending = b.id === 'dragon'
  s.panel = {
    kind: 'victory',
    title: ending ? '束缚解开了' : f.name + ' · 胜利',
    text: text + '\n获得 回春草 ×1' + (recovered ? '，全队已恢复。' : ''),
    point: b.id,
    step: 0,
    canClose: false,
    choices: []
  }
}

export function turn(s: GameState, moves: Move[]) {
  const b = s.battle
  check(b && !b.defeated, '战斗已经结束')
  const alive = battleOrder(s).filter((p) => p.hp > 0)
  check(Array.isArray(moves) && moves.length === alive.length, '请为每位可行动的队员选择指令')
  const stock = { ...s.items }
  const orders = alive.map((a) => {
    const move = moves.find((m) => m?.actor === a.id)
    check(move, '请为每位可行动的队员选择指令')
    const ability = skillsFor(s, a.id).find((k) => k.id === move.skill)
    check(
      ability && !ability.disabled && ability.targets.some((t) => t.id === move.target),
      '该技能或目标不可用'
    )
    if (ITEMS[move.skill]?.slot === 'potion') {
      check(stock[move.skill] > 0, '本轮选择的药品超过背包数量')
      stock[move.skill]--
    }
    return { a, move, ability }
  })
  const events: BattleEvent[] = []
  const shields = new Set<string>()
  if (b.round === 1 && b.formation) s.lastFormation = b.formation.slice()
  let cover: Actor | undefined
  for (const { a, move, ability } of orders) {
    const skill = move.skill
    const target = move.target
    const friend = s.party.find((p) => p.id === target)
    const ev: BattleEvent = { actor: a.id, skill, target, kind: 'attack', hp: 0, mp: -ability.cost, text: '' }
    const prefix = a.name + ' · ' + ability.name
    if (skill === 'guard' || skill === 'cover') {
      if (skill === 'cover') cover = a
      shields.add(a.id)
      if (skill === 'guard') ev.mp = Math.min(4, a.maxMp - a.mp)
      ev.text = prefix
      ev.kind = 'guard'
    } else if (friend) {
      const mana = skill === 'tea'
      const amount = skill === 'prayer' ? (a.level >= 4 ? 60 : 42) + a.atk : ITEMS[skill].power
      if (skill !== 'prayer') consume(s, skill)
      const n = Math.min(mana ? friend.maxMp - friend.mp : friend.maxHp - friend.hp, amount)
      if (mana) {
        friend.mp += n
        ev.targetMp = n
      } else {
        ev.revived = !friend.hp && n > 0
        friend.hp += n
        ev.hp = n
      }
      ev.kind = skill === 'prayer' ? 'heal' : 'item'
      ev.text = friend.name + (mana ? ' 魔力 +' : ' 生命 +') + n
    } else if (b.id === 'dragon') {
      let part = target === 'lock' ? ('lock' as const) : ('rope' as const)
      if (b[part] === 0) part = part === 'lock' ? 'rope' : 'lock'
      const n = Math.min(skill === 'untie' ? 1 : 3, b[part])
      b[part] -= n
      ev.remaining = b[part]
      ev.target = part
      ev.hp = -n
      ev.kind = 'rescue'
      b.enemies[0].hp = b.rope + b.lock
      ev.text = prefix + '　' + (part === 'lock' ? '卡扣' : '绳结') + (b[part] ? ' −' + n : ' 已解开')
    } else {
      const e = b.enemies.find((e) => e.id === target && e.hp > 0) ?? b.enemies.find((e) => e.hp > 0)!
      ev.target = e.id
      const magic = skill === 'lightning' || skill === 'glow'
      const skilled = a.level >= 4
      let mult = 1.85
      if (skill === 'attack') mult = 1
      if (skill === 'arrow') mult = 1.5
      if (skill === 'lightning') mult = skilled && e.armor > 0 ? 3 : 2.1
      if (skill === 'slash' && skilled && e.charge) mult = 2.5
      ev.armorBefore = e.armor
      if (skill === 'arrow') e.armor = Math.max(0, e.armor - 9)
      if (skill === 'lightning') e.armor = 0
      ev.armorAfter = e.armor
      const def =
        magic || (skill === 'arrow' && skilled) ? 0 : skill === 'slash' ? Math.floor(e.armor / 2) : e.armor
      const n = Math.min(e.hp, Math.max(2, Math.round(a.atk * mult) - def))
      e.hp -= n
      ev.fell = !e.hp
      ev.hp = -n
      ev.kind = magic ? 'magic' : 'attack'
      if (skill === 'attack') ev.mp = Math.min(1, a.maxMp - a.mp)
      ev.text = prefix + '　' + e.name + ' −' + n
    }
    a.mp += ev.mp
    events.push(ev)
    if (!b.enemies.some((e) => e.hp > 0)) {
      victory(s)
      return events
    }
  }
  for (const [i, e] of b.enemies.entries()) {
    if (e.hp <= 0) continue
    const power = fights[b.id].pack[i][4]
    const attack = (victim: Actor) => {
      if (victim.hp === 0) return
      const a = cover && cover.hp > 0 ? cover : victim
      const rate = shields.has(a.id) ? 0.32 : 1
      const raw = power * (e.charge ? (e.target === 'all' ? 1.3 : 1.85) : 1)
      const n = Math.min(a.hp, Math.max(1, Math.round((raw - a.def) * rate)))
      a.hp -= n
      events.push({
        actor: e.id,
        target: a.id,
        aim: victim.id,
        group: b.round + '-' + e.id,
        guarded: shields.has(a.id),
        covered: a !== victim,
        fell: !a.hp,
        skill: e.charge ? 'charge' : 'hit',
        kind: 'attack',
        hp: -n,
        mp: 0,
        text:
          e.name +
          ' · ' +
          (e.charge ? '重击' : '攻击') +
          '　' +
          a.name +
          (a !== victim ? ' 掩护' + victim.name : shields.has(a.id) ? ' 格挡' : '') +
          ' −' +
          n
      })
    }
    if (e.target === 'all') battleOrder(s).forEach(attack)
    else {
      const victim = s.party.find((p) => p.id === e.target && p.hp > 0) ?? targets(s, e)[0]
      if (victim) attack(victim)
    }
  }
  b.defeated = !s.party.some((p) => p.hp > 0)
  if (!b.defeated) {
    b.round++
    forecast(s)
  }
  return events
}
