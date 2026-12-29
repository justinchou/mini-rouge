import type { GameState, Landmark, Pos, Item } from '../game'
import { GEAR } from '../balance'
import { canRelay, canVisitCapital } from '../journey'
import { landReady } from './index'

function point(id: string, name: string, kind: Landmark['kind'], x: number, z: number): Landmark & Pos {
  return { id, map: 'grove', name, kind, x, z }
}

export const points = [
  point('groveGate', '回北岭的邮车', 'exit', 8, 15),
  point('groveInn', '换班亭', 'rest', 3, 13),
  point('groveRoot', '断根', 'object', -10, 14),
  point('grovePath', '矮树路口', 'puzzle', -5, 14),
  point('groveBark', '练习树皮', 'puzzle', -1, 11),
  point('groveCen', '守护者岑叔', 'npc', 7, 10),
  point('groveOak', '小栎', 'npc', 0, 15),
  point('groveShort', '树脂短痕', 'object', -10, 10),
  point('groveLong', '铜丝长痕', 'object', -6, 10),
  { ...point('grovePounce', '悬枝与猎套', 'enemy', -2, 7), monster: 'lynx' as const },
  point('groveTracks', '灌木边的爪印', 'object', -3, 6),
  point('groveBirch', '桦林岔道', 'puzzle', -7, 6),
  point('groveWell', '西井传声筒', 'object', -11, 3),
  point('groveKiln', '炭窑口', 'object', 2, 6),
  point('groveSill', '旧哨棚地基', 'puzzle', 6, 5),
  point('groveHatch', '积叶暗门', 'object', 10, 6),
  point('groveEast', '东枝站', 'puzzle', -6, 2),
  point('groveLine', '双栏绳桩', 'puzzle', -2, 2),
  point('groveQing', '巡林人青禾', 'npc', 1.5, 2.5),
  point('groveFloor', '东枝底板', 'puzzle', -10, -1),
  point('groveHigh', '高索空篓', 'puzzle', -7, -5),
  point('groveLow', '低索托床', 'puzzle', -3, -3),
  point('groveRoll', '偏心轮', 'puzzle', 1, -5),
  point('groveLoad', '索台名牌', 'puzzle', 1, -1),
  point('groveRescue', '倒悬的运木架', 'puzzle', 5, 1),
  point('groveWard', '伤员棚', 'rest', 10, 1),
  point('grovePacks', '棚口药篓', 'object', 10, -3),
  point('groveTao', '陶匠老陶', 'npc', 6, -4),
  point('grovePost', '上哨所', 'puzzle', -3, -8),
  point('groveWater', '水边一号', 'puzzle', 1, -15),
  point('groveWheel', '车道二号', 'puzzle', 10, -14),
  point('groveStove', '风口三号', 'puzzle', 10, -10),
  point('grovePear', '矮梨树', 'object', 5, -14),
  point('groveListen', '北坡听音架', 'puzzle', -5, -14),
  point('groveCrown', '树冠平台', 'puzzle', -10, -8),
  point('groveCart', '邮车弯道', 'puzzle', 2, -9),
  point('groveBell', '停钟架', 'puzzle', 6, -9),
  point('groveRoad', '王城车道', 'exit', 10, -6),
  point('groveRelay', '树顶三铃', 'puzzle', -10, -14),
  point('groveCurtain', '铃索风帘', 'puzzle', -6, -10)
]

export const items: Item[] = [...GEAR.grove]

export const marks = ['groveWell', 'groveKiln', 'groveEast']
export const homes = ['groveWater', 'groveWheel', 'groveStove']
export const signs = ['groveRoot', 'groveFloor', 'groveInn']
export const openRoad = (s: GameState) => canVisitCapital(s) && landReady('capital')
export const allSigns = (s: GameState) => signs.every((id) => s.flags[id + 'Sign'])
export const allLetters = (s: GameState) => homes.every((id) => s.flags[id + 'Mail'])
export const hasClue = (s: GameState) => {
  switch (s.puzzle.groveTrail) {
    case 1:
      return marks.every((id) => s.flags[id + 'Mark']) && !!s.flags.grovePrint
    case 2:
      return !!s.flags.groveHammer
    case 3:
      return !!s.flags.groveTunnel
    default:
      return false
  }
}

