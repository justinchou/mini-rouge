import { skillCost, wedgeBonus, WEDGE } from './balance'
import { extraSkills } from './combat'
import type { GameState, Item, Landmark, MapId, Monster, Role, Skill } from './game'
import { pointName, recruit, roleName } from './roles'
import { ROOM_POINTS, roomVisible, roomObjective, mailQuest } from './rooms'
import { isLand, landFor, landIds, landReady, lands } from './lands'
import { canEnterLand, storyUnlocked, STORY_MAP } from './journey'

export const POINTS: Record<string, Landmark> = {}
function area(map: MapId, points: Record<string, [string, Landmark['kind'], Monster?]>) {
  for (const [id, [name, kind, monster]] of Object.entries(points))
    POINTS[id] = { id, map, name, kind, monster }
}
area('village', {
  elder: ['村长', 'npc'],
  shop: ['松果杂货铺', 'shop'],
  well: ['星泉井', 'rest'],
  vChest: ['旧木箱', 'chest'],
  gate: ['守门人', 'npc', 'rat'],
  forestExit: ['去迷雾森林', 'exit'],
  baker: ['面包师', 'npc'],
  lamp: ['提灯', 'object']
})
area('forest', {
  toVillage: ['回晨曦村', 'exit'],
  net: ['猎网', 'npc'],
  tracks: ['小小爪印', 'object'],
  boar: ['铁鬃野猪', 'enemy', 'boar'],
  bridge: ['吊桥', 'object'],
  fChest: ['树下木箱', 'chest'],
  toMill: ['去废弃磨坊', 'exit'],
  toChurch: ['去古老教堂', 'exit'],
  toTower: ['去遗忘钟楼', 'exit'],
  wolf: ['夜行狼', 'enemy', 'wolf'],
  mushroom: ['萤蘑', 'object'],
  stump: ['树桩', 'object']
})
area('mill', {
  millBack: ['回迷雾森林', 'exit'],
  mage: ['水轮旁的旅人', 'npc'],
  sluice: ['水闸', 'puzzle'],
  wheel: ['水轮', 'puzzle'],
  armor: ['铜甲兽', 'enemy', 'armor'],
  mChest: ['河岸木箱', 'chest'],
  flour: ['月麦袋', 'object'],
  rat: ['面粉鼠', 'enemy', 'rat'],
  crate: ['旧货箱', 'object']
})
area('church', {
  churchBack: ['回迷雾森林', 'exit'],
  healer: ['教堂的守夜人', 'npc'],
  organ: ['管风琴', 'puzzle'],
  hymn: ['旧曲谱', 'object'],
  guard: ['铜像守卫', 'enemy', 'guard'],
  cChest: ['礼物箱', 'chest'],
  ghost: ['幽灯', 'enemy', 'ghost'],
  bell: ['祈愿钟', 'object'],
  candle: ['长明烛', 'object']
})
area('tower', {
  towerBack: ['回迷雾森林', 'exit'],
  watcher: ['钟灵', 'enemy', 'watcher'],
  dragon: ['受困幼龙', 'object'],
  tChest: ['钟匠宝箱', 'chest'],
  altar: ['观星台', 'rest'],
  echo: ['回音石', 'puzzle'],
  sentinel: ['铜卫长', 'enemy', 'sentinel']
})
Object.assign(POINTS, ROOM_POINTS)
for (const id of landIds) {
  for (const p of lands[id].points) {
    if (landFor(p.id) !== id || Object.hasOwn(POINTS, p.id) || !/^[a-zA-Z0-9]{1,63}$/.test(p.id))
      throw new Error('地标编号冲突或格式错误：' + p.id)
    POINTS[p.id] = p
  }
}

export function visible(s: GameState, id: string): boolean {
  const p = POINTS[id]
  if (!p || p.map !== s.map) return false
  if (!roomVisible(s, id)) return false
  const land = landFor(id)
  if (land) return landReady(land) && canEnterLand(s, land) && lands[land].visible(s, id)
  if (p.kind === 'enemy' || id === 'dragon') return !s.flags[id]
  if (['net', 'mage', 'healer', 'mushroom', 'flour'].includes(id)) return !s.flags[id]
  return true
}

