import { POINTS, ITEMS, type GameState, type Panel, type Choice, type Role } from '../shared/game'
import { add, consume, rest, join } from './party'
import { begin, describeBell } from './battle'
import { check } from './errors'
import { meet, respond, climb } from './paths'
import { train, learn } from './runes'
import { pointName, recruit, roleName } from '../shared/roles'
import { enterRoomPoint, roomChoice } from './rooms'
import { landHandler } from './lands'
import { landReady } from '../shared/lands'
import { STORY_MAP, storyUnlocked } from '../shared/journey'
import { checkpoint, scorePanel, show, travel } from './journey'

type Speech = [string | { id: Role; name: string }, string, Panel['cue']?]

// “主角”“某职业”和“地点上等待招募的人”是三个独立的说话人身份。
function stories(s: GameState): Record<string, Speech[]> {
  const lead = s.party[0]
  const { id } = lead
  const member = (id: Role) => ({ id, name: roleName(s, id) })
  const warrior = roleName(s, 'hero')
  const ranger = member('ranger')
  const mage = member('mage')
  const healer = member('healer')
  const forest = member(recruit(s, 'net'))
  const mill = member(recruit(s, 'mage'))
  const church = member(recruit(s, 'healer'))
  const spotter = id === 'ranger' ? forest : lead
  const weapon = { hero: '剑柄', ranger: '弓把', mage: '法杖', healer: '权杖' }[id]
  const defense = {
    hero: '举盾挡住',
    ranger: '借披风卸力',
    mage: '用魔力筑起屏障',
    healer: '用圣光护住自己'
  }[id]
  const recruitWarrior: Speech = [
    '剑盾战士 · ' + warrior,
    warrior + '加入队伍。旭日斩能穿透护甲，掩护可以替同伴挡下伤害。'
  ]
  return {
    elder: [
      ['村长', lead.name + '，你也醒了？我正发愁，不知道该说早安，还是晚安。'],
      [lead, '街灯一直亮着……我究竟睡了多久？'],
      ['村长', '三天了。每天第一缕晨光都随钟声而来，可三天前，钟绳断了，晨钟也不见了。'],
      ['村长', '前天夜里我喊了一声「起床」，竟然是公鸡回了句「再睡会儿」。再这样下去，连春麦都要睡过头了。'],
      [
        lead,
        id === 'ranger'
          ? '钟那么重，我可以循着痕迹去找。' + forest.name + '呢？他昨晚也在守夜。'
          : '钟那么重，一定在地上留下了痕迹。' + forest.name + '会追踪，他在哪里？'
      ],
      [
        '村长',
        '他去了森林，想弄清楚是谁在搬东西。说起来，守门人捡到一枚从晨钟上掉下来的碎片。我把它放在村里的提灯下。'
      ],
      [lead, '就是小时候，我天天去拆的那一盏？'],
      ['村长', '可不敢再让你拆了。只要把灯座上那三枚铜片按顺序摁下去。还记得钟匠奶奶教你的歌吗？'],
      [lead, '「小种子，伸个腰，举起绿叶向阳笑。等到花儿开满地，我给奶奶送一朵。」'],
      ['村长', '对啦。拿好碎片再去找守门人，出发前请他陪你练练手。'],
      ['获得委托', '找回晨钟，让晨曦村重见天日。先打开提灯的底座，取出碎片。星泉井可以免费恢复生命和魔力。']
    ],
    seal: [
      [
        '提灯',
        '咔哒。灯座像一朵铜制的花慢慢展开。里面有一块三角形的碎片，一面刻着太阳，另一面刻了一只小手。'
      ],
      [lead, '我五岁那年，奶奶把我的小手印铸进了钟里。她说村里的每个孩子都在上面。'],
      ['提灯', '铜片轻轻一震。黑暗里，传来有人踩着木凳爬上钟架的声音。'],
      ['童年的' + lead.name, '奶奶，要是有一天我在森林里迷了路，听不见钟声怎么办？'],
      ['钟匠奶奶', '那就把这块铜片贴在耳边。你走到多远，它都能听见家里的声音。'],
      ['童年的' + lead.name, '要是别的小孩也迷了路呢？'],
      ['钟匠奶奶', '你就借给他用一会儿。回家这件事，两个人做比一个人容易。'],
      [lead, '……只有风声。还有两下轻轻的敲击，像是在敲门。'],
      ['晨钟碎片', '铜片上的太阳渐渐暖了起来。选择一件随身的装备，将它镶在上面。']
    ],
    gate: [
      ['守门人', weapon + '握得那么紧，连手指都白了。来，帮我追回这袋被偷走的面粉。'],
      [lead, '偷粮的家伙很厉害吗？'],
      ['守门人', '厉害？它穿着个面口袋，今天已经骗得面包师叫了它三回老板！'],
      [lead, '它叼着的那截红布条，好眼熟。咦，我的披风什么时候破了个洞？'],
      ['守门人', '钟声停了以后，林子里的小家伙全乱了作息。赶走它就好，给它留条回家的路。'],
      ['守门人', '敌人要扑过来的时候会先压低身子。看到重击，不妨先' + defense + '，攒足魔力再出手。'],
      ['战斗练习', '选择行动和目标，确认后结算一回合。攻击回复魔力，防御能挡住重击。留意敌人下一招的目标。']
    ],
    net:
      id === 'ranger'
        ? [
            [{ ...forest, name: '???' }, '喂——有谁能帮我把天空翻回来吗？'],
            [lead, forest.name + '？我的旧猎网套住你了？'],
            [forest, '我想用盾接住掉下来的松鼠，它倒是接住了我的头盔。'],
            [lead, '别怕，踩着我的靴子，慢慢来……好了。'],
            [forest, '多谢！我一路追着狼跑，转个弯就挂在了这里。'],
            [lead, '盾上怎么多了一条歪歪扭扭的缝？'],
            [forest, '小时候我第一次替村子站岗，一只小熊撞上了我的盾。'],
            [lead, '你们打起来了？'],
            [forest, '我俩吓得一起哭了。后来才知道它在找妈妈。'],
            [lead, '这里还有一串小小的脚印。来，帮我扶住灯。'],
            recruitWarrior
          ]
        : [
            [{ ...forest, name: '???' }, '救命！不对，是……请问你有兴趣参观全森林最灵敏的陷阱吗？'],
            [lead, forest.name + '？你为什么倒挂在树上？'],
            [ranger, '为了确保它有效。我一向亲力亲为。'],
            [lead, '知道了。别晃，我要割绳子了。'],
            [ranger, '谢谢！我本来在追一串脚印，结果看见了自己的鞋底。那边泥地里有很奇怪的痕迹。'],
            [lead, '你带着这只磨破的箭袋做什么？'],
            [
              ranger,
              '这是我师父的。他独自翻过了北边的山岭，整整一个冬天都没有消息。开春以后，我们在山脚下捡到了它。'
            ],
            [lead, '那他……'],
            [ranger, '他在山那边开了家馅饼铺！寄给我的信全给迷路的邮差带去了别的地方。'],
            [ranger, '所以嘛，我最讨厌等消息了。找钟的事带我一个。走吧，我保证接下来只看地面。'],
            [
              '游侠 · ' + ranger.name,
              ranger.name + '加入队伍。破甲箭能削弱敌人的护甲。现在可以为两位队员下令了。'
            ]
          ],
    tracks: [
      [ranger, '看地上这道半圆。铜绿，划痕……谁拖着晨钟从这里经过？'],
      [spotter, '旁边那串梅花点是什么？'],
      [ranger, '只有一只爪子那么小的家伙。奇怪，它每走一段，都停下来回头看。'],
      [spotter, '你用手捂着那串爪印做什么？'],
      [ranger, '比大小。它的爪子比我的巴掌还小，怎么拖得动一口能装下两头牛的钟？'],
      [spotter, '这道划痕边上有木屑。它把钟放倒了，推着钟沿滚，一路撞断了好多树枝。'],
      [ranger, '看那只夜行狼！它咬着一截红布。它刚才就从猎网下面钻过去。'],
      [ranger, '把布条拿回来，系在箭尾，就算在雾里也能看清箭落在哪里了。']
    ],
    bridge: [
      [ranger, '听说能一箭穿过桥头绳环的弓手，一辈子都不会迷路。让开一点！'],
      [spotter, '吊桥落下了！刚才那一箭真漂亮。'],
      [ranger, '那当然。对了，我们是从哪条路来的？'],
      ['吊桥', '木板落下的一瞬间，桥那边飞出一只白鸽。它腿上绑着两个潮湿的信筒。'],
      ['磨坊的便条', '「水轮倒着转，该关的闸门全开着。麻烦借我一双绝缘手套，越厚越好。' + mill.name + '。」'],
      [
        '教堂的便条',
        '「有人在空荡荡的礼拜堂里弹起了琴。要是胆子够大，能来陪我一会儿吗？' + church.name + '。」'
      ],
      [ranger, '两封都是昨夜写的。怪不得鸽子急得叼我的帽子。好了，信我收到了，你先去树上歇歇。'],
      ['森林岔路', '漫过堤岸的水淹没了去教堂的路。先去磨坊修好水轮，让大水退去。']
    ],
    metMage:
      id === 'mage'
        ? [
            [mill, '别碰这面盾！闸门底下卡着雷晶，我只能暂时顶住它。'],
            [lead, mill.name + '，昨晚你一直这样撑着吗？'],
            [mill, '我怕水漫进村子。还好有两只小老鼠在陪我……喂，铁柄别拿走啊！'],
            [ranger, '它往粮仓去了。我把绳子绕在桥桩上，先帮你拉住闸门。'],
            [lead, '等水轮慢下来，我就能让雷晶安静下来。'],
            [mill, '太好了，顺便帮我挠一下鼻子。'],
            [ranger, '那得先把铁柄从面粉鼠手里拿回来。'],
            [lead, '把水位调到铜线，再把嵌着雷晶的白色辐条转回顶端。']
          ]
        : [
            [mage, '先别过来。那片水花里混着我的法杖，还有一颗不太稳定的雷晶。'],
            [ranger, '你刚刚在用法杖磨面粉？'],
            [mage, '我听见有人在喊，想让水轮停下来。谁料它连我的法杖也卷走了。'],
            [lead, '这磨坊已经废弃好多年了。你一个人在这儿做什么？'],
            [mage, '给村里磨新麦。只要在旧水轮上安一颗雷晶，就算到了枯水季，它也能转个不停。'],
            [ranger, '确实，想停都停不下来。'],
            [mage, '……这是第一次试车。开闸用的铁柄给面粉鼠拖走了，得先想办法取回来。'],
            [mage, '先把水闸水位调到铜线，等水轮慢下来，把有法杖的辐条转回顶端。']
          ],
    wheel:
      id === 'mage'
        ? [
            [lead, '别怕，我听见你了……好了，雷晶的光变柔和了。'],
            [mill, '原来你不仅会说人话，还会和石头说话。咦，谁在哭？'],
            ['山谷深处', '呜——　呜——'],
            [ranger, '两声。是从教堂那边传来的。'],
            [mill, '门边的铜甲兽也听见了！用雷电击穿它的甲片，我再撑一会儿。']
          ]
        : [
            [lead, '拿到了！法杖好像在发抖。'],
            [mage, '别动，听。'],
            ['山谷深处', '呜——　呜——'],
            [ranger, '两声。和我们见到的脚印一样，每隔一阵就停一停。'],
            [mage, '遇见麻烦了。门边的铜甲兽醒了，它在守护磨坊里的粮食。试试用破甲箭瞄准接缝。']
          ],
    mage:
      id === 'mage'
        ? [
            [mill, '这下能松手了。谢谢你们，我还以为今天就要在盾牌上吃晚饭了。'],
            [lead, '水闸关严了。教堂前的水正在退。'],
            [ranger, '我们想去找刚才的哭声。你的胳膊还好吗？'],
            [mill, '小时候每次练剑，父亲都让我对着水轮站一整天。没想到真的用上了。'],
            [lead, '你看，水轮又开始转了。'],
            ['磨坊', '沉重的水终于沿着河床流去。磨盘里落下了一小捧面粉。'],
            [mill, '我想一起去。要是它受了伤，就把它放在我的盾牌上吧。'],
            recruitWarrior
          ]
        : [
            [mage, '法杖给我吧，手握木柄。上一次碰雷晶的人，头发竖了整整三天。'],
            [lead, '你也听见那两声呼唤了吧？我们想去找它。'],
            [mage, '我就知道那不是水轮的声音。既然事情发生在我眼皮底下，就让我跟去看看。'],
            [ranger, '水轮怎么办？没有雷晶，它就转不动了吧。'],
            [mage, '只要把门旁的铜甲兽挪到水车上……开玩笑的。等一下，我听见了。'],
            ['磨坊', '教堂前的积水退去，露出一条石板路。木轮咯吱一声转了起来，磨盘里落下了一小捧面粉。'],
            [mage, '原来把水路修好就行了。我会写进笔记的，连同法杖被卷进去那段一起。'],
            ['魔法师 · ' + mage.name, mage.name + '加入队伍。雷鸣可以击穿铜甲，对带护甲的敌人格外有效。']
          ],
    metHealer:
      id === 'healer'
        ? [
            [{ ...church, name: '长椅底下' }, '又有人来了吗？这次记得从正门走。'],
            [ranger, '说话的怎么是一把椅子？'],
            [church, '是我，' + church.name + '。刚才那盏小灯把乐谱叼走了。我在找少掉的一页。'],
            [lead, '我在山下听见了歌声。你在替谁守夜吗？'],
            [church, '门口有个小影子转了半夜。我怕它迷路，就把灯全点起来了。'],
            [church, '它从门缝里塞进来一朵花。我想开门，它却害怕我的盔甲。'],
            [lead, '你看，花瓣上粘着一片鳞。'],
            [church, '我想哼一首修女婆婆的歌，可是刚开口，谱架上的幽灯就飞了起来。'],
            [lead, '我来和幽灯说说话，让它把乐谱还给我们。'],
            [church, '拿到乐谱再到旧曲谱架前看看。谱架上有修理风箱的说明。']
          ]
        : [
            [{ ...church, name: '长椅底下' }, '请问……你们是走路过来的，还是飘过来的？'],
            [ranger, '我们走路。偶尔也挂在树上。'],
            [healer, '是活人！太好了。我叫' + healer.name + '。这座教堂已经空了七年，昨夜管风琴却唱了一夜。'],
            [lead, '这么害怕，怎么还一个人守在这里？'],
            [healer, '我答应过修女婆婆，每当有人在山里迷路，我就把所有的蜡烛都点起来。'],
            [healer, '昨天夜里有个影子在门口转了好久。它从门缝里塞进来一朵小花，花茎被捏得皱巴巴的。'],
            [ranger, '有花送上门来还不好？'],
            [healer, '花上有一片鳞。隔着门，就听见好大的翅膀扑棱扑棱地响。然后那些幽灯就从乐谱里飞出来了。'],
            [healer, '先去找幽灯取回乐谱吧。请温柔一点，它只是在替教堂守夜。'],
            [healer, '等拿到乐谱，再到旧曲谱架前看看。谱架上有修理风箱的说明。']
          ],
    hymn: [
      ['泛黄的乐谱', '《归巢》第一节。\n晚星滑下，月亮升起。月儿停一停，星子落回家。'],
      [ranger, '曲谱旁边画了三根音管，标着星、月、日。装上风箱之后，应该先吹哪根？'],
      [id === 'healer' ? church : lead, '旁边有人拿炭笔记下了前四拍。星、月、月、星。'],
      [healer, '这是修女婆婆的字。以前她弹这首曲子时，孩子们就把小被子裹在身上，挨个儿在长椅上睡着。'],
      [ranger, '我还一次都没在教堂睡过觉。我能试试吗？'],
      [healer, '等我们把风箱修好了，一定。先按住那块翘起来的木板。'],
      ['扉页上的小字', '合上漏风的盖子，把那四拍弹给守卫听。']
    ],
    organ: [
      [lead, '原来只是风箱盖子坏了，夜风一吹，整座教堂都在唱歌。'],
      [
        church,
        id === 'healer' ? '难怪我在长椅底下听得格外清楚。' : '我、我早就猜到了！刚才是在椅子底下检查地板。'
      ],
      ['铜像守卫', '谁……在呼唤……归巢的孩子？'],
      [lead, '我们在找一只迷路的小动物。你见过它吗？'],
      ['铜像守卫', '归巢之日……来客须证明自己，能护送幼小者翻越群山。'],
      [church, '呀！琴声惊醒了铜像。让它恢复平静，我们就能读完剩下的乐谱了。']
    ],
    healer:
      id === 'healer'
        ? [
            [church, '我把最后一页找回来了。你能念给我听吗？'],
            [lead, '「走散的幼龙轻唤两声。无论隔了几座山，母亲总会回答三声。」'],
            [ranger, '原来龙也有自己的摇篮曲。'],
            [church, '我想起来了。小时候每次打雷，母亲也会隔着墙敲三下。'],
            [lead, '像这样？咚、咚、咚。'],
            [church, '嗯。再响的雷也盖不住那几声。'],
            [lead, '我们要去钟楼。幼龙也许还在等着回应。'],
            [church, '那我也去。这一次我会把盔甲上的铁片包好，走得轻一点。'],
            recruitWarrior
          ]
        : [
            [healer, '最后一页的墨水淡了。把纸举向烛火……有字了。'],
            [healer, '「走散的幼龙轻唤两声。无论隔了几座山，母亲总会回答三声。」'],
            [lead, '原来龙也会唱摇篮曲。'],
            [healer, '门缝里又有一张纸。看，是我七岁时画的画。那时候我还以为每一条龙都有六条腿。'],
            [ranger, '旁边这个抱着烛台的女孩是你吧。画里的你看起来一点也不怕。'],
            [healer, '那时修女婆婆就站在我身后。后来我才知道，第一次来给我讲睡前故事时，她也怕黑。'],
            [healer, '可她还是走过了那么长一条没有灯的走廊，一直走到我床前。'],
            [healer, '如果它受伤了，我能帮上忙。能不能让我走在中间？最后一个人看不见身后……'],
            [
              '牧师 · ' + healer.name,
              healer.name + '加入队伍。祈愿可以恢复同伴的生命，也可以扶起倒下的队员。'
            ]
          ],
    star: [
      ['观星台', '三盏星灯一一点亮。脚下的石板像一面映着夜空的湖，银光里慢慢浮现出一条上山的小路。'],
      [mage, '这是三天前的山路！瞧，磨坊的水轮还好端端的。'],
      ['观星台', '一团小小的影子从云端摔了下来，撞断两根树枝，滚进了山脚的花田。'],
      [healer, '它的左翅受伤了。难怪它到了教堂门口，拼命拍打翅膀却飞不高。'],
      [lead, '我认得那朵花。奶奶种在钟架下的向阳花，没到早晨是不会开的。'],
      [ranger, '它看到花朝太阳转了过去，就跟着花，找到了村子。'],
      ['观星台', '幼龙伏在钟架下。它「呜呜」叫了两声，晨钟也轻轻地响了两声。'],
      [mage, '山里的风太大了。它叫了这么久，终于有东西肯回答它了。'],
      [lead, '你们看，它把钟绳系在身上，正推着钟往高处走。它想把声音送到云上去。'],
      [healer, '我们也帮它喊一声吧。回音石听得懂龙的歌。孩子轻轻叫两声，妈妈长长地答三声。'],
      ['星光祝福', '星光照在四个人身上。生命和魔力全部恢复。随时可以回到观星台休息。']
    ],
    dragonIntro: [
      [ranger, '看！那么大一口钟，底下怎么只露出那么小一截尾巴？'],
      [mage, '它朝山谷里喊了两声。它一直在找妈妈，想用晨钟让她听见。'],
      [healer, '钟绳勾住了卡扣，勒着它的左翅。你们看，它连动都不敢动。'],
      [ranger, '我可以射断外面的绳结。里边贴着它的翅膀，我怕伤到它。'],
      [mage, '里面有一排铜卡扣。给我一点时间，我能用雷晶把它们一个个震开。'],
      [healer, '当心头顶！风一吹，歪着的晨钟就晃起来了。钟槌每撞一下，连脚下的石板都在震。'],
      [lead, '等一等。奶奶说过，要是碰到迷路的孩子，就把这个借给它。'],
      ['晨钟碎片', lead.name + '将小小的铜片贴在幼龙耳边。它眨了眨眼睛，有一滴水珠从鼻尖滚下。'],
      [lead, '别怕，小家伙。等这一声过去，我们就来帮你解绳子。'],
      [
        '营救幼龙',
        '解开红绳结和铜卡扣。所有人都能松解，' +
          ranger.name +
          '的穿绳箭和' +
          mage.name +
          '的解扣电光更快。晨钟强震时可让' +
          warrior +
          '掩护。'
      ]
    ],
    ending: [
      [lead, '好了，晨钟放稳了。来，慢慢把翅膀展开。'],
      [forest, '咦，它在推你的手。它想让你敲钟。'],
      [
        healer,
        id === 'healer'
          ? '小龙喊两声，妈妈答三声。我来试试。'
          : '乐谱上说，小龙喊两声，妈妈答三声。你来试试。'
      ],
      ['晨钟', '铛——　铛——', 'call'],
      ['山谷', '山间很静。一颗露珠顺着松针，落进了水里。'],
      ['远山', '呜——　呜——　呜——', 'answer'],
      [mill, '快看，云里露出了一对翅膀！'],
      ['观星台', '巨大的龙翼掠过屋顶，轻得像一阵吹动书页的风。幼龙钻进妈妈怀里，又探出头来。'],
      [lead, '这块铜片？送给你啦。下次来，记得到我家吃早饭。'],
      [ranger, '说到早饭……我好像忘了一个问题。我们四个人，怎么把这么重的钟搬下山？'],
      ['观星台', '一只大爪子小心翼翼地伸过来，用两根脚趾拎起了晨钟。'],
      [mage, '我觉得，我刚刚想到了一种新的运麦子的方法。'],
      [healer, '嘘。你们听，是钟声。'],
      ['晨曦村', '第一缕阳光落进面包房。村口的公鸡打了个喷嚏，郑重地宣布新的一天开始了。'],
      ['第一章 · 消失的晨钟', '幼龙找到了回家的路，晨曦村再一次迎来了黎明。']
    ]
  }
}

