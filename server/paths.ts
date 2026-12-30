import { type GameState, type Panel } from '../shared/game'
import { begin } from './battle'
import { roleName } from '../shared/roles'
import { reward, rest } from './party'

// 同一场遭遇可通过战斗或观察线索来化解。两条路径都留下主线需要的物件。
type Question = { text: string; options: string[]; correct: number; hint: string }
type Crossing = {
  title: string
  intro: string
  clue: string
  peace: string
  fight: string
  end: string
  steps: Question[]
}

function crossings(s: GameState): Record<string, Crossing> {
  const ranger = roleName(s, 'ranger')
  const healer = roleName(s, 'healer')
  return {
    wolf: {
      title: '狼口的红布条',
      intro:
        '一头夜行狼咬着半幅红布，不停望向桥头。布角绣着一轮小太阳，和' + s.party[0].name + '的披风一样。',
      clue: '布头有齿痕却没有血。' + ranger + '看见它前爪缠着一圈细线，尾巴垂着。',
      fight: '挡住扑击，夺回布条',
      peace: '观察狼的动作',
      end:
        '线圈一松，狼便抖落了红布，领着两只幼崽钻进树丛。' +
        ranger +
        '从布里抖出一枚松果。「它也有孩子在等它啊。」',
      steps: [
        {
          text: '狼的耳朵贴着后脑，身体向后缩。离它越近，它的呼吸就越急。',
          options: ['大喊吓退它', '蹲低身子等它过来', '伸手夺布'],
          correct: 1,
          hint: '它很害怕。试着让自己显得小一点。'
        },
        {
          text: '它抬起前爪。布条从前爪绕到嘴边，一扯就勒得更紧。',
          options: ['按住布条两头', '让它用力往后退', '顺着爪垫松开线圈'],
          correct: 2,
          hint: '先解开爪子上的束缚。'
        },
        {
          text: '树洞里传来细细的呜咽。狼叼起红布，鼻尖指向你背后。',
          options: ['退到一旁让出路', '伸手去摸树洞', '踩住布条'],
          correct: 0,
          hint: '它在等你给它让路。'
        }
      ]
    },
    rat: {
      title: '没有面粉的粮仓',
      intro: '白面鼠拖着开闸的铁柄钻进了空粮仓。三只小鼠守着秤盘。它们拿谷粒摆出了一个歪歪扭扭的数字。',
      clue: '秤盘旁写着「三份月麦，一份不多，一份不少」。可以赶跑鼠群，也可以照规矩分粮。',
      fight: '驱赶面粉鼠',
      peace: '按秤盘分粮',
      end: '三只小鼠把自己的小口袋缝好，合力推出铁柄。' + ranger + '郑重地签下一枚爪印。「成交！」',
      steps: [
        {
          text: '有 18 颗月麦，分给三窝小鼠。每窝该拿几颗？',
          options: ['五颗', '六颗', '九颗'],
          correct: 1,
          hint: '三份加在一起刚好是十八。'
        },
        {
          text: '第一只秤盘里有两颗。你的两只勺子分别盛三颗和四颗，只能加一勺。',
          options: ['加四颗', '加三颗', '倒掉两颗'],
          correct: 0,
          hint: '一窝六颗，已经有两颗了。'
        },
        {
          text: '另两盘现在是八颗和四颗。怎么移动一次，让它们一样多？',
          options: ['从右往左移两颗', '从左往右移四颗', '从左往右移两颗'],
          correct: 2,
          hint: '拿走左边多出来的两颗。'
        }
      ]
    },
    ghost: {
      title: '忘记名字的幽灯',
      intro: '幽灯护住了曲谱。每当它开口，风里就掉下一小片薄薄的纸。' + healer + '说，那是它正在遗忘的记忆。',
      clue: '三张碎纸漂在空中。角落里还有一个孩子握笔留下的指印。或许可以从中拼出它的名字。',
      fight: '净化幽灯',
      peace: '拼起记忆的碎片',
      end: '幽灯微微一颤，把它守了一百年的乐谱交给' + healer + '。它终于记起自己是第一位替孩子们点灯的人。',
      steps: [
        {
          text: '「灯油还有一些。我得赶在天亮之前，把最后一盏灯点上。」这行字写在什么时候？',
          options: ['正午', '天黑之前', '拂晓之前'],
          correct: 2,
          hint: '天快亮了，却还没见到太阳。'
        },
        {
          text: '「我把影子留在身后，等候第一缕阳光。」点灯人面朝哪个方向？',
          options: ['东', '西', '北'],
          correct: 0,
          hint: '想一想每天太阳从哪边升起。'
        },
        {
          text: '「我的名字，是天亮以前东方那颗最亮的星。」最后两个字被墨水浸湿了。',
          options: ['晚霞', '启明', '月牙'],
          correct: 1,
          hint: '预告光明的开始。'
        }
      ]
    }
  }
}

export function meet(s: GameState, point: string) {
  const c = crossings(s)[point]
  s.panel = {
    kind: 'dialog',
    point,
    title: c.title,
    text: c.intro,
    step: 0,
    choices: [],
    canClose: true
  }
}

