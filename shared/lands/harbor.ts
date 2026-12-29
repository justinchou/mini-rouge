import type { GameState, Item, Landmark, Pos } from '../game'
import { GEAR } from '../balance'
import { canRelay, canVisitCapital } from '../journey'
import { landReady } from './index'

function point(id: string, name: string, kind: Landmark['kind'], x: number, z: number): Landmark & Pos {
  return { id, name, kind, map: 'harbor', x, z }
}

// 沿河从南上岸。西礁与东槽在外海，塔的登岸口分居缆盘两侧。
export const points = [
  point('harborStation', '河船站', 'exit', 0, 15),
  point('harborLan', '引航员阿澜', 'npc', 0, 11.5),
  point('harborStove', '厨房炉边', 'rest', 4, 14),
  point('harborTags', '船名牌', 'puzzle', -4, 14),
  point('harborOil', '灯油铺', 'object', -11, 12),
  point('harborBasin', '漂洗盆', 'puzzle', -7.5, 10),
  point('harborFish', '鱼铺窗', 'puzzle', -5, 7),
  point('harborNet', '补网家窗', 'puzzle', 0, 7),
  point('harborSoup', '汤铺窗', 'puzzle', 5, 7),
  point('harborBowl', '缺角碗', 'object', 8, 11),
  point('harborLine', '晒衣绳', 'object', -8, 4.5),
  point('harborCrab', '缆盘与渔筐', 'object', -3.5, 3.5),
  point('harborPegs', '背风桩', 'object', 3.5, 3.5),
  point('harborCargo', '卸货口', 'object', 8, 4),
  point('harborCage', '升降吊笼', 'puzzle', 0, 0),
  point('harborTrail', '撤离木桩', 'puzzle', -11, 1),
  point('harborWalk', '旧栈道', 'puzzle', -8, -3.5),
  point('harborPontoon', '旧桩滩', 'puzzle', 11, 1),
  point('harborHatch', '浮桥内门', 'object', 8, -3.5),
  point('harborDike', '外堤雾窗', 'puzzle', -11, -7.5),
  point('harborRelay', '岸脚旧镜', 'puzzle', -11, -3.5),
  point('harborGauge', '码头水尺', 'object', -11, -12),
  point('harborReef', '礁背', 'object', -8, -15),
  point('harborBeam', '旧桥洞', 'object', 11, -14.5),
  point('harborShoal', '近滩', 'object', 11, 7.5),
  point('harborDesk', '备用台', 'puzzle', 0, -5),
  point('harborRoll', '墨渍滚轮', 'object', -4, -4.5),
  point('harborDry', '鱼干外窗', 'object', 4, -5),
  point('harborShaft', '石阶热轴', 'object', 4.5, -8),
  point('harborModel', '木船沙盘', 'puzzle', -4.5, -8),
  point('harborWest', '西窗侧镜', 'puzzle', -5, -12),
  point('harborEast', '东窗侧镜', 'puzzle', 5, -12),
  point('harborFlag', '环形旗', 'puzzle', 0, -12),
  point('harborLens', '远光镜座', 'puzzle', 0, -8.5),
  point('harborTow', '逆潮引航台', 'puzzle', 0, -15.5),
  point('harborDock', '麦姨的泊位', 'npc', 9, -8),
  point('harborStern', '小满船尾', 'object', 11, -11),
  point('harborKwai', '水手小葵', 'npc', 11, -5)
]

export const items: Item[] = [
  ...GEAR.harbor,
  {
    id: 'harborBook',
    name: '雾港船册',
    slot: 'quest',
    power: 0,
    price: 0,
    description: '一户一盏灯，一船一块牌。每一页都留了一块干净的地方，等船回来按手印。'
  },
  {
    id: 'harborSlip',
    name: '两张窄回单',
    slot: 'quest',
    power: 0,
    price: 0,
    description: '停掉海线仍收到平安，停掉地底热轴就只剩发出。边角的盐斑贴合接收镜刻盘。'
  }
]

export const windows = ['harborFish', 'harborNet', 'harborSoup']
export const traces = ['harborRoll', 'harborDry', 'harborShaft']
export const depths = ['harborDike', 'harborGauge', 'harborShoal', 'harborReef', 'harborBeam']
export const tower = (s: GameState) => !!(s.flags.harborCage || s.flags.harborWalk || s.flags.harborHatch)
export const measured = (s: GameState) => depths.every((id) => s.flags[id + 'Read'])
export const mirrorSite = (s: GameState) =>
  s.journey?.choices.harbor === 'ship' ? 'harborDock' : 'harborLens'
export const hasPassage = (s: GameState) => canVisitCapital(s) && landReady('capital')
export const readyForLens = (s: GameState) =>
  !!(s.flags.harborBearing && s.flags.harborShore && s.flags.harborShip)