export function refreshRescue(s: GameState) {
  if (s.battle?.id === 'dragon') describeBell(s.battle)
  const p = s.panel
  if (!p) return
  const rescue = p.point === 'dragonIntro' || (p.point === 'ending' && p.step === 0)
  if (rescue || (p.speaker && p.speakerRole === undefined)) {
    // 老存档可能把主角也命名为“村长”。按剧本位置补回身份，不覆盖自定义姓名。
    const line = stories(s)[p.point]?.[p.step]
    if (!line) return
    p.speakerRole = typeof line[0] === 'string' ? null : line[0].id
    if (rescue) p.text = line[1]
  }
}

function scene(s: GameState, id: string, step = 0, lines = stories(s)[id]) {
  const [person, text, cue] = lines[step]
  const speaker = typeof person === 'string' ? person : person.name
  const speakerRole = typeof person === 'string' ? null : person.id
  const last = step === lines.length - 1
  const choices: Choice[] = []
  if (id === 'ending' && step === 2) choices.push({ id: 'ring', label: '敲响两声晨钟' })
  if (id === 'gate' && last) choices.push({ id: 'fight', label: '追回面粉' })
  show(s, id, speaker, text, {
    step,
    speaker,
    speakerRole,
    cue,
    choices,
    kind: id === 'ending' ? 'ending' : 'dialog'
  })
}

