import type { GameState, Panel } from '../../shared/game'
import { claimEncounter } from '../../shared/balance'
import { canRelay } from '../../shared/journey'
import { hasPassage, measured, mirrorSite, readyForLens, traces, windows } from '../../shared/lands/harbor'
import { roleName } from '../../shared/roles'
import { begin } from '../battle'
import { check, ApiError } from '../errors'
import { completeRegion, completeRelay, show, travel } from '../journey'
import { add, rest, reward } from '../party'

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
  show(s, 'harborAside', title, text)
}

function kitchen(s: GameState, point: string, action: string) {
  const f = s.flags,
    lead = s.party[0]
  switch (point) {
    case 'harborStation': {
      if (action === 'ridge') return travel(s, 'ridge', 'ridgeFork')
      if (action === 'capital' && hasPassage(s)) return travel(s, 'capital')
      const options: Options = { ridge: '沿河回三路坡' }
      if (hasPassage(s)) options.capital = '循交点去地下王城'
      const mirror = s.journey?.choices.harbor
      return ask(
        s,
        point,
        '河船站',
        (mirror === 'shore'
          ? '塔顶定灯转过礁石，舢板一艘接一艘排队入港。'
          : mirror === 'ship'
            ? '塔架空了。小船两两结伴进港，远处救援船上有一颗移动的星。'
            : '河船老大收起缆绳。「这里一天有八个来回。把你们送到半道，也总能再接回来。」') +
          (f.harborPaper ? '\n三扇窗依次有人向你招手。' : ''),
        options
      )
    }
    case 'harborStove':
      if (action === 'rest') {
        rest(s)
        return note(s, '炉火正暖', '炭火照红了冻僵的指头。全队生命和魔力已恢复。')
      }
      return ask(
        s,
        point,
        '厨房炉边',
        f.harborMenu
          ? '新菜单还沾着墨。老板娘郑重添了一行小字「隔夜也给热」。'
          : '炉边放着一条长凳。老板娘往灶里又塞进两块炭。「来，给浪腾个地方，叫它自己去撞堤。」',
        { rest: '坐一会儿，恢复全队' }
      )
    case 'harborLan':
      if (f.harborBook)
        return note(
          s,
          '阿澜',
          s.journey?.choices.harbor
            ? '「今天我按时吃了饭。小葵也按时把我的鱼丸偷了。」'
            : f.harborDock
              ? '「她丢过来的那只鞋，个头已经赶上我的了。」'
              : f.harborSlip
                ? '「要让她动一动，做个只有现在的她才知道的动作。」'
                : '「我们一家人共用一盏灯。来得晚的那一个，照着窗灯就能找回家。」'
        )
      if (action === 'book') {
        f.harborBook = true
        add(s, 'harborBook')
        return note(
          s,
          '等汤凉',
          '老板娘「你不是来替妹妹取过两回晚饭了？」\n阿澜一摸口袋，摸出两把调羹。「我……忘了该送到哪条船上。」\n灶边有一本空白船册。先拉下三户的防风板，把每盏灯的样子贴上去。'
        )
      }
      return ask(
        s,
        point,
        '倒着走的引航员',
        '厨房里最后出来的是阿澜。她举着灯倒着走，你也跟着倒退了两步。\n「小心，下一块板有个洞。」\n' +
          lead.name +
          '「你背后长眼睛了？」\n「没有。我上个星期刚掉进去过。」',
        { book: '进厨房，拿起灶边的船册' }
      )
    case 'harborTags': {
      if (f.harborTags) return note(s, '小满的船牌', '碗沿磕掉的那角，恰好也在压印上缺了一块。')
      if (action === 'full') {
        f.harborTags = true
        return note(
          s,
          '带缺口的名牌',
          '搪瓷碗的边沿印在小满背面，摸起来有一角特别扎手。送到汤铺，请老板娘核对。'
        )
      }
      const options: Options = {}
      if (windows.every((id) => f[id]) && (action || f.harborTagsBack))
        Object.assign(options, { silver: '拿银梭', full: '拿小满', pair: '拿双鱼' })
      if (action === 'flip') f.harborTagsBack = true
      if (!f.harborTagsBack) options.flip = '把三块牌一起翻过来'
      const clues = f.harborTagsBack ? '\n背面从上到下压着碗沿、鱼脊、两颗圆眼。' : ''
      const feedback =
        action === 'silver'
          ? '银梭细长的压印，刚好盖住了鱼脊。'
          : action === 'pair'
            ? '双鱼背面的两孔，还缠着一根网线。'
            : '门外的牌子从上到下写着小满、银梭、双鱼。'
      if (!Object.keys(options).length)
        return note(s, '三块船牌', feedback + clues + '\n等船册上的三盏灯都有了印，再来认领。')
      return ask(
        s,
        point,
        '汤铺等哪条船？',
        feedback + clues + (f.harborTagsBack ? '\n上 · 小满　中 · 银梭　下 · 双鱼' : ''),
        options
      )
    }
    case 'harborOil':
      if (f.harborOil)
        return note(
          s,
          '灯油铺',
          f.harborPaper
            ? '掌柜重新包起灯芯。「刚才隔着一条街都看见他们在朝我招手。」'
            : '「入水可就散了。把纸举在漂洗盆上头看看。」'
        )
      if (action === 'take') {
        f.harborOil = true
        return note(
          s,
          '三张黑纸',
          '灯油铺掌柜用指尖挑起一块纸灰。「漏光的下半边熏得最黑。让水替你照一照，别弄湿了。」'
        )
      }
      return ask(s, point, '谁家先开饭', '「昨夜烟道倒灌，三家的窗纸都送来重糊。糟糕，谁家是谁家？」', {
        take: '把窗纸举到光下'
      })
    case 'harborBasin':
      if (!f.harborBasin && action !== 'reflect')
        return ask(
          s,
          point,
          '漂洗盆',
          action ? '水面一皱，三个影子全碎了。等风过去。' : '背着光，那一边的轮廓才露出来。',
          { stir: '搅开浮灰', reflect: '等水面平静，把纸倒过来' }
        )
      f.harborBasin = true
      return note(
        s,
        '三张倒影',
        '有光的部分刚好漏到水里。甲是两个圆孔，乙像磕掉一角的月亮，丙是一道横杠。拿到三家窗口对一对。'
      )
  }
}

const homes = [
  {
    name: '鱼铺',
    pattern: 'spine',
    paper: 'c',
    shape: '一条横杠，像把鱼侧过来，只剩中间一道硬骨',
    light: '外圈的横杠沉进了海里'
  },
  {
    name: '补网家',
    pattern: 'eyes',
    paper: 'a',
    shape: '并排的两个圆孔，网梭从一边穿进去，从另一边绕出来',
    light: '塔影里的双眼闭上，玻璃上只剩一团倒影'
  },
  {
    name: '汤铺',
    pattern: 'chip',
    paper: 'b',
    shape: '搪瓷碗，碗沿上少了半个月牙',
    light: '老板娘把碗一扣，最后一团光也消失了'
  }
]

