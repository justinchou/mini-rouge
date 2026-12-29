import type { Actor, GameState, Item, Monster } from './game'

export type ExtraMonster =
  | 'snowbird' | 'riveter' | 'bridgeGuard'
  | 'sailCrab' | 'winchBuoy' | 'lynx' | 'craneArm' | 'pulley' | 'packBeast' | 'saltClaw'
  | 'sluiceBeast' | 'echoShaft' | 'driveBelt' | 'sealKeeper' | 'ferryWinch' | 'tideGate' | 'replyDrum'
  | 'frostLamp' | 'bellRig'

type Mob = [kind: Monster | ExtraMonster, name: string, hp: number, armor: number, attack: number]
export type Fight = { name: string; hint: string; xp: number; gold: number; herb: number; pack: Mob[] }

// 首章按原顺序保留个体、护甲和掉落，战中旧档沿用遭遇编号和 pack 下标。
const FIRST_FIGHTS: Record<string, Fight> = {
  gate: {
    name: '村口的粮袋',
    hint: '',
    xp: 25,
    gold: 18,
    herb: 1,
    pack: [['rat', '偷粮鼠', 65, 0, 10]]
  },
  wolf: {
    name: '月下狼影',
    hint: '夜行狼擅长突袭，留意下一回合被盯上的队员。',
    xp: 16,
    gold: 18,
    herb: 1,
    pack: [['wolf', '夜行狼', 161, 2, 16]]
  },
  boar: {
    name: '吊桥守卫',
    hint: '',
    xp: 35,
    gold: 22,
    herb: 1,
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
    herb: 1,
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
    herb: 1,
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
    herb: 1,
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
    herb: 1,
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
    herb: 1,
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
    herb: 1,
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
    herb: 1,
    pack: [['dragon', '幼龙 · 束缚', 22, 0, 31]]
  }
}

// 中段固定难度。首访无装备也能解题，后学的技能与装备可带去别处，回头时机关不会随等级变硬。
const wild = { xp: 65, gold: 20, herb: 1 }
const rescue = { xp: 135, gold: 40, herb: 1 }
const story = { xp: 0, gold: 0, herb: 0 }