const links: Record<string, string> = {
  forestExit: 'toVillage',
  toVillage: 'forestExit',
  toMill: 'millBack',
  millBack: 'toMill',
  toChurch: 'churchBack',
  churchBack: 'toChurch',
  toTower: 'towerBack',
  towerBack: 'toTower'
}

const boxes: Record<string, [string, number]> = {
  vChest: ['tea', 2],
  fChest: ['bow', 1],
  mChest: ['staff', 1],
  cChest: ['mail', 1],
  tChest: ['blade', 1]
}

export function enter(s: GameState, id: string) {
  const handler = landHandler(id)
  if (handler) return handler.enter(s, id)
  if (enterRoomPoint(s, id)) return
  const f = s.flags
  const say = (title: string, t: string) => show(s, 'note', title, t)
  if (links[id]) {
    if (id === 'forestExit' && !f.gate) return say('守门人', '等你练过一场，我才放心让你出去。')
    if (['toMill', 'toChurch', 'toTower'].includes(id) && !f.bridge)
      return say('桥对岸', '先把吊桥放下来吧。')
    // 旧档可能已经先去了教堂。允许原路回访并保留已解机关。
    if (id === 'churchBack' && !f.mage) f.churchVisited = true
    if (id === 'toChurch' && !f.mage && !f.metHealer && !f.healer && !f.churchVisited)
      return say(
        '淹没的石板路',
        '河水漫过了路面。先去废弃磨坊修好水轮，和' + pointName(s, 'mage') + '一起回来。'
      )
    if (id === 'toTower' && s.party.length !== 4)
      return say('塔门上的刻字', '弓弦，雷声，祈愿，剑光。四位同行者才能一起推开塔门。')
    const entry = links[id]
    travel(s, POINTS[entry].map, entry)
    if (id === 'toChurch' && !f.metHealer && !f.healer && !f.dawn) checkpoint(s, 'church')
    return
  }
  if (boxes[id]) {
    if (f[id]) return say('打开的宝箱', '箱子里只剩下一颗亮晶晶的螺丝。')
    const [item, n] = boxes[id]
    add(s, item, n)
    f[id] = true
    s.gold += 8
    return say('发现宝箱', '获得 ' + ITEMS[item].name + ' ×' + n + '，金币 +8。\n' + ITEMS[item].description)
  }
  switch (id) {
    case 'elder':
      if (!f.elder) return scene(s, id)
      return say(
        '村长',
        s.completed || f.dawn ? '早安！好久没说这两个字了。' : '灯还亮着。要是累了，就回来喝一口井水。'
      )
    case 'gate':
      if (!f.elder) return say('守门人', '村长正在找你。好像和晨钟有关。')
      if (f.gate) return say('守门人', '那只小老鼠把面袋还了回来，还给我留了半颗坚果。')
      if (!f.seal)
        return say('守门人', '去找村里的提灯吧。小时候你唱的儿歌我还记得，先是种子，然后是叶，最后才开花。')
      return scene(s, id)
    case 'shop':
      return show(s, id, '松果杂货铺', '给远行的人，和每一个会回家的人。', { kind: 'shop', canClose: true })
    case 'well':
    case 'altar':
      if (id === 'altar' && f.watcher && !f.star && !f.echo) return puzzle(s, 'star')
      rest(s)
      return say(POINTS[id].name, '一缕温暖拂过肩头。全队的生命与魔力已完全恢复。')
    case 'baker':
      if (f.baker)
        return say('面包师', '孩子们都领到早餐啦。听！面包出炉时，外皮会噼啪作响。那是它在说早安。')
      if (!s.items.flour)
        return say('面包师', '最后一张饼刚刚卖完了。孩子们还盼着早餐呢。你去磨坊的话，带袋月麦粉好吗？')
      consume(s, 'flour')
      add(s, 'herb', 3)
      s.gold += 40
      f.baker = true
      return say('黑夜里的面包', '火苗烤热了小麦的香气。整个村子闻起来都像早晨。\n金币 +40，回春草 ×3。')
    case 'lamp':
      if (f.elder && !f.seal && !f.gate) return puzzle(s, 'seal')
      if (f.lamp) return say('引路灯', '萤蘑的光摇了摇，仿佛在和你打招呼。')
      if (!s.items.mushroom) return say('熄灭的灯', '灯油用尽了。好在迷雾森林里还有会发光的蘑菇。')
      consume(s, 'mushroom')
      add(s, 'mail')
      f.lamp = true
      return say('小小引路灯', '柔光从灯罩里透出来，照亮一件钟匠落下的锁甲。\n获得 钟匠锁甲 ×1。')
  }
  explore(s, id)
}

