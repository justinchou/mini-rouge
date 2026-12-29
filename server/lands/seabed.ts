import { POINTS, visible, type GameState, type Panel } from '../../shared/game'
import { levels, sluices } from '../../shared/lands/seabed'
import { check } from '../errors'
import { completeStory, show, travel } from '../journey'
import { add } from '../party'

const tapes = [
  ['随杆回响一下。', '三次深浅不同的起伏，中间空两格。', '敲下去的同格盖「平安」。'],
  ['跟着响两下。', '起伏不变，尾巴多了一小段换气。', '两次都同格盖章。'],
  ['停了。', '没人动手，底下还在起伏。', '旧波一到，又盖了章。']
]
const labels = ['敲一记', '第三格加敲一记', '拔掉发信杆']
const strips = ['甲', '乙', '丙']
const knobs: Record<string, string> = { seabedSea: 'drain', seabedGate: 'gate', seabedValve: 'flush' }
const use: Record<string, string> = { drain: '排海', gate: '开中闸', flush: '反冲' }
const inspect: Record<string, string> = {
  seabedSea: '西井泵淹了。排海门只连东槽，每次排一格。',
  seabedGate: '西井水压顶着横销。只有东槽空，横销竖直，西井才能送一格给东槽。',
  seabedValve: '止回阀上刻着「西井见底，借东槽一格水，从管尾冲泥」。'
}
function gauge(step: number) {
  const { east, west, air } = levels(step)
  return '东槽 ' + east + ' · 西井 ' + west + ' · 余气 ' + air + ' · 横销' + (east ? '斜' : '直')
}

function ask(s: GameState, id: string, text: string, options: Record<string, string>, step = 0) {
  show(s, id, POINTS[id].name, text, {
    kind: 'puzzle',
    canClose: true,
    step,
    choices: Object.entries(options).map(([id, label]) => ({ id, label }))
  })
}
function note(s: GameState, id: string, text: string) {
  show(s, 'seabedAside', POINTS[id].name, text)
}

function water(s: GameState, id: string, a: string) {
  const p = s.puzzle,
    f = s.flags,
    model = id === 'seabedModel'
  const current = model ? 'seabedPractice' : 'seabedStep'
  if (!model) {
    if (!f[id]) {
      if (a !== 'look') return ask(s, id, '满灯拿着竹片，让你顺着管子找找水路。', { look: '看活板与刻字' })
      f[id] = true
    }
    if (f.seabedClear) return note(s, id, '水都退了。细管尾端的泥塞落在玻璃廊里。')
    if (!f.seabedTide) return note(s, id, inspect[id] + '\n' + gauge(0))
    if (f.seabedDry) return note(s, id, '气囊已扁。回高处手泵拉回试验柄。')
  }
  if (a === 'reset') {
    p[current] = 0
    f.seabedPracticeClear = false
  }
  const step = p[current] || 0
  const { east, west, air } = levels(step)
  let help = ''
  if (a === 'side') {
    f.seabedModel = true
    help = east ? '右窗里，东槽水把横销斜顶在框上。' : '从右窗能看到横销垂直落下。'
  }
  if (air && (a === 'drain' || a === 'gate' || a === 'flush')) {
    if (a === 'drain' && !east) help = '东槽见底，排海门只吐出一点风。'
    else if (a === 'gate' && (!west || east))
      help = west ? '横销顶住门框。东槽还有水，西井推不开它。' : '西井已经空了。'
    else if (a === 'flush' && (west || !east)) help = west ? '西井没空，回水压着止回阀。' : '得留一格水冲管。'
    else {
      p[current] = step + 1
      help = a === 'gate' ? '西井送一格进东槽。' : '东槽退了一格，横销垂直落下。'
      if (air === 1) {
        const clear = a === 'flush'
        help = clear
          ? '最后一格水冲开泥塞，螺形纹从管尾露出来。'
          : '井里冒起一个长泡泡。气囊空了，细管还堵着。'
        if (model) f.seabedPracticeClear = clear
        else {
          f.seabedClear = clear
          f.seabedDry = !clear
          if (!clear) {
            p.seabedFailures = (p.seabedFailures || 0) + 1
            help += p.seabedFailures > 1 ? '满灯指着细管。「最后一格水留给它。」' : '满灯拉回试验柄。'
          }
        }
      }
      if (!model) return note(s, id, help + '\n' + gauge(p[current]))
    }
  }
  const now = p[current] || 0
  if (model) {
    const actions: Record<string, string> = now < 5 ? { ...use } : {}
    actions.side = '看右侧观察窗'
    actions.reset = '模型复位'
    const result = f.seabedPracticeClear ? '泥塞冲开了。' : '细管还堵着。'
    return ask(
      s,
      id,
      (help || (now === 5 ? result : '先用木珠试水。清空西井，借东槽最后一格冲管。')) +
        '\n模型 · ' +
        gauge(now),
      actions,
      now
    )
  }
  return ask(s, id, (help || inspect[id]) + '\n' + gauge(now), { [knobs[id]]: use[knobs[id]] + '一格' }, now)
}