export const EXTRA_FIGHTS = {
  ridgeBirds: {
    name: '送信鸟的误会',
    hint: '打中啄邮袋的鸟，它就会松口。纸屑会让下一轮第一次普攻的伤害减半。',
    xp: 40,
    gold: 15,
    herb: 1,
    pack: [
      ['snowbird', '雪翎鸟 · 长冠', 125, 2, 19],
      ['snowbird', '雪翎鸟 · 剪尾', 125, 2, 19]
    ]
  },
  ridgeRivets: {
    name: '工棚的铆钉机',
    hint: '一人压板，另一人压住正在拔板的拨杆。固定三块或拆掉两台机器。',
    xp: 80,
    gold: 25,
    herb: 1,
    pack: [
      ['riveter', '左铆钉机', 260, 12, 24],
      ['riveter', '右铆钉机', 220, 8, 22]
    ]
  },
  ridgeEscort: {
    name: '第一班邮车',
    hint: '每段要两点牵引。卡盘防收桥和横风，手铃下轮才有回应。',
    xp: 120,
    gold: 30,
    herb: 1,
    pack: [['bridgeGuard', '桥头铜卫 · 驱动杆', 300, 10, 32]]
  },
  harborCrab: {
    name: '缆盘上的折帆蟹',
    hint: '卷帆时认准被点名的队员。放绳可躲过绷索，趁张帆攻击侧腹。',
    ...wild,
    pack: [['sailCrab', '折帆蟹', 780, 14, 36]]
  },
  harborTow: {
    name: '逆潮引航台',
    hint: '辨认真船，松缆，套齐首尾环再靠泊。压舷挡浪，别住棘轮防回卷。',
    ...rescue,
    pack: [['winchBuoy', '绞缆浮标 · 卷轴', 540, 16, 42]]
  },
  grovePounce: {
    name: '悬枝下的伏击',
    hint: '后排小心！击落悬枝，或用掩护接住飞扑。',
    ...wild,
    pack: [['lynx', '钩爪猞猁', 735, 8, 40]]
  },
  groveRescue: {
    name: '倒悬的运木架',
    hint: '每轮只能收一格。扫击前扶索，锁轮时拨齿。别忘了接老陶。',
    ...rescue,
    pack: [
      ['craneArm', '运木架 · 摆臂', 425, 14, 0],
      ['pulley', '运木架 · 索轮', 315, 10, 0]
    ]
  },
  saltHerd: {
    name: '惊散的驮队',
    hint: '留心它冲向哪一列。挡住直冲或引开老兽，再从侧腹拆甲。',
    ...wild,
    pack: [['packBeast', '盐甲驮兽', 815, 18, 35]]
  },
  saltWind: {
    name: '风眼里的门',
    hint: '先扶背风桩，下轮落锤。沙袭时护灯，三桩锁住后请朔托梁，掀外帘。',
    ...rescue,
    pack: [['saltClaw', '撑足盐螯', 655, 16, 39]]
  },
  capitalLock: {
    name: '沉阶上的分水兽',
    hint: '拦住错向泄水，依次升起浮阶。',
    xp: 100,
    gold: 30,
    herb: 1,
    pack: [['sluiceBeast', '分水兽', 915, 18, 45]]
  },
  capitalEcho: {
    name: '代答双轴',
    hint: '留住发信，分离代答。先看清哪一根轴在抢答。',
    xp: 160,
    gold: 50,
    herb: 1,
    pack: [
      ['echoShaft', '下轴外甲', 675, 21, 0],
      ['driveBelt', '上轴共带', 385, 9, 47]
    ]
  },
  summitWatch: {
    name: '末班交接',
    hint: '轮流守印，等最后一人撤离再交接。',
    ...story,
    pack: [['sealKeeper', '守印机', 1060, 22, 49]]
  },
  summitRoad: {
    name: '铺到河心的路',
    hint: '稳住渡船，接好渡口，让大家都能走上来。',
    ...story,
    pack: [['ferryWinch', '渡口绞盘', 1080, 19, 48]]
  },
  summitTide: {
    name: '只开一潮',
    hint: '辨出真人的信号，按潮窗过闸。',
    ...story,
    pack: [['tideGate', '潮闸', 1030, 23, 50]]
  },
  chorusDrum: {
    name: '越过空岗',
    hint: '先切掉界碑里的假声，给那边的人留出回答的时间。',
    ...story,
    pack: [['replyDrum', '界碑回声鼓', 1070, 20, 49]]
  },
  outpostLamp: {
    name: '雪线守灯',
    hint: '替下守灯人，护住灯。',
    ...story,
    pack: [['frostLamp', '雪线灯架', 420, 8, 24]]
  },
  relayGroveBattle: {
    name: '树顶来信',
    hint: '稳住铃索，等值班人亲手握住最后一根。',
    ...story,
    pack: [['bellRig', '空铃架', 785, 14, 42]]
  }
} satisfies Record<string, Fight>

export type ExtraFightId = keyof typeof EXTRA_FIGHTS
export const FIGHTS: Record<string, Fight> = { ...FIRST_FIGHTS, ...EXTRA_FIGHTS }

// 和解与战胜都在通过各自的条件校验后调用。首次结算才发放物资，纯剧情不触发升级或复苏。
export function claimEncounter(
  s: GameState,
  id: string,
  reward: (s: GameState, xp: number, gold: number) => string,
  add: (s: GameState, id: string, count: number) => void
) {
  if (!Object.hasOwn(EXTRA_FIGHTS, id)) throw new Error('未知的地区遭遇：' + id)
  if (s.flags[id]) return ''
  const { xp, gold, herb } = EXTRA_FIGHTS[id as ExtraFightId]
  const text = xp || gold ? reward(s, xp, gold) : ''
  if (herb) add(s, 'herb', herb)
  s.flags[id] = true
  return text + (herb ? '\n获得 回春草 ×' + herb : '')
}

function armor(id: string, name: string, power: number, effect: string): Item {
  return { id, name, slot: 'armor', power, price: 0, description: '防御 +' + power + '，' + effect }
}

const braced = 8
const wounded = 10
export const GEAR = {
  harbor: [armor('harborRing', '潮纹铜环', 3, '雷鸣、祈愿和圣辉少耗 1 魔力')],
  grove: [armor('groveCape', '巡林披肩', 3, '旭日斩、掩护、破甲箭和牵引箭少耗 1 魔力')],
  salt: [armor('saltCoat', '叠盐护胸', 4, '防御或掩护时再加 ' + braced)],
  capital: [armor('capitalCuff', '交班袖盾', 2, '生命不高于一半时再加 ' + wounded)]
}

export function skillCost(a: Pick<Actor, 'armor'>, id: string, cost: number) {
  const reduced =
    (a.armor === 'harborRing' && ['lightning', 'prayer', 'glow'].includes(id)) ||
    (a.armor === 'groveCape' && ['slash', 'cover', 'arrow', 'towArrow'].includes(id))
  return reduced ? Math.max(0, cost - 1) : cost
}