function windowLight(s: GameState, point: string, action: string) {
  const f = s.flags,
    index = windows.indexOf(point),
    home = homes[index]
  if (!f[point]) {
    if (action === home.pattern) {
      f[point] = true
      return note(
        s,
        home.name + ' · 灯影相合',
        '压实船册上的剪纸。光刚好从纸边漏出一圈，就像给这盏灯缝了条金边。'
      )
    }
    if (action) f[point + 'Down'] = true
    if (!f[point + 'Down'])
      return ask(s, point, home.name + '的窗', '灯火在风里摇，什么也看不清。', { down: '拉下防风板' })
    return ask(
      s,
      point,
      '在船册上贴哪张？',
      (action && action !== 'down' ? '老板娘拿灯罩一比，影子从剪纸边上冒了出来。\n' : '') +
        '窗台上投出' +
        home.shape +
        '。',
      { eyes: '双眼', chip: '缺口', spine: '鱼脊' }
    )
  }
  if (action === 'manifest') {
    f.harborManifest = true
    return note(
      s,
      '末班出海',
      '名牌刚好嵌进汤铺的窗格，底板一弹，露出一行被油烟熏黄的字。\n小满 · 掌舵麦姨，见习水手小葵。\n阿澜「小葵。她是我妹妹。去外堤找缺角碗的灯！」'
    )
  }
  if (action === 'shore') {
    f.harborShore = true
    return note(
      s,
      '汤铺门前的渔户',
      '「雨一落，我们十几条小船都盼塔顶亮一下。没有定灯也能两两结伴，可总有一条要在风里等搭档。」\n他的袖里还攥着两条船的绳结。'
    )
  }
  if (action === 'paper' || ['a', 'b', 'c'].includes(action)) {
    if (action !== home.paper)
      return ask(
        s,
        point,
        '把窗纸送还' + home.name,
        (action === 'paper' ? '' : '主人举起真灯，纸上漏出第二道影子。\n') + '灯罩投出' + home.shape + '。',
        { a: '甲 · 双孔', b: '乙 · 缺角', c: '丙 · 横杠' }
      )
    f[point + 'Paper'] = true
    if (!windows.every((id) => f[id + 'Paper']))
      return note(s, '新糊的窗', '灯影落在新纸上，严丝合缝。窗里有人隔着纸冲你摇摇手。')
    f.harborPaper = true
    rest(s)
    return note(
      s,
      '谁家先开饭',
      '三户人依次招手，谁也没先吃，原来是在等你送完最后一家。\n第一碗热汤递到你手里。全队生命和魔力已恢复。'
    )
  }
  if (action === 'cover' || action === 'blink') return cover(s, index, action)
  const options: Options = {}
  if (index === 2 && f.harborTags && !f.harborManifest) options.manifest = '交还小满的船牌'
  if (index === 2 && f.harborMemory && !f.harborShore) options.shore = '听近岸渔户的请求'
  if (f.harborBasin && !f[point + 'Paper']) options.paper = '送还一张窗纸'
  if (f.relayHarborStart && canRelay(s, 'harbor') && !f.relayHarborBlink) {
    if (s.puzzle.relayHarborDark === 3) options.blink = '重开这扇窗，再合一次'
    else options.cover = '请他们暂时罩灯'
  }
  const text =
    (isDark(s, index) ? '灯罩下压着一片黑，只剩窗框上的刻纹。' : home.shape + '。') +
    (index === 2 && f.harborMenu ? '\n新菜单「送上船也算到家。」' : '')
  if (!Object.keys(options).length) return note(s, home.name, text)
  ask(s, point, home.name, text, options)
}

function dike(s: GameState, action: string) {
  const f = s.flags,
    p = s.puzzle,
    point = 'harborDike'
  if (f.harborTail) {
    if (action === 'chalk') {
      f.harborChalk = true
      return note(
        s,
        '外堤的中水线',
        '潮水把中间的粉笔画舔掉一半。两只手还在水盆里搓泡沫。剩下的箭头指向船尾。'
      )
    }
    if (action === 'scope') return measure(s, point)
    const options: Options = { scope: '用望筒对齐水线和伤桅' }
    if (f.harborDraw && !f.harborChalk) options.chalk = '沿堤寻找粉笔画'
    return ask(
      s,
      point,
      '外堤',
      f.harborTow ? '小满在港里轻轻摇。桅杆上的伤还没补好。' : '小葵扯下直帆，折断的桅杆露出一道白茬。',
      options
    )
  }
  if (f.harborSpring) return note(s, '外堤', '西礁斜帆，东槽直帆。两边的缺口一明一暗，谁也不肯先停。')
  if (action === 'left') f.harborLeft = true
  if (action === 'right') f.harborRight = true
  const options: Options = {}
  if (!f.harborLeft) options.left = '推西边的雾窗'
  if (!f.harborRight) options.right = '推东边的雾窗'
  const sails = (f.harborLeft ? '西礁 · 斜帆，缺角碗。' : '') + (f.harborRight ? '东槽 · 直帆，缺角碗。' : '')
  if (Object.keys(options).length)
    return ask(
      s,
      point,
      '外堤雾窗',
      sails || '阿澜把船册上的剪纸按在玻璃上。「小满，叫到名字就举个手。」',
      options
    )
  if (action === 'spring') {
    f.harborSpring = true
    const last = s.journey?.regions.at(-1)
    const extra =
      last === 'grove'
        ? '青禾教过的双凿藏在旧桩后。那年，是谁沿栈道护着最后一班撤离船？'
        : last === 'salt'
          ? '照朔教的办法看桩孔，滩里还埋着一排等船人的长凳脚。'
          : '阿澜又念了一遍麦姨和小葵的名字。' + s.party[0].name + '「先找船上有人动过的东西。」'
    return note(
      s,
      '有一格没落在水上',
      '第 ' +
        p.harborGap +
        ' 格没有亮片，浮标的弹簧却偏在此时跳起。港里有会补暗格的遮片，换哪一格都能补。\n' +
        extra +
        '\n阿澜摘下灯罩。「上塔查线。咦，谁在扯厨房的衣绳？」'
    )
  }
  if (action === 'slant' || action === 'straight' || action.startsWith('gap')) {
    p.harborGap = action.startsWith('gap') ? Number(action.slice(-1)) : action === 'slant' ? 2 : 3
    const gap = p.harborGap
    const signals = [1, 2, 3, 4].map((n) => (n === gap ? '空' : '亮'))
    return ask(
      s,
      point,
      '留一格给船上人',
      sails + '\n岸灯　' + signals.join('　') + '\n两船同时补上第 ' + gap + ' 格。连另一条船也看得懂？',
      { spring: '趴下看水里的回光', again: '换一个空格再试' }
    )
  }
  if (action === 'again' || p.harborGap)
    return ask(s, point, '第二次问', '把暗格挪一挪。两船都会跟着变吗？', beats)
  ask(s, point, '两艘小满', sails + '\n阿澜「同一个名字，回家可只有一个位置。试试北岭那道没敲完的题？」', {
    slant: '向斜帆留一格',
    straight: '向直帆留一格'
  })
}

const beats = { gap1: '第 1 格', gap2: '第 2 格', gap3: '第 3 格', gap4: '第 4 格' }