function signals(s: GameState, id: string, a: string) {
  const f = s.flags,
    p = s.puzzle
  if (id === 'seabedLever') {
    if (a === 'tap') f.seabedTap = true
    if (!f.seabedTap) return ask(s, id, '台上铺着三条纸带。杆下的线断了，声响只在站里传。', { tap: '敲一记' })
    if (a === 'turn') p.seabedTick = (p.seabedTick || 0) + 1
    const tick = p.seabedTick || 0
    if (a === 'more') f.seabedMore = true
    if (a === 'off') f.seabedOff = true
    let index = f.seabedOff ? 2 : f.seabedMore ? 1 : 0
    if (a.startsWith('play')) index = Number(a.at(-1))
    const reply = strips.map((key, i) => key + ' · ' + tapes[index][i]).join('\n')
    if (f.seabedOff)
      return ask(
        s,
        id,
        labels[index] + '\n' + reply,
        { play0: '重看第一张', play1: '重看第二张', play2: '重看拔杆后' },
        index
      )
    if (f.seabedMore) return ask(s, id, reply, { off: '拔掉本地发信杆' }, 3)
    if (tick < 2) return ask(s, id, '第' + (tick + 1) + '格。' + reply, { turn: '手柄进一格' }, tick + 1)
    return ask(s, id, '第三格，铜杆下还有个浅坑。', { more: '在第三格加敲一记' }, 3)
  }

  const mute = ['seabedMuteA', 'seabedMuteB', 'seabedMuteC']
  if (a === 'a' || a === 'b' || a === 'c') {
    const key = mute['abc'.indexOf(a)]
    f[key] = !f[key]
  }
  if (a === 'stack') p.seabedUnder = ((p.seabedUnder || 0) + 1) % 3
  if (a === 'play') p.seabedReplay = ((p.seabedReplay ?? 2) + 1) % 3
  const index = p.seabedReplay ?? 2
  const under = p.seabedUnder || 0
  const choices: Record<string, string> = {}
  const lines = strips.map((_, i) => {
    const n = (under + i) % 3
    const muted = f[mute[n]]
    choices['abc'[n]] = (muted ? '松开' : '按住') + strips[n]
    return strips[n] + (muted ? ' · 已压住' : ' · ' + tapes[index][n])
  })
  if (f.seabedAlone)
    return note(s, id, '甲、丙压在镇纸下。乙的尾端向上挑，正是第五块牌上的螺纹。旧台能重看原来的三圈。')
  let hint = labels[index] + ' · 底层到上层'
  if (a === 'keep') {
    if (f.seabedMuteA && !f.seabedMuteB && f.seabedMuteC) {
      f.seabedAlone = true
      return note(s, id, '盖章和墙声都停了。纸带上露出螺形呼吸纹，和第五块牌一模一样。')
    }
    hint = f.seabedMuteB ? '细纹消失了。满灯把木鞋放回空处。' : '还有墙声或盖章压着细纹。只留一路。'
  }
  return ask(
    s,
    id,
    hint + '\n' + lines.join('\n'),
    { ...choices, stack: '换一条垫底', play: '重放下一圈', keep: '只留来路' },
    index
  )
}

