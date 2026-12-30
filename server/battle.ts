import {
  ITEMS,
  skillsFor,
  type Enemy,
  type Role,
  type Battle,
  type GameState,
  type Move,
  type Actor,
  type BattleEvent
} from '../shared/game'
import { check } from './errors'
import { consume, reward, add, rest } from './party'
import { battleOrder, canArrange, defaultFormation, frontCount } from '../shared/formation'
import {
  FIGHTS as fights,
  EXTRA_FIGHTS,
  claimEncounter,
  effectiveDefense,
  wedgeBonus,
  type ExtraFightId
} from '../shared/balance'
import { field, Round } from './encounters/round'
import { forecastEncounter, resolveEncounter, resultText } from './encounters'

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

// 存档保留原定的受波及者和强弱，只更新救援提示。
export function describeBell(b: Battle) {
  const bell = b.enemies[0]
  bell.name = fights.dragon.pack[0][1]
  bell.intent = bell.charge ? '晨钟强震' : '晨钟震荡'
  b.hint = b.defeated
    ? '钟声太响了。强震时可以防御，或让战士掩护同伴。'
    : bell.charge
      ? '钟槌高高荡起！防御或掩护能减轻震荡。'
      : fights.dragon.hint
}

function forecast(s: GameState) {
  const b = s.battle!
  if (b.field) return forecastEncounter(s)
  const alive = s.party.filter((p) => p.hp > 0)
  b.enemies.forEach((e, i) => {
    e.charge = (b.round + 1 + i) % 3 === 0
    const all = e.kind !== 'dragon' && e.charge && alive.length > 1 && e.maxHp > 120
    const options = targets(s, e)
    e.target = all ? 'all' : options[(b.round + i - 1) % options.length].id
    if (e.kind !== 'dragon') e.intent = e.charge ? '蓄力重击' : '攻击'
  })
  if (b.id === 'dragon') describeBell(b)
}

export function begin(s: GameState, id: string) {
  const f = fights[id]
  check(Object.hasOwn(fights, id) && !s.flags[id], '该战斗已完成')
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
    ...(Object.hasOwn(EXTRA_FIGHTS, id) ? { field: field(id as ExtraFightId) } : {}),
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
    if (!b.field || s.map === 'ridge') {
      s.map = 'village'
      s.entry = ''
      s.position = null
    }
  }
}