function crab(s: GameState, point: string, action: string) {
  const f = s.flags
  if (point === 'harborLine') {
    if (f.harborLine)
      return note(
        s,
        '绳结',
        '一头绕在吊笼上，一头藏进缆盘边的渔筐。' + (f.harborPegs ? '新蟹把晾在一起的两只袜子又分开了。' : '')
      )
    if (action === 'follow') {
      f.harborLine = true
      return note(
        s,
        '多出来的结',
        '绕过厨房，绳子钻进缆盘，又从渔筐底下冒出来，往上系着吊笼。筐底一只钳子挥了挥，接着是一声轻轻的咔。'
      )
    }
    return ask(
      s,
      point,
      '晒衣绳',
      action
        ? '绳子刚一绷紧，三件衬衫就一起往缆盘跑。'
        : '晾衣夹隔一会儿就往西挪一寸，最西边的一只已经快掉下去了。',
      { pull: '拽住衣绳', follow: '沿墙摸到绳子的两端' }
    )
  }
  if (point === 'harborCargo') {
    if (f.harborCanvas) return note(s, '卸货口', '篓子底下还粘着帆布上脱落的线头。')
    if (action === 'cloth') {
      f.harborCanvas = true
      return note(
        s,
        '小号的帆',
        '带孔帆布兜住了风，水从孔里滑过去。剪下牵线的那一角，到塔下的背风桩把它系好。'
      )
    }
    return ask(
      s,
      point,
      '拿什么挡风？',
      action === 'basket'
        ? '小篓过水。风一吹，篓子一路滚到堤边。'
        : action === 'oil'
          ? '油纸绷得牢，积水却把屋顶压到了地上。'
          : '岸上风急，涨潮时还得让水穿过屋顶。',
      { basket: '试小篓', cloth: '试带孔帆布', oil: '试油纸' }
    )
  }
  if (point === 'harborPegs') {
    if (f.harborPegs)
      return note(s, '蟹借来的屋顶', '小蟹把缠在一起的晒衣绳分成两条。每拨一下，还要看看自己有没有碰到屋顶。')
    if (action === 'tie') {
      f.harborPegs = true
      add(s, 'harborRing')
      return note(
        s,
        '蟹借来的屋顶',
        '风吹得帆角噗噗响。小蟹从菜梗下爬过来，把一只旧铜环推到你靴边。\n获得潮纹铜环。防御 +3，雷鸣、祈愿、圣辉少耗 1 魔力。'
      )
    }
    return ask(
      s,
      point,
      '塔下的三根旧桩',
      action ? '一头迎风，帆布翻了个个儿。' : '两根桩脚边有干沙，另一根上挂满了迎风飘的海草。',
      { wet: '系在海草那边', tie: '把两角绑在干沙里的桩上' }
    )
  }
  if (f.harborCrab) {
    if (action === 'stitch') {
      f.harborStitch = true
      return note(
        s,
        '针脚',
        '旧壳里的线头一拉，粉笔点的三针和卸货口挂着的破帆一模一样。小蟹正用菜梗给自己搭屋顶。'
      )
    }
    if (f.harborStitch) return note(s, '缆盘', '空壳里还留着半截缝线。铜引线已经从下面抽出来了。')
    return ask(s, point, '灶下的新房客', '蟹退了壳，在灶下啃菜梗。一截铜引线和一块带针脚的旧皮留在原地。', {
      stitch: '循针脚找破帆的来处'
    })
  }
  if (action === 'fight') return begin(s, 'harborCrab')
  if (action === 'block') f.harborBlock = true
  if (action === 'back' && f.harborBlock) f.harborSlack = true
  if (action === 'shade' && f.harborSlack) {
    const rewardText = claimEncounter(s, 'harborCrab', reward, add)
    return note(
      s,
      '只借一小段',
      '筐沿轻轻落地，折帆蟹倒退一步，再退一步。旧壳挂在绳上，新甲钻进阴影里。\n阿澜抽出吊笼的铜引线。「现在可以上塔了。」\n' +
        rewardText
    )
  }
  const options: Options = {}
  if (!f.harborBlock) options.block = '把吊笼搁在枕木上'
  if (!f.harborSlack) options.back = '缆盘退一齿'
  options.shade = '用空筐罩住旧壳'
  options.lift = '搬起折帆蟹'
  options.fight = '迎战'
  const hint =
    action === 'lift'
      ? '折帆蟹合起双钳，朝筐底的阴影指了指。'
      : action === 'back' && !f.harborBlock
        ? '吊笼下坠半寸。保险销咬住，盘子又弹了回来。'
        : action === 'shade'
          ? '蟹朝阴影退了一步，旧壳上的索却绷得更紧了。'
          : ''
  const state = f.harborSlack
    ? '绳子终于松了一寸，湿亮的新甲急着往暗处躲。'
    : f.harborBlock
      ? '枕木托住笼底，缆盘上还有一齿绷着。'
      : '掀开渔筐。干白的旧壳卡在吊笼索里，新甲上还滴着水。吊笼在半空打晃。'
  ask(s, point, '缆盘上的折帆蟹', hint + state, options)
}

function arrive(s: GameState, point: string, text: string) {
  const first = !s.flags[point]
  s.flags[point] = true
  travel(s, 'harbor', 'harborDesk')
  note(
    s,
    '塔上的备用台',
    first ? text + '\n放下内梯，从这里也能回到缆盘。' : '循原路登塔。内梯还通着，桌上的窄纸停在上次的地方。'
  )
}

function cage(s: GameState, action: string) {
  const f = s.flags,
    p = s.puzzle,
    point = 'harborCage'
  if (action === 'up')
    return arrive(s, point, '阿澜合上手闸。铜轴从地底传来一阵抖动，通向海上的细线却绕去了外窗。')
  if (f.harborCage || f.harborLamp)
    return ask(s, point, '试灯亮了', '灯沿着铜引线一直亮到顶环。', { up: '请阿澜合闸，乘吊笼上塔' })
  if (action === 'lamp') {
    f.harborLamp = true
    return ask(s, point, '一盏试灯', roleName(s, 'mage') + '点亮试灯，灯丝一直亮到顶环。笼门扣紧了。', {
      up: '请阿澜合闸，乘吊笼上塔'
    })
  }
  if (action === 'arrow') f.harborArrow = true
  if (f.harborArrow)
    return ask(
      s,
      point,
      '铜引线过环',
      roleName(s, 'ranger') + '送出牵引箭，箭尾的铜线从顶环穿过，落在试灯旁。',
      { lamp: '请' + roleName(s, 'mage') + '点试灯' }
    )
  if (action.startsWith('weight')) p.harborWeights = (p.harborWeights || 0) ^ Number(action.slice(-1))
  const weight = p.harborWeights || 0
  if (action === 'balance' && weight === 3) f.harborBalance = true
  if (f.harborBalance)
    return ask(s, point, '刻线齐平', '空笼悬在白线上。铜线一头断在掌心，另一头还穿在塔顶。', {
      arrow: '用牵引箭送线过顶环'
    })
  const hint =
    action !== 'balance' ? '' : weight > 3 ? '砝码压进红刻槽，笼底歪了。' : '笼底纹丝不动。砝码一头翘得老高。'
  const options: Options = {}
  for (const n of [1, 2, 4]) options['weight' + n] = (weight & n ? '取下' : '挂上') + n + ' 斤'
  options.balance = '松手试车'
  ask(s, point, '空笼重三，试车配平', hint + '\n一、二、四斤各一块，另一头已挂 ' + weight + ' 斤。', options)
}

