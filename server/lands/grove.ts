import type { GameState, Panel } from '../../shared/game'
import { claimEncounter } from '../../shared/balance'
import { canRelay } from '../../shared/journey'
import { allLetters, allSigns, hasClue, homes, marks, openRoad, signs } from '../../shared/lands/grove'
import { roleName } from '../../shared/roles'
import { begin } from '../battle'
import { ApiError, check } from '../errors'
import { completeRegion, completeRelay, show, travel } from '../journey'
import { add, rest, reward } from '../party'

type Choices = Record<string, string>
function ask(s: GameState, point: string, title: string, text: string, options: Choices) {
  show(s, point, title, text, {
    kind: 'puzzle',
    canClose: true,
    choices: Object.entries(options).map(([id, label]) => ({ id, label }))
  })
}

function note(s: GameState, title: string, text: string) {
  show(s, 'groveAside', title, text)
}

const cuts = { one: 'Ⅰ 一道凿', two: 'Ⅱ 两道凿' }

function sign(s: GameState, id: string, action: string) {
  const f = s.flags
  const inward = id === 'groveRoot'
  const pattern = inward ? 'Ⅱ · 朝里' : 'Ⅰ · 朝外'
  if (f[id + 'Sign']) return note(s, '矮了一截', pattern + '。崭新的刻印旁，多了枚小小的炭手印。')
  if (action === 'copy') f[id + 'Copy'] = true
  if (!f[id + 'Copy'])
    return ask(s, id, '小栎仰着头', '高牌上刻着「' + pattern + '」。一阵风，牌子又钻进了树叶里。', {
      copy: '把高牌拓在树皮上'
    })
  if (action === 'back') f[id + 'Back'] = true
  if (action === 'kneel') f[id + 'Back'] = false
  if (f[id + 'Back'])
    return ask(s, id, '是谁把牌偷走了？', '小栎站到路上，两只手背到身后。「猜猜我看见几个？」', {
      kneel: '蹲到他身边看'
    })
  if (action === 'front') {
    f[id + 'Sign'] = true
    return note(
      s,
      '刚刚好',
      pattern +
        '。最矮的手摸到了刻痕。' +
        (allSigns(s) ? '去换班亭找小栎。' : '小栎把多余的树皮夹进你的腰带。')
    )
  }
  return ask(
    s,
    id,
    '把低牌贴在哪里？',
    (action === 'kneel' ? '树干把背后的牌挡得严严实实。' : '') +
      '抬头能看见「' +
      pattern +
      '」。要让过路的孩子平视也能看见。',
    { back: '压到树背低处', front: '压到临路低处' }
  )
}

