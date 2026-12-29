import { POINTS, visible, type GameState, type Panel } from '../../shared/game'
import { boards } from '../../shared/lands/outpost'
import { begin } from '../battle'
import { check } from '../errors'
import { completeStory, show, travel } from '../journey'
import { add, rest } from '../party'

const posts = {
  outpostLow: {
    action: '拂开浮雪',
    flag: 'short',
    fit: '短三角离水一指，灯照到膝盖。雾里露出中岗的半扇帘。',
    clue: '栏板底下全是雪水。插孔离水只有一段。',
    wrong: '布尖吸饱了水，灯把手往下沉。'
  },
  outpostMid: {
    action: '拉防风帘',
    flag: 'double',
    fit: '两条尾巴各扣一根短杆。腰际风停，末灯在墙后亮了一下。',
    clue: '帘后两根并排的短杆，中间隔了一掌。单边吃风就打翻腰灯。',
    wrong: '一根杆吃了劲，另一根朝你脸上扫来！'
  },
  outpostHigh: {
    action: '蹲到下坡的视线',
    flag: 'long',
    fit: '长窄旗刚好探出一道边。下岗有人举起一只补过的手套。',
    clue: '肩高的灯贴着墙。旗要越过两段墙头，下面才看得清。',
    wrong: '风雪一过，墙头上什么也没剩。'
  }
}
const traces: Record<string, string[]> = {
  outpostWest: ['问讯压出一枚深印。', '过一格。几粒雪在边上跳。', '过两格。细波又起，先长后短，纸边缺一角。'],
  outpostNorth: ['问讯压出一枚深印。', '过一格。风停下来。', '过两格。纸上只有一条平线。'],
  outpostEast: ['问讯压印的同时，旁边多了一枚一模一样的印。', '过一格。没有新痕。', '过两格。没有新痕。']
}