function sidePath(s: GameState, point: string, action: string) {
  const f = s.flags,
    p = s.puzzle
  if (point === 'harborTrail') {
    if (action === 'read' || f.harborTrail) {
      f.harborTrail = true
      return note(s, '青禾的刻痕', '双凿朝里，单凿朝外。木桩背面一溜双凿通往堤洞，尽头的高台上垂着一截索梯。')
    }
    return ask(s, point, '最后一班撤离船', '桩背后有两道被手摸亮的凿痕。谁在栈道上护着最后一班船？', {
      read: '拨开海草，照青禾教的看刻痕'
    })
  }
  if (point === 'harborWalk') {
    if (action === 'ladder')
      return arrive(
        s,
        point,
        '放下索梯。高台上有一块朝海的路牌，护航员把最后一盏灯挂在船尾，好让来迟的人也看见。后窗就在脚下。'
      )
    if (action === 'out' && f.harborIn) f.harborHigh = true
    if (f.harborHigh)
      return ask(s, point, '堤洞尽头', '风从高台灌进来。索梯末端拴着一盏灯，灯芯已经烧完。', {
        ladder: f.harborWalk ? '爬回高台' : '放下索梯，爬到高台'
      })
    const wrong = action === 'out' || (action === 'in' && f.harborIn)
    if (!wrong && action === 'in') f.harborIn = true
    return ask(
      s,
      point,
      '旧栈道 · 三岔口',
      (action === 'read'
        ? '双凿朝里，单凿朝外。'
        : wrong
          ? '绕了一圈，迎面又是朝岸的撤离箭头。原路折返。\n'
          : '') +
        (f.harborIn ? '已经进洞。找一条通到露天高台的路。' : '脚下海水漫过岸路，堤洞里却看得见干石阶。'),
      { in: '跟着双凿', out: '跟着单凿', read: '重读桩后刻痕' },
      f.harborIn ? 1 : 0
    )
  }
  if (point === 'harborHatch') {
    if (action === 'door')
      return arrive(s, point, '扳开卸货口的内门，窗下凳脚间卡着片搪瓷。拼在碗边，还缺半个月牙。')
    return ask(s, point, '浮桥内门', '卸货口后一只横闩生了锈。穿过浮桥，正好能从底下托住它。', {
      door: '托起门闩，登塔'
    })
  }
  if (f.harborPontoon) return note(s, '朔教的辨孔法', '两圆夹一方，水线都朝下。横索绷紧，浮桥通到卸货口。')
  if (!f.harborMud && action !== 'clear')
    return ask(s, point, '滩里的长凳脚', '循着朔教过的孔形一摸，脚下还有一排石槽。', { clear: '清去淤泥' })
  f.harborMud = true
  if (action === 'rope') {
    f.harborPontoon = true
    return note(s, '浮桥', '横索一紧，三块浮筒在脚下稳住了。沿桥去卸货口，从里侧开塔门。')
  }
  const n = p.harborFloats || 0
  const expected = n === 1 ? 'square' : 'round'
  const wrong = action && action !== 'clear' && action !== expected
  if (action === expected) p.harborFloats = n + 1
  if (p.harborFloats === 3)
    return ask(s, point, '浮筒都入槽了', '脚下有点晃，岸边还剩一根松绳。', { rope: '拉紧横索' })
  ask(
    s,
    point,
    '旧桩滩 · 第 ' + ((p.harborFloats || 0) + 1) + ' 槽',
    (wrong
      ? '浮筒侧翻，露出干净的底面。' + (action === 'up' ? '水线该贴水。' : '槽口的泥印与底面不合。') + '\n'
      : '') + '两端圆、中央方。浮筒的水线下方全是湿苔。',
    { square: '方筒，水线朝下', round: '圆筒，水线朝下', up: '水线朝上摆入' }
  )
}

const leads: Record<string, [string, string]> = {
  harborRoll: ['羽毛', '墨渍从窄纸边缘一直蹭到滚轮。浅色的羽毛压在轮下，纸每动一次，羽尖就抖一下。'],
  harborDry: ['浪花', '掀开鱼干，窗框上有朵小铜浪。线越过外窗，一头浸在海里。'],
  harborShaft: ['井眼', '石阶下传来热气。井眼形的轴套上有一枚蜡筒，刻满一圈圈细纹。']
}

function desk(s: GameState, point: string, action: string) {
  const f = s.flags
  if (leads[point]) {
    const [name, text] = leads[point]
    f[point] = true
    return note(s, '沿线追到 · ' + name, text)
  }
  if (f.harborSlip)
    return note(
      s,
      '截下的回单',
      '停浪花时仍有人盖章。停井眼后，纸上只剩自己发出的那一行。回单角上的两块盐斑恰好能合成一枚圆。'
    )
  if (!f.harborDesk) {
    if (action === 'shut') f.harborShut = true
    if (action === 'pump' && f.harborShut) {
      f.harborDesk = true
      return note(
        s,
        '剥落的铭牌',
        '桌灯一亮，铭牌下显出羽毛、浪花、井眼。三只插头一模一样。\n阿澜「先顺着墙找一遍。鱼干下边还有一根！」'
      )
    }
    const options: Options = { pump: '拉风箱' }
    if (!f.harborShut) options.shut = '关窗'
    return ask(
      s,
      point,
      '备用台 · 三只插头',
      action === 'pump'
        ? '风穿堂而过，吹灭了火星。'
        : f.harborShut
          ? '窗关紧了。玻璃后面一点火星，正等一口气。'
          : '窄纸、两路灯、三只相同的插头。窗边的穿堂风吹得纸哗哗响。',
      options
    )
  }
  const traced = traces.filter((id) => f[id]).map((id) => leads[id][0])
  if (traced.length < 3)
    return note(s, '三条线', '线从墨轮、鱼干窗和石阶下经过。已找出 ' + (traced.join('、') || '0') + '。')
  const results: Record<string, string> = {
    normal: '松开试夹 · 海窗亮，室内「已平安」亮，纸上发出、收到都有。',
    feather: '夹羽毛 · 纸不动，两路灯都亮。没有留下印子。',
    wave: '夹浪花 · 海窗暗，室内「已平安」亮，纸上仍盖收到。',
    well: '夹井眼 · 海窗亮，室内灯暗，纸上只剩发出。'
  }
  const testId = (id: string) => 'harborTest' + id[0].toUpperCase() + id.slice(1)
  if (results[action]) f[testId(action)] = true
  const ready = f.harborTestNormal && f.harborTestWave && f.harborTestWell
  if (action === 'stopWell' && ready) {
    f.harborSlip = true
    add(s, 'harborSlip')
    return note(
      s,
      '停井眼，通浪花',
      '阿澜轻声唤小葵的乳名。蜡筒里回了一声「姐」。她按住筒盖，好久才停下热轴。\n「跟她睡着了被我叫起来，一模一样。」\n' +
        s.party[0].name +
        '「还想再听一遍吗？」\n「我想听她嫌我吵。拿灯来。」\n两张回单夹进船册。'
    )
  }
  if (['compare', 'stopWave', 'stopFeather'].includes(action)) {
    const hint =
      action === 'stopWave'
        ? '海窗的光斑消失了，船上看不到你。接回去。'
        : action === 'stopFeather'
          ? '纸上连发出都没留下，灯却还在答。已复原。'
          : '只留记账和问船，停哪根线？'
    return ask(s, point, '谁替我签的字', results.wave + '\n' + results.well + '\n' + hint, {
      stopWave: '停浪花，通井眼',
      stopFeather: '停羽毛，通两灯',
      stopWell: '停井眼，通浪花，留下回单',
      repeat: '回去试夹'
    })
  }
  const choices: Options = {
    normal: '松夹发问',
    feather: '夹羽毛发问',
    wave: '夹浪花发问',
    well: '夹井眼发问'
  }
  if (ready) choices.compare = '并排看两张回单'
  const recorded = Object.keys(results)
    .filter((id) => f[testId(id)])
    .map((id) => (id === action ? '◆ ' + results[id] : results[id]))
  ask(
    s,
    point,
    '试夹 · 发出「请等一等」',
    '记下正常、断海线、停热轴三次试验。\n' + recorded.join('\n'),
    choices
  )
}

