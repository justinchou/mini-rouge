import { ACTIONS, OBJECTIVES, skillCost, type ExtraFightId } from './balance'
import type { GameState, Move, Role, Skill } from './game'

// 只保存回合间仍有效的现场信息。战前约定、装备和工具位置随存档保留，重试时重建现场。
export type Field = {
  id: ExtraFightId
  progress: number
  goal: number
  misses: number
  limit: number
  threat: string
  status: string
  note: string
  seen?: boolean
  used?: boolean
  pull?: number
  ally?: boolean
  paper?: boolean
  interrupted?: boolean
  exposed?: boolean
  lamp?: boolean
  loose?: boolean
  bow?: boolean
  stern?: boolean
  high?: number
  low?: number
  chime?: number
  stakes?: number[]
  shadeUsed?: boolean
  forked?: boolean
  last?: Role
  stage?: number
}

export function orderFor(s: GameState, moves: Move[], role: Role) {
  return moves.find((m) => m.actor === role || partnerOf(s, m) === role)
}

function partnerOf(s: GameState, move: Move) {
  if (!s.battle?.field) return
  const action = move.skill === 'steady' ? ACTIONS.steady : move.skill === 'mist' ? ACTIONS.mist : null
  if (action?.actor === move.actor) return action.partner
}

// 两人共享一条指令，不依赖发起者和搭档的行动先后。
export function assignMove(s: GameState, moves: Move[], actor: Role, move?: Move) {
  const old = orderFor(s, moves, actor)
  const partner = move && partnerOf(s, move)
  const other = partner && orderFor(s, moves, partner)
  const next = moves.filter((m) => m !== old && m !== other)
  if (move) next.push(move)
  return next
}

export function traction(moves: Move[]) {
  return moves.reduce(
    (n, m) => n + (m.skill === 'pull' ? 1 : ['towArrow', 'steady'].includes(m.skill) ? 2 : 0),
    0
  )
}

export function planHint(s: GameState, moves: Move[]) {
  const f = s.battle?.field
  if (!f) return ''
  if (f.id === 'ridgeEscort') {
    const total = (f.pull || 0) + traction(moves) + Number(!!f.ally)
    const n = moves.filter((m) => ['steady', 'clamp'].includes(m.skill)).length
    const blocked = ['收桥', '横风'].includes(f.threat) && !n
    const tool = blocked && s.flags.ridgeRatchet && !f.used
    const max = OBJECTIVES.ridgeEscort.pull
    const result = blocked && !tool ? '预计受阻' : total >= max ? '预计前进' : '牵引不足'
    return [
      '牵引 ' + Math.min(total, max) + '/' + max + (total > max ? '（溢出 ' + (total - max) + '）' : ''),
      n > 1 ? '卡盘重复' : n ? '已卡盘' : tool ? '将用棘齿轮' : '未卡盘',
      result
    ].join(' · ')
  }
  const ids = moves.map((m) => m.skill)
  for (const group of [
    ['steady', 'haul', 'stake'],
    ['ring', 'towArrow'],
    ['mirror', 'mist']
  ])
    if (ids.filter((id) => group.includes(id)).length > 1) return '同一轮只能推进一次，将按阵型顺序结算'
  const duplicates = moves.find(
    (m, i) => ids.indexOf(m.skill) < i && extraSkills(s, m.actor).some((a) => a.id === m.skill)
  )
  return duplicates ? '重复操作同一机关只生效一次' : ''
}

