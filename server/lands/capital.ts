import type { GameState, Panel } from '../../shared/game'
import { WEDGE } from '../../shared/balance'
import {
  availableEndings,
  CORE_NAMES,
  DECISION_NAMES,
  ENDING_NAMES,
  type Ending,
  type Region
} from '../../shared/journey'
import {
  boxes,
  firstClue,
  lines,
  oldRoom,
  objective,
  places,
  visible,
  windows
} from '../../shared/lands/capital'
import { landReady } from '../../shared/lands'
import { roleName } from '../../shared/roles'
import { begin } from '../battle'
import { ApiError, check } from '../errors'
import { assignCore, beginFinale, checkpoint, readRecord, show, travel } from '../journey'
import { add, rest } from '../party'

type Options = Record<string, string>

function ask(s: GameState, point: string, title: string, text: string, options: Options, step = 0) {
  show(s, point, title, text, {
    kind: 'puzzle',
    canClose: true,
    step,
    choices: Object.entries(options).map(([id, label]) => ({ id, label }))
  })
}

function note(s: GameState, title: string, text: string) {
  show(s, 'capitalAside', title, text)
}

function onLine(r: Region, x: number, y: number) {
  const line = lines[r]
  return (x - line.x) * line.dy === (y - line.y) * line.dx
}

const probes = {
  harbor: { grove: '镜光穿过一层层叶缝，停在两道小小的凿痕上。', salt: '镜片映出盐圈缺口，往里有两个柱洞。' },
  grove: {
    harbor: '树根背面有双凿，摸到里面一道窄窄的反光槽。',
    salt: '循着两道刻痕，找到了倒塌的井架。土里还留着柱洞。'
  },
  salt: {
    harbor: '把反光片支在柱洞上，盐圈缺口正好让出一道光路。',
    grove: '两根木柱嵌进老洞，抬起横梁，露出两道深深的凿痕。'
  }
}
function well(s: GameState, id: string, a: string) {
  const f = s.flags,
    p = s.puzzle,
    regions = s.journey!.regions
  const [first, second, third] = regions
  const paths = regions.map((r) => {
    const l = lines[r]
    return l.name + '（' + l.x + '，' + l.y + '）朝' + l.direction
  })
  if (f.capitalWell) {
    if (third && !f.capitalThird) {
      if (a === third) {
        f.capitalThird = true
        return note(s, '迟到的方向线', paths[2] + '。三把尺一齐映亮了第三列第三行。井口的旧字更清楚了。')
      }
      return ask(s, id, '井盖背面', '留在这里的两把尺都没挪过。', {
        [third]: '补铺' + lines[third].name + '的直尺'
      })
    }
    return note(s, '排洪井', paths.join('、') + '。第三列第三行，水落三尺见旧城。')
  }
  if (a === 'map') f.capitalMap = true
  if (!f.capitalMap)
    return ask(s, id, '地图上没有的井', '车夫说这岭上没有王城。荒草下露出半圈铁箍，上面恰好能放下旧图。', {
      map: '拿井盖压平旧图'
    })
  const tools: Options = {}
  for (const r of regions.slice(0, 2)) tools[r] = lines[r].name + ' · ' + lines[r].tool
  if (a === first && !f.capitalGrid) {
    f.capitalGrid = true
    a = ''
  }
  if (!f.capitalGrid)
    return ask(
      s,
      id,
      '找栅格',
      (a === second ? '封泥没松。先用第一站的办法。' : '井盖的机关要沿来路依次解开。') +
        '第一站是' +
        lines[first].name +
        '。',
      tools
    )
  if (a === second) f.capitalSight = true
  if (!f.capitalSight) {
    const marks: Partial<Record<Region, string>> = probes[first]
    return ask(s, id, '再试另一头', marks[second] + (a ? '这边已经对齐了。' : ''), tools)
  }
  const clue = firstClue(regions)
  const lit =
    clue === 'capitalKeeper'
      ? '旧灯从叶下亮起。'
      : clue === 'capitalLetter'
        ? '光点落在水尺上。'
        : '绳梯垂到井下。'
  const grid = '左下起，列向东、行向北，各五格。' + paths.slice(0, 2).join('，') + '。'
  if (a.startsWith('col')) p.capitalColumn = Number(a.at(-1))
  if (a === 'again') delete p.capitalColumn
  let error = ''
  if (a.startsWith('row')) {
    const col = p.capitalColumn,
      row = Number(a.at(-1))
    const missed = regions.slice(0, 2).find((r) => !onLine(r, col, row))
    if (missed) {
      error = lines[missed].name + '的线没经过第' + col + '列第' + row + '行。'
      delete p.capitalColumn
    } else f.capitalCross = true
  }
  if (!f.capitalCross) {
    const col = p.capitalColumn
    const choices: Options = {}
    for (let i = 1; i <= 5; i++) choices[(col ? 'row' : 'col') + i] = '第' + i + (col ? '行' : '列')
    if (col) choices.again = '重放两把尺'
    return ask(s, id, col ? '第' + col + '列 · 选行' : '两把尺 · 选列', (error || lit) + grid, choices)
  }
  if (a === 'peel') f.capitalPeel = true
  if (!f.capitalPeel) return ask(s, id, '第三列第三行', '两把尺压在同一枚旧贴纸上。', { peel: '揭开贴纸' })
  if (third && !f.capitalThird) {
    if (a !== third)
      return ask(s, id, '水落三尺见旧城', '井盖写着「排洪井」。还有最后一把尺。', {
        [third]: '加上' + paths[2]
      })
    f.capitalThird = true
  }
  f.capitalWell = true
  return note(
    s,
    '水落三尺见旧城',
    (third ? '三把尺下的交点亮了。' : '') +
      '井壁上的刻度越来越宽。水下有一排高窗。最矮的窗里，一个花白头发的人给花盆换着土。「劳驾，今年是哪一年？」'
  )
}

function box(s: GameState, id: string, a: string) {
  const f = s.flags
  const offer = s.items[WEDGE.id] ? '' : '\n箱底小字「想拆齿轮，回侧门找渡工装楔子。」'
  if (f.capitalBox) return note(s, '空箱', '「请最累的人先戴。」上翻的袖口和向内的手掌仍托着灯。' + offer)
  if (a === 'left') f.capitalSleeve = !f.capitalSleeve
  if (a === 'right') f.capitalPalm = !f.capitalPalm
  if (a === 'give' && f.capitalSleeve && f.capitalPalm) {
    f.capitalBox = true
    add(s, 'capitalCuff')
    return note(
      s,
      '交班袖盾',
      '灯落进右手。箱底写着「请最累的人先戴」。获得交班袖盾，防御加 2，生命不高于一半时另加 10。' + offer
    )
  }
  const wrong = a === 'give' || a === 'take'
  return ask(
    s,
    id,
    '交班的那一刻',
    (wrong ? '灯落回木托。翻牌上，左袖托着伤臂，右掌朝里接灯。' : '箱盖上装了两只能翻转的手。') +
      '\n左袖口朝' +
      (f.capitalSleeve ? '上' : '下') +
      '，右掌心朝' +
      (f.capitalPalm ? '内' : '外') +
      '。',
    { left: '翻左手', right: '翻右手', give: '从左往右递灯', take: '从右往左递灯' }
  )
}