// 楔子装进袖盾，换穿时一起交接。上轴的共带只可暂时打滑，不能用楔子拆断。
const wedgePower = 220
export const WEDGE: Item = {
  id: 'capitalWedge',
  name: '拆机楔',
  slot: 'quest',
  price: 240,
  power: wedgePower,
  description: '已装入交班袖盾。佩戴者普攻可拆机关时，额外造成 ' + wedgePower + ' 点伤害。'
}
const mechanisms = new Set<Monster>([
  'winchBuoy', 'craneArm', 'pulley', 'sluiceBeast', 'echoShaft', 'sealKeeper',
  'ferryWinch', 'tideGate', 'replyDrum', 'frostLamp', 'bellRig'
])
export function wedgeBonus(s: GameState, a: Actor, target: Monster) {
  return s.items[WEDGE.id] && a.armor === 'capitalCuff' && mechanisms.has(target) ? WEDGE.power : 0
}

// wear 已加面板防御。掩护接多段伤害时逐次取受击者当前生命，避免给被护者叠加装备。
export function effectiveDefense(a: Pick<Actor, 'armor' | 'def' | 'hp' | 'maxHp'>, guarded: boolean) {
  if (a.armor === 'saltCoat' && guarded) return a.def + braced
  if (a.armor === 'capitalCuff' && 2 * a.hp <= a.maxHp) return a.def + wounded
  return a.def
}

// 双人技能只向发起者展示，确认时同时占用搭档。其余地区专用的单人基础动作都不耗魔。
export const ACTIONS = {
  towArrow: { name: '牵引箭', actor: 'ranger', cost: 3 },
  steady: { name: '稳索', actor: 'hero', partner: 'ranger', cost: 0 },
  mist: { name: '透雾', actor: 'healer', partner: 'mage', cost: 0 }
} as const

// goal 的单位由各关决定。fail 是第几次失误时退回，0 表示本关仅团灭会失败。
export const OBJECTIVES = {
  ridgeBirds: { goal: 2, fail: 0, cycle: ['长冠俯冲', '剪尾俯冲'] },
  ridgeRivets: { goal: 3, fail: 0, cycle: ['左机拔板', '右机拔板'] },
  ridgeEscort: { goal: 4, pull: 2, fail: 2, cycle: ['挥杆', '收桥', '横风', '收桥'] },
  harborCrab: { goal: 1, fail: 0, cycle: ['卷帆', '绷索'] },
  harborTow: { goal: 2, fail: 2, opening: '飞钩', cycle: ['首浪', '尾浪', '回卷'] },
  grovePounce: { goal: 1, fail: 0, cycle: ['蓄跳', '飞扑'] },
  groveRescue: { goal: 3, steps: 2, fail: 2, cycle: ['高扫', '锁轮', '低扫'], last: '低扫' },
  saltHerd: { goal: 1, fail: 0, cycle: ['直冲', '护幼'] },
  saltWind: {
    goal: 3,
    fail: 2,
    wind: ['西', '北', '南'],
    cycle: ['钳击', '沙袭']
  },
  capitalLock: { goal: 3, fail: 2, cycle: ['兽爪', '反压', '回灌'] },
  capitalEcho: { goal: 4, fail: 2, cycle: ['上轴扫击', '抢印', '重新张紧'] },
  summitWatch: { goal: 4, fail: 2, cycle: ['撞门', '灭灯', '震索', '灭灯'] },
  summitRoad: { goal: 3, fail: 2, cycle: ['冲刷', '松缆', '撞船'] },
  summitTide: { goal: 2, fail: 2, cycle: ['假回', '浪头', '夹链'] },
  chorusDrum: { goal: 3, fail: 2, cycle: ['抢拍', '侧风', '抢拍', '飞石'] },
  outpostLamp: { goal: 3, fail: 2, cycle: ['风', '雪', '结冰'] },
  relayGroveBattle: { goal: 1, fail: 2, cycle: ['割缆', '摆钩'] }
} as const satisfies Record<ExtraFightId, {
  goal: number
  fail: number
  cycle: readonly string[]
  pull?: number
  opening?: string
  steps?: number
  last?: string
  wind?: readonly string[]
}>

// 回合从 1 起。这里只给机械顺序，关卡随后按已拆部件、临时响应、目标状态删减威胁。
export function threatAt(id: ExtraFightId, round: number, lastBasket = false) {
  const pattern = OBJECTIVES[id]
  if ('last' in pattern && lastBasket) return pattern.last
  if ('opening' in pattern) {
    if (round === 1) return pattern.opening
    round--
  }
  return pattern.cycle[(round - 1) % pattern.cycle.length]
}