export function advancePanel(s: GameState, p: Panel, id: string) {
  s.panel = null
  if (roomChoice(s, p, id)) return
  if (p.kind === 'victory') {
    if (p.point === 'dragon') scene(s, 'ending')
    return
  }
  if (p.point === 'score') return scorePanel(s, id)
  if (p.point === 'forestWhistle') {
    s.flags.forestWhistle = true
    return show(
      s,
      'note',
      '巡林人的留言',
      '「看见箭头的人往高处走。最后一个人到了，吹一声哨，我就回家。」\n箭尖朝着树冠。斜光落下来，露出一排从树根往上爬的小手印。'
    )
  }
  const handler = landHandler(p.point)
  if (handler) return handler.advancePanel(s, p, id)
  if (respond(s, p, id)) return
  if (p.point === 'training') return learn(s, p.step, id)
  if (p.point === 'stairs') return climb(s, p.step + 1, id)
  if (p.kind === 'puzzle') {
    solve(s, p.point, id)
    return
  }
  const story = stories(s)[p.point]
  if (!story) return
  if (story.length > p.step + 1) {
    scene(s, p.point, p.step + 1, story)
    return
  }
  if (p.point === 'gate') {
    begin(s, p.point)
    return
  }
  if (p.point === 'dragonIntro') {
    begin(s, 'dragon')
    return
  }
  if (p.point === 'ending') {
    s.completed = true
    return
  }
  s.flags[p.point] = true
  if (p.point === 'net' || p.point === 'mage' || p.point === 'healer') join(s, recruit(s, p.point))
  if (p.point === 'star') rest(s)
  train(s, p.point)
}
function explore(s: GameState, id: string) {
  const f = s.flags
  const say = (title: string, text: string) => show(s, 'note', title, text)
  const tell = (speakerRole: Role, text: string) =>
    show(s, 'note', roleName(s, speakerRole), text, { speakerRole })
  const once = (text: string, done: string, item: string, n: number) => {
    if (f[id]) return say(POINTS[id].name, done)
    f[id] = true
    add(s, item, n)
    say(POINTS[id].name, text + '\n获得 ' + ITEMS[item].name + ' ×' + n + '。')
  }
  switch (id) {
    case 'net':
      return puzzle(s, id)
    case 'tracks':
      if (!f.net) return say('铜绿', '泥地上有一道弧形刮痕。最好找个懂追踪的人来。')
      if (f.tracks) return say('小小爪印', '爪印停了一下，又折回去。它舍不得离开这里。')
      return scene(s, id)
    case 'boar':
      if (!f.tracks) return say('树影里', '野猪的獠牙在暗处闪闪发亮。先查清这里发生了什么。')
      if (!f.wolf) return tell('ranger', '得想个办法让箭在雾里也能看清楚。去看看那只咬着红布的夜行狼。')
      return begin(s, id)
    case 'bridge':
      if (!f.boar) return say('悬起的吊桥', '野猪把桥桩当作了磨牙石，得先把它引开。')
      if (f.bridge) return say('吊桥', '木板上多了一串新脚印。原来一直迷路的邮差终于找到回家的桥了。')
      return scene(s, id)
    case 'mushroom':
      return once('像藏在草丛里的小星星。拿去给村口的提灯试试吧。', '', 'mushroom', 1)
    case 'stump':
      if (s.journey?.keepsake === 'whistle' && f.net && !f.forestWhistle)
        return show(
          s,
          'forestWhistle',
          '树皮下的箭头',
          '木哨的刻痕恰好嵌进树桩上的缺口。' +
            roleName(s, recruit(s, 'net')) +
            '拂去一层苔藓。「箭头朝天？我还以为这是片松叶。」',
          { canClose: true, choices: [{ id: 'readMark', label: '沿着刻痕读出留言' }] }
        )
      return once('弯下身探一探，树洞里藏着一只小小的急救包。', '树洞里好像住进了一对松鼠。', 'herb', 2)
    case 'mage':
      if (!f.metMage) return scene(s, 'metMage')
      if (!f.armor)
        return tell(
          recruit(s, 'mage'),
          f.wheel ? '铜甲兽的弱点就在背后的两片甲壳之间。' : '把水调到第四格，再让白色辐条转到水轮顶端。'
        )
      return scene(s, id)
    case 'sluice':
      if (!f.metMage)
        return say('锈蚀的水闸', '水里有电光在跳动。最好先问问岸边的' + pointName(s, 'mage') + '。')
      if (f.sluice) return say('平静的水渠', '水位正好停在铜线上，水轮可以推动了。')
      if (!f.rat) return say('缺了铁柄的闸门', '开闸的铁柄上有几个小小的牙印。去找面粉鼠问问吧。')
      return puzzle(s, id)
    case 'wheel':
      if (!f.sluice) return say('飞转的水轮', '转得太快了。水渠那头的闸门应该能控制住它。')
      if (f.wheel) return say('沉默的水轮', '只有水滴一颗一颗落下。')
      return puzzle(s, id)
    case 'armor':
      if (!f.wheel) return say('休眠的铜甲兽', '它抱着一袋面粉，耳朵紧贴水轮。')
      return begin(s, id)
    case 'flour':
      return once('仍有余温的新麦粉。面包师会高兴的。', '', 'flour', 1)
    case 'crate':
      return once('磨坊主的字迹。「送给第一个修好水闸的人。」', '旧木箱上画着一枚小太阳。', 'tea', 2)
    case 'healer':
      if (!f.metHealer) return scene(s, 'metHealer')
      if (!f.guard)
        return tell(
          recruit(s, 'healer'),
          f.organ ? '守卫是铜铸的，雷电应该能让它停下来。' : '谱架上写着前四个音。再唱一次给我听好吗？'
        )
      return scene(s, id)
    case 'hymn':
      if (
        (f.hymn || f.dawn) &&
        s.party.length === 4 &&
        s.journey?.story &&
        storyUnlocked(s) &&
        landReady(STORY_MAP[s.journey.story])
      )
        return scorePanel(s)
      if (!f.metHealer) return say('抖动的乐谱', '长椅下面有人在小声说话。')
      if (f.hymn) return say('《归巢》', '前四拍：星、月、月、星。')
      if (!f.ghost) return say('空空的谱架', '幽灯把乐谱藏起来了。去找它取回乐谱。')
      return scene(s, id)
    case 'organ':
      if (!f.hymn) return say('风箱', '盖子下夹着一张纸条。「修理之前，请先阅读谱架上的说明。」')
      if (f.organ) return say('归巢', '你轻轻按下亮着星纹的琴键，空荡荡的大厅回荡起柔和的低音。')
      return puzzle(s, id)
    case 'guard':
      if (!f.organ) return say('沉睡的铜像', '耳边刻着一行字。「以归巢之歌唤醒我。」')
      return begin(s, id)
    case 'bell':
      return once(
        '你许了一个简单的愿望。愿村里每一扇窗都装满晨光。',
        '一阵风从塔顶吹过，带来三声细细的回响。',
        'tea',
        1
      )
    case 'candle':
      if (f.candle) return say('长明烛', '烛光里浮现两声短音、三声长音的图案。')
      f.candle = true
      rest(s)
      return say('长明烛', '你扶正倾倒的蜡烛，暖意漫上指尖。全队生命与魔力恢复。')
    case 'echo':
      if (!f.watcher) return say('回音石', '钟灵正守着第一行刻文。')
      if (f.echo) return say('回音石', '孩子叫两声，母亲答三声。')
      if (!f.star) return say('回音石', '刻文藏在阴影中。试着去点亮观星台的星灯。')
      return puzzle(s, id)
    case 'sentinel':
      if (!f.echo) return say('铜卫长', '守卫面前的石板上写着「请先回答回音石。」')
      return begin(s, id)
    case 'dragon':
      if (!f.sentinel) return say('塔顶的响动', '风里传来一阵急促的钟声。守卫挡住了最后一段台阶。')
      return scene(s, 'dragonIntro')
    case 'watcher':
      return begin(s, id)
    case 'wolf':
      if (!f.tracks)
        return say(
          '夜行狼',
          '草丛里有什么在动。先和' + roleName(s, recruit(s, 'net')) + '一起看看附近的爪印。'
        )
      return meet(s, id)
    case 'rat':
      if (!f.metMage)
        return say('面粉鼠', '它拖着一根铁柄，不知道岸边的' + pointName(s, 'mage') + '认不认得。')
      return meet(s, id)
    case 'ghost':
      if (!f.metHealer) return say('幽灯', '幽灯护着一份乐谱，旁边的长椅下有人在小声祷告。')
      return meet(s, id)
  }
  check(false, '这里没有可用的行动')
}