function water(s: GameState, id: string, a: string) {
  const f = s.flags,
    p = s.puzzle
  switch (id) {
    case 'capitalCart':
    case 'capitalPier':
      if (a === 'ridge') return travel(s, 'ridge', 'ridgeFork')
      if (a === 'up') return travel(s, 'capital', 'capitalLadder')
      return ask(
        s,
        id,
        '回程',
        f.capitalLadder ? '湿脚印从井口一路通到住户廊。' : '车夫把你的名字留在了车票背后。',
        f.capitalLadder && id === 'capitalCart'
          ? { up: '沿折梯上住户廊', ridge: '回北岭三路坡' }
          : { ridge: '回北岭三路坡' }
      )
    case 'capitalWell':
      return well(s, id, a)
    case 'capitalDoor':
      if (f.capitalBox) {
        if (s.items[WEDGE.id]) return note(s, '袖口里的铜齿', WEDGE.description)
        if (a === 'fit') {
          check(s.gold >= WEDGE.price, '金币不足')
          s.gold -= WEDGE.price
          add(s, WEDGE.id)
          return note(s, '渡工敲紧了拆机楔', WEDGE.description + '还剩 ' + s.gold + ' 金。')
        }
        const price = WEDGE.price + ' 金'
        const text =
          `渡工「把楔子藏进袖盾。谁戴它，谁的普通攻击就能多拆 ${WEDGE.power} 点机关耐久。` +
          `比方说，把石鳃拆了，反压就停了。排水还得靠你们。」\n装一次 ${price}。现有 ${s.gold} 金。`
        if (s.gold < WEDGE.price) return note(s, '拆机楔', text)
        return ask(s, id, '值班室 · 拆机楔', text, { fit: '付 ' + price + ' 装入交班袖盾' })
      }
      if (a === 'touch') f.capitalDoor = true
      if (f.capitalDoor)
        return note(
          s,
          '门背的交班牌',
          '左边那个人把袖口翻上去，托着伤臂。右边的人掌心朝内，把灯接到自己手里。'
        )
      return ask(s, id, '值班室侧门', '一盏铜灯卡在两扇门中间。', { touch: '推门摸一摸门后的木牌' })
    case 'capitalBox':
      return box(s, id, a)
    case 'capitalCanal':
      if (a === 'wood') f.capitalCanal = true
      if (f.capitalCanal)
        return note(
          s,
          '水往哪里去',
          '浮木顺着鱼尾，漂进有人晾衣的住户廊。左边的蓄池却空着。仓口还有一圈旧泥。'
        )
      return ask(s, id, '引水槽', '扁铜鱼的尾巴藏在暗渠里。', { wood: '往水里投一片浮木' })
    case 'capitalMud':
      if (a === 'lift') f.capitalMud = true
      if (f.capitalMud) return note(s, '空蓄池', '旧泥印上，鱼嘴正对着左池的进水口。水草全朝着鱼嘴那边倒。')
      return ask(s, id, '鱼嘴还是鱼尾', '木箱底下露出半片鱼鳞。', { lift: '抬起木箱拓印' })
    case 'capitalFish':
      if (a === 'left') f.capitalFish = true
      if (f.capitalFish)
        return note(
          s,
          '鱼游向左边',
          '纸船从鱼嘴游进空蓄池。水道里还夹着一条旧命令，「人已撤清，向居处回灌」。'
        )
      return ask(
        s,
        id,
        '扳一扳鱼形牌',
        a === 'right'
          ? '纸船漂进人家的晾衣窗。渡工拉闸退回来，船上多了只湿袜子。'
          : '左边空池。右边，有人晾着一排花袜子。',
        { right: '鱼嘴向右', left: '鱼嘴向左' }
      )
    case 'capitalGauge':
      if (a === 'third') f.capitalGauge = true
      if (f.capitalGauge) return note(s, '铜脚印', '摸到第三级，脚趾的朝向变了。那是水落三格才能上岸的地方。')
      return ask(
        s,
        id,
        '往下摸水尺',
        a ? '这里只有一扇窗框，手指还摸不到地。' : '水尺旁有几枚脚印，一步比一步深。',
        { first: '往下一格', second: '往下两格', third: '往下三格' }
      )
    case 'capitalBoatman':
      if (a === 'corks') f.capitalBoatman = true
      if (f.capitalLock) return note(s, '最后一艇', '小孩蹲在渡工脚边，往刚才舀水的勺子里种了一棵草。')
      if (f.capitalBoatman)
        return note(s, '四只软木塞', '「拿去试高低孔。来不及也行，反压时两个人一起扳上下阀，另一个开左闸。」')
      return ask(
        s,
        id,
        '扶栏边的两位渡工',
        '一个守着小艇，一个拿勺把水从缝里舀回墙里。「那边放了几百年的水，今天一滴都不肯收。」',
        { corks: '借四只软木塞' }
      )
    case 'capitalHoles': {
      const holes = ['leftHigh', 'leftLow', 'rightHigh', 'rightLow']
      const labels = ['左高', '左低', '右高', '右低']
      const selected = holes.indexOf(a)
      const first = p.capitalHole - 1
      let error = ''
      if (selected >= 0) {
        if (!p.capitalHole) p.capitalHole = selected + 1
        else if (Math.floor(first / 2) === Math.floor(selected / 2) && selected !== first)
          f.capitalPressure = true
        else {
          error = '两塞没有连通。水把它们顶了回来。'
          delete p.capitalHole
        }
      }
      if (f.capitalPressure)
        return note(
          s,
          '学会借压',
          '低孔喷流沿着同侧的铜槽冲上去，顶起了黏死的上阀。反压时一个人借压，另一个人开左闸。'
        )
      return ask(
        s,
        id,
        '两条并排的试管',
        error +
          (p.capitalHole
            ? labels[p.capitalHole - 1] + '已塞，再试同侧另一个孔。'
            : '两侧各有高低试孔，试着让一侧的水连通。'),
        Object.fromEntries(holes.map((key, i) => [key, labels[i]]))
      )
    }
    case 'capitalLock':
      if (a === 'near') f.capitalNear = true
      if (a === 'start') return begin(s, id)
      return ask(
        s,
        id,
        '沉阶上的分水兽',
        f.capitalNear
          ? '石鳃开始排水，四爪按住沉阶。每轮开左闸；反压时' +
              (f.capitalPressure ? '借压或' : '') +
              '两人扳双阀，回灌时塞右管。落足三格后另用一轮拖艇。'
          : '艇上有人。旧水道还在照「人已撤清」的命令往回灌水。',
        f.capitalNear ? { start: '拉远端警绳，分水接人' } : { near: '拉近端警绳' }
      )
    case 'capitalLadder': {
      if (a === 'down') return travel(s, 'capital', 'capitalCart')
      if (a === 'lower') {
        f.capitalLadder = true
        const clue = firstClue(s.journey!.regions)
        return note(
          s,
          '从里侧放下折梯',
          '井口到住户廊的近路通了。' +
            (clue === 'capitalKeeper'
              ? '「谁把一套能替人报平安的机器关了？」去问留守的缆工。'
              : clue === 'capitalLetter'
                ? '「这头收到平安，另一头到底有没有人？」先读读住户来信。'
                : '「撤出去的人后来去了哪儿？」翻翻撤离册末页。')
        )
      }
      if (f.capitalLadder)
        return ask(
          s,
          id,
          '剖面图',
          '上层是山路和传讯室。住户廊通往观星厅与信匣墙。下层，渡口和井口隔着干阶。',
          { down: '下折梯去井口' }
        )
      return ask(
        s,
        id,
        '干阶上的四双湿脚印',
        '水落下去，一排高窗亮了。最小一双脚印走到花盆下，踮了一下。廊内挂着一架折梯和一张剖面图。',
        { lower: '从里侧放下折梯，摊开剖面图' }
      )
    }
  }
}