function roots(s: GameState, id: string, a: string) {
  const f = s.flags,
    lead = s.party[0]
  switch (id) {
    case 'groveGate':
      if (a === 'ridge') return travel(s, 'ridge', 'ridgeFork')
      return ask(
        s,
        id,
        '回北岭的邮车',
        f.groveSafe && !f.groveRescue
          ? '青禾把乘客安顿在起台，扎牢每根绳头。「交给我，你们回来再开轮。」'
          : '车夫在亭柱贴了张新纸。「林子里认不准方向，就沿着一道凿回来。」',
        { ridge: '搭车回北岭三路坡' }
      )
    case 'groveRoad':
      if (a === 'capital' && openRoad(s)) return travel(s, 'capital')
      return ask(s, id, '山腹的交点', '两道来声在山腹交会。车夫往脚边的篓子塞了两把草料。', {
        capital: '沿车道下地下王城'
      })
    case 'groveInn':
      if (a === 'rest') {
        rest(s)
        return note(
          s,
          '换班亭',
          '有人拿草编的枕头换走了你的背包。再睁眼，背包靠在枕头边。全队生命和魔力已恢复。'
        )
      }
      return ask(
        s,
        id,
        '换班亭',
        f.groveCape
          ? '小栎闭着眼带了一队孩子进门，最后一个正拉着他的袖子。'
          : '门帘拴在低处，只够小孩子打的结。',
        f.groveSmall ? { rest: '靠着草枕休整', sign: '查看亭门路牌' } : { rest: '靠着草枕休整' }
      )
    case 'groveRoot': {
      if (f.groveHand) return note(s, '断根', '树另一头留下两道浅凿，一道小指甲印。')
      if (a === 'tap') f.groveTap = true
      if (!f.groveTap)
        return ask(
          s,
          id,
          '手心里的路',
          a === 'pull'
            ? '小栎抓得更紧。青禾指指他的空手，屈起手指做了个敲木头的动作。'
            : lead.name +
                '「它还会长回去吗？」\n巡林人青禾正给拔了根的树重新刻路。「长不回去了。可那边有人抱着它。」\n一只小手从木屑里伸出来，抓住了你的食指。',
          { pull: '拉一把', tap: '敲一下树' }
        )
      if (a === 'two') {
        f.groveHand = true
        return note(
          s,
          '小栎摊开手',
          '小栎拿另一只手在你手心划了一刀，指指换班亭。他想自己认路。' +
            (lead.id === 'healer'
              ? '\n你把手摊平。雷恩解下会吓到他的金属扣。诺尔在后面扮猞猁，莉娅小声提醒「它哪有那么多牙」。'
              : '')
        )
      }
      return ask(
        s,
        id,
        '把路画进手心',
        (a === 'one'
          ? '小栎把手翻过来，摸了摸你漏掉的那道。'
          : '他也回敲了一下，把手摊开。青禾示意你照树皮画。') + '\n树皮上两片浅木屑挨在一起。',
        cuts
      )
    }
    case 'grovePath':
      if (a === 'one') f.groveWay = true
      if (!f.groveWay)
        return ask(
          s,
          id,
          '小栎想往哪边走？',
          a === 'two'
            ? '「那边要往里钻啦！」他在你手里又划了一道。'
            : '一棵矮树刻着两道，另一棵刻了一道。想想小栎在你手里留下的记号。',
          cuts
        )
      if (a === 'walk' || a === 'shield') {
        f.groveChild = true
        f.groveShield = a === 'shield'
        const lift =
          lead.id === 'hero'
            ? '你翻过盾，诺尔把纸包折成靠背。米娅问他能不能走，莉娅把两种刻痕画在纸背。'
            : roleName(s, 'hero') + '把盾递到小栎面前。'
        return note(
          s,
          '朝外的一刀',
          lift +
            '\n' +
            (a === 'walk'
              ? '小栎摇摇头，沿着单凿自己走到了亭门。'
              : '他坐在盾里，越过盾沿指着下一棵单凿矮树。') +
            '「到了！里面是伤员棚，外头是亭门。」'
        )
      }
      return ask(s, id, '朝亭门去', '小栎沿单凿跑了两步，又伸手来牵你。', {
        walk: '让他自己走',
        shield: '让他坐盾指路'
      })
    case 'groveBark': {
      if (f.groveBark) return note(s, '两块练习树皮', 'Ⅱ 进林去伤员棚。Ⅰ 出林去换班亭。' + methods(s))
      if (a === 'flip') f.groveSpoiled = false
      if (a === 'one' || a === 'two') {
        if (a !== (f.groveIn ? 'one' : 'two')) f.groveSpoiled = true
        else if (!f.groveIn) f.groveIn = true
        else {
          f.groveBark = true
          return note(
            s,
            '空出来的手',
            '青禾用拇指盖住两道中的一道。「进林凿两刀。往外走，一刀就够了。空出来的手得扶人。」\n两块树皮拓进了手记。' +
              methods(s)
          )
        }
      }
      if (f.groveSpoiled)
        return ask(s, id, '青禾倒过来摸了摸', '小栎「我刚才沿着一道凿出来的呀。」', { flip: '翻过树皮重刻' })
      return ask(
        s,
        id,
        f.groveIn ? '第二块 · 朝亭门' : '第一块 · 往伤员棚',
        f.groveIn
          ? '「往里」挂了两道。出林的人，空得出几只手？'
          : '断根的新凿引人进林。小栎把朝外的那一刀画在你手里。',
        cuts
      )
    }
    case 'groveCen': {
      const later =
        f.capitalProjection || s.journey?.core ? '\n听说闻砚还在，岑叔停了笔。「他那把钳子补好没有？」' : ''
      if (a === 'list') {
        f.groveList = true
        return note(
          s,
          '门板上的名册',
          '采药姐妹、腿伤的炭工、在后头看索的老陶。岑叔腰上的引路钟叮了一声。\n「喊声在西边，活人在东边。我昨晚上去过一趟，听见自己在底下喊救命。」' +
            later
        )
      }
      if (f.groveList)
        return note(s, '岑叔', '「两个采药的，烧炭的，制陶的。等他们到了，我就下班。」' + later)
      return ask(
        s,
        id,
        '守护者岑叔',
        '青禾把短蓑衣披在师父肩上。岑叔一手抱名册，一手往门上写，写了四行才停。',
        { list: '核对名册，问昨夜的喊声' }
      )
    }
    case 'groveOak':
      if (f.groveCape) return note(s, '小栎', '「排好队，我今天是第一个认得路的。」')
      if (a === 'accept') {
        f.groveSmall = true
        return note(
          s,
          '矮一点的路',
          '「断根、东枝底板、换班亭。把他们头顶的牌印下来，贴到这儿。」小栎把手比在自己眼睛前面。'
        )
      }
      if (!f.groveSmall)
        return ask(s, id, '小栎', '「外头三个孩子都说，去棚里的路没做记号。」他踮起脚，头顶刚碰到牌底。', {
          accept: '帮他们添几块低牌'
        })
      if (!allSigns(s)) return note(s, '小栎', '「断根往里，底板和亭门往外。东枝底板要等绳子架好才能去。」')
      if (a === 'cape') {
        f.groveCape = true
        add(s, 'groveCape')
        return note(
          s,
          '巡林披肩',
          '小栎替你扣上叶形别针。「这一面朝外。」\n防御 +3，旭日斩、掩护、破甲箭和牵引箭少耗 1 魔力。'
        )
      }
      return ask(s, id, '矮一点的路', '三个孩子一路摸着刻印进了亭门。小栎从包里捧出一件巡林披肩。', {
        cape: '俯身接过披肩'
      })
  }
}

function methods(s: GameState) {
  const known = s.journey?.choices
  return (
    (known?.harbor ? '\n' + roleName(s, 'ranger') + '画了小满的假回灯。「变个敲法，看它还会不会跟。」' : '') +
    (known?.salt ? '\n' + roleName(s, 'healer') + '点点棚图。「像盐原的旧帐位，柱子没了，洞还在。」' : '')
  )
}

function lynx(s: GameState, id: string, a: string) {
  const f = s.flags,
    lead = s.party[0]
  if (id !== 'grovePounce') {
    f[id] = true
    return id === 'groveShort'
      ? note(s, '短痕旁边的树脂', '路标给划花了，爪尖一落地，头顶树铃就自己响起来。')
      : note(s, '长痕下的一截铜丝', '铜丝一直绷到悬枝背面。上面有个影子正弓身蹬树。')
  }
  if (a === 'look') f.groveClaw = true
  if (!f.groveClaw)
    return ask(
      s,
      id,
      '别让它跳',
      '每跳一次，枝头就往下沉一寸。青禾按住你的手腕。「先看看它用哪只脚蹬地。」',
      { look: '从侧面看后爪' }
    )
  if (a === 'fight') return begin(s, 'grovePounce')
  if (a === 'basket') f.groveBait = true
  if (!f.groveBait)
    return ask(
      s,
      id,
      '悬枝下的伏击',
      '后爪套着旧猎环，铜丝牵到铃架，圈里卡着一枚肩铃。' +
        (lead.id === 'ranger'
          ? '\n你认出了活结。雷恩揉揉上回被网勒过的肩，莉娅背着米娅给她的灯系上保险绳。'
          : ''),
      { basket: '绕到树背，放低食篓', fight: '迎战，等青禾割绳' }
    )
  if (a === 'hold') f.groveHold = true
  if (!f.groveHold)
    return ask(
      s,
      id,
      '松绳之前',
      a === 'touch' ? '爪子一动，上面的铜丝就绷紧了。' : '它低头钻进了食篓。上方的绳还扯住爪子。',
      { touch: '直接碰环', hold: '请青禾托住上绳', fight: '正面迎战' }
    )
  if (a === 'push') {
    const loot = claimEncounter(s, 'grovePounce', reward, add)
    return note(s, '一绺草垫', '猞猁抽出脚，衔走一绺草垫。旧肩铃落在你手里，刻着炭工的名字。\n' + loot)
  }
  return ask(
    s,
    id,
    '猎套的活环',
    a === 'pull'
      ? '向上拔反而越收越紧。赶快退回来。'
      : a === 'try'
        ? '你把备用环套在腕上。往指尖推，环慢慢松开。'
        : '青禾双手稳住绳。爪尖上方的活环还有一指余量。',
    { try: '在手腕试备用环', pull: '向上拔', push: '往爪尖推', fight: '转入战斗' }
  )
}