type Puzzle = {
  description: string
  options: string[]
  labels?: string[]
  sequence?: number[]
  target?: number
  delta?: number[]
}
const puzzles: Record<string, Puzzle> = {
  seal: {
    description:
      '提灯底座上刻着一首儿歌。按歌里的顺序按下铜片。「小种子，伸个腰，举起绿叶向阳笑。等到花儿开满地，我给奶奶送一朵。」',
    options: ['叶', '花', '种子'],
    sequence: [2, 0, 1]
  },
  net: {
    description: '松开绳结，先割断离地最近的细绳，再解开圈住靴子的活结，最后接住倒挂的伙伴。',
    options: ['解开活结', '接住伙伴', '割断细绳'],
    sequence: [2, 0, 1]
  },
  sluice: {
    description: '让水位停在第 4 格。水渠只能容纳 0 至 6 格水。',
    options: ['开上闸 +3', '开下闸 −2'],
    delta: [3, -2],
    target: 4
  },
  wheel: {
    description: '白色辐条上闪着电光。将它转向正上方的北极星。',
    options: ['顺推两格', '逆拉一格'],
    labels: ['北', '东北', '东', '东南', '南', '西南', '西', '西北'],
    delta: [2, -1],
    target: 0
  },
  organ: {
    description: '风箱合拢了，试着在音管上弹出《归巢》的前四拍。',
    options: ['星', '月', '日'],
    sequence: [0, 1, 1, 0]
  },
  star: {
    description: '星盘上缺了三道光。请从最先醒来的灯开始点亮。蓝灯在金灯后醒来，银灯既不最早，也不最晚。',
    options: ['蓝灯', '金灯', '银灯'],
    sequence: [1, 2, 0]
  },
  echo: {
    description: '壁画上，幼龙先开口，母龙再回答。短音代表幼龙，长音代表母龙。完整敲出它们的对话。',
    options: ['短音', '长音'],
    sequence: [0, 0, 1, 1, 1]
  }
}
function puzzle(s: GameState, id: string, msg = '') {
  const p = puzzles[id]
  const n = s.puzzle[id] ?? (id === 'wheel' ? 4 : 0)
  const line = p.sequence
    ? '已完成 ' + n + ' / ' + p.sequence.length
    : p.labels
      ? '当前位置 ' + p.labels[n]
      : '当前水位 ' + n + ' / 6'
  const title = id === 'seal' ? '提灯 · 铜片' : id === 'star' ? '观星台 · 星灯' : POINTS[id].name
  show(s, id, title, p.description + '\n' + line + (msg ? '　' + msg : ''), {
    kind: 'puzzle',
    canClose: true,
    choices: p.options.map((label, i) => ({ id: String(i), label }))
  })
}