export function objective(s: GameState): { text: string; ids: string[] } {
  if (s.room) return roomObjective(s)
  const f = s.flags
  const target = (text: string, ...ids: string[]) => ({ text, ids })
  if (s.completed) return target('晨钟已响 · 第一章完')
  if (isLand(s.map)) return lands[s.map].objective(s)
  if (s.map === 'church' && s.party.length === 4 && storyUnlocked(s) && !s.journey?.evidence)
    return target('再读《归巢》，看看谱架上新亮起的日纹', 'hymn')
  if (f.dawn) {
    switch (s.map) {
      case 'village':
        return lands.ridge.objective(s)
      case 'forest':
        return target('回晨曦村，循车辙去北岭', 'toVillage')
      case 'mill':
        return target('经森林回晨曦村', 'millBack')
      case 'church':
        return target('经森林回晨曦村', 'churchBack')
      case 'tower':
        return target('经森林回晨曦村', 'towerBack')
    }
  }
  switch (s.map) {
    case 'village':
      if (!f.elder) return target('去找村长问问晨钟的事', 'elder')
      if (!f.seal && !f.gate) return target('解开提灯机关，取出晨钟碎片', 'lamp')
      if (!f.gate) return target('找守门人练习战斗', 'gate')
      return target('从村口前往迷雾森林', 'forestExit')
    case 'forest':
      if (!f.net) return target('循着呼救声，找到猎网', 'net')
      if (!f.tracks) return target('和' + roleName(s, recruit(s, 'net')) + '查看泥地上的爪印', 'tracks')
      if (!f.wolf && !f.boar) return target('从夜行狼口中取回红布', 'wolf')
      if (!f.boar) return target('赶走守着吊桥的铁鬃野猪', 'boar')
      if (!f.bridge)
        return target(
          s.party[0].id === 'ranger' ? '射穿绳环，放下吊桥' : '请' + roleName(s, 'ranger') + '放下吊桥',
          'bridge'
        )
      if (!f.mage && !f.healer && (f.churchVisited || f.metHealer))
        return target('回到教堂继续调查歌声', 'toChurch')
      if (!f.mage) return target('到磨坊去寻找' + pointName(s, 'mage'), 'toMill')
      if (!f.healer) return target('到教堂去寻找' + pointName(s, 'healer'), 'toChurch')
      return target('四人集结，前往遗忘钟楼', 'toTower')
    case 'mill':
      if (!f.metMage) return target('和水轮旁的' + pointName(s, 'mage') + '交谈', 'mage')
      if (!f.rat && !f.sluice) return target('向面粉鼠讨回开闸的铁柄', 'rat')
      if (!f.sluice) return target('调节水闸，让水轮慢下来', 'sluice')
      if (!f.wheel)
        return target(s.party[0].id === 'mage' ? '转动水轮，平息雷晶' : '转动水轮，取出卡住的法杖', 'wheel')
      if (!f.armor) return target('制服铜甲兽', 'armor')
      if (!f.mage) {
        const name = pointName(s, 'mage')
        return target(s.party[0].id === 'mage' ? '去帮' + name + '收起盾牌' : '把法杖交还' + name, 'mage')
      }
      return target('回到森林岔路', 'millBack')
    case 'church':
      if (!f.metHealer) return target('找到' + pointName(s, 'healer') + '，调查歌声', 'healer')
      if (!f.ghost && !f.hymn) return target('从幽灯手里取回乐谱', 'ghost')
      if (!f.hymn) return target('查看教堂里的旧曲谱', 'hymn')
      if (!f.organ) return target('修好风箱，奏响摇篮曲', 'organ')
      if (!f.guard) return target('安抚惊醒的铜像守卫', 'guard')
      if (!f.healer) return target('和' + pointName(s, 'healer') + '一起读完曲谱', 'healer')
      return target('回到森林岔路', 'churchBack')
    case 'tower':
      if (!f.watcher) return target('唤醒守护钟楼的钟灵', 'watcher')
      if (!f.star && !f.echo) return target('在观星台点亮三盏星灯', 'altar')
      if (!f.echo) return target('在回音石上回应龙吟', 'echo')
      if (!f.sentinel) return target('通过铜卫长的试炼', 'sentinel')
      if (!f.dragon) return target('帮幼龙解开红绳结和铜卡扣', 'dragon')
      return target('敲响晨钟，呼唤黎明')
  }
}