function trail(s: GameState, id: string, a: string) {
  const f = s.flags,
    p = s.puzzle
  if (id === 'groveBirch') {
    if (f.groveLocated) return note(s, '桦林岔道', '西井还在喊，东枝底板上多了一条带结的绳。')
    const options: Choices = { marks: '循树干上的凿痕' }
    if (s.journey?.choices.harbor) options.knock = '借雾港的办法，敲一下木槌'
    if (s.journey?.choices.salt) options.sill = '照盐原旧帐位找棚基'
    if (a) {
      p.groveTrail = a === 'marks' ? 1 : a === 'knock' ? 2 : 3
      return note(
        s,
        '谁在树底下？',
        [
          '青禾「新凿的两刀会露白。看看西井、炭窑和东枝站，再找有人的退路。」',
          '一敲，西井回一下，炭窑无声，东枝也回一下。索桥断了，叶子挡住了下面的两道栏。去双栏绳桩改变约定。',
          '旧哨棚正对着救援通道，棚窗早烧光了。去炭窑翻翻旧灰。'
        ][p.groveTrail - 1]
      )
    }
    return ask(
      s,
      id,
      '桦林岔道',
      '「快来，快来！」肩铃明明在你手里。\n青禾「真要喊，我师父会先告诉你别踩哪块板。」' +
        methods(s) +
        (p.groveTrail ? '\n换条路找也行，看过的线索都还在。' : ''),
      options
    )
  }
  if (id === 'groveLine') {
    if (f.groveLocated)
      return note(
        s,
        '双栏绳桩',
        f.groveRope ? '低栏上的粗绳一直通到林下。' : '绳头像是让人攥住了。底板缝里伸出一块湿木片。'
      )
    if (p.groveTrail === 2 && !f.groveHammer) {
      if (a === 'ropes') f.groveLight = true
      if (!f.groveLight)
        return ask(s, id, '看不见的两道栏', '树叶遮住了人影。青禾抖开两根带结的轻绳。', {
          ropes: '请青禾分别搭在高低栏上'
        })
      if (a === 'twice') f.grovePact = true
      if (!f.grovePact)
        return ask(
          s,
          id,
          '仍只敲一下木槌',
          a === 'same'
            ? '西井和东枝都只回了一下，还是分不清。'
            : '西井传声筒照样学舌。怎样让抓住绳的人跟它敲得不一样？',
          { same: '跟着木槌敲', twice: '抓住绳结，敲两下' }
        )
      if (a !== 'pass')
        return ask(s, id, '看绳结', '西井仍回一下。高栏轻绳没动，下栏绳结绷紧，连回两下。', {
          pass: '把木槌传给回敲的人'
        })
      f.groveHammer = true
    }
    if (!hasClue(s)) return note(s, '双栏绳桩', '青禾先在桩上留了活结。「还有没查过的地方呢。」')
    if (a === 'lower') {
      f.groveLocated = true
      return note(s, '低栏背后', '东枝站下层的绳被拉住了，一块烧出深槽的湿木片从底板缝里探出来。')
    }
    const clue = [
      '仅东枝两刀露白，上端断了，湿炭指印擦到低栏。',
      '西井原样回敲，东枝只有低栏绷紧回了两下。',
      '暗道一路向下，尽头正是东枝底板，门闩后有四双脚。'
    ][p.groveTrail - 1]
    const miss: Choices = {
      west: '绳头碰到铜筒，筒里传出同一声响。',
      kiln: '绳头只擦上了冷灰。',
      upper: '高栏连根卷起，绳头穿过了空隙。'
    }
    return ask(s, id, '在哪一侧放绳？', (miss[a] ? miss[a] + '收回绳头。\n' : '') + clue, {
      west: '西井',
      kiln: '炭窑',
      upper: '东枝站上层',
      lower: '东枝站下层'
    })
  }
  if (p.groveTrail === 1 && marks.includes(id)) {
    f[id + 'Mark'] = true
    if (id === 'groveWell') return note(s, '西井 · Ⅱ', '两道凿痕已被树脂填平，传声筒里还在喊救命。')
    if (id === 'groveKiln') return note(s, '炭窑 · Ⅰ', '一道深痕，指向换班亭。炭堆上没有脚印。')
    if (a === 'below') f.grovePrint = true
    if (f.grovePrint) return note(s, '低栏的指印', '湿炭指印从树背一直擦到低栏。上端已被树根带走。')
    return ask(
      s,
      id,
      '东枝站 · Ⅱ',
      '两道浅凿露白。往外的两道单凿分别通向上下两层。' +
        (a === 'above' ? '上端已被树根带走，只剩半截高栏。' : ''),
      { above: '攀上高栏', below: '沿着低栏摸过去' }
    )
  }
  if (id === 'groveKiln') {
    f.groveAsh = true
    return note(s, '窑灰下的三只洞', '你掸掉窑灰，找出一张缺了面的旧凳。灶口留下一个方洞，窗边有两个圆洞。')
  }
  if (id === 'groveSill') {
    if (a === 'square') f.groveSquare = true
    if (!f.groveSquare)
      return ask(
        s,
        id,
        '复原哨棚',
        '凳腿两圆一方。旧灶边的灰印带着直角。' + (a === 'round' ? '圆腿在灶边晃个不停。' : ''),
        { round: '圆脚朝灶', square: '方脚朝灶，圆脚入洞' }
      )
    if (a !== 'sit')
      return ask(s, id, '窗下的旧凳', '站着看只能看见一片树叶。窗下有人坐过的凹痕。', {
        sit: '坐到旧凳上看窗框'
      })
    f.groveWindow = true
    return note(s, '树根背后', '窗框恰好框住一扇积满落叶的暗门。')
  }
  if (a !== 'leaves')
    return ask(s, id, '积叶暗门', '藤叶下半个铁环泛着光。', { leaves: '扒开积叶，沿暗道向下' })
  f.groveTunnel = true
  return note(s, '门闩后面', '四双脚！头顶的烙印是「东枝站底板」。门口太窄，挪不动伤员。去双栏绳桩放绳。')
}