export function visible(s: GameState, id: string) {
  if (!s.flags.ridgeOpen || s.party.length !== 4) return false
  const f = s.flags
  switch (id) {
    case 'groveGate':
    case 'groveInn':
    case 'groveRoot':
      return true
    case 'groveRoad':
      return openRoad(s)
    case 'grovePath':
      return !!f.groveHand && !f.groveChild
    case 'groveBark':
    case 'groveOak':
      return !!f.groveChild
    case 'groveCen':
      return !!f.groveBark && !f.groveRescue
    case 'groveShort':
    case 'groveLong':
      return !!f.groveList && !f.grovePounce
    case 'grovePounce':
      return !!(f.groveShort && f.groveLong && !f.grovePounce)
    case 'groveQing':
      return !!f.grovePounce && !f.groveRescue
    case 'groveTracks':
    case 'groveBirch':
      return !!f.grovePounce
    case 'groveWell':
    case 'groveEast':
      return s.puzzle.groveTrail === 1 && !f.groveLocated
    case 'groveKiln':
      return [1, 3].includes(s.puzzle.groveTrail) && !f.groveLocated
    case 'groveSill':
      return s.puzzle.groveTrail === 3 && !!f.groveAsh && !f.groveLocated
    case 'groveHatch':
      return s.puzzle.groveTrail === 3 && !!f.groveWindow && !f.groveLocated
    case 'groveLine':
      return !!s.puzzle.groveTrail
    case 'groveFloor':
      return !!f.groveLocated
    case 'groveWard':
      return !!f.groveRope
    case 'groveHigh':
    case 'groveLow':
    case 'groveRoll':
      return !!f.groveSafe && !f.groveRescue
    case 'groveLoad':
      return !!(f.groveHigh && f.groveLow) && !f.groveRescue
    case 'groveRescue':
      return !!(f.groveSisters && f.groveBed)
    case 'grovePacks':
    case 'groveTao':
      return !!f.groveRescue
    case 'grovePost':
      return !!f.groveLetters
    case 'groveWater':
    case 'groveWheel':
    case 'groveStove':
      return !!f.groveDry
    case 'grovePear':
      return !!f.groveKey
    case 'groveListen':
      return !!f.groveHome
    case 'groveCrown':
    case 'groveCart':
      return !!f.groveBearing
    case 'groveBell':
      return !!(f.grovePostTrial && f.groveCartTrial)
    case 'groveRelay':
      return !!f.relayGroveReady && (canRelay(s, 'grove') || !!s.journey?.relays.includes('grove'))
    case 'groveCurtain':
      return !!f.relayGroveLoose && !f.relayGroveLink && canRelay(s, 'grove')
    default:
      return false
  }
}

function target(text: string, ...ids: string[]) {
  return { text, ids }
}

function search(s: GameState) {
  const f = s.flags
  if (hasClue(s)) return target('比对三处动静，选定垂绳处', 'groveLine', 'groveBirch')
  switch (s.puzzle.groveTrail) {
    case 1: {
      const missing = marks.filter((id) => !f[id + 'Mark'])
      if (missing.length) return target('查三处刻痕的新旧和方向', ...missing, 'groveBirch')
      return target('查看东枝站上下两条退路', 'groveEast', 'groveBirch')
    }
    case 2:
      return target('请青禾垂下轻绳，改变回敲约定', 'groveLine', 'groveBirch')
    case 3:
      if (!f.groveAsh) return target('从炭窑灰里找旧棚的柱洞', 'groveKiln', 'groveBirch')
      if (!f.groveWindow) return target('在旧棚地基复原棚窗的视线', 'groveSill', 'groveBirch')
      return target('扒开窗框指向的积叶', 'groveHatch', 'groveBirch')
    default:
      return target('去桦林岔道分辨求救声', 'groveBirch')
  }
}

function relay(s: GameState) {
  const f = s.flags
  if (!f.relayGroveReady)
    return s.journey?.choices.grove === 'cart'
      ? target('树顶来信 · 到弯道请青禾停车取手索', 'groveCart')
      : target('树顶来信 · 在高平台找青禾', 'groveCrown')
  if (!f.relayGroveLoose) return target('请值守人松手，听树顶的三只铃', 'groveRelay')
  if (!f.relayGroveTest) return target('拉动风帘，再压绳比较三铃', 'groveCurtain')
  if (!f.relayGroveLink) return target('辨出空铃，摘掉代答的连杆', 'groveRelay')
  if (!f.relayGroveBattle) return target('守住软环，把铃索交到人手里', 'groveRelay')
  return target(s.journey?.relays.length ? '重读来信，替上一站补拍' : '照青禾的手势留出一拍', 'groveRelay')
}