function solve(s: GameState, id: string, choice: string) {
  const p = puzzles[id]
  const i = Number(choice)
  const n = s.puzzle[id] ?? (id === 'wheel' ? 4 : 0)
  if (p.sequence) {
    if (p.sequence[n] !== i) {
      s.puzzle[id] = 0
      const hint =
        id === 'echo'
          ? '试试两短三长'
          : id === 'organ'
            ? '试试星月月星'
            : id === 'star'
              ? '银灯排在中间'
              : '再试一次'
      return puzzle(s, id, hint)
    }
    s.puzzle[id] = n + 1
    if (n + 1 < p.sequence.length) return puzzle(s, id, p.options[i])
  } else {
    let next = n + p.delta![i]
    if (p.labels) next = (next + p.labels.length) % p.labels.length
    if (next < 0 || (!p.labels && next > 6)) return puzzle(s, id, '水闸锁住了')
    s.puzzle[id] = next
    if (next !== p.target) return puzzle(s, id)
  }
  if (id === 'seal' || id === 'net' || id === 'wheel' || id === 'organ' || id === 'star') {
    scene(s, id)
    return
  }
  if (id === 'echo') return climb(s)
  s.flags[id] = true
  if (id === 'sluice') show(s, 'note', '水流慢了下来', '水线与第四道铜环齐平。可以去转动水轮了。')
}