function floor(s: GameState, id: string, a: string) {
  const f = s.flags
  if (f.groveSafe)
    return note(
      s,
      '东枝底板',
      f.groveRescue ? '门闩后只留下一道粉笔画的笑脸。' : '老陶牢牢攥着总闸。「别急，我得等最后一个人先走。」'
    )
  if (a === 'one') f.groveReply = true
  if (!f.groveReply)
    return ask(
      s,
      id,
      '湿木片上的一条深槽',
      a === 'two'
        ? '木片被推了回来。两道凿指向更深处，下面的人要找出口。'
        : '木片从下面递上来。「这头能出去吗？」把回话描在槽里。',
      cuts
    )
  if (a === 'drop') f.groveRope = true
  if (!f.groveRope)
    return ask(s, id, '反向求援', '木片消失了。树冠上，青禾抱着一卷粗绳，等你的手势。', {
      drop: '朝下放救援绳'
    })
  if (a === 'turn') f.groveNail = true
  if (!f.groveNail)
    return ask(
      s,
      id,
      '树上多了一行粉笔字',
      '粗绳接通林下。炭工攥住绳，喉咙里全是烟。他掏出半截焦黑的粉笔，写下「谢谢。麻烦转身」。',
      { turn: '转过身，等他示意' }
    )
  if (a !== 'arrow')
    return ask(s, id, '一声轻咳', '一条裤腿还被纤绳钉在板上。' + (a === 'tug' ? '他赶紧抓住裤腰。' : ''), {
      tug: '帮忙往上拉',
      arrow: '请' + roleName(s, 'ranger') + '射断纤绳'
    })
  f.groveSafe = true
  return note(
    s,
    '四件行李',
    '炭工坐稳，连粉笔都交了出来。采药姐妹放下两篓石头。老陶抱住索把。「我得等最后一个人先走。」\n高索空篓、低索托床各有一摞木砖，先试承重。'
  )
}

function weights(s: GameState, id: string, a: string) {
  const high = id === 'groveHigh'
  const title = high ? '高索 · 攀扣篓' : '低索 · 托床'
  if (a === 'brick') s.puzzle[id]++
  if (a === 'hang') s.puzzle[id] = 0
  if (s.puzzle[id] === 3 || s.flags[id]) {
    s.flags[id] = true
    return note(
      s,
      title,
      high
        ? '第三块压过限位，软网兜住木砖。青禾刻下「Ⅱ 承二，自己攀扣」。'
        : '第三块刚好持平。青禾刻下「Ⅲ 承三，可卧」。'
    )
  }
  if (s.puzzle[id] === undefined)
    return ask(s, id, title, '铁针和限位线还有一段距离。软网已经张开。', { hang: high ? '挂空篓' : '挂担架' })
  return ask(
    s,
    id,
    title,
    '已放 ' +
      s.puzzle[id] +
      ' 块木砖。' +
      (high && s.puzzle[id] === 2 ? '铁针压在线上，再放一块确认。' : '铁针仍在线下。'),
    { brick: '加一块木砖', hang: '卸砖重新试挂' }
  )
}

function crane(s: GameState, id: string, a: string) {
  const f = s.flags,
    p = s.puzzle
  if (id === 'groveRoll') {
    const figures = [
      ['high', '第一幅 · 摆臂擦过上柱，低柱纹丝不动。'],
      ['cog', '第二幅 · 齿轮咬住两条索，空筐拉不动。'],
      ['low', '第三幅 · 下柱被扫弯，木屑落在高筐底下。']
    ]
    if (a === 'again') p.groveDrill = 0
    const step = p.groveDrill || 0
    if (a === figures[step]?.[0]) p.groveDrill = step + 1
    if (p.groveDrill === 3) {
      f.grovePractice = true
      return ask(
        s,
        id,
        '空筐排练',
        '高扫、锁轮、低扫，三幅循环。「别只盯着要挨的那一下。看另一根绳能把谁送过去。」战中可看下轮预告。',
        { again: '再演一遍' }
      )
    }
    const hint =
      a && a !== 'again' ? (p.groveDrill === step + 1 ? '空筐稳住了。' : '空筐还在摇，再看浮雕。') : ''
    return ask(s, id, '偏心轮 · 空筐试车', hint + figures[p.groveDrill || 0][1], {
      high: '扶高索',
      low: '扶低索',
      cog: '拨齿'
    })
  }
  if (id === 'groveLoad') {
    const high = !f.groveSisters
    if (a === 'sisters' && high) f.groveSisters = true
    if (a === 'bed' && !high) f.groveBed = true
    if (f.groveBed)
      return note(
        s,
        '老陶握住总闸',
        '姐妹高索，炭工低索。老陶重二，要等两筐卸完再坐低筐。\n' +
          (s.party[0].id === 'mage'
            ? '你试停索轮。雷恩「要我再撑一下吗？」诺尔把肩铃塞进他手心，米娅用炭工的笔在盾上写「我在」。'
            : '去运木架挂肩铃，可先在偏心轮试车。')
      )
    const miss: Choices = {
      tao: '老陶摇头，只要有人还没过，他就得握紧总闸。',
      bed: '炭工连床重三，也没法攀扣。',
      split: '姐妹一人伤了眼，一人会认路，她们不能分开。'
    }
    const options: Choices = f.groveSisters
      ? {}
      : { sisters: '采药姐妹 · 一加一', split: '姐妹中的一人 · 一' }
    return ask(
      s,
      id,
      f.groveSisters ? '低索 · 承三，可卧' : '高索 · 承二，自己攀扣',
      (miss[a] || '') +
        (f.groveSisters
          ? '姐妹已在高筐。等两筐都到棚，老陶才肯走。'
          : '姐妹要同行。炭工腿伤要托床。老陶得扶着总闸。'),
      { ...options, bed: '炭工连床 · 三', tao: '老陶 · 二' }
    )
  }
  if (f.groveRescue)
    return note(
      s,
      '静下来的运木架',
      '摆臂垂在软网边。' +
        (p.groveChime ? '肩铃在第 ' + p.groveChime + ' 轮响过一次。' : '两只筐一路平安，肩铃没响。')
    )
  if (a === 'start') return begin(s, 'groveRescue')
  if (a === 'high' || a === 'low') p.groveBell = a === 'high' ? 1 : 2
  const options: Choices = {}
  if (p.groveBell !== 1) options.high = '扣在高筐'
  if (p.groveBell !== 2) options.low = '扣在低筐'
  if (p.groveBell) options.start = '开轮，送出四人'
  return ask(
    s,
    id,
    '小栎送来的树皮',
    (p.groveBell
      ? '肩铃扣在' + (p.groveBell === 1 ? '高筐' : '低筐') + '，青禾会替它挡第一次擦伤。'
      : '树皮背面只有一道深凿。小栎说「最后一个也得出来」。把肩铃留给哪一筐？') +
      '\n两筐共用一次行程。' +
      (f.grovePractice ? '排练过，可预见下轮。' : '可先去偏心轮排练。'),
    options
  )
}