const receipts = [
  '缆工 · 发四、收四。「人到了，船空着回来。」',
  '医生 · 发五、收五。「伤员都好，不用过来。」',
  '孩子 · 发六、收九。纸角画着刚刚靠岸的小艇，松子压出一个坑。'
]
const envelopes = { cord: '粗棉绳封口', leaf: '蜡里封着药叶', foot: '画着大脚印' }
function mail(s: GameState, id: string, a: string) {
  const f = s.flags
  const index = boxes.indexOf(id)
  if (index >= 0) {
    if (a === Object.keys(envelopes)[index]) f[id] = true
    if (f[id]) return note(s, '两个针孔 · 发与收', receipts[index])
    const options = Object.fromEntries(Object.entries(envelopes).filter((_, i) => !f[boxes[i]]))
    return ask(
      s,
      id,
      ['缆工的绳结', '医生的药柜', '孩子的小鞋'][index],
      (a ? '信匣吐出信封。' : '') + '门上的印记还很新。',
      options
    )
  }
  switch (id) {
    case 'capitalKeeper':
      f[id] = true
      return note(
        s,
        '留守的缆工',
        '「我在这儿等我哥的船。那一夜灯都灭了，只剩一个人站在开关前。你去问问抱花盆的。」'
      )
    case 'capitalLetter':
      f[id] = true
      return note(s, '没拆的信', '「早晨刚寄出去，回执倒先到了。那船还在我窗下呢。」署名的地方只画了个花盆。')
    case 'capitalRoll':
      f[id] = true
      return note(s, '撤离册末页', '「最后一批，由守路人领下山。」收尾人没有签名，纸面留着一圈花盆底的水渍。')
    case 'capitalWen':
      if (a === 'clip') f.capitalClip = true
      if (a === 'badge') {
        f.capitalWen = true
        return note(
          s,
          '闻砚',
          '他把工牌举得老高，姓名下面一行已经磨白。「我记得一群人在这儿等，手里都有信。再往前就不记得了。」\n他抱着花，带你往信匣墙去。'
        )
      }
      if (!f.capitalWen)
        return ask(
          s,
          id,
          '窗边的老人',
          f.capitalClip
            ? '「谁教你们这么剪线？」他左手握钳，右手拇指把柄端往上一推。钳柄一高一低。'
            : '「劳驾，今年是哪一年？」他又问了一次。',
          f.capitalClip ? { badge: '问他的身份' } : { clip: '递上北岭的钳齿拓片' }
        )
      if (f.capitalGuardian) {
        if (a === 'pot') {
          f.capitalPot = true
          return note(
            s,
            '借你一扇窗',
            '孩子抱着花盆。旧纸条上画着一整圈日影。「朝南的，还得照得到根。我们去三个窗边试试？」'
          )
        }
        if (!f.capitalPot)
          return ask(
            s,
            id,
            '照月留下的字条',
            '「值夜前请把花放窗边，我没有偷懒，它得晒太阳。」闻砚把花盆往窗外探了探。',
            { pot: '把花交给孩子' }
          )
        return note(s, '闻砚', '「照月。我念得出来，可我还是不知道她怎么叫我。」')
      }
      return note(s, '磨白的工牌', '闻砚又在推钳柄。左手握钳，右手拇指往上推，长柄先落下。')
    case 'capitalBed':
      if (a === 'rest') {
        rest(s)
        return note(s, '留宿间', '枕头里装的是晒干的花瓣。梦里听见一声换班。全队生命和魔力已恢复。')
      }
      return ask(s, id, '留宿间', '门闩挂在里面。「借宿不用付钱。请替醒着的人关好门。」', {
        rest: '关门歇息'
      })
    case 'capitalWall':
      if (a === 'take') f.capitalWall = true
      if (!f.capitalWall)
        return ask(s, id, '墙上三只信匣', '三个信封退回了寄信人。封口各不一样。', {
          take: '取下信封，按记号送还'
        })
      if (!f.capitalPrint)
        return note(s, '墙角的图', '缆工打绳结，医生晾药叶，孩子印了一只比他大得多的脚印。墙背有两个弯。')
      if (a === 'join') f.capitalJoined = true
      if (a === 'before') f.capitalOriginal = true
      if (f.capitalOriginal)
        return note(
          s,
          '启机以前',
          '「帮我把这句话送过去，就说我们听见了。」没有人请他替亲人回答。连排的同刻印在启机以后才出现。'
        )
      if (!f.capitalJoined)
        return ask(s, id, '求助原件', '压条下还有三张亲笔原件。纸边是缆索、药叶和脚印。', {
          join: '把三张断边嵌回登记簿'
        })
      return ask(
        s,
        id,
        '先有来信，还是先有机器？',
        (a === 'after' ? '看纸边，不要看回执。' : '') +
          '刻线从左向右。三份原件的投递线｜装置重启｜三排同刻回执。',
        { after: '重启之后才求助', before: '求助在装置重启前' }
      )
    case 'capitalCatch':
      if (a === 'throw') f.capitalThrow = true
      if (a === 'hold') f.capitalHold = true
      if (a === 'wait') {
        f.capitalCatch = true
        delete f.capitalThrow
        delete f.capitalHold
        return note(
          s,
          '第三格',
          '孩子多塞了一颗松子。两根铜舌至少错开两格，这一回隔了三格。你们隔着墙笑出了声。'
        )
      }
      if (f.capitalHold)
        return ask(s, id, '第二个弯', '第二格，球没出来。墙背面有窸窸窣窣的声音。', {
          wait: '等他自己掷回来'
        })
      if (f.capitalThrow)
        return ask(s, id, '第一个弯', '第一格，球刚过弯。纸角擦着铜舌。', { hold: '按住接球板' })
      return ask(
        s,
        id,
        '今天这封信',
        '孩子跑到墙背面。「你扔过来，我扔回去。一边一个弯，过一弯就是一格。」',
        { throw: f.capitalCatch ? '再投一次' : '投一只纸球' }
      )
    case 'capitalPrint':
      if (a === 'adults') f.capitalSame = true
      if (a === 'changes') {
        f.capitalPrint = true
        return note(
          s,
          '同一枚平安齿模',
          '前两张压花严丝合缝。孩子那张，除了晚三格，还有松子坑和刚靠岸的小艇。闻砚从信匣墙的压条下抽出三张原件。'
        )
      }
      if (!f.capitalSame)
        return ask(
          s,
          id,
          '哪两张该查机器？',
          (a ? '两张压花不重合。纸球最快也要两格，可以回接球板再试。\n' : '') + receipts.join('\n'),
          { first: '缆工和孩子', adults: '缆工和医生', last: '医生和孩子' }
        )
      if (!f.capitalPrint)
        return ask(
          s,
          id,
          '孩子的那张呢？',
          (a === 'late' ? '机器也能慢。再看纸角。' : '') + '纸上的坑里躺着松子，旁边是刚靠岸的船。',
          { late: '迟了就一定是他', changes: '有往返时间，也有刚发生的变化' }
        )
      if (f.capitalPaper && !f.capitalPosted) {
        if (a === 'match') f.capitalDuplicate = true
        if (a === 'tear') f.capitalTorn = true
        if (a === 'post') {
          f.capitalPosted = true
          return note(s, '往本人手里去', '半张信从墙下的窄口溜走。隔两站的北檐来信篮，还得亲自去一趟。')
        }
        if (f.capitalTorn)
          return ask(s, id, '留下一张纸', '压花退去，露出手写的「你今天好不好？」', {
            post: '从真人信道再投一次'
          })
        if (f.capitalDuplicate)
          return ask(s, id, '连油渍都一样', '「今天很好」下面还压着一张「今天很好」。', {
            tear: '撕下重复的回条'
          })
        return ask(s, id, '摊号十七', '「今天很好」。刚发出去，回信就到了。', { match: '与墙上的同刻印相叠' })
      }
      return note(s, '同刻的平安', receipts.join('\n'))
  }
}