function act(s: GameState, id: string, a: string) {
  check(visible(s, id), '先回雪墙看看哪一岗还缺人')
  const f = s.flags,
    p = s.puzzle,
    lead = s.party[0]
  const name = POINTS[id].name
  const ask = (text: string, options: Record<string, string>, step = 0) =>
    show(s, id, name, text, {
      kind: 'puzzle',
      canClose: true,
      step,
      choices: Object.entries(options).map(([id, label]) => ({ id, label }))
    })
  const note = (text: string) => show(s, 'outpostAside', name, text)

  switch (id) {
    case 'outpostBack':
      if (a === 'church') return travel(s, 'church', 'churchBack')
      if (a === 'store') f.outpostKit = false
      if (!f.outpostKit || f.outpostLamp)
        return ask(a ? '用具交回值守箱。立好的旗留在原处。' : '沿墙下的脚印回去就是教堂。', {
          church: '回教堂'
        })
      return ask('阿榆指指雪墙。「先下山也成。要我帮你收好东西吗？」', {
        store: '寄存没用完的用具',
        church: '保留布置，回教堂'
      })
    case 'outpostBoard':
      if (s.journey?.evidence)
        return note('手套缺了一个指尖。另一枚手印有五根手指，旁边是「' + lead.name + '」。')
      if (!f.outpostBoard && a !== 'sweep')
        return ask('一枚手印盖得高高的。板底黑压压一片。', { sweep: '扫掉板上的雪' })
      f.outpostBoard = true
      return note('「求救一次，已交下一班。」一双脚印朝着你，足跟却一直退到遮风墙后。')
    case 'outpostYu':
      if (s.journey?.evidence) return note('阿榆伸直手指，先数自己的，再数你的。「今晚这里有十根。」')
      if (!f.outpostYu) {
        if (a !== 'ask')
          return ask('阿榆把一双靴子倒过来烤。「坐大的。小的是给下一个人留的。」', {
            ask: '下一个人个子很小？'
          })
        f.outpostYu = true
        return note('「不知道。大的那只烤破了，坐上去漏风。」她拍拍小凳，直起腰时，左手还攥得紧紧的。')
      }
      if (!f.outpostSigned)
        return note(
          f.outpostBrickSet && !f.outpostBrick
            ? '阿榆把暖砖放在手心里。「等你们把灯送上去，我就下班。」'
            : '「哪怕只有一个人，接班印也不能少。」她吹掉左手套上的冰花。'
        )
      if (a === 'nw') f.outpostDirection = true
      if (!f.outpostDirection)
        return ask(
          (a ? '她摇摇头。「那张纸没有我的手印。」' : '') + '阿榆把簿子合上。「这么多年，我朝哪边守着？」',
          { north: '正北', ne: '东北', nw: '西北' }
        )
      if (a !== 'two')
        return ask(
          a === 'nw' || !a
            ? '「你也听见了？问讯以后还要等多久？」'
            : '「那会儿只有盖印和雪声。看那枚手印往后数。」',
          { zero: '同一格', two: '晚两格', one: '晚一格' }
        )
      completeStory(s, 'watch')
      add(s, 'outpostPage')
      return note(
        '「西北，晚两格。」阿榆慢慢张开左手。「原来还有这一根。我戴了三层手套，老数不全。」她把手套洗净晾在小凳上，把交班簿拓页递给你。'
      )
    case 'outpostSeat':
      if (s.journey?.evidence) return note('小凳上叠着洗好的手套。大凳的破洞也补好了。')
      if (f.outpostSeat) return note('从这里看，黑板底下密密麻麻全是同一只手。')
      if (a !== 'small')
        return ask(
          a ? '一股凉风直往领口钻。底下的手印还是看不全。' : '黑板上面的手印干了。底下的还沾着墨。',
          { large: '坐大的', small: '坐小的' }
        )
      f.outpostSeat = true
      return note(
        '现在看清了。每一只左手都缺一个指尖。阿榆抬起补过的手套。「我下班，再接我的班。」' +
          (lead.id === 'hero' ? '诺尔说，手套也想请一天假。' : '')
      )
    case 'outpostStove':
      if (a !== 'rest')
        return ask(
          '炉门上画着膝、腰、肩三道线。' + (f.outpostNoodles ? '灶上煨着两份面。' : '红炭烧得正旺。'),
          { rest: '坐下烤火，全队恢复' }
        )
      rest(s)
      return note('鞋底烤干了，四个人都有力气再上坡。')
    case 'outpostBox': {
      const set = [
        f.outpostLow ? '下岗' : '',
        f.outpostMid ? '中岗' : '',
        f.outpostHigh ? '末灯' : ''
      ].filter(Boolean)
      const ready = set.length ? set.join('、') + '的旗已立好。' : '三面布旗还卷在一起。'
      if (f.outpostLamp) return note(ready + '空箱里留着一盏备用灯。')
      if (!f.outpostKit && a !== 'take')
        return ask(ready + (f.outpostBrickSet ? '' : '炉边烘着一块暖砖。'), { take: '取出剩下的用具' })
      f.outpostKit = true
      return note(ready + '箱盖内写着「先试灯，后立旗。膝、腰、肩，换手才好接班」。')
    }
    case 'outpostLow':
    case 'outpostMid':
    case 'outpostHigh': {
      const post = posts[id]
      if (f[id]) return note(post.fit)
      if (a === 'try') f[id + 'Seen'] = true
      if (!f[id + 'Seen']) return ask('雪里的灯把手纹丝不动。', { try: post.action })
      if (a === post.flag) {
        f[id] = true
        return note(post.fit)
      }
      return ask(
        (a && a !== 'try' ? post.wrong : '') + post.clue,
        {
          long: '三段 · 长窄旗',
          short: f.outpostLow ? '比照下岗 · 一段短三角' : '一段 · 短三角旗',
          double: f.outpostMid ? '比照中岗 · 两段双尾' : '两段 · 双尾方旗'
        },
        1
      )
    }
    case 'outpostTongue':
      if (f.outpostPulse) return note('一长一短，堵住风口也不停。')
      if (a === 'look') f.outpostLook = true
      if (!f.outpostLook) return ask('三面旗都绷得紧紧的。', { look: '从末灯看下岗' })
      if (a !== 'clip')
        return ask(
          (a === 'rock' ? '松开手，岩边的铜舌又抖起来。' : '三个灯焰都往东，只有岩后那一缕往西抖。') +
            '两支铜舌隔着一块木板。',
          { rock: '夹住岩边那支', clip: '夹住风口那支' }
        )
      f.outpostPulse = true
      return note(
        (lead.id === 'ranger' ? '你和雷恩一左一右挡住风。' : '') +
          '风口不响了，隔着手套仍能感觉到岩下一长一短。「守完这班，咱们去窗前找方向。」'
      )
    case 'outpostAxle':
      if (f.outpostLamp) return note('轮轴不再打滑。阿榆把值守章挂回了交班窗。')
      if (a) {
        f.outpostBrickSet = true
        f.outpostBrick = a === 'brick'
        return note(
          f.outpostBrick
            ? '暖砖贴在轴上，能挡住第一次结冰。'
            : '阿榆用手裹住暖砖。「扣子冻上，记得用手呵开。」'
        )
      }
      return ask(
        '旧锁扣结了白霜。' +
          (f.outpostBrickSet ? (f.outpostBrick ? '暖砖在轴心。' : '阿榆捧着暖砖。') : '阿榆搓了搓冻红的手。'),
        { brick: '压住轴心，化冰一次', hands: '给阿榆暖手，手动除冰' }
      )
    case 'outpostLamp':
      if (a === 'start') return begin(s, id)
      return ask(
        (lead.id === 'mage' ? '你请米娅帮着扶灯。' : '') +
          '阿榆把灯滑回下岗。「一岗一换手。风、雪、冰轮流来。送到最上面再递牌，灯罩撑不住两次。」' +
          (f.outpostBrick ? '轴心热着。' : '暖砖在阿榆手里。'),
        { start: '接过雪线灯' }
      )
    case 'outpostWindow':
      if (!f.outpostBook) {
        if (a !== 'open')
          return ask('三盏灯稳稳地亮着。阿榆摘下值守章，把交班簿推过来。', { open: '接章，翻到最底下一行' })
        f.outpostBook = true
        return note(
          '「西北，晚两格，还在等。」往前翻一年，每一行都一样。窗外有三面空槽，值守章正好能压住问讯纸。'
        )
      }
      if (f.outpostSigned)
        return note('交班人阿榆，接班人' + lead.name + '。拓页上，问讯右边第二格有一长一短两道细波。')
      if (!boards.every((key) => f[key])) return note('西北、正北、东北。三张纸都带回来，才能压住整本簿子。')
      if (a === 'stack') f.outpostStack = true
      if (!f.outpostStack) return ask('三张纸，三种印。把问讯的深印放在一起。', { stack: '叠在交班簿上' })
      if (a !== 'sign')
        return ask('西北纸的缺角正嵌进那只左手。阿榆松开值守章。「接班那一栏……空得下吗？」', {
          sign: '写下「' + lead.name + '」，按手印'
        })
      f.outpostSigned = true
      return note('墨没干，你的手和她的手就挨在了一起。把这一页拓下来，回灶边念给她听。')
    case 'outpostBowl':
      if (f.outpostNoodles) return note('刻痕留在门框。灶上两份面，各放了一双一样长的筷子。')
      f.outpostBowl = true
      if (!f.outpostChip) return note('一根长，一根短。短的断口夹着中岗风帘的蓝线。')
      if (a === 'fit') f.outpostFit = true
      if (!f.outpostFit) return ask('木片上的细纹好像能接上筷子。', { fit: '把木片贴到短筷底部' })
      if (a === 'trace') f.outpostTrace = true
      if (!f.outpostTrace)
        return ask(
          (a === 'glue' ? '阿榆连忙按住你的手。「胶会糊住那条线。」' : '两根一样长了。') +
            '「小时候每长高一点，我就在木头上刻一刀。」',
          { glue: '粘好短筷', trace: '把刻痕转到门框' }
        )
      if (a !== 'glue')
        return ask(
          (lead.id === 'healer' ? '你和莉娅把灯光反射到木尺上。' : '') + '最后一刀，恰好和她的肩一样高。',
          { glue: '接好筷子' }
        )
      f.outpostNoodles = true
      return note('「总算能把两根一起伸进锅里了。」她又往锅里添了一把面。')
    case 'outpostChip':
      if (f.outpostChip) return note('蓝线还留在帘子上。')
      if (a !== 'take') return ask('帘角卡着一片刻满细痕的木头。', { take: '拆线取出' })
      f.outpostChip = true
      return note('断口是圆的，连着半个小小的「榆」字。')
    default: {
      const trace = traces[id]
      if (a === 'again') p[id] = 0
      if (a === 'insert' || a === 'cover' || a === 'turn') p[id] = (p[id] || 0) + 1
      const step = p[id] || 0
      if (!step) return ask('把纸压在铜舌下头。', { insert: '插入听雪板' })
      if (step === 1) return ask('风一吹，整行都在动。', { cover: '遮风孔，盖下问讯印' })
      if (step === 4) f[id] = true
      const text = trace.slice(0, step - 1).join('\n')
      return ask(text, step === 4 ? { again: '取下重测' } : { turn: '齿盘前进一格' }, step)
    }
  }
}

export function enter(s: GameState, id: string) {
  act(s, id, '')
}
export function advancePanel(s: GameState, p: Panel, choice: string) {
  if (choice) act(s, p.point, choice)
}