export function objective(s: GameState): { text: string; ids: string[] } {
  const f = s.flags
  if (!f.groveHand) return target('循着木屑找树根下的小手', 'groveRoot')
  if (!f.groveChild) return target('让小栎指路，送他到换班亭', 'grovePath')
  if (!f.groveBark) return target('试刻往里和往外的两块树皮', 'groveBark')
  if (!f.groveList) return target('向岑叔问清求救声和人数', 'groveCen')
  if (!f.groveShort || !f.groveLong)
    return target('跟着一长一短两道爪痕走', ...['groveShort', 'groveLong'].filter((id) => !f[id]))
  if (!f.grovePounce) return target('从侧面看看悬枝上的猞猁', 'grovePounce')
  if (!f.groveLocated) return search(s)
  if (!f.groveSafe) return target('从东枝底板回应求救，救出失声的人', 'groveFloor')
  if (!f.groveHigh || !f.groveLow)
    return target('用木砖测出两道索的承重', ...['groveHigh', 'groveLow'].filter((id) => !f[id]))
  if (!f.groveSisters || !f.groveBed) return target('在索台按重量和攀扣能力分筐', 'groveLoad')
  if (!s.puzzle.groveBell) return target('给一筐挂肩铃，可先在偏心轮排练', 'groveRescue', 'groveRoll')
  if (!f.groveRescue) return target('开动运木架，送出四个人', 'groveRescue', 'groveRoll')
  if (!f.groveLetters) return target('回伤员棚，和岑叔清点人数', 'groveWard')
  if (!f.groveDry) return target('到上哨所晾开旧信', 'grovePost')
  if (!allLetters(s))
    return target('核对门牌，投递三封信', ...homes.filter((id) => !f[id + 'Mail']), 'grovePost')
  if (!f.groveKey) return target('陪岑叔敲响他自己的家门', 'groveWater')
  if (!f.groveHome) return target('读旧尺，替青禾解开压枝绳', 'grovePear')
  if (!f.groveBearing) return target('到北坡校准木耳，复测来声', 'groveListen')
  const trials = []
  if (!f.grovePostTrial) trials.push('groveCrown')
  if (!f.groveCartTrial) trials.push('groveCart')
  if (trials.length) return target('分别试一回哨钟和车钟', ...trials)
  if (!s.journey?.choices.grove) return target('在停钟架决定今夜谁来当班', 'groveBell')
  if (canRelay(s, 'grove')) return relay(s)
  return openRoad(s)
    ? target('循交点去王城，或回三路坡', 'groveRoad', 'groveGate')
    : target('回三路坡，循另一处来声走', 'groveGate')
}

export function quests(s: GameState) {
  const f = s.flags
  const j = s.journey
  const result = [
    {
      name: '林海 · 最后一班岗',
      text: j?.choices.grove
        ? '听音架指向西南。' + (j.choices.grove === 'post' ? '哨所夜夜有人值守。' : '车钟随邮车挨户接人。')
        : objective(s).text,
      done: !!j?.choices.grove
    }
  ]
  if (f.groveBark) result.push({ name: '手心里的路', text: '朝里两道浅凿 Ⅱ，朝外一道深凿 Ⅰ。', done: true })
  if (f.groveChild) {
    const left = signs.filter((id) => !f[id + 'Sign']).map((id) => points.find((p) => p.id === id)!.name)
    result.push({
      name: '矮一点的路',
      text: !f.groveSmall
        ? '回换班亭问小栎。'
        : left.length
          ? '蹲下贴路牌 · ' + left.join('、')
          : f.groveCape
            ? '孩子们自己带队回亭。'
            : '回亭找小栎领披肩。',
      done: !!f.groveCape
    })
  }
  if (s.puzzle.groveBell) {
    const bell = s.puzzle.groveBell === 1 ? '高' : '低'
    const round = s.battle?.field?.chime ?? s.puzzle.groveChime
    const event = round
      ? '第 ' + round + ' 轮青禾稳住了绳。'
      : f.groveRescue
        ? '一直没响。'
        : '首次擦伤时青禾会稳住绳。'
    result.push({ name: '倒悬的运木架', text: '肩铃在' + bell + '索。' + event, done: !!f.groveRescue })
  }
  if (f.groveRescue)
    result.push({
      name: '药篓里的石头',
      text: f.groveStone
        ? '老陶的泥鸟转起来了。'
        : f.groveWeight
          ? '把配重送回车道二号。'
          : f.grovePacks
            ? '用老陶的轮芯试一试。'
            : '去伤员棚口找两只药篓。',
      done: !!f.groveStone
    })
  if (f.groveHome) {
    result.push({
      name: '写着自己名字的信',
      text: '岑叔认回家门，想不起青禾第一声「师父」。她请他下班了。',
      done: true
    })
    result.push({
      name: '谁把树种歪了',
      text: f.grovePear ? '到树下接一只梨。' : '问岑叔哪根枝条该压低。',
      done: !!f.grovePear
    })
  }
  if (canRelay(s, 'grove') || j?.relays.includes('grove'))
    result.push({
      name: '树顶来信',
      text: j?.relays.includes('grove')
        ? j.relays[0] === 'grove'
          ? '高、低、空、低。第三格换手。'
          : '值守人拉紧软环，低铃回给了王城。'
        : relay(s).text,
      done: !!j?.relays.includes('grove')
    })
  return result
}