function model(s: GameState, action: string) {
  const f = s.flags,
    point = 'harborModel'
  if (f.harborTail && measured(s)) {
    if (f.harborRoute) return note(s, '礁背上的小满', '三结深，两结高，小满留下了一道完整的水纹。')
    if (action === 'pilot') {
      f.harborRoute = true
      return note(
        s,
        '无人领航，收缆',
        '浮标从「收回」拨到「引航」，绳索反而越拧越紧。\n「井眼明明停了！」阿澜递过望筒。铜轴上预先刻着「无人领航，收缆」，拨开关恰好让它从头转了一遍。\n「我上塔转镜，你们去外堤引航台！」'
      )
    }
    if (action === 'reef' || f.harborChart) {
      f.harborChart = true
      return ask(s, point, '礁背 · 木船安全穿过', '礁背的横缆还绷着。把浮标拨到引航，请阿澜给小满照路。', {
        pilot: '收回 → 引航'
      })
    }
    const hint =
      action === 'bridge'
        ? '梁下的泥沾在桅尖上。只剩一结，伤桅会撞断。'
        : action === 'shoal'
          ? '船底压出一道擦痕，吃水就占了两结。'
          : '让木船先过一遍。'
    return ask(
      s,
      point,
      '小满走哪一条？',
      hint +
        '\n吃水两结，不能擦底。桅高一结半，另给浪留半结。\n旧桥洞 · 深四高一　近滩 · 深二敞开　礁背 · 深三高二',
      { bridge: '旧桥洞', reef: '礁背', shoal: '近滩' }
    )
  }
  if (action === 'turn') {
    f.harborModel = true
    return note(
      s,
      '木船掉头',
      '木船由头朝东转成头朝西。同一扇西窗，刚才贴着尾灯，现在贴着首灯。阿澜把两个窗位刻进栏杆。'
    )
  }
  return ask(
    s,
    point,
    '先试一条木船',
    '船头和船尾各一盏灯。阿澜「哪扇窗亮，就举离那扇窗近的灯。」\n西在左，东在右。船头朝东，靠西窗的是尾灯。',
    { turn: '让木船掉头' }
  )
}

function replies(s: GameState) {
  const west = s.puzzle.harborWindow === 1
  const first = west ? '斜帆朝东 · 尾　直帆朝西 · 首' : '斜帆朝东 · 首　直帆朝西 · 尾'
  const second = west ? '斜帆朝西 · 尾　直帆朝东 · 尾' : '斜帆朝西 · 首　直帆朝东 · 首'
  return (
    (west ? '西窗' : '东窗') +
    '发问　左西右东\n第一次　' +
    first +
    (s.flags.harborAgain ? '\n掉头后　' + second : '')
  )
}

function port(s: GameState, point: string, action: string) {
  const west = point === 'harborWest',
    n = west ? 1 : 2,
    title = west ? '西窗' : '东窗'
  const p = s.puzzle,
    f = s.flags
  if (!f[point]) {
    if (action === 'wipe') f[point + 'Clean'] = true
    if (!f[point + 'Clean'])
      return ask(s, point, title + '侧镜', '霜花把船影分成了三截。', { wipe: '擦净盐霜' })
    if (action === (west ? 'east' : 'west')) {
      f[point] = true
      return note(
        s,
        '船形牌嵌进镜框',
        west ? '西礁斜帆，船首像在东，头朝东。' : '东槽直帆，尾梯在东，头朝西。'
      )
    }
    return ask(
      s,
      point,
      title + ' · 船头朝哪边？',
      (action && action !== 'wipe' ? (west ? '锚链叠在了舵上。' : '尾梯爬上了船首。') : '') +
        (west ? '斜帆东端有锚链，链子垂在船首像嘴里。' : '直帆东端连着舵和尾梯。'),
      { west: '船头朝西', east: '船头朝东' }
    )
  }
  if (!(f.harborWest && f.harborEast && f.harborModel))
    return note(
      s,
      title,
      (west ? '斜帆朝东。' : '直帆朝西。') + '看过两面侧镜，再拿沙盘木船试一次，就能向海上发问。'
    )
  if (action === 'open') {
    if (!p.harborWindow) p.harborWindow = n
    else if (p.harborWindow !== n)
      return note(
        s,
        '换了题目',
        '阿澜拦住你。「换窗就对照不上了。」\n' + replies(s) + '\n船只掉一次头，回原来的窗再问。'
      )
    else if (f.harborTurn) f.harborAgain = true
    return note(
      s,
      title + '的灯号',
      replies(s) + (f.harborAgain ? '\n到旗杆旁看哪艘船有破绽。' : '\n请阿澜出示掉头旗。')
    )
  }
  if (p.harborWindow && (!f.harborTurn || f.harborAgain)) return note(s, title + '的记录', replies(s))
  ask(
    s,
    point,
    title + ' · 出题',
    p.harborWindow ? replies(s) + '\n重问同一道题。' : '斜帆头朝东，直帆头朝西。船员要举靠近亮窗的那盏灯。',
    { open: '推开' + title + '的遮板' }
  )
}

function flag(s: GameState, action: string) {
  const p = s.puzzle,
    f = s.flags,
    point = 'harborFlag'
  if (!p.harborWindow) return note(s, '旗绳', '先在西窗或东窗亮一次灯，记下两边的答复。')
  if (!f.harborTurn) {
    if (action !== 'turn')
      return ask(s, point, '出示掉头旗', replies(s) + '\n阿澜「第一次谁都能答对。换个船头，再问一次。」', {
        turn: '请阿澜升起环形旗'
      })
    f.harborTurn = true
    return note(
      s,
      '旗绳收紧',
      '直帆在水上转过半圈。斜帆底下咔啦一响，竟也跟着转了半圈。\n现在斜帆朝西，直帆朝东。重开原来那一扇窗。'
    )
  }
  if (!f.harborAgain) return note(s, '别掉第二次头', replies(s) + '\n去原来的窗边，再让它们答一次。')
  if (!f.harborFake) {
    if (action === 'replay' || action === 'second') {
      const [where, first, second] = replies(s).split('\n')
      return action === 'replay'
        ? ask(s, point, '重看 · 掉头前', where + '\n' + first, { second: '升旗，重看掉头后' })
        : ask(s, point, '重看 · 掉头后', where + '\n' + second, { compare: '并排对照' })
    }
    if (action === 'far') {
      f.harborFake = true
      return note(
        s,
        '水面以下',
        '镜光钻进水里。旧浮标的齿圈认得避碰旗，托着斜帆、两盏灯一起转，线却只会重复固定的首尾灯号。\n斜帆底下没有船。东槽直帆还在等。'
      )
    }
    if (action === 'straight' || action === 'same')
      return ask(
        s,
        point,
        '直帆有人。斜帆错在哪里？',
        replies(s) + (action === 'same' ? '\n两边都掉过头。再看看第二次亮的那一端。' : ''),
        { same: '斜帆没有掉头', far: '掉头后举了远离亮窗的灯' }
      )
    const failure =
      action === 'slant'
        ? p.harborWindow === 1
          ? '西窗亮，斜帆尾灯却在东侧。'
          : '东窗亮，斜帆首灯却在西侧。'
        : '哪一艘始终举着靠近亮窗的灯？'
    return ask(s, point, '找出真正的小满', replies(s) + '\n' + failure, {
      slant: '西礁斜帆',
      straight: '东槽直帆',
      replay: '单步重看两轮'
    })
  }
  if (action === 'focus') f.harborFocus = true
  if (!f.harborFocus)
    return ask(s, point, '直帆的那一盏', '灯后像有什么在动。阿澜把镜柄递了过来。', {
      focus: '对准直帆，慢慢收回镜光'
    })
  if (action === 'west') {
    f.harborTail = true
    return note(
      s,
      '西窗亮了',
      '小葵一把扯下直帆，露出伤桅。界碑直指东槽，两道缆绳却拧成了一道。\n阿澜抓起测深绳。「四道白结。小满吃水两结，擦底也不行。下内梯，先量量它还能从哪儿进港。」'
    )
  }
  if (f.harborTail) return note(s, '东槽有人', replies(s) + '\n她举起「尾」字，我们开了西窗。')
  const hint =
    action === 'east' || action === 'model'
      ? '木船原来头朝西，掉头后头朝东。东边的首灯挨着船首像，西边的梯子通向船尾。'
      : '灯后是一只发抖的手。小葵终于看清塔上的人，举起一块写着「尾」的板。'
  ask(s, point, '换小葵出题', hint + '\n直帆掉头后，船尾靠近哪扇窗？', {
    east: '开东窗',
    west: '开西窗',
    model: '用木船重演'
  })
}