function ward(s: GameState, id: string, a: string) {
  const f = s.flags
  if (id === 'groveWard') {
    if (a === 'rest') {
      rest(s)
      return note(s, '伤员棚', '草垫干爽，热水充足。全队生命和魔力已恢复。')
    }
    if (f.groveRescue && !f.groveLetters) {
      if (a === 'count') f.groveCount = true
      if (a === 'letters') {
        f.groveLetters = true
        return note(
          s,
          '写着自己名字的信',
          '岑叔把最后一页的旧信解下来。「这三家，撤离那晚都走在我前面。」\n纸上全是水，把信带到上哨所晾开。'
        )
      }
      if (f.groveCount)
        return ask(
          s,
          id,
          '最后一页',
          '青禾「写这四个名字的人呢？」\n岑叔翻到最末一页，拇指挡住模糊的一行字。「他住哪儿来着？」',
          { letters: '接过簿里的旧信', rest: '靠着草垫休整' }
        )
      return ask(
        s,
        id,
        '写在簿上的四个勾',
        '老陶脚一沾地，岑叔就在簿上打了个勾。「一、二、三、四。齐啦。」青禾抬起手。',
        { count: '请他再数一遍', rest: '靠着草垫休整' }
      )
    }
    return ask(
      s,
      id,
      '伤员棚',
      f.groveRescue ? '炭工把一张粉笔画塞进了小栎的枕头里。' : '四张草垫码得整整齐齐。',
      { rest: '靠着草垫休整' }
    )
  }
  if (id === 'grovePacks') {
    if (f.grovePacks)
      return note(
        s,
        '药篓里的石头',
        '浮石、磨刀石和有凿痕的石块。' + (f.groveStone ? '药童只背回了两块。' : '去看看老陶的轮芯。')
      )
    if (a === 'first') f.grovePack = true
    if (!f.grovePack)
      return ask(s, id, '药篓里的石头', '两只药篓躺在棚边，一只还湿着。', { first: '捡起湿药篓' })
    if (a !== 'second')
      return ask(s, id, '一块吸饱水的浮石', '另一只药篓的底板快穿了。', { second: '捡起第二只药篓' })
    f.grovePacks = true
    return note(
      s,
      '药童往后缩了缩',
      '剩下两块，一块沉甸甸，一块边上有凿出的槽。药童问「老陶的轮芯也带出来了吗？」'
    )
  }
  if (f.groveStone) return note(s, '老陶', '「给两个孩子一人捏一只。你要不要也捏一只？」')
  if (f.groveWeight) return note(s, '老陶', '「帮我把配重送回家。门槛上还能看见轮子压过的地方。」')
  if (!f.grovePacks) return note(s, '老陶', '「轮芯还在，就缺一块配重。你看见那两个药篓了吗？」')
  if (a === 'notch') f.groveFit = true
  if (a === 'spin') {
    f.groveWeight = true
    return note(s, '陶轮的配重', '轮芯稳稳转了一圈。药童说「他走得慢，我们就替他带一段」。把配重送回陶家。')
  }
  if (f.groveFit) return ask(s, id, '凿痕吻合', '石块正好咬住了轮芯。', { spin: '扶稳石头，转动轮芯' })
  return ask(
    s,
    id,
    '老陶的轮芯',
    (a === 'pumice' ? '水一挤就干，轻得压不住。' : a === 'heavy' ? '沉，却卡不住。是块磨刀石。' : '') +
      '轮芯侧边有条突出的棱。拿哪块石头来试？',
    { pumice: '吸水的浮石', heavy: '沉甸甸的石头', notch: '带凿痕的石块' }
  )
}

const addresses = '炭窑家靠黑灶。陶家不到水边。岑家门前的树，孩子踮脚就够到果子。'
const houses = [
  {
    title: '水边一号',
    inspect: '沿桥桩的矮刻线扒开藤',
    clue: '泥里有落梨。横枝比青禾的腰带还低，门环一高一低都磨亮了。',
    family: 'cen'
  },
  {
    title: '车道二号',
    inspect: '扫开门槛上的白砂',
    clue: '树上结松果，门槛有陶轮压痕，找不出一点灶灰。',
    family: 'tao'
  },
  { title: '风口三号', inspect: '挑开墙角的积尘', clue: '砖灶黑透了，墙外叠满了炭袋。', family: 'coal' }
]
const letters: Choices = { cen: '岑家', tao: '陶家', coal: '炭窑家' }