type Options = [string, string][]
export const snowFlags: Options = [
  ['short', '短三角旗'],
  ['double', '双尾方旗'],
  ['long', '长窄旗']
]
export const relaySteps: Options = [
  ['tail', '固定索尾'],
  ['loop', '送上软环'],
  ['reel', '请青禾收绳'],
  ['pass', '交给值守人']
]
export const stakes: Options = [
  ['west', '西背'],
  ['north', '北角'],
  ['south', '南角']
]
export const windIndex = (round: number) => (round - 1) % OBJECTIVES.saltWind.wind.length
export function extraSkills(s: GameState, role: Role): Skill[] {
  const b = s.battle
  const f = b?.field
  const actor = s.party.find((a) => a.id === role && a.hp > 0)
  if (!b || !f || !actor || b.defeated) return []
  const result: Skill[] = []
  const add = (id: string, name: string, description: string, options: Options = [[id, name]]) => {
    if (options.length === 0) return
    const targets = options.map(([id, name]) => ({ id, name }))
    result.push({ id, name, description, targets, cost: 0, objective: true })
  }
  const combo = (id: keyof typeof ACTIONS, description: string, options?: Options) => {
    const spec = ACTIONS[id]
    if (spec.actor !== role || options?.length === 0) return
    if (
      (id === 'steady' && !s.flags.ridgeAnchor) ||
      (id === 'towArrow' && !s.flags.ridgeArrow) ||
      (id === 'mist' && !s.flags.harborMist)
    )
      return
    const partner = 'partner' in spec ? spec.partner : undefined
    const mate = s.party.find((a) => a.id === partner)
    if (partner && !mate) return
    add(id, spec.name, description, options)
    const k = result[result.length - 1]
    k.cost = skillCost(actor, id, spec.cost)
    if (partner) k.partner = partner
    if (mate && !mate.hp) k.disabled = mate.name + '已倒下'
    if (actor.mp < k.cost) k.disabled = '魔力不足'
  }

  switch (f.id) {
    case 'capitalLock':
      if (f.progress < f.goal) add('drain', '开左闸', '把水放入空蓄池，每轮最多排一格。')
      else add('tow', '请渡工拖艇', '水位保持在零，才能拖上干阶。')
      if (f.threat === '反压') {
        add('upper', '扳上阀', '与下阀一起扳动，解除反压。')
        add('lower', '扳下阀', '与上阀一起扳动，解除反压。')
        if (s.flags.capitalPressure) add('borrow', '借压', '低孔水流能顶开上阀，一人解除反压。')
      }
      if (f.threat === '回灌') add('plug', '塞右管', '挡住回灌，避免水位回升和撞船。')
      break
    case 'capitalEcho':
      if (!f.seen) add('inspect', '看齿模', '看清手印的凹槽，下一轮可摘带。')
      else if (f.progress === 0) {
        if (!f.forked) {
          add('prop', '撑杆', '撑起上传动杆，另一人同轮摘下共带。')
          combo('steady', '与游侠合力撑杆、摘带。')
          if (s.party.filter((p) => p.hp).length === 1)
            add('slot', '卡入石槽', '撑杆留在槽内，下轮可独自摘带。')
        }
        add('detach', '摘共带', f.forked ? '撑杆已卡牢，可以摘带。' : '同伴撑杆时摘下共带。')
      } else if (f.progress === 1) add('lockAxis', '锁下轴', '阻断抢印和重新张紧。')
      else if (f.progress === 2) add('crank', '手摇上轴', '送出空白片，下轮看回片。')
      else {
        add('wait', '让纸再走一格', '等一枚亲手压上的印子。')
        add('fake', '替他盖好', '用旧印模补满纸上留下的窄坑。')
      }
      if (f.threat === '抢印') add('mold', '压模', '阻止下轴抢印废片。')
      if (f.threat === '重新张紧') add('relax', '松张轮', '阻止机器把刚刚摘下的共带重新挂回。')
      break
    case 'outpostLamp':
      if (f.progress < f.goal)
        add('flag', '换手接灯', '选择适合这岗高度的旗，不能连续两岗由同一人接灯。', snowFlags)
      else add('badge', '递交班牌', '请另一名队员护灯，亲手把牌交还给阿榆。')
      if (f.threat === '风') add('block', '背风挡灯', '挡住风口的横风。')
      if (f.threat === '雪') add('shovel', '扫轨', '扫掉滑轨上的积雪。')
      if (f.threat === '结冰') add('warm', '暖扣', '融开冰锁。')
      break
    case 'relayGroveBattle': {
      const [step, name] = relaySteps[f.stage!]
      add(step, name, '每一轮只能交接一步，先保护正在移动的软环。')
      if (f.threat === '割缆') add('pad', '垫木护缆', '把木垫塞到绳下。')
      if (f.threat === '摆钩') add('deflect', '挡钩', '挡住摆钩，护住前排和软环。')
      break
    }
    case 'harborCrab':
      if (f.threat === '卷帆') add('cutSail', '打断卷帆', '用短桨挑开缆绳，让下次绷索落空。')
      else if (!f.interrupted) add('slacken', '放绳', '松开缆盘，救下被拉住的队员。')
      break
    case 'grovePounce':
      if (f.threat === '蓄跳') add('branch', '击落悬枝', '提前摇落猞猁，下轮无法飞扑。')
      break
    case 'saltHerd':
      if (f.threat === '直冲') add('lure', '牵制', '从侧面引开驮兽，护住整列队员。')
      break
    case 'harborTow': {
      if (!f.seen) {
        if (f.lamp)
          add('mirror', '请阿澜转镜', '照定真船后，下轮可系缆环。', [
            ['east', '照东槽'],
            ['west', '照西礁']
          ])
        else add('lamp', '举灯', '举起手灯，下一轮请阿澜转镜。')
        combo('mist', '与魔法师合力照定东槽，当轮放松横缆。')
      }
      if (!f.loose) add('loosen', '放逆缆', '持续松缆，回卷会收紧横缆。')
      if (f.seen && f.loose && f.progress < f.goal) {
        const rings: Options = []
        if (!f.bow) rings.push(['bow', '套首环'])
        if (!f.stern) rings.push(['stern', '套尾环'])
        add('ring', '套缆环', '每轮只能系住一端，系好就能挡住该端的浪。', rings)
        combo(
          'towArrow',
          '射向受浪端的缆环，套环并消浪。',
          rings.filter(([id]) => id === waveEnd(f.threat))
        )
      }
      if (waveEnd(f.threat)) add('rail', '压舷', '稳住受浪的一端，避免撞礁。')
      if (f.threat === '回卷') add('pawl', '别住棘轮', '防止浮标本轮收回横缆。')
      if (f.progress === f.goal) add('dock', '靠泊', '靠泊时横缆必须仍然松开。')
      break
    }
    case 'groveRescue': {
      const lines: Options = []
      if (f.high! < OBJECTIVES.groveRescue.steps) lines.push(['high', '高索 · 采药姐妹'])
      if (f.low! < OBJECTIVES.groveRescue.steps)
        lines.push(['low', f.progress === 2 ? '低索 · 老陶' : '低索 · 炭工'])
      add('haul', '收索', '两索共用一次行程，收一格。', lines)
      add('brace', '扶索', '本轮保护一条索上的乘客。', lines)
      combo('steady', '与游侠合力收一格，同时护住该索。', lines)
      if (f.threat === '锁轮') add('cog', '拨齿', '松开棘轮，本轮可以收索。')
      break
    }
    case 'saltWind': {
      const loose = stakes.filter((_, i) => !f.stakes![i])
      add(
        'hammer',
        '落锤',
        '锁定一根上轮就位的桩，风吹不动。',
        stakes.filter((_, i) => f.stakes![i] === 1)
      )
      add('stake', '扶桩', '每轮扶一根松桩，下轮可落锤。', loose)
      combo('steady', '与游侠扶起一根松桩，同时压脚。', loose)
      if (f.progress < f.goal) add('foot', '压脚', '压住本轮迎风一桩。', [stakes[windIndex(b.round)]])
      if (f.threat.includes('沙袭')) add('shade', '护灯', '合上灯罩挡沙。')
      if (f.progress === f.goal) {
        add('lift', '掀外帘', '请朔托梁或把梁架在叉口后掀帘。')
        if (!f.forked) {
          add('beam', '请朔托梁', '与掀帘者配合，本轮打开入口。')
          if (s.party.filter((p) => p.hp).length === 1) add('fork', '架进叉口', '固定横梁，下轮独自掀帘。')
        }
      }
      break
    }
    case 'ridgeRivets': {
      add('press', '压板', '固定一块桥板，每轮上限一块。第三块钉好立即完工。')
      const machine = b.enemies[(b.round - 1) % 2]
      if (machine.hp) add('lever', '压住拨杆', '挡住这台机器本轮的拔板。', [[machine.id, machine.name]])
      break
    }
    case 'ridgeEscort':
      add('pull', '拉索', '牵引增加一点，每段最多两点。')
      add('clamp', '卡盘', '挡住本轮收桥或横风，重复卡盘无额外效果。')
      combo('towArrow', '牵引增加两点。')
      combo('steady', '与游侠各占一格，同时卡盘与牵引两点。')
      if (!f.ally) {
        if (f.seen || s.flags.ridgeSignal) add('bell', '摇铃', '下一轮石伯回铃，铜卫每轮接应一点牵引。')
        else add('observe', '观察旗语', '看清石伯的信号，下一轮能摇铃。')
      }
      break
  }
  return result
}

export function waveEnd(threat: string) {
  return threat === '首浪' ? 'bow' : threat === '尾浪' ? 'stern' : undefined
}