const channels: Record<string, [string, string, string]> = {
  harborDike: [
    '望筒',
    '对齐水线和破口，伤桅露在水面上的部分长一结半。浪还能再抬高半结。',
    '伤桅一结半，另留半结。'
  ],
  harborGauge: [
    '码头水尺',
    '绳贴在水尺上。四道白结每隔一格，刚好排到第四道刻线。',
    '每结一格，吃水两结，碰底也不行。'
  ],
  harborShoal: ['近滩', '第二个白结刚刚没入水面，绳底就碰到一层硬沙。头上没有横梁。', '深二，敞开。'],
  harborReef: [
    '礁背',
    '坠子触底，水线正落在第三个白结。贴礁横梁距水面两格，底下还拴了根逆缆。',
    '深三，净高二。'
  ],
  harborBeam: ['旧桥洞', '四道结全在水里，桥底到水面只有窄窄一格。', '深四，净高一。']
}
function measure(s: GameState, point: string, action = '') {
  const [name, clue, result] = channels[point]
  if (point !== 'harborDike' && !action && !s.flags[point + 'Read'])
    return ask(s, point, name, '测深绳从坠子往上共四个白结。岸壁有水尺刻线。', {
      measure: point === 'harborGauge' ? '把绳贴在水尺上' : '放绳触底，对照上方刻线'
    })
  s.flags[point + 'Read'] = true
  note(s, name, clue + '\n记入航图 · ' + result + (measured(s) ? ' 去沙盘试船。' : ''))
}

function tow(s: GameState, action: string) {
  const f = s.flags,
    point = 'harborTow',
    lead = s.party[0]
  if (f.harborTow)
    return note(s, '逆潮引航台', '引航缆松松地搁在木桩上。一只鞋印留在栈桥上，另一只还往下滴水。')
  if (action === 'start') return begin(s, point)
  if (action === 'light') f.harborRaise = true
  if (action === 'mask' && f.harborRaise) f.harborMask = true
  if (action === 'mirror' && f.harborMask) {
    f.harborMist = true
    return note(
      s,
      '学会透雾',
      roleName(s, 'healer') +
        '托住灯，' +
        roleName(s, 'mage') +
        '遮住杂光，阿澜转镜。两人合用一轮便能照定东槽，顺带松开一道缆。'
    )
  }
  if (action && !f.harborMist) {
    const options: Options = {}
    if (!f.harborRaise) options.light = roleName(s, 'healer') + '举灯'
    if (!f.harborMask) options.mask = roleName(s, 'mage') + '遮光'
    options.mirror = '请阿澜转镜'
    options.start = '直接出发'
    const hint =
      action === 'mirror'
        ? '小镜把雾也照亮了，看不到船。'
        : action === 'mask' && !f.harborRaise
          ? '灯还没举起来，遮住的只有自己的脸。'
          : f.harborMask
            ? '只剩一线清光，阿澜抓住镜柄。'
            : f.harborRaise
              ? '暖光亮起，盐雾把它散成一圈白。'
              : '阿澜「举起灯，挡住四周的光，我转镜。记住，得两个人同时腾得出手。」'
    return ask(s, point, '小镜排练', hint, options)
  }
  const options: Options = { start: '进雾，带小满靠岸' }
  if (!f.harborMist) options.practice = '拿小镜排练透雾'
  const role =
    lead.id === 'hero'
      ? lead.name + '举盾挡住浪花。诺尔看着缆绳图「师父包馅饼也是这样，拉错一头，午饭就下海了。」'
      : lead.id === 'ranger'
        ? lead.name + '试射牵引箭。雷恩的盾沿兜了半兜水，米娅想倒掉，莉娅说「留着，能试船。」'
        : lead.id === 'mage'
          ? lead.name + '亲手拍灭试灯。雷恩「这回它真听你的吗？」米娅递过灯，诺尔在窗外举牌「再试一遍」。'
          : '雷恩在盾里试木船，诺尔纠正首尾，莉娅在灯下给旧装置补画了一根停杆。'
  ask(
    s,
    point,
    '逆潮引航台',
    role +
      '\n照定真船，放松逆缆，再套首尾。' +
      (f.harborMist ? '两人可合用透雾。' : '先举灯，下一轮请阿澜转镜。'),
    options
  )
}

function dock(s: GameState, action: string) {
  const f = s.flags
  if (!f.harborDock) {
    if (action !== 'catch')
      return ask(
        s,
        'harborDock',
        '接住！',
        '最后一个绳圈越过桅杆。岸上所有人都在喊「接住」。小葵脚边还剩一只舀水的鞋，另一只飞进阿澜怀里。',
        { catch: '伸手拉小葵上岸' }
      )
    f.harborDock = true
    const lamp = s.party[0].id === 'healer' ? s.party[0].name + '把第一盏灯递给小葵。' : ''
    return note(
      s,
      '岸上的位置',
      lamp + '\n小葵「替我占个位置。我还得把这只倒干净。」\n阿澜「你又要喝两碗？」\n小葵「我说的是岸上。」'
    )
  }
  if (action === 'ship') {
    f.harborShip = true
    return note(
      s,
      '麦姨的请求',
      '麦姨摊开一张泡烂的海图。「这里隔着两道雾，岸灯照不过去。远光镜要是肯跟我走，风暴前就能把人找回来。可近岸的小船，得学会互相等了。」'
    )
  }
  const options: Options = {}
  if (f.harborMemory && !f.harborShip) options.ship = '听救援船的请求'
  const choice = s.journey?.choices.harbor
  if (choice === 'ship' && canRelay(s, 'harbor')) return relayLight(s, 'harborDock', action)
  const text =
    choice === 'ship'
      ? '麦姨擦净船头的遮浪罩。灯光随船移动，靠岸的小船两两同行。'
      : choice === 'shore'
        ? '「定灯只够照到礁石。过了礁，咱们还得等雾散。」'
        : '麦姨把空水桶倒扣过来，给小葵占了个位子。「她的碗在厨房。」'
  if (Object.keys(options).length) return ask(s, 'harborDock', '掌舵人麦姨', text, options)
  note(s, '掌舵人麦姨', text)
}

function bowl(s: GameState, action: string) {
  const f = s.flags,
    point = 'harborBowl'
  if (!f.harborDock) return note(s, '缺角碗', '老板娘拦住你。「小葵的碗。你瞧，这个豁口都够挂一把勺了。」')
  if (action === 'draw') {
    f.harborDraw = true
    return note(
      s,
      '碗底的涂鸦',
      '碗背一座歪歪的家，旁边两道小脚印。厨房的高水线上也有一个小房子，一串粉笔点沿着堤坝远去。'
    )
  }
  if (action === 'fit') f.harborFit = true
  if (action === 'knock') {
    f.harborMemory = true
    return note(
      s,
      '第三下才收摊',
      '阿澜拿出第二把调羹。叮，叮。小葵先偷喝一口，再敲第三下。\n「从今晚起，听到第三下才许收摊。」\n记起了缺角碗。第一次出航的声音，已遗失。'
    )
  }
  if (f.harborFit && !f.harborMemory)
    return ask(
      s,
      point,
      '缺口叠在一起',
      '小葵「小时候踮脚够汤勺，磕在灶沿上的！」\n阿澜记起她们在窗前叠碗报平安，记起怎样把妹妹的汤吹凉。\n「你第一次出海，在堤上喊了什么？」\n「姐，给我留底下那颗丸子！」\n阿澜会背这句话。那天妹妹喊这句话的声音，却怎么也想不起来。',
      { knock: '把第二把调羹递给阿澜' }
    )
  const options: Options = {}
  if (!f.harborMemory) options.fit = '把碗沿和灯罩叠在一起'
  if (!f.harborDraw) options.draw = '查看碗底的粉笔画'
  if (!Object.keys(options).length)
    return note(s, '第一顿晚饭', '姐妹俩都先喝了汤，剩下那颗鱼丸在碗底，谁也不舍得先夹。')
  ask(s, point, '第一顿晚饭', '光从小葵的指缝漏出来，桌上多了一只缺角碗的影子。', options)
}

