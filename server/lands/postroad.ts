import { POINTS, visible, type GameState, type Panel } from '../../shared/game'
import { addresses, bins } from '../../shared/lands/postroad'
import { roleName } from '../../shared/roles'
import { check } from '../errors'
import { completeStory, show, travel } from '../journey'
import { add } from '../party'

const doors = {
  postroadDuck: [
    '鱼纹，门在拱外。',
    '铰链埋进了鸭窝，连门铃也搬了家。',
    '一排湿脚印，脚趾之间有蹼。',
    '一只鸭子站上试纸，留下一个湿漉漉的九。'
  ],
  postroadYard: [
    '牌背压着一整个拱。',
    '门轴后卡着一点墨，拼出来是个「仓」。',
    '向陆的车辙一直压到秤台。',
    '门里探出个脑袋。「九仓，货请上秤。嗯？这张纸也要称？」'
  ],
  postroadArch: [
    '只有半个拱，顶上缺了一齿。',
    '铰链朝旧水位线开。',
    '门板下有个石孔，堵着半块硬东西。',
    '试纸往里面滑，石阶底下响了一声。'
  ]
}

function act(s: GameState, id: string, a: string) {
  check(visible(s, id), '这条驿道还没有走通')
  const f = s.flags,
    p = s.puzzle,
    role = s.party[0].id
  const receiver = roleName(s, role === 'healer' ? 'mage' : 'healer')
  const name = POINTS[id].name
  const ask = (text: string, options: Record<string, string>, step = 0) =>
    show(s, id, name, text, {
      kind: 'puzzle',
      canClose: true,
      step,
      choices: Object.entries(options).map(([id, label]) => ({ id, label }))
    })
  const note = (text: string) => show(s, 'postroadAside', name, text)
  switch (id) {
    case 'postroadBack':
      if (a === 'church') return travel(s, 'church', 'churchBack')
      return ask(
        f.postroadRope ? '旧索还牢牢系在对岸，过桥就是回教堂的路。' : '山路通向教堂，回来还能接着走。',
        { church: '回教堂' }
      )
    case 'postroadBox': {
      if (f.postroadBox) return note('门敞得很宽。扁邮袋下面还压着一撮头发。')
      if (a === 'listen') f.postroadVoice = true
      if (!f.postroadVoice)
        return ask('有人从大信箱的缝里把信一封封往外推。最后一封卡住了。', { listen: '贴耳听一听' })
      if (a === 'bag') f.postroadBag = true
      if (a === 'move' && f.postroadBag) f.postroadFoot = true
      if (a === 'right' && f.postroadFoot) {
        f.postroadBox = true
        return note(
          '横栓滑出来。一个沾着墨的脑袋从投信口探出来。「我叫豆青。你再晚来一会儿，我就得在里头过夜了。」'
        )
      }
      const replies: Record<string, string> = {
        knock: '「听得到。请敲轻一点，我就在门后头！」',
        call: '「我也喊过。只有一只鸭子应我。」',
        back: '铰链在左，横栓要向相反的一边抽。下口被搁板抵住，门角搭着一只扁邮袋。',
        bag: '扁邮袋刚好托平搁板。里头那双脚能动了。',
        move: f.postroadBag ? '两脚挤到墙边，他把手搭在栓尾。' : '「我脚一抬，搁板就要翘！」',
        left: '「我这边的墙先到了。」手指碰到了左边的铰链。',
        right: f.postroadBag ? '搁板平了，豆青的靴尖还顶在栓下。' : '搁板翘着，把里面那双脚夹在栓下。'
      }
      const options: Record<string, string> = { back: '绕到背后看', left: '向左抽栓', right: '向右抽栓' }
      if (!f.postroadFoot) options.move = '请他挪脚'
      if (!f.postroadBag) options.bag = '从下口塞扁邮袋'
      if (!f.postroadBag) Object.assign(options, { knock: '拍门', call: '呼救' })
      return ask(
        replies[a] ||
          (f.postroadFoot
            ? '手搭在栓尾。'
            : f.postroadBag
              ? '搁板已经托平。'
              : '「这条街拆了。这个号给一只鸭子占了。这个……我不认得。」你差点以为是只会说话的信箱。里面的人踩翻了搁板！'),
        options
      )
    }
    case 'postroadQing':
      if (s.journey?.evidence)
        return note('「早知道这儿有第二个口子……」你指指门后。豆青慢慢转过头。「这是第三个？」')
      if (f.postroadSent) return note('「我们能送到这儿，后面的事归他。」豆青收起了印章。')
      if (f.postroadLetter) return note('「拱里，九……，朝水。」「别怕，真信还封着。试纸用完我去捡。」')
      if (a === 'down') f.postroadLight = true
      if (!f.postroadLight)
        return ask(
          (a === 'up' ? '窗光把白处照得刺眼。背面倒有一段淡淡的弧。' : '地址只剩「……拱里，九……，朝水」。') +
            '封口完好，名字却白成一片。',
          { up: '空白朝上照', down: '空白朝下平放' }
        )
      if (a !== 'carry')
        return ask(
          (role === 'mage' ? '你把侧光送到纸下。' : '') +
            '一枚缺齿的邮戳浮起来。「收到的人，请先告诉我你在哪里。」',
          { carry: '装进防雨袋，亲自捎着' }
        )
      f.postroadLetter = true
      return note('「先找里程牌。要是我连拱门都找丢了，你可别告诉我师父。」')
    case 'postroadSign':
      if (f.postroadSign) return note('原处露出一条深沟。往下游绕了个弯，直通鸭塘。')
      if (a === 'flip') f.postroadFlip = true
      if (!f.postroadFlip)
        return ask('牌面刻着「拱门一里」。地上还有另一个箭头的印子。', { flip: '翻到背面' })
      if (a !== 'take')
        return ask('「渡口二里」。这一头的沟深，拱门那头的浅。', { take: '拿起来，去找河堤上的石座' })
      f.postroadSign = true
      return note('豆青抱着深沟那头，短腿倒着走。「看着点我的鞋！」')
    case 'postroadSeat':
      if (f.postroadSeat) return note('水往渡口那头去。拱门在上坡，桥桩在河堤。')
      if (a === 'up' || a === 'down') p.postroadArrow = a === 'up' ? 1 : 2
      if (a === 'pour' && p.postroadArrow === 1) {
        f.postroadSeat = true
        return note('水沿深沟一直淌到鸭塘。拱门向上，渡口向下。过了桥就能上门楼。')
      }
      if (a === 'pour') delete p.postroadArrow
      if (!p.postroadArrow)
        return ask(
          (a === 'pour' ? '水从背后漏进鞋里。豆青提起一只脚，把另一只干鞋也藏起来。' : '') +
            '石座上浅下深。牌背拱门一端浅，渡口一端深。',
          { down: '拱门朝下游', up: '拱门朝上坡' }
        )
      return ask('拱门朝' + (p.postroadArrow === 1 ? '上坡' : '下游') + '，箭尾的深沟正对杯口。', {
        pour: '倒半杯水试试'
      })
    case 'postroadBridge': {
      if (f.postroadBridge)
        return note(
          f.postroadRope ? '两头吃住了劲。踩上桥，脚底传来一点轻轻的颤。' : '赶快过桥，旧索还拖在对岸。'
        )
      if (a === 'hold') f.postroadBrace = true
      if (a === 'stone' && f.postroadBrace) f.postroadLevel = true
      if (a.startsWith('board')) p.postroadLength = Number(a.slice(-1))
      const length = p.postroadLength
      let hint = ''
      if (a === 'lay') {
        if (!f.postroadLevel) hint = '木板被水冲歪，豆青赶紧用长篙捞回。高低差还在。'
        else if (length < 6) hint = '贴着这头搭半格，另一头还差' + (6 - length) + '格。'
        else {
          f.postroadBridge = true
          return note('木板落稳。两端各压住半格，正好五格在水上。豆青举篙给你开路。')
        }
      }
      if (a === 'stone' && !f.postroadBrace) hint = '高端一晃，低端的垫石就滑回了岸边。'
      const choices: Record<string, string> = { board3: '取三格板', board4: '取四格板', board6: '取六格板' }
      if (!f.postroadBrace) choices.hold = '让' + roleName(s, 'hero') + '顶住高端'
      if (!f.postroadLevel) choices.stone = '让' + roleName(s, 'mage') + '在低端垫一格石'
      if (length) choices.lay = '落板'
      const status = f.postroadLevel
        ? '两端水平。'
        : f.postroadBrace
          ? '高端已顶稳，低端矮一格。'
          : '两桩相差一格高。'
      return ask(
        hint +
          (role === 'ranger' ? '你量过了。' : '') +
          '净跨五格，只用一块，两头各搭至少半格。' +
          status +
          (length ? '手上是' + length + '格板。' : ''),
        choices,
        length || 0
      )
    }
    case 'postroadRope':
      if (f.postroadRope) return note('拽三下索头，桥上响了三声，结没松。')
      if (a !== 'tie') return ask('旧索的另一头已经套在木板下。', { tie: '绕桩系牢，留下回程的路' })
      f.postroadRope = true
      return note(
        (role === 'ranger' ? '雷恩举盾替你的信遮住雨点。' : '') + '桥不晃了。门楼下面有人刻了一行小字。'
      )
    case 'postroadGate':
      if (a === 'rules') f.postroadRules = true
      if (!f.postroadRules) return ask('墙上嵌着一排旧门牌，底下是细小的字。', { rules: '读投递规矩' })
      if (f.postroadLine) return note('里街从拱内起算，门背压拱纹。面旧水接人，面陆收货。')
      if (a === 'old') {
        f.postroadLine = true
        return note(
          (role === 'healer' ? '你举灯，莉娅顺着旧水位线描出门牌。' : '') +
            '船钩磨痕压在新砖底下，旧河从石拱下穿过。把三张纸分别投到三个「九」去试试看。'
        )
      }
      return ask(
        '「里街从拱内起算，门背压拱纹。水面有人接，陆面只收货。」豆青递给你三张空纸。' +
          (a === 'now' ? '今天的河通向鸭塘，那里也有个九号。可以去试投。' : '砖下隐隐有道船钩磨痕。'),
        { now: '跟今天的河走', old: '顺磨痕描原水位线' }
      )
    case 'postroadDuck':
    case 'postroadYard':
    case 'postroadArch': {
      const [mark, hinge, track, result] = doors[id]
      if (a === 'flip' || a === 'hinge' || a === 'track') f[id + a] = true
      const text = [
        f[id + 'flip'] ? mark : '',
        f[id + 'hinge'] ? hinge : '',
        f[id + 'track'] ? track : ''
      ].join('')
      if (!f[id + 'flip'] || !f[id + 'hinge'] || !f[id + 'track'])
        return ask(text || '真信收好，先看看门内外。', { flip: '翻门牌', hinge: '看铰链', track: '看脚下' })
      if (id === 'postroadArch' && !f.postroadPatch) {
        if (a === 'dig') f.postroadDig = true
        if (!f.postroadDig) return ask(text, { dig: '掏出石孔里的泥块' })
        if (a !== 'patch') return ask('半块九号牌露出来，背后是另外半个拱。', { patch: '贴回门背' })
        f.postroadPatch = true
      }
      if (a === 'paper') f[id] = true
      if (!f[id])
        return ask(text + (id === 'postroadArch' ? '两半合上，是个完整的缺齿拱。' : ''), {
          paper: '投一张空纸'
        })
      if (f.postroadSeal) return note(text + result)
      if (id !== 'postroadArch' || !addresses.every((key) => f[key])) {
        if (a === 'paper') return note(text + result)
        if (a === 'match')
          return note(
            id === 'postroadDuck'
              ? '邮戳两脚落在鱼尾外面，这里不在拱内。'
              : id === 'postroadYard'
                ? '拱顶多出一齿。这里是向陆收货的九仓。'
                : '拱脚能合上。先投完另外两张试纸再确认。'
          )
        return ask(text + result, { paper: '再投一次空纸', match: '对一对信封上的戳' })
      }
      if (a === 'up') f.postroadAligned = true
      if (!f.postroadAligned)
        return ask(
          result +
            (a === 'side' ? '像个六号，可水线竖起来了。' : '把真信的邮戳贴过来，水线要横，两只拱脚要合。'),
          { side: '缺齿朝侧面', up: '缺齿向上', paper: '再投一次空纸' }
        )
      if (a !== 'stamp') return ask('两只拱脚同时嵌进纸纹。信的封口还在。', { stamp: '在空纸上盖临时试投' })
      f.postroadSeal = true
      return note(
        '门板后只有一段漏雨的候车棚。豆青跑进去两次，都从石拱里跑了回来。「这路怎么会咬住自己的尾巴？」'
      )
    }
    case 'postroadMap':
      if (s.journey?.evidence) return note('图背新添了无名驿站，旁边有一块清晰的水门九号邮戳。')
      if (f.postroadMap) return note('顺着水门后的石凳走。第一张长凳下有一道与信封等长的缝。')
      if (a === 'print') f.postroadPrint = true
      if (!f.postroadPrint) return ask('候车棚在旧路图上只剩一块雨斑。', { print: '把缺齿邮戳盖在旧路图上' })
      if (a !== 'turn') return ask('邮戳中间透出一点白地，背面浮起一道凹痕。', { turn: '把图翻过来' })
      f.postroadMap = true
      return note('一排石凳的背影。最靠水门那张长凳下，画着一封信。')
    case 'postroadBench':
      if (f.postroadBench) return note('暗闩挂在缝边，身后是无名驿站。')
      if (a !== 'push')
        return ask((role === 'hero' ? '诺尔替豆青探了探暗闩。' : '') + '长凳下那道缝，和信封一样长。', {
          push: '伸手推开暗闩'
        })
      f.postroadBench = true
      return note('山腹里垂下三只信箱。里墙还藏着一条窄口。一张字条写着「找得到自己那封，再来领信」。')
    case 'postroadRegister':
    case 'postroadSend':
    case 'postroadProxy': {
      if (!f[id] && a !== 'paper') return ask('纸边画了一个圈，收到就知道是哪一张。', { paper: '试投空纸' })
      f[id] = true
      return note(
        {
          postroadRegister: '退回来一张副本，圈印反了。',
          postroadSend: '纸卷沿箭头滑向隧道，找不回那只圈了。',
          postroadProxy: '纸还没落地，「已收到」就自己弹了出来。'
        }[id]
      )
    }
    case 'postroadInside':
      if (f.postroadSent)
        return note(f.postroadClosed ? '待领格关好了，真信在等主人。' : '信已滑到里侧。往墙后走。')
      if (a === 'paper') f.postroadTest = true
      if (f.postroadTest) return note('墙里轻轻响了一声。得去背后拉门看看。')
      if (!f.postroadInside) return ask('窄口没有名字，缝边刚好能放一只手。', { paper: '从外面投空纸' })
      if (!bins.every((key) => f[key])) return note('那张圈印纸能亲手拿回。把另三只箱子也试一遍。')
      if (a === 'partner') f.postroadPartner = true
      if (!f.postroadPartner)
        return ask('登记退副本，发出通隧道，代收勾好了回条。只有里墙的小门得亲手去拉。', {
          partner: '请' + receiver + '到墙后接信'
        })
      if (a !== 'send') return ask(receiver + '把手从门缝里伸出来，朝你摆了摆。', { send: '从外侧投下真信' })
      f.postroadSent = true
      return note('防雨袋空了。换到' + receiver + '那一面去。')
    case 'postroadHatch':
      if (f.postroadTest) {
        if (a !== 'open') return ask('小门紧闭，里面看不见光。', { open: '手拉小门' })
        f.postroadTest = false
        f.postroadInside = true
        return note('那张圈印纸落在手里，连折角都在。外面还没有回条。')
      }
      if (f.postroadCaught) return note('小门已合上，信没有掉。')
      if (a === 'wait') f.postroadStill = true
      if (!f.postroadStill)
        return ask(
          receiver + '拉开小门。' + (a === 'catch' ? '风把纸托了回去，手里空空的。' : '信角还在打转。'),
          { catch: '伸手去接', wait: '等纸落定' }
        )
      if (a !== 'catch') return ask('纸落到最下面那道木条，两头不动了。', { catch: '双手接住信' })
      f.postroadCaught = true
      return note(receiver + '捧住了那封信。收件人的名字还是空白。')
    case 'postroadHold':
      if (s.journey?.evidence) return note('真信在待领格里，空白的名字底下没有谁的签字。')
      if (a === 'put') f.postroadPut = true
      if (!f.postroadPut)
        return ask(a === 'sign' ? '豆青拦住印章。「我们能送到这儿，后面的事归他。」' : '没有人来接那封信。', {
          sign: '替收件人签收',
          put: '放进待领格'
        })
      if (a === 'shut') f.postroadClosed = true
      if (!f.postroadClosed) return ask('信封躺得平平整整。', { shut: '关好待领格' })
      if (a === 'rub') f.postroadRub = true
      if (!f.postroadRub)
        return ask('咔哒。内侧压出一枚新邮戳，背面刻着「水门九号，转山内第一室」。', {
          rub: '拓下水门九号邮戳'
        })
      if (a !== 'draw') return ask('拱脚上的水线朝下，印心那片白地有了去处。', { draw: '把无名驿站补到图背' })
      completeStory(s, 'road')
      add(s, 'postroadStamp')
      return note(
        '信到了地址，留给收件人自己认领。豆青看看你拓下的邮戳。「早知道这儿有第二个口子，我也不用在信箱里坐半天。」你指指门后。「……这是第三个？」'
      )
    case 'postroadWood':
      if (f.postroadWood) return note('秤台底下只剩一把刨花。')
      if (a !== 'take') return ask('废木签够宽，刚好能放一只鸭脚。', { take: '取一张旧木签' })
      f.postroadWood = true
      return note('豆青摸出墨水。「我猜，鸭塘那位还没有自己的门牌。」')
    case 'postroadRail':
      if (f.postroadRail) return note('鸭脚印旁边添了一枚泥点。豆青批上「此户已亲自确认」。')
      if (a === 'draw') f.postroadWeb = true
      if (!f.postroadWeb) return ask('鸭子歪着头，看看你，又看看那张湿纸。', { draw: '照着蹼印描在木签上' })
      if (a !== 'low')
        return ask(
          a === 'high'
            ? '鸭子踮起脚，够不到。'
            : a === 'door'
              ? '门推开了，把鸭子挤到外面。'
              : '鸭子站直了，脖子刚过木栏。',
          { high: '挂高处', door: '挂门边', low: '挂低栏' }
        )
      f.postroadRail = true
      return note('湿脚印往木签上一压。豆青笑得把墨水泼了一鞋。')
  }
}

export function enter(s: GameState, id: string) {
  act(s, id, '')
}
export function advancePanel(s: GameState, p: Panel, choice: string) {
  if (choice) act(s, p.point, choice)
}