export function respond(s: GameState, p: Panel, id: string): boolean {
  const c = crossings(s)[p.point]
  if (!c) return false
  if (p.step === 0) {
    s.panel = {
      ...p,
      step: 1,
      text: c.clue,
      choices: [
        { id: 'fight', label: c.fight },
        { id: 'peace', label: c.peace }
      ]
    }
    return true
  }
  if (id === 'fight') {
    begin(s, p.point)
    return true
  }
  const prev = c.steps[p.step - 2]
  const wrong = prev && prev.correct !== Number(id)
  const step = wrong ? p.step : p.step + 1
  const q = c.steps[step - 2]
  if (q) {
    s.panel = {
      ...p,
      step,
      text: q.text + (wrong ? '\n' + q.hint : ''),
      choices: q.options.map((label, i) => ({ id: String(i), label }))
    }
    return true
  }
  s.flags[p.point] = true
  s.flags['friend_' + p.point] = true
  rest(s)
  const text = reward(s, p.point === 'wolf' ? 16 : 18, p.point === 'wolf' ? 18 : 21)
  s.panel = {
    kind: 'dialog',
    point: 'note',
    title: c.title,
    text: c.end + '\n' + text,
    choices: [],
    step: 0,
    canClose: false
  }
  return true
}

// 四处险地各交给一位同伴，选择顺序会改变通过的方法。
function stairs(s: GameState) {
  const hero = roleName(s, 'hero')
  const mage = roleName(s, 'mage')
  const ranger = roleName(s, 'ranger')
  const healer = roleName(s, 'healer')
  return [
    {
      title: '断开的悬梯',
      text: '回音石亮了。铜卫长把楼梯分成四段。「只有四个人都勇敢过一次，我才准你们上楼。」第一段悬梯已经断开，谁来搭桥？',
      hero:
        hero +
        '抽出长剑，把剑柄卡进墙缝，一脚踏上去，托着伙伴们一个个翻过缺口。再回头时，三双手一起伸了下来。',
      ranger:
        ranger +
        '把两个鞋带打了个结，绑在箭尾。弓弦轻响，一条细索搭在断口间。大家抓紧了荡过去。' +
        ranger +
        '最后跳过来，掉了一只鞋。',
      mage:
        mage +
        '用雷晶吸引散落的铁片，一块接一块，拼成一座晃晃悠悠的小桥。「数到三就跑。一、二……喂，等等我！」',
      healer:
        healer + '拆下长长的祷带，穿过栏杆，编成一道软梯。她给每一个绳结都送了一句祝福，还给它们取了名字。'
    },
    {
      title: '逆风的回廊',
      text: '第二段台阶充满了从上往下吹的风。伸出手去，连指尖也会被吹得发抖。谁能带大家穿过回廊？',
      hero: hero + '把盾举在身前，一步一步逆着风向前走。四个人的脚落在同一拍上，像是一支小小的行军乐队。',
      ranger: ranger + '撒了一把绒羽。三根羽毛逆着风飘向墙边。「靠右走，那里有一条细细的顺风道！」',
      mage: mage + '发现走廊尽头的风扇在转。两颗小小的电火花让它倒转了两圈，刚好够四个人跑过去。',
      healer:
        healer + '听见了风里的节拍。她拉着伙伴的手，趁着风换气的间隙一口气走了过去。「原来风也要喘气呀。」'
    },
    {
      title: '镜子里的楼梯',
      text: '第三段路前有两道一模一样的门。铜牌上说，一扇通向塔顶，另一扇会把你送回村口。谁来分辨？',
      hero:
        hero +
        '把盾牌贴到两扇门上。一扇传来铁匠打铁的声音，另一扇传来细细的呜咽。他毫不迟疑地推开了第二扇门。',
      ranger:
        ranger +
        '趴在地上找脚印。一扇门前有来有往，另一扇门前有一溜单向的鸡爪印。「千万别开这扇门，除非你想去鸡窝。」',
      mage:
        mage +
        '把法杖往地上一敲。法杖的倒影亮起一点金光，只有左边那扇门的倒影是反的。「右边这扇是镜子，跟我走左边。」',
      healer: healer + '把手指贴上门板，轻轻哼起了《归巢》。就在她快要唱完时，左边的门里也响起了同一个调子。'
    },
    {
      title: '最后一盏灯',
      text: '最后一段旋梯淹没在浓雾里。离大家最近的一盏灯，灯芯也已经烧到了尽头。还没领过路的伙伴走到了最前面。',
      hero: hero + '侧过盾，最后的火光沿着盾缘铺满台阶。他想起第一次守夜时，父亲也曾用这一招替他照路。',
      ranger:
        ranger +
        '把红布条扎在箭头，借着灯里最后一点火星射出了长箭。它在浓雾里转过一道明亮的弧，落在旋梯的尽头。',
      mage: mage + '把法杖放进雾里。电光在雾珠之间跳跃，一点连着一点，像把整片星空搬到了楼梯上。',
      healer: healer + '摘下袖口的蜡烛，安在旧灯里。「从前走廊尽头有人提灯等我。今天，换我来给你们提灯。」'
    }
  ]
}

export function climb(s: GameState, step = 0, id = '') {
  if (step === 8) {
    s.flags.echo = true
    s.panel = {
      kind: 'dialog',
      point: 'note',
      title: '铜卫长',
      text: '「四个人都带过队了。现在，让我看看你们如何并肩作战！」铜卫长举起长剑，钟灵飞到它身边。',
      step: 0,
      canClose: false,
      choices: []
    }
    return
  }
  const trial = stairs(s)[Math.floor(step / 2)]
  const actor = s.party.find((a) => a.id === id)
  if (actor) s.flags['led_' + actor.id] = true
  const choices = actor
    ? []
    : s.party.filter((a) => !s.flags['led_' + a.id]).map((a) => ({ id: a.id, label: a.name }))
  const text = actor ? trial[actor.id] : trial.text
  s.panel = {
    kind: 'dialog',
    point: 'stairs',
    title: trial.title,
    text,
    speakerRole: text.includes('「') ? actor?.id : undefined,
    step,
    canClose: false,
    choices
  }
}