function victory(s: GameState) {
  const b = s.battle!,
    f = fights[b.id]
  let text: string
  if (b.field) {
    const loot = claimEncounter(s, b.id, reward, add)
    if (b.id === 'groveRescue') s.puzzle.groveChime = b.field.chime ?? 0
    text = resultText(b.id, true) + (loot ? '\n' + loot : '')
  } else {
    const recovered = ['wolf', 'rat', 'ghost'].includes(b.id)
    text = reward(s, f.xp, f.gold) + '\n获得 回春草 ×1' + (recovered ? '，全队已恢复。' : '')
    add(s, 'herb', f.herb)
    if (recovered) rest(s)
    s.flags[b.id] = true
  }
  s.battle = null
  const ending = b.id === 'dragon'
  s.panel = {
    kind: 'victory',
    title: ending ? '幼龙得救了' : f.name + ' · 胜利',
    text,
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
  check(Array.isArray(moves) && moves.length <= alive.length, '请为每位可行动的队员选择指令')
  const stock = { ...s.items }
  const occupied = new Set<Role>()
  const orders = moves
    .map((move) => {
      const a = alive.find((a) => a.id === move?.actor)
      check(a && !occupied.has(a.id), '该队员不能重复行动')
      occupied.add(a.id)
      const ability = skillsFor(s, a.id).find((k) => k.id === move.skill)
      check(
        ability && !ability.disabled && ability.targets.some((t) => t.id === move.target),
        '该技能或目标不可用'
      )
      if (ability.partner) {
        check(
          alive.some((p) => p.id === ability.partner) && !occupied.has(ability.partner),
          '搭档无法协作或已行动'
        )
        occupied.add(ability.partner)
      }
      if (ITEMS[move.skill]?.slot === 'potion') {
        check(stock[move.skill] > 0, '本轮选择的药品超过背包数量')
        stock[move.skill]--
      }
      return { a, move, ability }
    })
    .sort((x, y) => alive.indexOf(x.a) - alive.indexOf(y.a))
  check(occupied.size === alive.length, '请为每位可行动的队员选择指令')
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
    if (ability.objective) {
      const option = ability.targets.find((t) => t.id === target)!
      ev.object = target
      ev.target = b.enemies.some((e) => e.id === target) ? target : a.id
      ev.partner = ability.partner
      ev.kind = 'guard'
      const mate = s.party.find((p) => p.id === ability.partner)
      ev.text =
        (mate ? a.name + '与' + mate.name + ' · ' + ability.name : prefix) +
        (ability.name !== option.name ? ' · ' + option.name : '')
    } else if (skill === 'guard' || skill === 'cover') {
      if (skill === 'cover') cover = a
      shields.add(a.id)
      if (skill === 'guard') ev.mp = Math.min(4, a.maxMp - a.mp)
      ev.text = prefix
      ev.kind = 'guard'
    } else if (friend) {
      const mana = skill === 'tea'
      const amount = skill === 'prayer' ? (a.level >= 4 ? 60 : 42) + a.atk : ITEMS[skill].power
      const n = Math.min(mana ? friend.maxMp - friend.mp : friend.maxHp - friend.hp, amount)
      // 选招时先预留物品。轮到本人时，同伴可能已经治疗或防御回魔。
      if (skill !== 'prayer' && n > 0) consume(s, skill)
      if (mana) {
        friend.mp += n
        ev.targetMp = n
      } else {
        ev.revived = !friend.hp && n > 0
        friend.hp += n
        ev.hp = n
      }
      ev.kind = skill === 'prayer' ? 'heal' : 'item'
      ev.text =
        ev.kind === 'item' && !n
          ? friend.name + (mana ? ' 魔力' : ' 生命') + '已满，留住了' + ITEMS[skill].name
          : friend.name + (mana ? ' 魔力 +' : ' 生命 +') + n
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
      ev.text =
        prefix + '　' + (part === 'lock' ? '卡扣' : '绳结') + (b[part] ? ' 剩 ' + b[part] + ' 层' : ' 已解开')
    } else {
      const e = b.enemies.find((e) => e.id === target && e.hp > 0) ?? b.enemies.find((e) => e.hp > 0)
      if (!e) continue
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
        magic || b.field?.exposed || (skill === 'arrow' && skilled)
          ? 0
          : skill === 'slash'
            ? Math.floor(e.armor / 2)
            : e.armor
      let n = Math.max(2, Math.round(a.atk * mult) - def)
      const bonus = skill === 'attack' ? wedgeBonus(s, a, e.kind) : 0
      n += bonus
      if (skill === 'attack' && b.field?.paper) {
        n = Math.floor(n / 2)
        b.field.paper = false
      }
      n = Math.min(e.hp, n)
      e.hp -= n
      ev.fell = !e.hp
      ev.hp = -n
      ev.kind = magic ? 'magic' : 'attack'
      if (skill === 'attack') ev.mp = Math.min(1, a.maxMp - a.mp)
      const strike = skill === 'attack' ? a.name + ' · ' + (bonus ? '拆机楔' : '攻击') : prefix
      ev.text = strike + '　' + e.name + ' −' + n
    }
    a.mp += ev.mp
    events.push(ev)
    if (!b.field && !b.enemies.some((e) => e.hp > 0)) {
      victory(s)
      return events
    }
  }
  const strike = (e: Enemy, skill: string, victims?: Actor[]) => {
    // 共带是攻击的目标。只要还挂在上轴，机构仍会扫动。
    if (e.hp <= 0 && e.kind !== 'driveBelt') return
    const power = fights[b.id].pack[b.enemies.indexOf(e)][4]
    if (!power) return
    const bell = b.id === 'dragon'
    const source = bell ? 'bell' : e.id
    const caption = bell ? e.intent : e.name + ' · ' + (b.field ? e.intent : e.charge ? '重击' : '攻击')
    const attack = (victim: Actor) => {
      if (victim.hp === 0) return
      const a = cover && cover.hp > 0 ? cover : victim
      const rate = shields.has(a.id) ? 0.32 : 1
      const raw = power * (e.charge ? (e.target === 'all' ? 1.3 : 1.85) : 1)
      const n = Math.min(a.hp, Math.max(1, Math.round((raw - effectiveDefense(a, shields.has(a.id))) * rate)))
      a.hp -= n
      events.push({
        actor: source,
        target: a.id,
        aim: victim.id,
        group: b.round + '-' + source,
        guarded: shields.has(a.id),
        covered: a !== victim,
        fell: !a.hp,
        skill: bell ? (e.charge ? 'bellSurge' : 'bellWave') : skill,
        kind: bell ? 'hazard' : 'attack',
        hp: -n,
        mp: 0,
        text:
          caption +
          '　' +
          a.name +
          (a !== victim ? ' 掩护' + victim.name : shields.has(a.id) ? ' 格挡' : '') +
          ' −' +
          n
      })
    }
    if (victims) victims.forEach(attack)
    else if (e.target === 'all') battleOrder(s).forEach(attack)
    else {
      const victim = s.party.find((p) => p.id === e.target && p.hp > 0) ?? targets(s, e)[0]
      if (victim) attack(victim)
    }
  }
  let won = false
  if (b.field)
    won = resolveEncounter(
      new Round(
        s,
        orders.map((o) => o.move),
        events,
        strike
      )
    )
  else for (const e of b.enemies) strike(e, e.charge ? 'charge' : 'hit')
  const f = b.field
  const survivors = s.party.filter((p) => p.hp > 0)
  const noRelief =
    f?.id === 'summitWatch' && survivors.length === 1 && !s.items.herb && survivors[0].id !== 'healer' && !won
  b.defeated = !survivors.length || noRelief || !!(f?.limit && f.misses >= f.limit)
  if (b.defeated && b.id === 'dragon') describeBell(b)
  if (b.defeated && f)
    b.hint = noRelief
      ? '只剩一人，无法换手接印。先到营火整备。'
      : (f.note ? f.note + ' ' : '') + resultText(b.id, false)
  if (won && !b.defeated) {
    victory(s)
    return events
  }
  if (!b.defeated) {
    b.round++
    forecast(s)
  }
  return events
}