export function visible(s: GameState, id: string) {
  if (!s.flags.ridgeOpen || s.party.length !== 4) return false
  const f = s.flags
  switch (id) {
    case 'harborStation':
    case 'harborStove':
    case 'harborLan':
      return true
    case 'harborFish':
    case 'harborNet':
    case 'harborSoup':
    case 'harborTags':
    case 'harborOil':
      return !!f.harborBook
    case 'harborBasin':
      return !!f.harborOil
    case 'harborBowl':
    case 'harborDike':
      return !!f.harborManifest
    case 'harborLine':
      return !!f.harborSpring
    case 'harborCrab':
      return !!f.harborLine
    case 'harborCargo':
      return !!f.harborStitch
    case 'harborPegs':
      return !!f.harborCanvas
    case 'harborCage':
      return !!f.harborCrab
    case 'harborTrail':
      return !!f.harborCrab && !!s.journey?.choices.grove
    case 'harborWalk':
      return !!f.harborTrail
    case 'harborPontoon':
      return !!f.harborCrab && !!s.journey?.choices.salt
    case 'harborHatch':
      return !!f.harborPontoon
    case 'harborDesk':
      return tower(s)
    case 'harborRoll':
    case 'harborDry':
    case 'harborShaft':
      return !!f.harborDesk
    case 'harborModel':
    case 'harborWest':
    case 'harborEast':
      return !!f.harborSlip
    case 'harborFlag':
      return !!(f.harborModel && f.harborWest && f.harborEast)
    case 'harborGauge':
    case 'harborShoal':
    case 'harborReef':
    case 'harborBeam':
      return !!f.harborTail
    case 'harborTow':
      return !!f.harborRoute
    case 'harborDock':
      return !!f.harborTow
    case 'harborKwai':
    case 'harborStern':
      return !!f.harborDock
    case 'harborLens':
      return !!f.harborMemory
    case 'harborRelay':
      return !!f.relayHarborBlink && (canRelay(s, 'harbor') || !!f.relayHarborTurn)
    default:
      return false
  }
}

function relayObjective(s: GameState) {
  const f = s.flags,
    step = s.puzzle.relayHarborDark || 0
  const site = mirrorSite(s)
  if (!f.relayHarborStart)
    return {
      text: site === 'harborDock' ? '在靠泊台请麦姨系船，向岸上借灯' : '去塔顶向阿澜借灯',
      ids: [site]
    }
  if (step < 3) return { text: '依次借走窗灯 · 外圈、塔影、最后收摊的人家', ids: [windows[step]] }
  if (!f.relayHarborBlink) return { text: '重开任一扇窗，再合上，看看哪一处亮光不动', ids: windows }
  if (!f.relayHarborTurn) return { text: '下到岸脚，隔开恒亮的旧信号', ids: ['harborRelay'] }
  return { text: '回到远光镜旁，和阿澜一起把半窗灯光送到王城', ids: [site] }
}

export function objective(s: GameState): { text: string; ids: string[] } {
  const f = s.flags
  const target = (text: string, ...ids: string[]) => ({ text, ids })
  if (!f.harborBook) return target('到厨房前找倒着走的引航员', 'harborLan')
  const unlit = windows.filter((id) => !f[id])
  if (unlit.length) return target('逐户拉下防风板，在船册上贴出灯影', ...unlit)
  if (!f.harborTags) return target('翻看门外船牌的压印，找出在汤铺等饭的人', 'harborTags')
  if (!f.harborManifest) return target('把船名牌送回汤铺，核对末班船员', 'harborSoup')
  if (!f.harborSpring) return target('推开外堤两片雾窗，试一试北岭的问法', 'harborDike')
  if (!f.harborLine) return target('沿厨房墙根，找一根自己会动的绳子', 'harborLine')
  if (!f.harborCrab) return target('掀起缆盘上的渔筐，解开吊笼索', 'harborCrab')
  if (!tower(s)) {
    const ids = [
      'harborCage',
      f.harborTrail ? 'harborWalk' : 'harborTrail',
      f.harborPontoon ? 'harborHatch' : 'harborPontoon'
    ]
    return target('登塔查线 · ' + paths(s), ...ids.filter((id) => visible(s, id)))
  }
  if (!f.harborDesk) return target('关上窗，用风箱吹亮备用台的桌灯', 'harborDesk')
  const wires = traces.filter((id) => !f[id])
  if (wires.length) return target('从插头沿墙追查三条线的去处', ...wires)
  if (!f.harborSlip) return target('在备用台比较试夹前后的回单，留下证据', 'harborDesk')
  const views = ['harborModel', 'harborWest', 'harborEast'].filter((id) => !f[id])
  if (views.length) return target('试转木船，擦亮两扇侧镜，拨准船首', ...views)
  if (!f.harborTail) {
    const window = s.puzzle.harborWindow === 1 ? 'harborWest' : 'harborEast'
    if (!s.puzzle.harborWindow) return target('任选一扇窗出题，记下两艘船的灯', 'harborWest', 'harborEast')
    if (!f.harborTurn) return target('升起环形旗，让两艘船掉头', 'harborFlag')
    if (!f.harborAgain) return target('重开原来那扇窗，重问同一道题', window)
    return target(f.harborFake ? '用窗灯回答水手的反问' : '在旗杆旁对照两轮灯号，辨认真人', 'harborFlag')
  }
  if (!measured(s)) return target('比对伤桅、水尺和三段航道', ...depths.filter((id) => !f[id + 'Read']))
  if (!f.harborRoute) return target('在沙盘试过关，选出小满的进港路线', 'harborModel')
  if (!f.harborTow) return target('在逆潮引航台接船，可先用小镜排练', 'harborTow')
  if (!f.harborDock) return target('到泊位接住小葵', 'harborDock')
  if (!f.harborMemory) return target('回厨房，把缺角碗和窗灯叠起来', 'harborBowl')
  if (!f.harborBearing) return target('到塔顶远光镜座，给回单找一个方向', 'harborLens')
  if (!readyForLens(s))
    return target(
      '听听渔户和救援船的打算',
      ...([!f.harborShore && 'harborSoup', !f.harborShip && 'harborDock'].filter(Boolean) as string[])
    )
  if (!s.journey?.choices.harbor) return target('回塔顶试摆最后一面远光镜', 'harborLens')
  if (canRelay(s, 'harbor')) return relayObjective(s)
  return target(hasPassage(s) ? '河船站可以去王城，也能回三路坡' : '回河船站，前往三路坡', 'harborStation')
}

