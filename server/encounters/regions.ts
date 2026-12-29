import { FIGHTS, OBJECTIVES, threatAt } from '../../shared/balance'
import { stakes, waveEnd, windIndex } from '../../shared/combat'
import { battleOrder, frontCount } from '../../shared/formation'
import type { Round, Scene } from './round'

function column(r: Scene) {
  const order = battleOrder(r.s)
  const width = frontCount(order.length)
  const left = Math.floor((r.b.round - 1) / 2) % width
  const pair = order.filter((p, i) => i % width === left && p.hp)
  return pair.length ? pair : r.alive
}

const steps = OBJECTIVES.groveRescue.steps
const location = ['起台', '悬中', '到棚']

export function forecastRegion(r: Scene) {
  const {
    b,
    f,
    s,
    phase,
    enemies: [e, wheel]
  } = r
  const hint = FIGHTS[b.id].hint
  const turn = Math.floor((b.round - 1) / 2)
  switch (f.id) {
    case 'harborCrab':
    case 'grovePounce': {
      const crab = f.id === 'harborCrab'
      const ready = b.round % 2 === 1
      const who = r.pick(crab ? r.alive : r.back, turn)
      if (f.interrupted && !ready) {
        r.mark(e, crab ? '绳圈落空' : '跌落枝头', '侧腹')
        r.describe(crab ? '张帆 · 侧腹露出' : '落地 · 套环露出', '趁机进攻，这一轮物理攻击穿甲。', '失衡')
      } else {
        r.mark(e, phase, who, !ready)
        r.describe((ready ? '盯住了' : '扑向') + who.name + (f.exposed ? ' · 侧腹露出' : ''), hint)
      }
      break
    }
    case 'saltHerd': {
      const victims = column(r)
      r.mark(e, phase, phase === '直冲' ? victims.map((p) => p.name).join('、') : '幼兽')
      r.describe(f.exposed ? '侧腹松甲 · 物理攻击穿甲' : '盐甲合拢', hint)
      break
    }
    case 'harborTow': {
      const threat = phase !== '回卷' ? phase : !e.hp ? '卷轴已停' : f.arrowPin ? '箭索已卡住回卷' : phase
      r.mark(
        e,
        threat,
        phase === '飞钩' ? r.pick() : phase === '回卷' ? '横缆' : phase === '首浪' ? '船首' : '船尾'
      )
      const signal = f.seen ? '已照定' : f.lamp ? '灯已举起' : '灯号待辨'
      const status =
        signal +
        ' · 横缆' +
        (f.loose ? '松' : '紧') +
        ' · 首' +
        (f.bow ? '已系' : '待系') +
        ' 尾' +
        (f.stern ? '已系' : '待系') +
        ' · 撞礁 ' +
        f.misses +
        '/' +
        f.limit
      const guide = !f.seen
        ? f.lamp
          ? '请阿澜转镜照定真船。'
          : '先举灯，下轮再转镜。'
        : !f.loose
          ? '先放逆缆。'
          : f.progress === f.goal
            ? '已套齐，横缆松时可靠泊。'
            : '一轮可套一环。'
      const guard = !e.hp
        ? '卷轴已停。'
        : f.arrowPin
          ? '箭索能挡下次回卷。'
          : f.progress === f.goal
            ? '回卷时别住棘轮。'
            : '回卷时别住棘轮，或提前用牵引箭套受浪端。'
      r.describe(status, guide + (f.progress === f.goal ? '' : '浪打未系端时压舷。') + guard, threat)
      break
    }
    case 'groveRescue': {
      f.high ??= 0
      f.low ??= 0
      const jam = phase === '锁轮'
      const threat = (jam ? wheel : e).hp ? phase : jam ? '夹爪已拆' : '木屑落下'
      r.mark(e, jam ? '等待' : phase, jam ? '索台' : phase === '高扫' ? '高索' : '低索')
      r.mark(wheel, jam ? phase : '转动', '共用收索轮')
      const bell = s.puzzle.groveBell
      const chime = f.chime
        ? '第' + f.chime + '轮肩铃已响'
        : bell
          ? '肩铃在' + (bell === 1 ? '高' : '低') + '索'
          : ''
      const status = [
        '高索 ' + location[f.high],
        (f.progress === 2 ? '老陶 ' : '低索 ') + location[f.low],
        '到棚 ' + f.progress + '/' + f.goal,
        '擦伤 ' + f.misses + '/' + f.limit,
        chime
      ]
        .filter(Boolean)
        .join(' · ')
      const next = threatAt(f.id, b.round + 1, f.progress === 2)
      const extra = s.flags.grovePractice
        ? ' 下轮预告 ' + ((next === '锁轮' ? wheel : e).hp ? next : '停机') + '。'
        : ''
      r.describe(status, (f.progress === 2 ? '老陶已坐进低筐，摆臂会连续低扫！' : hint) + extra, threat)
      break
    }
    case 'saltWind': {
      f.stakes ??= [0, 0, 0]
      const wind = OBJECTIVES.saltWind.wind[windIndex(b.round)] + '风'
      const threat = wind + (e.hp ? ' · ' + phase : '')
      r.mark(e, phase, phase === '钳击' ? r.pick(r.front, turn) : '灯罩')
      const states = stakes.map(([, name], i) => name + ['松', '就位', '锁定'][f.stakes![i]])
      const helpers = [
        s.flags.saltLamp && !f.shadeUsed ? '老兽护灯' : '',
        s.puzzle.saltBrace && !f.used ? '朔守' + stakes[s.puzzle.saltBrace - 1][1] : ''
      ].filter(Boolean)
      const status = [...states, f.misses ? '灯罩裂一面' : '灯罩完整', ...helpers].join(' · ')
      r.describe(
        status,
        f.progress === f.goal
          ? f.forked
            ? '梁已架稳，可以独自掀帘。'
            : '请朔托梁，另一人同时掀帘。'
          : '迎风就位的桩须压脚。下轮再落锤，沙来时护灯。',
        threat
      )
      break
    }
  }
}