function menu(s: GameState, point: string, action: string) {
  const f = s.flags
  if (point === 'harborStern') {
    if (!f.harborChalk)
      return note(s, '船尾', '小葵把一根粉笔藏进袖口。「猜猜这桌饭画在哪儿？开头在厨房里。」')
    f.harborStern = true
    return note(
      s,
      '船尾的低水线',
      '潮水退到最低处，露出一大碗饭，碗口没画完。小葵在泊位等你，手里还攥着半截粉笔。'
    )
  }
  if (f.harborMenu) return note(s, '小葵', '「有人要把锅绑进船舱了。我有个更好的办法，船开到我家门口！」')
  if (!f.harborStern)
    return note(s, '水手小葵', '「我和姐姐给晚饭写过规矩。潮水退一截就做一件事。碗底有第一件。」')
  if (action === 'finish') {
    f.harborMenu = true
    return note(
      s,
      '两把调羹',
      '小葵补上碗口，阿澜在最下面画了个小小的船锚。汤铺窗台挂出新菜单。\n回家。洗手。开饭。\n送上船也算到家。'
    )
  }
  const n = s.puzzle.harborWords || 0
  const words = ['home', 'wash', 'meal']
  const right = action === words[n]
  if (right) s.puzzle.harborWords = n + 1
  if (s.puzzle.harborWords === 3)
    return ask(
      s,
      point,
      '最后一笔',
      action === 'me' ? '粉笔在小葵掌心转了几圈，她舍不得松手。' : '回家，洗手，开饭。小葵把粉笔举到缺口旁。',
      { finish: '请小葵先补一笔', me: '自己补完' }
    )
  ask(
    s,
    point,
    '退潮以后 · 第 ' + ((s.puzzle.harborWords || 0) + 1) + ' 件事',
    (action && !right ? '涂鸦边的水线突然高了。按退潮的顺序再拼。\n' : '') +
      '厨房高处的小屋，堤边中间的泡沫，船尾低处的大碗。',
    { meal: '开饭', home: '回家', wash: '洗手' }
  )
}

const outcomes = {
  shore: '每天入夜都有定灯。风暴以外的远海搜寻只能等晴天。',
  ship: '救援船能进远雾。岸上只剩窗灯，小船得结伴返航。'
}
function lens(s: GameState, action: string) {
  const point = 'harborLens',
    f = s.flags,
    j = s.journey!
  const choice = j.choices.harbor
  if (choice) {
    if (choice === 'shore' && canRelay(s, 'harbor')) return relayLight(s, point, action)
    return note(
      s,
      '最后一面远光镜',
      (choice === 'shore' ? '塔基螺钉已经拧紧，小船排队穿过定灯。' : '塔架空着，船头的光束正掠过远海。') +
        '\n' +
        outcomes[choice]
    )
  }
  if (!f.harborBearing) {
    if (action === 'align') f.harborAlign = true
    if (!f.harborAlign)
      return ask(
        s,
        point,
        '接收镜的刻盘',
        action
          ? '回单滑到亮处，盐印错出半圈，日期也错了位。'
          : '两张回单叠在镜座上。沿边有一对月牙形的白斑。',
        { flat: '铺平，纸边对齐', align: '转动刻盘，让两道盐斑重合' }
      )
    if (action === 'day') f.harborDate = true
    if (!f.harborDate)
      return ask(
        s,
        point,
        '找出同日的凹痕',
        (action && action !== 'align' ? '这天的纸很平，没有第二道震纹。\n' : '') +
          '北岭拓片上，晨钟失踪那天的双纹与这里的宴旗重合。港口年历「归巢日，挂宴旗」。',
        { eve: '归巢日前夕', day: '归巢日', after: '归巢日次晨' }
      )
    if (j.regions.length && action !== 'cross')
      return ask(
        s,
        point,
        '雾港在西，接收镜指东',
        (action === 'edge' ? '直尺贴住海岸，和别处的线错开了。\n' : '') +
          '把旧路图上的方向线与接收镜的光斑比一比。',
        { cross: '把直尺按在线的交点上', edge: '顺着海岸压平' }
      )
    f.harborBearing = true
    const clue =
      j.regions.length === 2
        ? '第三条线也穿过山腹，前两道印都对得上。'
        : j.regions[0] === 'grove'
          ? '听音架的线和镜光在山腹相交。阿澜「剪线是为了拦住谁的回话？」'
          : j.regions[0] === 'salt'
            ? '铜针与镜光相交在山腹。阿澜「一直说平安的人怎么没认出家人？」'
            : '一根线还定不下远近。阿澜把刻盘的刻度描在阿谷的旧路图上。'
    return note(
      s,
      '归巢日 · 向东',
      clue +
        (j.nodes.includes('capital') || j.core ? '\n听完王城重新启机的事，阿澜把停轴办法抄给下一班。' : '') +
        '\n只剩一面远光镜，先听听汤铺前的渔户和救援船怎么说。'
    )
  }
  if (!readyForLens(s))
    return note(s, '两只空镜架', '汤铺门前的渔户、靠泊台的麦姨，都在等这一面镜。先听完他们的打算。')
  if (action === 'confirmShore' || action === 'confirmShip') {
    const decision = action === 'confirmShore' ? 'shore' : 'ship'
    completeRegion(s, 'harbor', decision)
    return note(
      s,
      decision === 'shore' ? '远光镜留岸' : '远光镜上船',
      (decision === 'shore'
        ? '螺钉拧进塔基。窗口下，小船已经开始排队。'
        : '救援船装上遮浪罩。两艘舢板靠在一起，等对方收完最后一张网。') +
        '\n阿澜把小传讯镜挂到你颈上。「我正着走回去。今晚后面有人提灯了。」\n学会明暗问讯。'
    )
  }
  if (action === 'shore' || action === 'ship')
    return ask(
      s,
      point,
      '这次旅程不能再改动',
      outcomes[action] + '\n另一种安排 · ' + outcomes[action === 'shore' ? 'ship' : 'shore'],
      action === 'shore'
        ? { confirmShore: '确认留岸', back: '取下，再看看' }
        : { confirmShip: '确认上船', back: '取下，再看看' }
    )
  ask(
    s,
    point,
    '试摆最后一面远光镜',
    '留岸 · ' + outcomes.shore + '\n上船 · ' + outcomes.ship + '\n先试摆，离开时会放回原处。',
    { shore: '试摆在灯塔', ship: '试摆在救援船' }
  )
}

function isDark(s: GameState, i: number) {
  return canRelay(s, 'harbor') && i < (s.puzzle.relayHarborDark || 0)
}