function paths(s: GameState) {
  return ['吊笼', s.journey?.choices.grove && '西边旧栈道', s.journey?.choices.salt && '东边旧桩滩']
    .filter(Boolean)
    .join('、')
}

export function quests(s: GameState): { name: string; text: string; done: boolean }[] {
  if (!s.journey?.visited.includes('harbor')) return []
  const f = s.flags,
    j = s.journey
  const list: { name: string; text: string; done: boolean }[] = []
  const record = (name: string, done: boolean, text: string) => list.push({ name, done: !!done, text })
  record(
    '雾港 · 两艘小满',
    !!j.choices.harbor,
    j.choices.harbor
      ? (j.choices.harbor === 'shore' ? '塔顶为渔船留灯。' : '远光镜随救援船出海。') +
          '阿澜教会了我们用明暗问讯。接收镜指向东边。'
      : objective(s).text
  )
  if (f.harborCrab) record('借一点绳', tower(s), '现可登塔 · ' + paths(s) + '。吊笼和栈道各自保留进度。')
  if (f.harborSlip) record('谁替我签的字', true, '海线断开时，井眼还在代答。两联回单夹在船册里。')
  if (f.harborMemory) {
    record('认回缺角碗', true, '阿澜记起了怎样把妹妹的汤吹凉。今晚起，敲到第三下才收摊。')
    record('第一次出航的声音', true, '已遗失。阿澜能复述小葵喊的话，记不起当时的嗓音。')
  }
  if (f.harborBook)
    record(
      '谁家先开饭',
      f.harborPaper,
      f.harborPaper
        ? '三扇窗都有人向晚归的船招手。'
        : !f.harborOil
          ? '灯油铺里有人收了三张熏黑的窗纸。'
          : !f.harborBasin
            ? '在漂洗盆里找回窗纸的下半边。'
            : '把窗纸送回' +
              windows
                .map((id, i) => !f[id + 'Paper'] && ['鱼铺', '补网家', '汤铺'][i])
                .filter(Boolean)
                .join('、') +
              '。'
    )
  if (f.harborCrab)
    record(
      '蟹借来的屋顶',
      f.harborPegs,
      f.harborPegs
        ? '小蟹留下潮纹铜环，在帆下替人分衣绳。'
        : !f.harborStitch
          ? '缆盘旁的旧壳上挂着半截线。'
          : !f.harborCanvas
            ? '去卸货口找一块过水又不怕风的材料。'
            : '到塔脚背风桩下绑好帆角。'
    )
  if (f.harborDock)
    record(
      '两把调羹',
      f.harborMenu,
      f.harborMenu
        ? '送上船也算到家。'
        : !f.harborDraw
          ? '看看厨房碗底的涂鸦。'
          : !f.harborChalk
            ? '厨房里的粉笔线一直画到了外堤。'
            : !f.harborStern
              ? '去小满船尾找第三幅画。'
              : '和泊位旁的小葵一起补完菜单。'
    )
  if (canRelay(s, 'harbor') || j.relays.includes('harbor'))
    record(
      '熄灯一刻',
      j.relays.includes('harbor'),
      j.relays.includes('harbor')
        ? j.relays[0] === 'harbor'
          ? '阿澜发出第一棒 · 开、空、半窗、开。第 2 格等下一站来补。'
          : '阿澜用半窗灯光补上了第 ' + s.puzzle.relayHarborBeat + ' 格。'
        : relayObjective(s).text
    )
  return list
}