function wild(r: Round) {
  const {
    f,
    phase,
    enemies: [e]
  } = r
  if (!e.hp) return true
  const crab = f.id === 'harborCrab'
  if (f.id === 'saltHerd') {
    if (phase === '直冲') {
      const herd = column(r)
      const lure = r.action('lure')
      if (!lure) r.strike(e, 'rush', herd)
      f.exposed = !!lure || r.events.some((ev) => ev.skill === 'rush' && ev.guarded)
      if (f.exposed) r.note('rush', '驮兽转了个弯，侧腹的盐甲松了。')
    } else {
      f.exposed = false
      r.note('shelter', '老兽低下头，把幼兽藏进腹下。')
    }
  } else if (phase === '卷帆' || phase === '蓄跳') {
    f.interrupted = !!r.action(crab ? 'cutSail' : 'branch')
    f.exposed = crab || f.interrupted
    r.note(
      crab ? 'furl' : 'crouch',
      f.interrupted
        ? crab
          ? '绳圈被挑开了。'
          : '猎套挂住悬枝，猞猁跌落。'
        : crab
          ? '帆张开了，小心下轮绷索。'
          : '它蜷起后腿，盯着后排。'
    )
  } else {
    if (!f.interrupted && !r.action('slacken')) r.strike(e, crab ? 'taut' : 'pounce')
    else r.note(crab ? 'taut' : 'pounce', crab ? '缆盘空转，绳子没能拉紧。' : '落地的猞猁扑了个空。')
    f.exposed = false
    f.interrupted = false
  }
  return false
}

function harbor(r: Round) {
  const {
    f,
    phase,
    enemies: [e]
  } = r
  if (r.action('lamp')) f.lamp = true
  const mirror = r.action('mirror', 'mist')
  if (mirror) {
    f.seen = mirror.target === 'east' || mirror.skill === 'mist'
    if (!f.seen) r.note('mirror', '西礁只有一只空浮标。灯仍举着。')
  }
  if (r.action('loosen') || mirror?.skill === 'mist') f.loose = true
  const ring = r.action('ring', 'towArrow')
  if (ring) {
    if (ring.target === 'bow') f.bow = true
    else f.stern = true
    f.progress++
    if (ring.skill === 'towArrow' && e.hp) {
      f.arrowPin = true
      r.note('towArrow', '箭索穿过棘轮，能挡下一次回卷。')
    }
  }
  const end = waveEnd(phase)
  if (phase === '飞钩') r.strike(e, 'hook')
  else if (end) {
    const wave = end === 'bow' ? 'bowWave' : 'sternWave'
    if (!f[end] && !r.action('rail')) r.miss(wave, phase + '撞礁')
    else r.blocked(wave)
  } else if (phase === '回卷' && e.hp && f.arrowPin) {
    f.arrowPin = false
    r.note('rewind', '箭索挡住了回卷，随即松开。', e, true)
  } else if (phase === '回卷' && e.hp && !r.action('pawl')) {
    f.loose = false
    r.note('rewind', '横缆重新绷紧了，已系好的缆环仍在。')
  } else if (phase === '回卷' && e.hp) r.blocked('rewind')
  return !!(r.action('dock') && f.loose)
}