function peaks(s: GameState, id: string, a: string) {
  const f = s.flags
  if (a === 'rubbing') f.capitalDate = true
  if (!f.capitalDate)
    return ask(s, id, '观星厅 · 两峰听筒', '两只喇叭，一个朝西，一个朝东。刻度与北岭拓片上的凹痕一样。', {
      rubbing: '把北岭拓片压到归巢日上'
    })
  const west = '西峰 · 幼龙两声 ○○。隔了几息，远处的母龙答了三声 △△△。'
  const east = '东峰 · 幼龙的第二声 ○ 还没落下，三枚齿模已经拼出记忆中那三声 △△△。'
  if (a === 'west') f.capitalWest = true
  if (a === 'east') f.capitalEast = true
  if (a === 'both') {
    f.capitalProjection = true
    return note(
      s,
      '向阳花田',
      west +
        '\n' +
        east +
        '\n幼龙朝先响的东峰转了头。云下的上升气流已经断了。左翼扫过向阳花，压出观星台旧影里的那道缺口。'
    )
  }
  const options: Options = { west: '关东峰，听西峰', east: '关西峰，听东峰' }
  if (f.capitalWest && f.capitalEast) options.both = '两路一起放'
  return ask(
    s,
    id,
    '归巢日 · 逐路听',
    a === 'west' ? west : a === 'east' ? east : '同一片云，两处传来呼唤。',
    options,
    a === 'west' ? 1 : a === 'east' ? 2 : 0
  )
}

const timeline = [
  ['letters', '家属来信', '求助原件的投递线在启机线左侧。'],
  ['start', '装置重启', '启机以后才有连排同刻印。'],
  ['voices', '两峰应声', '幼龙还在云上，就听见了第二处回答。'],
  ['fall', '幼龙落山', '左翼扫过向阳花时，它已经朝东转了头。']
]
const plates = [
  ['rust', '氧化', '绿锈压在最底下。风暴夜，旧模借来等候者记忆里的声音。'],
  ['cut', '剪痕', '剪口切穿绿锈。最后一人过线，传动停下。'],
  ['weld', '补焊', '新焊锡盖住剪口。归巢日，铜线被重新接上。']
]
function arrange(s: GameState, id: string, a: string, rows: string[][]) {
  const at = s.puzzle[id] || 0
  const chosen = rows.find((row) => row[0] === a)
  const correct = chosen === rows[at]
  const next = at + (correct ? 1 : 0)
  if (correct) s.puzzle[id] = next
  if (next === rows.length) return true
  const options: Options = {}
  for (const [key, label] of rows.slice(next).reverse()) options[key] = label
  const feedback = chosen && !correct ? chosen[2] + rows[at][2] : correct ? chosen![2] : ''
  ask(
    s,
    id,
    '沿刻痕放回第' + (next + 1) + '片',
    feedback +
      '\n' +
      (next
        ? rows
            .slice(0, next)
            .map((row) => row[1])
            .join(' → ') + ' → …'
        : '左边最早。两块冲突的片子会一起亮起。'),
    options,
    next
  )
  return false
}

function sky(s: GameState, id: string, a: string) {
  const f = s.flags
  switch (id) {
    case 'capitalPeaks':
      return peaks(s, id, a)
    case 'capitalSeason':
      if (a === 'cloth') f.capitalCloth = true
      if (!f.capitalCloth)
        return ask(s, id, '石柱背后的星空', '布上绣着归巢图。西峰嵌一颗星，东峰托着弯月，井心一轮太阳。', {
          cloth: '揭开遮布'
        })
      if (a === 'star') f.capitalSeason = true
      if (f.capitalSeason)
        return note(s, '云上', '西峰是星，东峰是月。日纹落在井心，石柱上投出两道山影。幼龙这时还在云上。')
      return ask(
        s,
        id,
        '转动季节盘',
        a === 'moon' ? '两座山都对上了，月牙却反了。' : '旧图上，星在西峰，月在东峰。',
        { moon: '把月牙转到西峰', star: '把星转到西峰' }
      )
    case 'capitalDay':
      if (!f.capitalDay && !arrange(s, id, a, timeline)) return
      f.capitalDay = true
      return note(
        s,
        '归巢日',
        '家属来信 → 装置重启 → 两峰应声 → 幼龙落山。\n闻砚把花盆抱得更紧。「前几天，我还想叫他们再来试一次。」'
      )
  }
}

function shears(s: GameState, id: string, a: string) {
  const f = s.flags
  if (a === 'plates') f.capitalPlates = true
  if (a === 'jaw') f.capitalJaw = true
  if (!f.capitalPlates)
    return ask(s, id, '剪线台', '旧片淹坏了开头。归巢日的新片缺了结尾。', { plates: '将两片铜板迎光压住' })
  if (!f.capitalJaw)
    return ask(
      s,
      id,
      '找出同一个动作',
      a === 'bell'
        ? '钟响了四次，对出四个人影。'
        : a === 'sleeve'
          ? '袖口一边有补丁，一边没有。'
          : '一片响起铃声，另一片闪过衣袖。两次都有一个拇指轻轻上推。',
      { bell: '叠铃声', jaw: '叠钳口', sleeve: '叠袖口' }
    )
  const frames: Record<string, string> = {
    storm:
      '风暴夜 · 齿模从记忆里取出熟悉的声音，补进空槽。拉远看，人潮涌过强开的古道，山下巨壳张开。铜片上的影像从边缘开始变白。',
    sever:
      '撤离 · 闻砚把等待中的呼唤转到自己身上。' +
      (s.journey!.regions.includes('grove')
        ? '门外摇引路钟的是岑叔。'
        : '门外的人披着蓑衣，胸前别着临时值班号。') +
      '最后一个人过线。他拇指上推，长柄先落，剪断总线。壳沉了下去。工牌背后只写到「有人等我解……」',
    splice:
      '归巢日 · 失散的亲人真的在喊。闻砚又是拇指上推，缺齿处多了一条焊痕。他把线接得很牢。修法还在，他拿去垫住最后一班的往事却先被取走了。'
  }
  if (a === 'storm') f.capitalStorm = true
  if (a === 'sever') f.capitalSever = true
  if (a === 'splice') f.capitalSplice = true
  if (a === 'wax') {
    f.capitalWax = true
    return note(
      s,
      '同一把钳子',
      '他左手握钳，右手拇指把柄端一推。软蜡上印出了补焊的右齿。两道印一高一低，正合剪痕。'
    )
  }
  const options: Options = {
    storm: '风暴夜 · 放宽画面',
    sever: '最后一批 · 看长柄',
    splice: '归巢日 · 看焊点'
  }
  if (f.capitalStorm && f.capitalSever && f.capitalSplice && !f.capitalWax) options.wax = '请闻砚夹软蜡'
  return ask(
    s,
    id,
    '叠片 · 钳口右齿',
    frames[a] || '旧缺齿和新焊点重在一起。两次都是拇指上推，长柄先落。逐片放宽画面。',
    options,
    ['storm', 'sever', 'splice'].indexOf(a) + 1
  )
}