function mail(s: GameState, id: string, a: string) {
  const f = s.flags
  if (id === 'grovePost') {
    if (a === 'dry') f.groveDry = true
    if (f.groveDry)
      return note(
        s,
        '晾干了的旧信',
        addresses +
          '\n门牌写着水边一号、车道二号、风口三号。' +
          (f.groveHome ? '青禾在名册最后补上了岑叔。' : '')
      )
    return ask(s, id, '上哨所', '信纸黏成了一团。炉边有根夹着木夹的细线。', { dry: '把三封信分别夹好晾开' })
  }
  const house = houses[homes.indexOf(id)]
  if (a === 'inspect') f[id + 'Read'] = true
  if (!f[id + 'Read']) return ask(s, id, house.title, addresses, { inspect: house.inspect })
  if (a === 'deliver') {
    add(s, 'tea')
    f.groveStone = true
    return note(s, '药篓里的石头', '配重归位，陶轮带起一串小泥鸟。老陶从炉边给你端来星露茶 ×1。')
  }
  if (a === house.family) {
    f[id + 'Mail'] = true
    return note(
      s,
      '信封穿过了门缝',
      letters[a] +
        '收信。' +
        (a === 'cen' ? '信上写着「给今晚替我下班的人」。' : '') +
        (allLetters(s) ? '三封信都到了。带岑叔回他自己的门前。' : '')
    )
  }
  if (id === 'groveWater' && allLetters(s) && !f.groveKey) {
    if (a === 'knock') f.groveDoor = true
    if (a === 'small') {
      f.groveKey = true
      return note(
        s,
        '家门开了',
        '一根旧尺几乎顶到了房梁。岑叔把手贴在最低的那一格，「这是她刚到我家那年」。窗外有棵矮梨树。'
      )
    }
    if (f.groveDoor)
      return ask(
        s,
        id,
        '门里无人答话',
        (a === 'big' ? '钥匙在锁眼外卡住了。' : '') + '他摸到腰间那串从不离身的钥匙。门锁只有小指甲那么大。',
        { big: '试最大的钥匙', small: '试最小的钥匙' }
      )
    return ask(s, id, '给今晚替我下班的人', '岑叔认得自己的笔迹，却把手往袖子里一缩。「你先来。」', {
      knock: '替他敲响家门'
    })
  }
  const options: Choices = {}
  if (!f[id + 'Mail'])
    for (const [family, name] of Object.entries(letters)) {
      const slot = houses.findIndex((h) => h.family === family)
      if (!f[homes[slot] + 'Mail']) options[family] = '投' + name + '的信'
    }
  if (id === 'groveWheel' && f.groveWeight && !f.groveStone) options.deliver = '送回陶轮配重'
  if (!Object.keys(options).length)
    return note(
      s,
      house.title + ' · ' + letters[house.family],
      id === 'groveWheel' && f.groveStone ? '陶轮边站着一串小泥鸟。' : house.clue
    )
  return ask(
    s,
    id,
    house.title,
    (letters[a] ? letters[a] + '的信从门下退了回来。再看一眼。\n' : '') + house.clue + '\n' + addresses,
    options
  )
}

function pear(s: GameState, id: string, a: string) {
  const f = s.flags
  if (!f.groveHome) {
    if (a === 'read') f.groveRule = true
    if (!f.groveRule)
      return ask(s, id, '树长高了', '枝杈被一条旧绳压在窗边。尺上的名字，从最矮处到最顶上都写着青禾。', {
        read: '踮起脚，读尺顶的小字'
      })
    if (a === 'untie') f.groveBranch = true
    if (!f.groveBranch)
      return ask(
        s,
        id,
        '尺顶的小字',
        '「她够得着梨了。明年可以把树绑高一点。」窗边的枝条在旧绳下压了很多年。',
        { untie: '解开多年未动的压枝绳' }
      )
    if (a === 'pear') f.groveFruit = true
    if (!f.groveFruit)
      return ask(
        s,
        id,
        '梨枝弹起',
        '岑叔伸手托住靠窗的那一枝。\n青禾「我二十岁那年就够得着了。」\n岑叔「嗯。你要是明天带个小的来呢？」\n他从口袋掏出两只梨。',
        { pear: '让青禾接过一只' }
      )
    if (a !== 'home')
      return ask(
        s,
        id,
        '那声师父',
        '岑叔认得家，记得为什么压枝，却想不起收徒那天青禾喊的第一声「师父」。她想再喊一次。他摇摇头，指着信。\n「换你说一声我可以回家了。」',
        { home: '把名册递给青禾' }
      )
    f.groveHome = true
    return note(
      s,
      '最后一班岗',
      '青禾在最后一行添了他的名字。\n「岑叔。下班了，回家吧。」\n老人把两只鞋并排摆在门里，隔了一会儿，又给她空出一双的位置。'
    )
  }
  if (f.grovePear) {
    if (a === 'catch')
      return note(s, '青禾的秘密', '青禾「我可没翘过巡林课。我是……借了两堂课，在这儿练绳结。」')
    return ask(s, id, '路边的梨', '一只梨晃了两下，就要落到你手心。', { catch: '接住它' })
  }
  if (a === 'ask') f.groveAsk = true
  if (!f.groveAsk)
    return ask(s, id, '谁把树种歪了', '岑叔正在收那根解下来的旧绳。', { ask: '问问他要压低哪一枝' })
  if (a === 'road') f.groveTwig = true
  if (!f.groveTwig)
    return ask(
      s,
      id,
      '两根枝杈',
      (a === 'window' ? '窗边的枝叶正挡着屋里的光。' : '') + '岑叔「小的路过，总不能爬人家窗户吧。」',
      { window: '向窗的一枝', road: '向路的一枝' }
    )
  if (a !== 'loop')
    return ask(
      s,
      id,
      '把废绳系回去',
      (a === 'tight' ? '勒得太紧，枝条已经开始掉叶子。' : '') + '得留点长大的余地。',
      { tight: '打死结', loop: '打个小活圈' }
    )
  f.grovePear = true
  return note(
    s,
    '谁把树种歪了',
    '一枝新梨垂到孩子伸手就够得到的地方。雨水洗去绳下的旧泥，露出歪歪扭扭两个字「青禾」。'
  )
}

function listen(s: GameState, id: string, a: string) {
  const f = s.flags
  if (a === 'post') f.groveCalibrated = true
  if (!f.groveCalibrated)
    return ask(
      s,
      id,
      '朝向哪里？',
      (a ? '偏了，只有一条纸舌在颤。' : '') +
        '三块木耳背后各有两条纸舌。青禾约好，站在上哨所吹哨。让两条同时拉平。',
      { water: '对准水边', post: '对准上哨所', cart: '对准弯道' }
    )
  if (a === 'clip') f.groveStrip = true
  if (!f.groveStrip)
    return ask(s, id, '纸舌齐平', '左、右纸舌都被拉直。木耳背后的两道刻度刚好对齐。', {
      clip: '夹入归巢日的听音条'
    })
  if (a === 'southwest') f.groveAligned = true
  if (!f.groveAligned)
    return ask(
      s,
      id,
      '让两侧压痕齐平',
      (a === 'west'
        ? '转到正西，左痕还高一格。'
        : a === 'south'
          ? '转到正南，右痕高了一格。'
          : '刻盘上从西到南，正好隔着两格。') + '\n正西 左高一格 · 正南 右高一格。',
      { west: '正西', southwest: '西南', south: '正南' }
    )
  if (a === 'back') f.groveBearing = true
  if (!f.groveBearing)
    return ask(s, id, '正对西南', '压痕齐平，三块木耳指向西南。听音条背页粘着一行旧撤离簿。', {
      back: '翻读封路线上的时间记号'
    })
  const other = s.journey?.choices
  const detail =
    other?.harbor && other?.salt
      ? '三条线落在同一个交点，先前的决定仍在。'
      : other?.harbor
        ? '阿澜的镜子也指向山腹。为什么一端要关掉代答？'
        : other?.salt
          ? '铜针和木耳指向同一处。撤出去的人回了家，怎么没人认得？'
          : '还差一处来声，才能在图上找出交点。'
  return note(
    s,
    '西南 · 封路那一晚',
    '撤离钟响。最后一户走出林子。王城那一端随后停响。\n送人的是岑叔，留下剪线的另有其人。' + detail
  )
}