function grove(r: Round) {
  const {
    s,
    b,
    f,
    phase,
    enemies: [arm, wheel]
  } = r
  const movement = r.action('haul', 'steady')
  const locked = phase === '锁轮' && wheel.hp && !r.action('cog')
  if (phase === '锁轮' && wheel.hp && !locked) r.blocked('jam', wheel)
  if (locked) r.note('jam', '索轮咬住绳，两筐停在原处。', wheel)
  else if (movement) {
    const line = movement.target === 'high' ? 'high' : 'low'
    f[line] = f[line]! + 1
    if (f[line] === steps) {
      f.progress++
      r.note('haul', (f.progress === 3 ? '老陶' : line === 'high' ? '采药姐妹' : '炭工') + '到棚了。')
    }
  }
  if (phase !== '锁轮' && arm.hp) {
    const high = phase === '高扫'
    const side = high ? 'high' : 'low'
    const braced =
      r.moves.some((m) => m.skill === 'brace' && m.target === side) ||
      (movement?.skill === 'steady' && movement.target === side)
    const sweep = high ? 'highSweep' : 'lowSweep'
    if (f[side]! < steps && !braced) {
      if (!f.chime && s.puzzle.groveBell === (high ? 1 : 2)) {
        f.chime = b.round
        r.note('chime', '肩铃响，青禾替你稳住了这筐。')
      } else r.miss(sweep, phase + '擦伤了绳')
    } else if (braced) r.blocked(sweep)
    else r.note(sweep, '摆臂扫过空索。')
  }
  if (f.progress === 2 && f.low === steps) {
    f.low = 0
    r.note('haul', '总闸松了！老陶接过低筐，摆臂从下轮起只扫低索。')
  }
  return f.progress === f.goal
}

function salt(r: Round) {
  const {
    s,
    b,
    f,
    phase,
    enemies: [e]
  } = r
  const poles = f.stakes!
  const wind = windIndex(b.round)
  const hammer = r.action('hammer')
  const stake = r.action('stake', 'steady')
  if (hammer) {
    poles[stakes.findIndex(([id]) => id === hammer.target)] = 2
    f.progress++
  }
  if (stake) poles[stakes.findIndex(([id]) => id === stake.target)] = 1
  if (phase === '钳击') r.strike(e, 'claw')
  else if (e.hp) {
    if (s.flags.saltLamp && !f.shadeUsed) {
      f.shadeUsed = true
      r.note('sand', '老兽侧过身子，挡住了第一阵砂。')
    } else if (!r.action('shade')) r.miss('sand', '沙袭撞裂灯罩')
    else r.blocked('sand')
  }
  if (
    poles[wind] === 1 &&
    !r.action('foot') &&
    !(stake?.skill === 'steady' && stake.target === stakes[wind][0])
  ) {
    if (!f.used && s.puzzle.saltBrace === wind + 1) {
      f.used = true
      r.note('wind', '朔踩住了' + stakes[wind][1] + '桩。')
    } else {
      poles[wind] = 0
      r.note('wind', stakes[wind][1] + '桩被掀起来了。')
    }
  }
  if (r.action('fork')) f.forked = true
  if (!r.action('lift')) return false
  if (f.forked || r.action('beam')) return true
  r.note('lift', '帘角掀了一下，还需要人托住横梁。')
  return false
}

export function resolveRegion(r: Round) {
  switch (r.f.id) {
    case 'harborCrab':
    case 'grovePounce':
    case 'saltHerd':
      return wild(r)
    case 'harborTow':
      return harbor(r)
    case 'groveRescue':
      return grove(r)
    case 'saltWind':
      return salt(r)
    default:
      throw new Error('未知的地区战斗')
  }
}