function track(s: GameState, id: string, a: string) {
  const f = s.flags
  if (f.capitalGuardian)
    return note(s, '守护者闻砚', '他认回了自己的工作，也记得为何封路。「照月。可是她的声音呢？」')
  if (!f.capitalOrder) {
    if (!arrange(s, id, a, plates)) return
    f.capitalOrder = true
  }
  if (a === 'give') {
    f.capitalGuardian = true
    return note(
      s,
      '窗台朝南',
      '他把「照月」念了许多遍，仍记不起她的嗓音。「怪不得。我就说我不爱养花。」\n孩子说「那要丢掉吗？」\n「先借我你家窗台。朝南的那一个。」\n廊上有人喊了一声，墙上的「收到」针又抢先摆了起来。'
    )
  }
  return ask(
    s,
    id,
    '工牌磨白的那一行',
    '「守护者，闻砚。同班，照月。」他终于能说出封路的缘由。有人在牌后夹了张纸，「值夜前请把花放窗边，我没有偷懒，它得晒太阳」。',
    { give: '交还钳子' }
  )
}

function trial(s: GameState, id: string, a: string) {
  const f = s.flags
  if (f.capitalEcho) return note(s, '停下来的齿模', '下轴锁死。上轴仍能手摇发信。孩子的手印比齿模小一圈。')
  if (a === 'shut') f.capitalShut = true
  if (!f.capitalShut)
    return ask(s, id, '试一张空白片', '门外有人试着向家人喊话。闻砚扶住总闸，针还抢在回话之前摆动。', {
      shut: '关上通往住户的活门'
    })
  if (a === 'blank') f.capitalBlank = true
  if (!f.capitalBlank)
    return ask(s, id, '活门已关', '练习槽通向窗边。孩子在另一头伸出手。', { blank: '把空白练习片送进上轴' })
  if (a === 'upper') f.capitalUpper = true
  if (a === 'lower') f.capitalLower = true
  if (f.capitalUpper && f.capitalLower) {
    f.capitalTested = true
    return note(
      s,
      '认清双轴',
      '卡上轴，两行都停。卡下轴，上面还能走。下面空着，直到孩子从窗边补了个带松子坑的手印。\n上轴发信，下轴代答。交战时可以直接摘带。'
    )
  }
  const text = f.capitalUpper
    ? '夹上轴，两行都停。'
    : f.capitalLower
      ? '卡下轴，上面正常发信。下方等到孩子按了个带松子坑的手印。'
      : '上轴印出半个手印。同一格，下轴就补齐了。'
  return ask(
    s,
    id,
    '两处阻挡点',
    text + (f.capitalUpper || f.capitalLower ? '可先迎战，开战后用一轮看齿模。' : ''),
    { upper: '夹住上轴', lower: '卡住下轴' }
  )
}

function echo(s: GameState, id: string, a: string) {
  if (a === 'start') return begin(s, id)
  return ask(
    s,
    id,
    '代答双轴',
    (s.flags.capitalTested ? '已认清两轴，' : '先看齿模，或回练习槽试另一根轴。') +
      '撑杆摘共带，锁下轴，手摇上轴，最后等孩子的手印。两张废片就要重新来过。',
    { start: '请闻砚压闸，分开双轴' }
  )
}

function model(s: GameState, id: string, a: string) {
  const f = s.flags
  const boat = id === 'capitalFerry'
  const key = id + 'Model'
  if (a === 'insert') {
    const other = boat ? 'capitalRelay' : 'capitalFerry'
    delete f[other + 'Model']
    delete f[other + 'Test']
    f[key] = true
  }
  if (!f[key]) {
    const text = boat
      ? '架桥梁一上小艇，艇底就搁在干阶上。旁边的大船空着。'
      : '山路上岗和下岗隔得太远。手摇灯讯传到对面时，比山脚旗子慢一格。'
    return ask(
      s,
      id,
      '试一试 · ' + (boat ? '大船' : '传讯室'),
      '下轴的弹簧一片片松下来。检修桌只剩一枚机芯。' + text,
      { insert: '把木制模型塞进空槽' }
    )
  }
  if (a === 'test') f[id + 'Test'] = true
  if (!f[id + 'Test'])
    return ask(
      s,
      id,
      '齿距相合',
      boat ? '偏心轮接通大船。渡工把梁从小艇抬上去。' : '两盏灯的芯同时立起来。对面人把手放在试灯板上。',
      { test: boat ? '登船试吃水' : '按下试灯板' }
    )
  if (a === 'remove') {
    f[id] = true
    delete f[key]
    return note(
      s,
      '槽底的倒钩',
      '真机芯一旦装上，倒钩就会铆死。' +
        (f.capitalFerry && f.capitalRelay ? '两端都暗了，回检修桌。' : '先去试另一处。')
    )
  }
  return ask(
    s,
    id,
    '试装投影',
    boat
      ? '深水里的大船载着梁和你越过了台阶。'
      : '你按亮一盏，对方也按亮一盏。两端现在能同时看到彼此的手势。',
    { remove: '摸一摸旧齿距，取下模型' }
  )
}

const costs = {
  ferry: '大船先运走居民，还能载桥梁。传讯室无法跨城同步开闸。可选守夜人、新路，本次失去潮汐之门。',
  relay: '保留双方亲自传话，居民分批走山路。大船不能运架桥材料。可选守夜人、潮汐之门，本次失去新路。'
}
function desk(s: GameState, id: string, a: string) {
  const j = s.journey!
  if (j.core)
    return note(
      s,
      '空检修桌',
      '机芯已铆在' +
        CORE_NAMES[j.core] +
        '。' +
        costs[j.core] +
        (s.flags.capitalHandover ? directions(s) : '')
    )
  checkpoint(s, 'capital')
  if (a === 'confirmFerry' || a === 'confirmRelay') {
    const core = a === 'confirmFerry' ? 'ferry' : 'relay'
    assignCore(s, core)
    return note(
      s,
      '倒钩咬合',
      '唯一机芯已铆在' +
        CORE_NAMES[core] +
        '。' +
        (core === 'ferry' ? '渡工朝你招手。第一班让人先坐。' : '两端同时亮了。先去山顶和山脚核灯。')
    )
  }
  if (a === 'ferry' || a === 'relay') {
    const chorus = availableEndings({ ...s, journey: { ...j, core: a } }).includes('chorus')
    return ask(
      s,
      id,
      '试装 · ' + CORE_NAMES[a],
      costs[a] + (chorus ? '两边均可选万家应答。' : '') + '倒钩会铆死，本次无法改装。',
      {
        [a === 'ferry' ? 'confirmFerry' : 'confirmRelay']: '确认把唯一机芯装到' + CORE_NAMES[a],
        back: '退回检修桌'
      },
      1
    )
  }
  return ask(
    s,
    id,
    '最后一枚机芯',
    '两处都试过了。已记录「王城 · 分配机芯前」。闻砚把掌心摊开。「要不要再看一遍？」',
    { ferry: '试装渡船', relay: '试装传讯室' }
  )
}