function choice(s: GameState, id: string, a: string) {
  const f = s.flags,
    picked = s.journey?.choices.grove
  if (id === 'groveBell') {
    if (picked)
      return note(
        s,
        '今晚谁当班',
        picked === 'post'
          ? '屋檐垂下高低两根拉索。大树下铺了床，青禾正往夜班表上添名字。'
          : '钟在车头叮当响，哨门挂了车次板。岑叔早早搬了把椅子来等邮车。'
      )
    if (a === 'leave' || a === 'mount') {
      const post = a === 'leave'
      completeRegion(s, 'grove', post ? 'post' : 'cart')
      return note(
        s,
        '刻痕木哨',
        (post
          ? '青禾把两根钟索垂到不同高度。夜班人给小栎铺了床。'
          : '车头第一声铃，沿路推开了好几扇窗。青禾把车次板挂上哨门。') +
          '\n青禾把自己的第一只木哨交给你。路图添了一根指向西南的线。'
      )
    }
    if (a === 'post')
      return ask(
        s,
        id,
        '引路钟留在哨所？',
        '夜里有人轮值，远户要自己赶来。青禾会用树冠灯逐站接应。挂定后本次旅程不能改。',
        { leave: '确认留哨所', back: '再想想' }
      )
    if (a === 'cart')
      return ask(
        s,
        id,
        '引路钟装上邮车？',
        '能接送沿线住户，哨所入夜只留空床和灯。青禾会驾车接应。装好后本次旅程不能改。',
        { mount: '确认装邮车', back: '再想想' }
      )
    return ask(s, id, '今晚谁当班', '守夜人给钟做了架，邮差在车头腾了位置。青禾把钟放到你手心。', {
      post: '看看留哨所的安排',
      cart: '看看装邮车的安排'
    })
  }
  const post = id === 'groveCrown'
  if (picked) {
    const here = post === (picked === 'post')
    const line = post
      ? here
        ? '青禾把矮拉索又放低了一寸。'
        : '树下空床收拾得整整齐齐，油灯点了一夜。'
      : here
        ? '车头有钟，车后多了一条能翻下来的长凳。'
        : '邮差停车，把远户的行李先卸在哨所灯下。'
    if (a === 'relay') {
      f.relayGroveReady = true
      return note(
        s,
        '树顶来信',
        (post ? '青禾接过名册，把夜岗交给下一班。' : '青禾把车停在树下，从挂钩拆下手索。') +
          '「上树看看。那三只铃都在说，今晚有人当班。」'
      )
    }
    if (here && canRelay(s, 'grove') && !f.relayGroveReady)
      return ask(s, id, '请青禾接力', line, { relay: post ? '请青禾领路上树' : '请她停车，带上手索' })
    return note(s, post ? '树冠平台' : '邮车弯道', line)
  }
  const flag = post ? 'grovePostTrial' : 'groveCartTrial'
  if (a === 'walk') f[id + 'Walk'] = true
  if (a === 'ring') f[flag] = true
  if (f[flag])
    return note(
      s,
      post ? '树冠的灯' : '远户的窗',
      post
        ? '引路钟一响，灯火从高向低一盏一盏亮起。守夜人扯扯拉索，「有空床就能住下。」'
        : '车铃过了弯，连最远的窗户都推开了。车夫放下后座，「还有谁要回家？」'
    )
  if (f[id + 'Walk'])
    return ask(
      s,
      id,
      '试敲一回',
      post ? '守夜人试立钟架，屋檐边拉索齐备。' : '车停在弯道，最后一盏灯藏在山后。',
      { ring: post ? '在平台拉响试钟' : '在车头试响引路钟' }
    )
  return ask(
    s,
    id,
    '只走一段试试',
    post ? '守夜人提着灯，等你上平台。' : '邮差刚推车上坡，肩上搭了一条毛巾。',
    { walk: post ? '陪村民走上树冠' : '帮邮差推一程' }
  )
}

function relay(s: GameState, id: string, a: string) {
  const f = s.flags
  if (s.journey?.relays.includes('grove')) return note(s, '软环还在', '隔一阵，另一头就有人把绳往回拽一下。')
  check(canRelay(s, 'grove'), '先去王城查清这次的旧记录')
  if (id === 'groveCurtain') {
    if (a === 'screen') f.relayGroveScreen = true
    if (!f.relayGroveScreen)
      return ask(s, id, '谁在扯铃？', '松手后，扁叶仍随树根震动，长果垂直，鸟尾左右摇。', {
        screen: '把风帘横过去'
      })
    if (a === 'raise') f.relayGroveTest = true
    if (!f.relayGroveTest)
      return ask(s, id, '风停了', '扁叶仍随根震，长果安静，鸟尾停了。三条绳都没人握。', {
        raise: '掀帘，同时按住扁叶绳'
      })
    return note(s, '帘起帘落', '掀帘按住扁叶，只有鸟尾又摆动了。横帘挡风，鸟尾停。三条绳都没有手。')
  }
  if (a === 'loose') f.relayGroveLoose = true
  if (!f.relayGroveLoose)
    return ask(s, id, '树顶三铃', '低处的扁叶贴着树根，长果悬在手边，鸟尾高高翘在风口。', {
      loose: '请所有值守人松手'
    })
  if (!f.relayGroveTest)
    return note(s, '三条绳都空了', '扁叶仍震，长果安静，鸟尾也在响。去旁边拉动风帘试试。')
  if (a === 'bird') f.relayGroveBird = true
  if (!f.relayGroveBird)
    return ask(
      s,
      id,
      '哪一只是风拉响的空铃？',
      (a === 'leaf' ? '帘子横着时扁叶也响。' : a === 'fruit' ? '长果从头到尾没动。' : '') +
        '松手后扁叶和鸟尾响。遮风时只剩扁叶。掀帘按扁叶，鸟尾才又响。',
      { leaf: '扁叶', fruit: '长果', bird: '鸟尾' }
    )
  if (a === 'grip') f.relayGroveGrip = true
  if (!f.relayGroveGrip)
    return ask(s, id, '请人握住一条绳', '风能拉响鸟尾。让一直安静的那只也响起来。', {
      grip: '请值守人拉长果绳'
    })
  if (a === 'unlink') f.relayGroveLink = true
  if (!f.relayGroveLink)
    return ask(
      s,
      id,
      '摘掉代答',
      '人手握住长果绳。扁叶还在随根震，绳上却没有手。' +
        (a === 'cut' ? '长果绳一松，对面的人急得挥手。' : ''),
      { cut: '松开长果绳', unlink: '从旧鼓摘下扁叶硬连杆' }
    )
  if (a === 'start') return begin(s, 'relayGroveBattle')
  if (!f.relayGroveBattle)
    return ask(
      s,
      id,
      '空铃架',
      '轮架从树干里弹出，切向刚卸下的绳。青禾握着最后一只软环。割缆时垫木，摆钩时护住前排。',
      { start: '护住软环，送到对面' }
    )
  return signal(s, id, a)
}