function cover(s: GameState, i: number, action: string) {
  const p = s.puzzle,
    n = p.relayHarborDark || 0
  if (action === 'blink') {
    s.flags.relayHarborBlink = true
    return note(
      s,
      '重开一盏灯',
      '窗灯一亮又一暗，浪头的小光点也随之明灭。靠岸另有一抹亮光，既不晃也不灭。顺着栈道去岸脚找它。'
    )
  }
  if (i !== n)
    return note(
      s,
      '漏掉的一户',
      '阿澜把灯影照回栏杆。「瞧，' + homes[n].name + '的灯还在那儿呢。先从外圈收进来。」'
    )
  p.relayHarborDark = n + 1
  note(
    s,
    homes[i].name + ' · 罩灯',
    homes[i].light + '。' + (n === 2 ? '海上却还亮着。再开任一扇窗，合上试试。' : '')
  )
}

function oldMirror(s: GameState, action: string) {
  const f = s.flags
  if (f.relayHarborTurn) return note(s, '岸脚旧镜', '旧镜片朝着空无一人的礁石，支架在潮风里生了一层盐。')
  if (action === 'still') f.relayHarborStill = true
  if (!f.relayHarborStill)
    return ask(
      s,
      'harborRelay',
      '哪一处在替人回信？',
      (action ? '浪尖的光跟窗灯一起灭了。\n' : '') + '有一处不随浪摆动，三扇窗全暗时依然亮着。',
      { wave: '浪上浮动的光', still: '岸脚恒亮的小点' }
    )
  if (action === 'reef') {
    f.relayHarborTurn = true
    return note(
      s,
      '镜背朝人',
      '空礁上掠过一行「已平安」。航道里终于黑了。回到' +
        (mirrorSite(s) === 'harborDock' ? '麦姨的船头' : '塔顶镜座') +
        '，请阿澜系好围巾。'
    )
  }
  ask(
    s,
    'harborRelay',
    '拨开反装的镜片',
    action === 'ship' || action === 'tower'
      ? '光反射回航道，镜上亮起原封不动的一行「已平安」。'
      : '镜架卡盐了。把旧光转到航道外。',
    { ship: '朝船头', reef: '朝空礁', tower: '朝塔顶' }
  )
}

function relayLight(s: GameState, point: string, action: string) {
  const f = s.flags,
    p = s.puzzle,
    first = s.journey!.relays[0],
    ship = point === 'harborDock'
  if (!f.relayHarborStart) {
    if (action === 'borrow') {
      f.relayHarborStart = true
      return note(
        s,
        '熄灯一刻',
        (ship ? '麦姨把船身牢牢系住。你从船头回看岸灯。' : '塔座上的光停在礁石旁。') +
          '\n阿澜把围巾解下来。「先别看海。请他们把今晚的灯一盏盏借给我。」\n外圈的鱼铺，塔影里的补网家，最后才收摊的汤铺。'
      )
    }
    return ask(
      s,
      point,
      '熄灯一刻',
      ship
        ? '阿澜在船头绑围巾。「先要让船在浪里稳一稳。」'
        : '阿澜靠在塔顶的镜架上。「咱们能不能让整个雾港，熄一小会儿灯？」',
      { borrow: ship ? '请麦姨系住船身' : '和阿澜一起借灯' }
    )
  }
  if (!f.relayHarborTurn)
    return note(
      s,
      '阿澜',
      f.relayHarborBlink
        ? '「岸脚那点光还亮着，隔开它再来。」'
        : '「从外圈到塔影，汤铺最后收摊。全暗了，再挑一扇开开合合。」'
    )
  // 中途去别处发了第一棒，保留遮灯和转镜，只重读来信、重选格位。
  const beat = first === 'grove' ? 3 : first === 'salt' ? 4 : 2
  if (p.relayHarborBeat !== beat) {
    if (action === 'gap' + beat) {
      p.relayHarborBeat = beat
      delete f.relayHarborHalf
    } else {
      const hint =
        first === 'grove'
          ? '青禾的来信 · 高、低、空、低。换握的那一格，铃绳还等着你。'
          : first === 'salt'
            ? '朔的来信 · 紧、松、紧、空。铜针停下的那一格，还缺一束光。'
            : '阿澜先开窗，第二格腾手系围巾，接着遮半扇，最后全开。哪一格熄灯？'
      return ask(
        s,
        point,
        first ? '照来信的空拍转镜' : '为下一站留一格',
        (action ? (first ? '光撞在已有的印上。再看看来信。\n' : '纱结还在手上，灯却亮了。\n') : '') + hint,
        beats
      )
    }
  }
  if (action === 'half' || (action === 'scarf' && first)) f.relayHarborHalf = true
  if (!f.relayHarborHalf) {
    if (first)
      return ask(
        s,
        point,
        '第 ' + beat + ' 格 · 对准王城',
        '镜面接住了' +
          (first === 'grove' ? '换握的空拍。' : '铜针留下的光。') +
          '要留一个让人认得出是阿澜的印。',
        { scarf: '用围巾留下半窗剪影' }
      )
    return ask(
      s,
      point,
      '把半窗放在哪里？',
      (action === 'last' ? '最后一格，阿澜已经松开了手。\n' : '') +
        '开、空、开、开。系结后一格，围巾还在窗边。',
      { last: '第 4 格半开', half: '第 3 格半开' }
    )
  }
  if (action === 'send') {
    completeRelay(s, 'harbor')
    return note(
      s,
      '雾港回话了',
      '三户的窗灯重新亮起。小葵隔窗端着碗，围巾的另一端正压在碗底。阿澜远远比了个「慢点吃」。\n' +
        (first ? '第 ' + beat + ' 格有了半窗的印，回光送进王城。' : '开、空、半窗、开。第 2 格留给下一站。')
    )
  }
  ask(
    s,
    point,
    '等阿澜从镜边撤手',
    first ? '第 ' + beat + ' 格，围巾投出半窗剪影。' : '开、空、半窗、开。第二格全暗。',
    { send: '请她亲自照回去' }
  )
}

function interact(s: GameState, point: string, action: string) {
  if (windows.includes(point)) return windowLight(s, point, action)
  if (traces.includes(point)) return desk(s, point, action)
  switch (point) {
    case 'harborStation':
    case 'harborLan':
    case 'harborStove':
    case 'harborTags':
    case 'harborOil':
    case 'harborBasin':
      return kitchen(s, point, action)
    case 'harborDike':
      return dike(s, action)
    case 'harborCrab':
    case 'harborLine':
    case 'harborCargo':
    case 'harborPegs':
      return crab(s, point, action)
    case 'harborCage':
      return cage(s, action)
    case 'harborTrail':
    case 'harborWalk':
    case 'harborPontoon':
    case 'harborHatch':
      return sidePath(s, point, action)
    case 'harborDesk':
      return desk(s, point, action)
    case 'harborModel':
      return model(s, action)
    case 'harborWest':
    case 'harborEast':
      return port(s, point, action)
    case 'harborFlag':
      return flag(s, action)
    case 'harborGauge':
    case 'harborShoal':
    case 'harborReef':
    case 'harborBeam':
      return measure(s, point, action)
    case 'harborTow':
      return tow(s, action)
    case 'harborDock':
      return dock(s, action)
    case 'harborBowl':
      return bowl(s, action)
    case 'harborStern':
    case 'harborKwai':
      return menu(s, point, action)
    case 'harborLens':
      return lens(s, action)
    case 'harborRelay':
      return oldMirror(s, action)
    default:
      throw new ApiError('请重新选择雾港地点')
  }
}

export function enter(s: GameState, id: string) {
  interact(s, id, '')
}

export function advancePanel(s: GameState, p: Panel, choice: string) {
  if (p.point === 'harborAside') return
  check(s.map === 'harbor' && choice, '请回到雾港再操作')
  interact(s, p.point, choice)
}