function act(s: GameState, id: string, a: string) {
  check(visible(s, id), '先沿礁顶看清水位')
  const f = s.flags,
    p = s.puzzle,
    role = s.party[0].id
  switch (id) {
    case 'seabedBack':
      if (a === 'church') return travel(s, 'church', 'churchBack')
      return ask(s, id, '礁顶环道一直露在海面上。' + (f.seabedTide ? '闸门会停在现在的位置。' : ''), {
        church: '沿石脊回教堂'
      })
    case 'seabedLobby':
      if (s.journey?.evidence) return note(s, id, '四块脚印牌，留白的第五格。架上有五条干毛巾。')
      if (!f.seabedLobby && a !== 'walk')
        return ask(s, id, '石脊末端的屋子里，墙上挂着一排「未到」。', { walk: '四个人依次走进去' })
      f.seabedLobby = true
      return note(
        s,
        id,
        f.seabedWaiting
          ? '满灯把第五只木鞋摆正。'
          : '一、二、三、四……五。四人走过，五块牌翻到「已平安」。最后一块没有脚印，只有弯弯的螺形。'
      )
    case 'seabedMan':
      if (s.journey?.evidence) return note(s, id, '满灯倒掉木鞋里的水。「左脚刚刚好！」')
      if (!f.seabedMan) {
        if (a !== 'ask')
          return ask(s, id, '候潮员满灯拿着一片竹片，看了看你们的鞋。', { ask: '第五位客人呢？' })
        f.seabedMan = true
        return note(
          s,
          id,
          '「别客气，它一晚上报平安一百多次，就是不肯上来晾晾袜子。」满灯把第五块拨回去。才转身，它又翻了。'
        )
      }
      if (!f.seabedCards || !f.seabedShoe)
        return note(s, id, '「借你我的木鞋。哪块牌跟脚走，掀开底板就知道了。」')
      if (f.seabedBell)
        return note(
          s,
          id,
          f.seabedReed ? '「这一格还翻不翻？」满灯指着第五块牌。' : '「看清了？我的手还没碰到铃！」'
        )
      if (a !== 'ring') return ask(s, id, '满灯走到玻璃廊那头，高高抬起手。', { ring: '请她按试铃' })
      f.seabedBell = true
      return note(s, id, '手还在半空，第五块已经翻了。铃响以后，四块人牌一动没动。栏杆上夹着一张水位纸。')
    case 'seabedCards': {
      if (f.seabedCards) return note(s, id, '四块牌下各有一根直杆。脚踩下去，杆抬头，牌往后倒。')
      if (a) f[id + a] = true
      const options: Record<string, string> = {}
      for (const n of ['1', '2', '3', '4']) if (!f[id + n]) options[n] = '掀开第' + n + '块'
      if (Object.keys(options).length)
        return ask(s, id, (a ? '第' + a + '块，踏板推着连杆翻牌。' : '') + '木板下面有油光。', options)
      f.seabedCards = true
      return note(s, id, '四块底下都有连杆。最后一块旁边的木板也能抬起来。')
    }
    case 'seabedFifth':
      if (f.seabedWaiting) return note(s, id, '第五块朝后。铅笔写着「等候回话」，底下留了一格空白。')
      if (f.seabedReed) {
        if (a !== 'wait')
          return ask(
            s,
            id,
            (a === 'good' ? '「已平安」又压住了螺形纹。' : '前四块留在「客人到站」。') +
              '满灯问：「这一格还翻不翻？」',
            { good: '照旧报平安', wait: '把第五块翻到背面' }
          )
        f.seabedWaiting = true
        return note(s, id, '背面有几个浅浅的铅笔字。「等候回话。」满灯把信号线递过来，指向玻璃廊的空鼓。')
      }
      if (f.seabedShoe) return note(s, id, '踏板没有连杆，细铜管直通水下。')
      if (a === 'shoe') f.seabedStepOn = true
      if (!f.seabedStepOn) return ask(s, id, '螺形纹往下拐了一道弯。', { shoe: '用木鞋压住踏板' })
      if (a !== 'lift') return ask(s, id, '踏板落下，牌没动。', { lift: '掀开底板' })
      f.seabedShoe = true
      return note(s, id, '这里没有连杆！一根细铜管从牌底一直伸到水下。')
    case 'seabedGauge':
      if (!f.seabedGauge && a !== 'rub')
        return ask(s, id, '东槽和西井各有一道白水印，旧图写着「机井见底，铜管才肯吐水」。', {
          rub: '在栏杆上磨出三道刻度'
        })
      f.seabedGauge = true
      return note(
        s,
        id,
        (role === 'healer' ? '你隔栏看清水线，莉娅在袖口画下闸门。' : '') +
          '起初东槽余一，西井余二，共三格水。\n此刻 · ' +
          gauge(p.seabedStep || 0)
      )
    case 'seabedPump':
      if (!f.seabedPump) {
        if (a !== 'pull') return ask(s, id, '泵柄锈得厉害。', { pull: '拉一回空柄' })
        f.seabedPump = true
        return note(
          s,
          id,
          (role === 'hero' ? '你顶住手泵，诺尔探头看横销。' : '') +
            '泵套鼓起五格。满灯竖起五个指头。「水动才扣气。先看中闸、排海门和第五支管。」'
        )
      }
      if (f.seabedClear) return note(s, id, '气囊收得平整，水已从细管排出。')
      if (f.seabedDry) {
        if (!a)
          return ask(
            s,
            id,
            '泥塞还在。' + (p.seabedFailures > 1 ? '最后一格水留给细管。' : '可以从只剩两口气的地方接着试。'),
            { two: '回到第四步前', fill: '蓄满重新试' }
          )
        f.seabedDry = false
        p.seabedStep = a === 'two' ? 3 : 0
        return note(s, id, gauge(p.seabedStep))
      }
      if (f.seabedTide) return note(s, id, '水门锁在上一格。\n' + gauge(p.seabedStep))
      if (!sluices.every((key) => f[key]))
        return note(s, id, '先看中闸、排海门和第五支管。三处机关都在高台上。')
      if (!f.seabedModel) return note(s, id, '到模型的右侧观察窗，看横销什么时候落下。')
      if (a !== 'start')
        return ask(s, id, '让西井见底，再让水从细管冲出去。水动才耗气。\n' + gauge(0), {
          start: '开始这次退潮'
        })
      f.seabedTide = true
      p.seabedStep = 0
      return note(s, id, '泵套蓄满，三个手柄都能用。\n' + gauge(0))
    case 'seabedModel':
    case 'seabedSea':
    case 'seabedGate':
    case 'seabedValve':
      return water(s, id, a)
    case 'seabedEast':
    case 'seabedWell':
      return note(
        s,
        id,
        (id === 'seabedWell' ? '井底的旧泵已经锈死。' : '排海门在蓄槽下，右边是看横销的窗口。') +
          '\n' +
          gauge(p.seabedStep || 0)
      )
    case 'seabedLever':
    case 'seabedTracks':
      return signals(s, id, a)
    case 'seabedReed':
      if (f.seabedReed) return note(s, id, '隔声簧片已经取下，螺形纹末端还有一小缕波。')
      if (a === 'wait') f.seabedWave = true
      if (!f.seabedWave) return ask(s, id, '一圈到底，螺形还没有断。', { wait: '等下一圈' })
      if (a === 'press') p.seabedPress = (p.seabedPress || 0) + 1
      if (p.seabedPress !== 2)
        return ask(
          s,
          id,
          p.seabedPress
            ? '簧片翘起一角。下面还有一枚扣。'
            : '更远更小的一道振动从地底过来。每次都被平安章盖住。',
          { press: '按波纹末端' }
        )
      f.seabedReed = true
      add(s, 'seabedReed')
      return note(
        s,
        id,
        (role === 'mage'
          ? '你照透铜管弯头，米娅在另一面看见沉泥。'
          : role === 'ranger'
            ? '你探管，雷恩压住往上翘的板。'
            : '') + '隔声簧片弹进你手心。螺纹和候潮室第五块牌上的一模一样。'
      )
    case 'seabedDrum':
      if (s.journey?.evidence)
        return note(
          s,
          id,
          '空鼓上，螺形绕过牌轴，落在一条独立的沟里。' +
            (f.seabedShells ? '两行细小的脚印紧紧挨着，末尾是两只新壳。' : '')
        )
      if (a === 'cards' || a === 'drum') p.seabedWire = a === 'cards' ? 1 : 2
      if (a === 'crank' && p.seabedWire === 2) f.seabedSpiral = true
      if (!f.seabedSpiral) {
        const options: Record<string, string> = { cards: '接回牌轴', drum: '直连只读空鼓' }
        if (p.seabedWire) options.crank = '手摇一圈'
        return ask(
          s,
          id,
          (a === 'crank' ? '一圈全是平安章，换个接头试试。' : '线头在你手里。') +
            (p.seabedWire ? (p.seabedWire === 1 ? '现在接着牌轴。' : '现在直连空鼓。') : ''),
          options
        )
      }
      if (a !== 'record')
        return ask(s, id, '这一圈绕过翻牌器，螺形落进空鼓。满灯数着木鞋。「四位客人，四双鞋，还有一位……」', {
          record: '「还在路上。」把这一圈记下'
        })
      completeStory(s, 'tide')
      return note(
        s,
        id,
        '满灯扶正第五只木鞋，倒掉里面的水。「那我先借它穿一会儿。我左脚那只漏。」你把这一圈和隔声簧片画进手记。'
      )
    case 'seabedDish':
      if (f.seabedShade) return note(s, id, '浅碟放在井边阴影里，水面轻轻荡着。')
      if (a === 'fill') f.seabedDish = true
      if (!f.seabedDish) return ask(s, id, '西井两只寄居蟹挤在窄缝里。有只浅碟。', { fill: '盛一碟水' })
      if (a !== 'shade')
        return ask(s, id, a === 'sun' ? '水太烫，两只蟹缩进了壳。' : '碟边能搁一只空壳。', {
          sun: '放到日光下',
          shade: '放到阴处'
        })
      f.seabedShade = true
      return note(s, id, '大蟹挡在小蟹前头。两副钳子一宽一窄，各自在碟边敲了一下。')
    case 'seabedShells':
      if (f.seabedShells) return note(s, id, '两只新壳已经爬到玻璃廊，湿湿的脚印排成两行。')
      if (a === 'large5') f.seabedLarge = true
      if (!f.seabedLarge)
        return ask(
          s,
          id,
          (a === 'small3' ? '前面堵着大蟹，小蟹钻不过来。' : a ? '大蟹用钳子把壳推了回来。' : '') +
            '大蟹宽五孔，小蟹宽三孔。',
          { small3: '给小蟹三孔壳', large3: '给大蟹三孔壳', large5: '给大蟹五孔壳' }
        )
      if (a !== 'small3')
        return ask(s, id, a === 'small5' ? '小蟹摇了两下，壳掉了。' : '大蟹挪开，空出了半个碟子。', {
          small5: '给小蟹五孔壳',
          small3: '给小蟹三孔壳'
        })
      f.seabedShells = true
      return note(s, id, '两副新壳挨在一起，慢慢往玻璃廊挪。')
  }
}

export function enter(s: GameState, id: string) {
  act(s, id, '')
}
export function advancePanel(s: GameState, p: Panel, choice: string) {
  if (choice) act(s, p.point, choice)
}