function signal(s: GameState, id: string, a: string) {
  const p = s.puzzle
  const first = s.journey?.relays[0]
  const beat = first === 'harbor' ? 2 : first === 'salt' ? 4 : 3
  const message =
    first === 'harbor'
      ? '雾港来信 · 开、空、半窗、开。'
      : first === 'salt'
        ? '盐原来信 · 紧、松、紧、空。'
        : '青禾示范 · 高索、低索、换手、低索。'
  // 改道期间可能换了首发，修好的铃架保留，只有本次来信对应的补拍才算数。
  if (a === 'gap' + beat) p.relayGroveBeat = beat
  if (p.relayGroveBeat !== beat)
    return ask(
      s,
      id,
      first ? '在哪一格接住来信？' : '哪一格要停铃？',
      message + (a.startsWith('gap') ? '这一格还有动作，留给腾手的那一格。' : '青禾松手，绳头还在动。'),
      { gap1: '第 1 格', gap2: '第 2 格', gap3: '第 3 格', gap4: '第 4 格' }
    )
  if (a === 'low' || a === 'tight') p.relayGroveReply = beat
  if (p.relayGroveReply !== beat) {
    if (first)
      return ask(
        s,
        id,
        '第 ' + beat + ' 格 · 旧回声',
        message + (a === 'echo' ? '机器响得很，绳端却松垮垮。' : '值守人的手伸进软环里，低索还松着。'),
        { echo: '听见响声就回信', tight: '请对面的人握紧，拉回低索' }
      )
    return ask(
      s,
      id,
      '第三格换手',
      message + (a === 'high' ? '青禾的新手位碰不到高索。' : '换过手，还差最后一格。'),
      { high: '拉高索', low: '拉低索' }
    )
  }
  if (a !== 'send')
    return ask(
      s,
      id,
      '请青禾亲自发信',
      first ? '绳端收紧了。第 ' + beat + ' 格，低铃拉回一道新痕。' : '高、低、空、低。第三格留给下一站。',
      { send: first ? '把绷紧的铃绳印送往王城' : '送出高低铃木牌' }
    )
  completeRelay(s, 'grove')
  return note(s, '树顶来信', '岑叔从下头指指青禾空出来的手掌。「你看，她已经能空出一只手吃梨了。」')
}

function act(s: GameState, id: string, a: string) {
  if (
    s.flags.groveSmall &&
    signs.includes(id) &&
    (id !== 'groveFloor' || s.flags.groveSafe) &&
    (id === 'groveRoot' || id === 'groveFloor' || (a && a !== 'rest'))
  )
    return sign(s, id, a)
  switch (id) {
    case 'groveGate':
    case 'groveRoad':
    case 'groveInn':
    case 'groveRoot':
    case 'grovePath':
    case 'groveBark':
    case 'groveCen':
    case 'groveOak':
      return roots(s, id, a)
    case 'groveShort':
    case 'groveLong':
    case 'grovePounce':
      return lynx(s, id, a)
    case 'groveTracks':
      return note(s, '空悬枝', '灌木边四枚爪印一样深。猞猁又跳得动了。')
    case 'groveQing':
      return note(
        s,
        '青禾',
        s.flags.groveSafe
          ? '「索轮只有一个。要是两边都收，先拽动的那根就把轮子占了。听见肩铃响，我能空出一只手帮一次。」'
          : s.flags.groveLocated
            ? '「他们出不来，得让他们知道这头能走。」青禾在你手心里轻轻划了一刀。'
            : '「炭工从来不喊。以前他一扯肩铃，我们就知道该上山接他了。可你看，铃就在我手里。」'
      )
    case 'groveBirch':
    case 'groveWell':
    case 'groveKiln':
    case 'groveEast':
    case 'groveSill':
    case 'groveHatch':
    case 'groveLine':
      return trail(s, id, a)
    case 'groveFloor':
      return floor(s, id, a)
    case 'groveHigh':
    case 'groveLow':
      return weights(s, id, a)
    case 'groveRoll':
    case 'groveLoad':
    case 'groveRescue':
      return crane(s, id, a)
    case 'groveWard':
    case 'groveTao':
    case 'grovePacks':
      return ward(s, id, a)
    case 'grovePost':
    case 'groveWater':
    case 'groveWheel':
    case 'groveStove':
      return mail(s, id, a)
    case 'grovePear':
      return pear(s, id, a)
    case 'groveListen':
      return listen(s, id, a)
    case 'groveBell':
    case 'groveCrown':
    case 'groveCart':
      return choice(s, id, a)
    case 'groveCurtain':
    case 'groveRelay':
      return relay(s, id, a)
    default:
      throw new ApiError('请重新选择林海地点')
  }
}

export function enter(s: GameState, id: string) {
  return act(s, id, '')
}

export function advancePanel(s: GameState, p: Panel, choice: string) {
  if (p.point === 'groveAside') return
  check(s.map === 'grove' && choice, '请先回到林海')
  return act(s, p.point, choice)
}