function launch(s: GameState, id: string, a: string) {
  const f = s.flags
  if (a === 'rack') f.capitalRack = true
  if (!f.capitalRack)
    return ask(
      s,
      id,
      '首班 · 梁挡在中舱',
      a === 'load' ? '担架卡在梁头。渡工把梁推回舷边。' : '孩子踮着脚，也没看见担架要从哪里过。',
      { load: '先装好架桥梁', rack: '把梁卸在岸架' }
    )
  if (a === 'middle') f.capitalMiddle = true
  if (!f.capitalMiddle)
    return ask(
      s,
      id,
      '给担架腾个位置',
      a === 'bow' ? '船头一起一落，水手摇头。' : '两端颠簸，中舱的水杯没有晃。',
      { middle: '小孩与担架坐中舱', bow: '让小孩和担架坐船头' }
    )
  if (a === 'board') f.capitalBoard = true
  if (!f.capitalBoard)
    return ask(s, id, '岸上还有人', '最后一位水手站在木桩旁，等你点头。', { board: '让水手落跳板' })
  if (a === 'cast') {
    f.capitalDepart = true
    return note(
      s,
      '第一班开出去',
      '船腰平稳地掠过台阶。孩子趴在舷窗边，手心还沾着一点铜绿。闻砚在交班台等你。'
    )
  }
  return ask(s, id, '都上来了', '水手收好跳板，只剩最后一道缆。', { cast: '亲手解后缆' })
}

function lamps(s: GameState, id: string, a: string) {
  const f = s.flags
  const high = id === 'capitalHigh'
  if (a === 'check') f[id] = true
  if (!f[id])
    return ask(
      s,
      id,
      high ? '山顶灯岗' : '山脚灯岗',
      '山腰有一段窄得连担架都得侧过来。两头的灯各亮了一半。',
      { check: '按住本岗核灯板' }
    )
  if (!f.capitalHigh || !f.capitalLow) return note(s, '半盏灯', '自己的半盏齐了，还差另一头。')
  if (f.capitalDepart) return note(s, '单向山路', '第一队已经上山。方牌交回，下一班才出发。')
  if (a === 'down') f.capitalDown = true
  if (a === 'square') f.capitalSquare = true
  if (a === 'up' && f.capitalSquare) {
    f.capitalDepart = true
    return note(s, '第一队上行', '山脚方牌翻白。队伍沿着亮灯的窄路上山。闻砚在交班台等你。')
  }
  if (!high) {
    if (f.capitalSquare) return note(s, '已收方牌', '把方牌带回山顶，改放上行。')
    if (!f.capitalDown) return note(s, '路上还有人', '请山顶把空担架放下来。')
    return ask(
      s,
      id,
      '山脚的回牌',
      a === 'round' ? '圆牌说人还在路上。看一眼担架上刻的方框。' : '空担架刚到。担架上刻着一个方框。',
      { round: '接圆牌', square: '收山脚的方牌' }
    )
  }
  if (!f.capitalDown)
    return ask(
      s,
      id,
      '两端灯齐',
      a === 'up' ? '两块相向的牌挤在中段，值守人把人撤了回来。' : '山顶还有空担架。山脚的人在等它。',
      { up: '改放上行', down: '先放空担架下山' }
    )
  if (!f.capitalSquare) return note(s, '只许单向', '空担架已下山，请去山脚接回牌。')
  return ask(s, id, '方牌归位', '山路中段空了。下行的灯正暗下去。', { up: '发第一队上行令' })
}

const handoffs = {
  hero: '你抬起长梁。米娅把灯给了队尾，摸墙领路。莉娅画下停杆，诺尔拿着师父的信等足一个来回。',
  ranger: '你把救援绳送过暗口。雷恩先问孩子愿不愿意坐盾，莉娅把停杆画低，米娅把灯交给队尾，先走进漆黑的门。',
  mage: '你请值班人试停杆。雷恩给孩子让出盾面，诺尔发现师父的旧信也有同刻回执。米娅把灯交给队尾，带队数过每扇门。',
  healer: '你把灯交给最后一人，请他回话。莉娅让渡工亲手试停杆，诺尔多等一格，雷恩把盾递给愿意坐上去的小孩。'
}
function book(s: GameState, id: string, a: string) {
  const f = s.flags
  if (a === 'waiting') f.capitalWaiting = true
  if (!f.capitalWaiting)
    return ask(
      s,
      id,
      '交班簿 · 为什么封路？',
      a === 'safe' ? '闻砚指着两孔重合的回执。「谁说的平安呢？」' : '闻砚拿出笔。「如果我明早又忘一次呢？」',
      { safe: '人人平安', waiting: '有人尚未回答' }
    )
  if (a === 'pass') f.capitalPass = true
  if (!f.capitalPass)
    return ask(
      s,
      id,
      '交班簿 · 机器可以做什么？',
      a === 'answer' ? '孩子把自己带坑的手印举了起来。' : '闻砚在空槽旁留了一行。',
      { pass: '只许传话', answer: '可以替人回答' }
    )
  if (a === 'hands') {
    f.capitalHandover = true
    checkpoint(s, 'finale')
    return note(
      s,
      '我把这件事写下来',
      '「本人接班再放手。」闻砚写下封路的缘由、看守办法和自己的名字，托孩子明天再搬一盆花来。\n' +
        handoffs[s.party[0].id] +
        '\n已记录「王城 · 终章抉择前」。' +
        directions(s)
    )
  }
  return ask(
    s,
    id,
    '交班簿 · 何时放手？',
    a === 'needle' ? '指针先到了，接班的人还在半道上。' : '铜针在动。廊上有脚步声。',
    { needle: '指针亮了就放手', hands: '本人接班再放手' }
  )
}

function visitors(s: GameState, r: Region) {
  const c = s.journey!.choices
  if (r === 'harbor') return '阿澜 · ' + DECISION_NAMES.harbor[c.harbor!]
  if (r === 'grove') return '青禾 · ' + DECISION_NAMES.grove[c.grove!]
  return '朔 · ' + DECISION_NAMES.salt[c.salt!]
}
const plans = {
  watch: '去封印台。四人轮换守印，送走两批人，最后把手交给下一班。',
  road: '去河谷下游。渡船送长梁，和来接你的人一起建起一座普通渡口。',
  tide: '去山腹潮闸。两端亲自应答，在同一潮里放行两队。',
  chorus: '留在旧室上方的露台。切离三块界碑的假声，亲手送出最后一棒。'
}
function relayMarks([first, second]: Region[]) {
  const gap = {
    harbor: '围巾遮住半扇窗，空第二格',
    grove: '高低铃牌换手，空第三格',
    salt: '帐绳收住针尖，空第四格'
  }
  const reply = { harbor: '镜里多了一只手的倒影', grove: '低索被人握紧了', salt: '东南杆上留下针痕' }
  return gap[first] + '。' + reply[second] + '。'
}