export function quests(s: GameState) {
  const f = s.flags
  const boxes = ['vChest', 'fChest', 'mChest', 'cChest', 'tChest']
  const j = s.journey
  const current = landIds.filter(
    (map) => map === s.map || j?.visited.includes(map) || (map === 'ridge' && f.dawn)
  )
  const entries = current.flatMap((map) => lands[map].quests(s))
  if (j?.keepsake === 'whistle' && s.flags.net) {
    entries.push({
      name: '树皮下的箭头',
      text: '迷雾森林 · 和同伴到树桩旁查看旧撤离标记',
      done: !!f.forestWhistle
    })
  }
  if (j?.story && storyUnlocked(s)) {
    const place = { outpost: '雪线哨所', postroad: '废弃驿道', seabed: '海底驿站' }[STORY_MAP[j.story]]
    entries.push({
      name: '留给回家的人',
      text: !j.evidence
        ? '四人同行时回教堂查看谱架，前往' + place
        : !j.record
          ? '带上' + place + '的证据，去王城重听记录'
          : j.relays.length < 2
            ? '请两个不同地区的伙伴接力 · ' + j.relays.length + ' / 2'
            : '回王城完成最后一棒',
      done: j.ending === 'chorus'
    })
  }
  return [
    ...entries,
    {
      name: '失踪的晨钟',
      text: f.dawn ? '母子重逢，晨钟再响。' : objective(s).text,
      done: s.completed || !!f.dawn
    },
    {
      name: '小小的脚印',
      text: '迷雾森林 · 和' + roleName(s, recruit(s, 'net')) + '放下吊桥',
      done: !!f.bridge
    },
    { name: '两声呼唤', text: '废弃磨坊 · 修好水轮，邀请' + pointName(s, 'mage') + '同行', done: !!f.mage },
    {
      name: '远山的回答',
      text: '古老教堂 · 修好管风琴，邀请' + pointName(s, 'healer') + '同行',
      done: !!f.healer
    },
    mailQuest(s),
    {
      name: '黑夜里的面包',
      text: f.flour ? '带月麦回村，交给面包师' : '在磨坊里寻找面包师需要的月麦',
      done: !!f.baker
    },
    { name: '小小引路灯', text: f.mushroom ? '回村把萤蘑装进提灯' : '在迷雾森林采一株萤蘑', done: !!f.lamp },
    {
      name: '钟匠的馈赠',
      text: '寻找五张地图中藏起来的宝箱 · ' + boxes.filter((id) => f[id]).length + ' / 5',
      done: boxes.every((id) => f[id])
    }
  ]
}

export const ITEMS: Record<string, Item> = {}
function item(
  id: string,
  name: string,
  slot: Item['slot'],
  power: number,
  price: number,
  description: string,
  role?: Role
) {
  ITEMS[id] = { id, name, slot, power, price, description, role }
}
item('herb', '回春草', 'potion', 38, 5, '恢复 38 点生命，可唤醒倒下的队友')
item('tea', '星露茶', 'potion', 12, 8, '恢复 12 点魔力')
item('sword', '晨星剑', 'weapon', 6, 25, '剑盾战士 · 攻击 +6', 'hero')
item('bow', '白桦弓', 'weapon', 6, 25, '游侠 · 攻击 +6', 'ranger')
item('staff', '流光杖', 'weapon', 6, 25, '魔法师 · 攻击 +6', 'mage')
item('wand', '百合权杖', 'weapon', 6, 25, '牧师 · 攻击 +6', 'healer')
item('cape', '夜行斗篷', 'armor', 4, 20, '任意队员 · 防御 +4')
item('mail', '钟匠锁甲', 'armor', 7, 0, '任意队员 · 防御 +7')
item('blade', '日轮剑', 'weapon', 10, 0, '剑盾战士 · 攻击 +10', 'hero')