function directions(s: GameState) {
  return (
    availableEndings(s)
      .map((key) => ENDING_NAMES[key] + '去' + places[key])
      .join('，') + '。'
  )
}

function finale(s: GameState, id: string, a: string, ending: Ending) {
  const j = s.journey!
  const name = ENDING_NAMES[ending]
  if (!s.flags.capitalHandover || !j.nodes.includes('finale') || !availableEndings(s).includes(ending))
    return note(s, name, '机芯已在' + CORE_NAMES[j.core!] + '。' + costs[j.core!] + directions(s))
  if (a === 'leave') return beginFinale(s, ending)
  if (a === 'preview')
    return ask(
      s,
      id,
      '归途 · ' + name,
      plans[ending] + '确认出发，此次将一直走到这条归途的终点。',
      { leave: '确认出发 · ' + name + '，此行不能改道', back: '回看名单' },
      1
    )
  const guests = ending === 'chorus' ? j.relays : j.regions
  const reason =
    j.core === 'ferry' ? '渡船已装机芯，潮汐之门无法同步开闸。' : '传讯室已装机芯，大船无法运梁开新路。'
  const signal = ending === 'chorus' ? relayMarks(j.relays) + '\n' : ''
  const text = reason + '\n' + guests.map((r) => visitors(s, r)).join('、') + '。\n' + signal + directions(s)
  if (!landReady('summit')) return note(s, name, text + '出发口还在整备。')
  return ask(s, id, '谁能来接班 · ' + name, text, { preview: '查看' + name + '的安排' })
}

function pie(s: GameState, id: string, a: string) {
  const f = s.flags
  const noel = s.party[0].id !== 'ranger'
  if (a === 'open') {
    f.capitalPie = true
    return note(
      s,
      '手写的回条',
      '「今天实在不太好，馅咸了。你那边呢？」' +
        (noel ? '诺尔把信叠了两次，放进最贴身的口袋。' : '你把沾油的纸铺在阿谷捎来的包装纸上。摊号合上了。')
    )
  }
  if (f.capitalPie)
    return note(s, '摊号十七', '油渍透过纸背。回条上写着「今天实在不太好，馅咸了。你那边呢？」')
  if (id === 'capitalBasket') {
    if (a === 'pick') f.capitalBasket = true
    if (f.capitalBasket) return note(s, '两站之外', '篮里多出一封沾油的回条。把它带回十七号。')
    return ask(s, id, '北檐来信篮', '邮差卸下第二只邮袋。纸里透出一股热腾腾的香味。', {
      pick: '从来信篮取回十七号的信'
    })
  }
  if (f.capitalBasket)
    return ask(s, id, '最快的馅饼', '纸包上的摊号和这里的一模一样。', { open: '展开沾油的回条' })
  if (a === 'wrapper') f.capitalPaper = true
  if (f.capitalPaper)
    return note(
      s,
      '馅饼的回执',
      f.capitalPosted
        ? '去北檐来信篮等一封新的回信。'
        : '收发同格。先查清信匣墙三家的回执，再拿它到回执压板比对。'
    )
  return ask(
    s,
    id,
    '今天很好',
    '这封信发出就收到了。「今天很好」。' +
      (noel
        ? '诺尔握住了包装纸。「我师父包馅饼，手指总在这儿按一下。」'
        : '阿谷捎来的邮袋夹纸上有同样的摊号。'),
    { wrapper: '把包装纸和回执带上' }
  )
}

function flower(s: GameState, id: string, a: string) {
  const f = s.flags
  const sun = id === 'capitalSun'
  const text = sun
    ? '一整圈，连根部都晒到了。'
    : id === 'capitalWindow'
      ? '只照到盆沿的半圈。'
      : '井绳把影子切成两截。'
  if (f.capitalFlower)
    return note(s, '借你一扇窗', sun ? '今日的日影里，多了一片叶子。' : '窗台有一圈土印。花在南窗。')
  if (a === 'try') f[id] = true
  if (!f[id]) return ask(s, id, '小心，别碰叶尖', '孩子踮起脚，等你把花托上去。', { try: '试摆花盆' })
  if (!windows.every((key) => f[key])) return note(s, '窗下的日影', text + '再去别的窗边试试。')
  if (a === 'trace' && sun) {
    f.capitalFlower = true
    return note(s, '照月画的圈', '孩子在南窗边画下今天的日影，在旁边添了一只伸得高高的小手。')
  }
  return ask(
    s,
    id,
    '叠在纸条上',
    a === 'trace' ? '缺了一块。再找那扇能照到整盆的窗。' : text + '纸条上是一整圈。',
    { trace: '叠合日影，留在这里' }
  )
}

function rope(s: GameState, id: string, a: string) {
  const f = s.flags
  const ranger = roleName(s, 'ranger'),
    hero = roleName(s, 'hero')
  if (f.capitalGesture) return note(s, '轮到我扶', hero + '伸出两指。' + ranger + '空出手，解下下一盆花。')
  if (a === 'open') f.capitalStop = true
  if (!f.capitalStop)
    return ask(
      s,
      id,
      '接班手势',
      a === 'fist'
        ? '绳子又收紧一截。先停。'
        : ranger + '记得有人握过自己的手，想不起怎么教人收绳。' + hero + '摊开手，掌心朝里。绳头停住了。',
      { fist: '握拳', open: '摊掌' }
    )
  if (a === 'fist') f.capitalPull = true
  if (!f.capitalPull)
    return ask(s, id, '停稳了', a === 'open' ? '绳头一动也不动。' : '五指慢慢合在一起。绳索跟着往回走。', {
      open: '摊掌',
      fist: '握拳'
    })
  if (a === 'two') {
    f.capitalGesture = true
    return note(
      s,
      '摊掌停，握拳收',
      '他们记起了这套手势，仍想不起那一天为什么笑。现在又多了一个。两指向下，换我扶。'
    )
  }
  return ask(s, id, '换我扶', '两个旧手势都试过了。还缺一句话。', { two: '两指向下，换我扶' })
}

function reader(s: GameState, id: string, a: string) {
  const f = s.flags
  if (!oldRoom(s)) throw new ApiError('请先带回这次调查的证据')
  if (f.chorusReader) return note(s, '第一室', '信匣墙背后的铜鼓比钟楼还宽。手柄直连山壁，不用机芯。')
  switch (s.journey!.story) {
    case 'watch':
      if (a === 'nw') f.chorusPeak = true
      if (!f.chorusPeak)
        return ask(
          s,
          id,
          '交班簿拓页',
          a === 'north' ? '正北只剩一条风线。' : '拓页上缘有山峰缺口。每一班都是「西北，晚两格」。',
          { north: '贴正北读头', nw: '贴西北读头' }
        )
      if (a === 'zero') f.chorusZero = true
      if (!f.chorusZero) return ask(s, id, '山峰对齐', '问讯印下留着一个凹槽。', { zero: '把问讯印定为零' })
      if (a !== 'two')
        return ask(
          s,
          id,
          '从零开始',
          a === 'one' ? '一齿，只有盖印。拓页写着「晚两格」。' : '交班簿上的字还在指尖。',
          { one: '转一齿', two: '转两齿' }
        )
      break
    case 'road':
      if (a === 'nine') f.chorusSlot = true
      if (!f.chorusSlot)
        return ask(
          s,
          id,
          '水门邮戳',
          a === 'six' ? '拱脚倒在了水线之上。' : '第一室的待领格只剩半个拱印和一个九。',
          { six: '六号槽', nine: '九号槽' }
        )
      if (a === 'up') f.chorusNotch = true
      if (!f.chorusNotch)
        return ask(
          s,
          id,
          '沿着水线',
          a === 'down' ? '缺齿压住了拱脚。' : '两只拱脚要落在水线上，缺齿贴拱顶。',
          { up: '缺齿朝上', down: '缺齿朝下' }
        )
      if (a === 'inside') f.chorusTongue = true
      if (!f.chorusTongue)
        return ask(s, id, '手伸进待领格', a === 'outside' ? '投口吐回空白纸片。' : '外侧投信，内侧收信。', {
          outside: '按外侧投口',
          inside: '按住内侧收信舌'
        })
      if (a !== 'round')
        return ask(s, id, '手掌下的鼓面', '有东西在另一侧轻轻顶了一下。', { round: '让鼓走一圈' })
      break
    case 'tide':
      if (a === 'rod') f.chorusRod = true
      if (!f.chorusRod) return ask(s, id, '隔声簧片', '本地试杆连着三条簧。', { rod: '拨动本地试杆' })
      if (a === 'short') f.chorusStamp = true
      if (!f.chorusStamp)
        return ask(
          s,
          id,
          '先夹住盖印声',
          a === 'long' ? '呼吸也没了。松开重听。' : '短簧在同一格盖章。墙上的簧跟杆动，地底长簧不动。',
          { long: '夹地底长簧', short: '夹同格短簧', rod: '重听' }
        )
      if (a !== 'wall')
        return ask(
          s,
          id,
          '把墙声也分出去',
          a === 'long' ? '唯一不随试杆变化的呼吸消失了。摘下重夹。' : '墙上的簧跟杆动，地底长簧不动。',
          { wall: '压住墙上传声簧', long: '夹地底长簧', rod: '重听' }
        )
      break
    default:
      throw new ApiError('没有可以比对的证据')
  }
  f.chorusReader = true
  return note(s, '第二道浅纹', '低处的线几乎贴在旧铜上。沿着它，能摸到手摇铜鼓的独立手柄。')
}

function drum(s: GameState, id: string, a: string) {
  const f = s.flags
  if (s.journey!.record) return note(s, '压在蜡板上的呼吸', '第二口气长一些，结尾向上挑。远处有人在回答。')
  if (a === 'turn') f.chorusTurn = true
  if (!f.chorusTurn)
    return ask(s, id, '旧鼓上有两道呼吸', '没有线通向新机芯。你握住一只磨得发亮的手柄。', {
      turn: '转动手摇铜鼓'
    })
  if (a === 'lift') f.chorusLift = true
  if (!f.chorusLift)
    return ask(s, id, '一深一浅', '发声沟里有两口气。回声沟同格盖下「平安」，遮住了下面的浅纹。', {
      lift: '抬起代答机的压纸轮'
    })
  if (a === 'replay') f.chorusReplay = true
  if (!f.chorusReplay)
    return ask(s, id, '压纸轮已经抬起', '第一道线从山壁里出来，沿着鼓面走。', { replay: '从开头再听' })
  if (a === 'extend') f.chorusExtend = true
  if (!f.chorusExtend)
    return ask(s, id, '等一等', '最深的线停在旧印下面。再往后，是一道刀尖细的划痕。', {
      extend: '让鼓多转两格'
    })
  if (a === 'press') f.chorusWax = true
  if (!f.chorusWax)
    return ask(s, id, '从远处来的一条线', '第二口气更长，末梢向上挑。', { press: '把两段都压到蜡板上' })
  if (a === 'answer') {
    readRecord(s)
    return note(
      s,
      '另一边在回答',
      '「我们每次说『平安』的时候，它听见了什么？」\n值守人停下铜鼓。墙后闷响一声，又一声。\n「大概听见我们一直在打断它。」\n请两处不同地方的伙伴亲手接力。'
    )
  }
  const demo = f.capitalGuardian ? '闻砚' : '值守人'
  const hint = a === 'same' ? '两段末梢对不齐。' : a === 'show' ? demo + '拉开两段，抬起压轮，再转两格。' : ''
  return ask(s, id, '末梢的方向', hint + '第一道短，收尾向下。第二道长，末梢上挑。', {
    same: '同一个声音绕回来',
    answer: '另一边在回答',
    show: '请' + demo + '再演示'
  })
}

function act(s: GameState, id: string, a: string) {
  check(visible(s, id), '现在还不能到这里')
  switch (id) {
    case 'capitalCart':
    case 'capitalPier':
    case 'capitalWell':
    case 'capitalDoor':
    case 'capitalBox':
    case 'capitalCanal':
    case 'capitalMud':
    case 'capitalFish':
    case 'capitalGauge':
    case 'capitalBoatman':
    case 'capitalHoles':
    case 'capitalLock':
    case 'capitalLadder':
      return water(s, id, a)
    case 'capitalKeeper':
    case 'capitalLetter':
    case 'capitalRoll':
    case 'capitalWen':
    case 'capitalBed':
    case 'capitalWall':
    case 'capitalCord':
    case 'capitalLeaf':
    case 'capitalFoot':
    case 'capitalCatch':
    case 'capitalPrint':
      return mail(s, id, a)
    case 'capitalSeason':
    case 'capitalDay':
    case 'capitalPeaks':
      return sky(s, id, a)
    case 'capitalShears':
      return shears(s, id, a)
    case 'capitalTrack':
      return track(s, id, a)
    case 'capitalTrial':
      return trial(s, id, a)
    case 'capitalEcho':
      return echo(s, id, a)
    case 'capitalDesk':
      return desk(s, id, a)
    case 'capitalFerry':
    case 'capitalRelay': {
      if (!s.flags[id]) return model(s, id, a)
      if (!s.journey!.core) return note(s, '空槽', '模型已经取下。等两处都试过，回检修桌。')
      if (id === 'capitalFerry' && s.journey!.core === 'ferry' && !s.flags.capitalDepart)
        return launch(s, id, a)
      if (!s.flags.capitalHandover)
        return note(s, '机芯已经铆死', costs[s.journey!.core] + objective(s).text + '。')
      return finale(s, id, a, id === 'capitalFerry' ? 'road' : 'tide')
    }
    case 'capitalHigh':
    case 'capitalLow':
      return lamps(s, id, a)
    case 'capitalBook':
      return s.flags.capitalHandover ? finale(s, id, a, 'watch') : book(s, id, a)
    case 'capitalRoof':
      return finale(s, id, a, 'chorus')
    case 'capitalPie':
    case 'capitalBasket':
      return pie(s, id, a)
    case 'capitalSun':
    case 'capitalShaft':
    case 'capitalWindow':
      return flower(s, id, a)
    case 'capitalRope':
      return rope(s, id, a)
    case 'capitalOld':
      return reader(s, id, a)
    case 'capitalDrum':
      return drum(s, id, a)
    default:
      throw new ApiError('请回到王城')
  }
}

export function enter(s: GameState, id: string) {
  act(s, id, '')
}
export function advancePanel(s: GameState, p: Panel, choice: string) {
  if (p.point !== 'capitalAside') act(s, p.point, choice)
}