item('flour', '月麦粉', 'quest', 0, 0, '交给晨曦村的面包师')
item('mushroom', '萤蘑', 'quest', 0, 0, '给村里的提灯带来一点微光')
for (const map of landIds)
  for (const item of lands[map].items || []) {
    if (Object.hasOwn(ITEMS, item.id)) throw new Error('道具编号冲突：' + item.id)
    ITEMS[item.id] = item
  }
export const SHOP = ['herb', 'tea', 'sword', 'bow', 'staff', 'wand', 'cape']

export function skillsFor(s: GameState, actor: Role): Skill[] {
  const a = s.party.find((p) => p.id === actor),
    b = s.battle
  if (!b || b.defeated || !a || a.hp <= 0) return []
  const active = b.enemies.filter((e) => e.hp > 0 && !b.field?.ally)
  const enemies = active.map(({ id, name }) => ({ id, name }))
  const mates = s.party.map(({ id, name }) => ({ id, name }))
  const me = [{ id: actor, name: a.name }]
  const list: Skill[] = extraSkills(s, actor)
  function skill(id: string, name: string, cost: number, description: string, targets: Skill['targets']) {
    if (!targets.length) return
    cost = skillCost(a!, id, cost)
    list.push({ id, name, cost, description, targets, ...(a!.mp < cost ? { disabled: '魔力不足' } : {}) })
  }
  if (b.id === 'dragon') {
    const knots = []
    if (b.rope > 0) knots.push({ id: 'rope', name: '红绳结' })
    if (b.lock > 0) knots.push({ id: 'lock', name: '铜卡扣' })
    skill('untie', '松解', 0, '小心拆开一层束缚', knots)
    if (actor === 'ranger' && b.rope > 0)
      skill('shoot', '穿绳箭', 3, '避开龙翼，划开三层红绳结', [{ id: 'rope', name: '红绳结' }])
    if (actor === 'mage' && b.lock > 0)
      skill('spark', '解扣电光', 3, '引微电流，弹开三层铜卡扣', [{ id: 'lock', name: '铜卡扣' }])
  } else {
    const canPry = active.some((e) => wedgeBonus(s, a, e.kind))
    const tip = canPry ? '，对可拆机关额外造成 ' + WEDGE.power + ' 点伤害' : ''
    const targets = canPry
      ? active.map((e) => ({
          id: e.id,
          name: e.name + (wedgeBonus(s, a, e.kind) ? ' · 可拆' : '')
        }))
      : enemies
    skill('attack', canPry ? '攻击·拆机' : '攻击', 0, '普通攻击，恢复 1 点魔力' + tip, targets)
    if (actor === 'hero')
      skill(
        'slash',
        '旭日斩',
        3,
        a.level >= 4 ? '穿透部分护甲，对蓄力目标伤害更高' : '挥剑重击，穿透部分护甲',
        enemies
      )
    if (actor === 'ranger')
      skill(
        'arrow',
        '破甲箭',
        3,
        a.level >= 4 ? '完全穿透护甲，降低目标防御' : '射穿护甲，降低目标防御',
        enemies
      )
    if (actor === 'mage')
      skill(
        'lightning',
        '雷鸣',
        4,
        a.level >= 4 ? '击穿护甲，对带甲目标造成三倍伤害' : '雷电击穿护甲',
        enemies
      )
    if (actor === 'healer') skill('glow', '圣辉', 3, '光芒穿透敌方护甲', enemies)
  }
  if (actor === 'hero' && s.party.length > 1) skill('cover', '掩护', 2, '举盾替同伴抵挡本轮伤害', me)
  if (actor === 'healer')
    skill(
      'prayer',
      '祈愿',
      3,
      '恢复 ' + (a.atk + (a.level >= 4 ? 60 : 42)) + ' 点生命，可唤醒倒下的同伴',
      mates
    )
  skill('guard', '防御', 0, '本轮减伤，恢复 4 点魔力', me)
  for (const id of ['herb', 'tea']) {
    if (s.items[id] > 0) {
      const i = ITEMS[id]
      skill(id, i.name + ' ×' + s.items[id], 0, i.description, mates)
    }
  }
  return list
}
