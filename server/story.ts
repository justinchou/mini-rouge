import { POINTS, ITEMS, type GameState, type Panel, type Choice } from '../shared/game'
import { add, consume, rest, join } from './party'
import { begin } from './battle'
import { check } from './errors'

type Speech = [string,string]
const stories:Record<string,Speech[]>={
  elder:[
    ['村长','雷恩，你也醒了？我正发愁，不知道该说早安，还是晚安。'],
    ['雷恩','街灯一直亮着……我究竟睡了多久？'],
    ['村长','三天了。每天第一缕晨光都随钟声而来，可三天前，钟绳断了，晨钟也不见了。'],
    ['村长','前天夜里我喊了一声「起床」，竟然是公鸡回了句「再睡会儿」。再这样下去，连春麦都要睡过头了。'],
    ['雷恩','钟那么重，一定在地上留下了痕迹。诺尔会追踪，他在哪里？'],
    ['村长','他往森林里去了，说要设个陷阱。你先找守门人练练手，路上小心，别掉进那小子的网里。'],
    ['获得委托','找回晨钟，让晨曦村重见天日。星泉井可以免费恢复生命和魔力。']
  ],
  gate:[
    ['守门人','剑握得那么紧，连手指都白了。来，帮我追回这袋被偷走的面粉。'],
    ['雷恩','偷粮的家伙很厉害吗？'],
    ['守门人','厉害？它穿着个面口袋，今天已经骗得面包师叫了它三回老板！'],
    ['战斗练习','选择行动和目标，确认后结算一回合。攻击回复魔力，防御能挡住重击。留意敌人下一招的目标。']
  ],
  net:[
    ['???','救命！不对，是……请问你有兴趣参观全森林最灵敏的陷阱吗？'],
    ['雷恩','诺尔？你为什么倒挂在树上？'],
    ['诺尔','为了确保它有效。我一向亲力亲为。'],
    ['雷恩','知道了。别晃，我要割绳子了。'],
    ['诺尔','谢谢！我本来在追一串脚印，结果看见了自己的鞋底。那边泥地里有很奇怪的痕迹。'],
    ['游侠 · 诺尔','诺尔加入队伍。破甲箭能削弱敌人的护甲。现在可以为两位队员下令了。']
  ],
  tracks:[
    ['诺尔','看地上这道半圆。铜绿，划痕……谁拖着晨钟从这里经过？'],
    ['雷恩','旁边那串梅花点是什么？'],
    ['诺尔','只有一只爪子那么小的家伙。奇怪，它每走一段，都停下来回头看。'],
    ['雷恩','脚印一直通向吊桥。我们得先赶走那头蹭着桥桩磨牙的野猪。']
  ],
  bridge:[
    ['诺尔','听说能一箭穿过桥头绳环的弓手，一辈子都不会迷路。让开一点！'],
    ['雷恩','吊桥落下了！刚才那一箭真漂亮。'],
    ['诺尔','那当然。对了，我们是从哪条路来的？'],
    ['森林岔路','磨坊的水轮似乎在倒转，古老教堂也传出奇怪的歌声。先调查哪一处，由你决定。']
  ],
  metMage:[
    ['莉娅','先别过来。那片水花里混着我的法杖，还有一颗不太稳定的雷晶。'],
    ['诺尔','你刚刚在用法杖磨面粉？'],
    ['莉娅','我听见有人在喊，想让水轮停下来。谁料它连我的法杖也卷走了。'],
    ['莉娅','先把水闸水位调到铜线，等水轮慢下来，把有法杖的辐条转回顶端。']
  ],
  wheel:[
    ['雷恩','拿到了！法杖好像在发抖。'],
    ['莉娅','别动，听。'],
    ['山谷深处','呜——　呜——'],
    ['诺尔','两声。和我们见到的脚印一样，每隔一阵就停一停。'],
    ['莉娅','遇见麻烦了。门边的铜甲兽醒了，它在守护磨坊里的粮食。试试用破甲箭瞄准接缝。']
  ],
  mage:[
    ['莉娅','法杖给我吧，手握木柄。上一次碰雷晶的人，头发竖了整整三天。'],
    ['雷恩','你也听见那两声呼唤了吧？我们想去找它。'],
    ['莉娅','我就知道那不是水轮的声音。既然事情发生在我眼皮底下，就让我跟去看看。'],
    ['魔法师 · 莉娅','莉娅加入队伍。雷鸣可以击穿铜甲，对带护甲的敌人格外有效。']
  ],
  metHealer:[
    ['长椅底下','请问……你们是走路过来的，还是飘过来的？'],
    ['诺尔','我们走路。偶尔也挂在树上。'],
    ['米娅','是活人！太好了。我叫米娅。这座教堂已经空了七年，昨夜管风琴却唱了一夜。'],
    ['米娅','我怕得连祷文都背不全。你们能去看看旧曲谱吗？谱架上有修理风箱的说明。']
  ],
  hymn:[
    ['泛黄的乐谱','《归巢》第一节。\n晚星滑下，月亮升起。月儿停一停，星子落回家。'],
    ['诺尔','曲谱旁边画了三根音管，标着星、月、日。装上风箱之后，应该先吹哪根？'],
    ['雷恩','旁边有人拿炭笔记下了前四拍。星、月、月、星。'],
    ['扉页上的小字','合上漏风的盖子，把那四拍弹给守卫听。']
  ],
  organ:[
    ['雷恩','原来只是风箱盖子坏了，夜风一吹，整座教堂都在唱歌。'],
    ['米娅','我、我早就猜到了！刚才是在椅子底下检查地板。'],
    ['铜像守卫','谁……在呼唤……归巢的孩子？'],
    ['米娅','呀！琴声惊醒了铜像。让它恢复平静，我就把曲谱上剩下的话念给你们听。']
  ],
  healer:[
    ['米娅','最后一页的墨水淡了。把纸举向烛火……有字了。'],
    ['米娅','「走散的幼龙轻唤两声。无论隔了几座山，母亲总会回答三声。」'],
    ['雷恩','原来龙也会唱摇篮曲。'],
    ['米娅','如果它受伤了，我能帮上忙。能不能让我走在中间？最后一个人看不见身后……'],
    ['牧师 · 米娅','米娅加入队伍。祈愿可以恢复同伴的生命，也可以扶起倒下的队员。']
  ],
  dragonIntro:[
    ['诺尔','看！那么大一口钟，底下怎么只露出那么小一截尾巴？'],
    ['莉娅','它朝山谷里喊了两声。它一直在找妈妈，想用晨钟让她听见。'],
    ['米娅','钟绳勾住了锁扣。它越挣扎，绳子就缠得越紧！'],
    ['雷恩','听我说，小家伙。我们来帮你……小心，它吓坏了！'],
    ['营救幼龙','目标是解开钟绳和卡扣。所有人都能松解，诺尔的穿绳箭和莉娅的解扣电光更快。看到冲锋预告时记得掩护。']
  ],
  ending:[
    ['雷恩','轻点，最后一根绳子了。别害怕，已经好了。'],
    ['诺尔','咦，它在推你的手。它想让你敲钟。'],
    ['米娅','乐谱上说，小龙喊两声，妈妈答三声。你来试试。'],
    ['晨钟','铛——　铛——'],
    ['山谷','山间很静。一颗露珠顺着松针，落进了水里。'],
    ['远山','呜——　呜——　呜——'],
    ['莉娅','快看，云里露出了一对翅膀！'],
    ['晨曦村','第一缕阳光落进面包房。村口的公鸡打了个喷嚏，郑重地宣布新的一天开始了。'],
    ['第一章 · 消失的晨钟','幼龙找到了回家的路，晨曦村再一次迎来了黎明。']
  ]
}

function show(s:GameState,id:string,title:string,text:string,other:Partial<Panel>={}){
  s.panel={kind:'dialog',title,text,point:id,choices:[],step:0,canClose:false,...other}
}

function scene(s:GameState,id:string,step=0){
  const [speaker,text]=stories[id][step]
  const last=step===stories[id].length-1
  const choices:Choice[]=[]
  if(id==='ending'&&step===2)choices.push({id:'ring',label:'敲响两声晨钟'})
  if(id==='gate'&&last)choices.push({id:'fight',label:'追回面粉'})
  show(s,id,speaker,text,{step,speaker,choices,kind:id==='ending'?'ending':'dialog'})
}

const links:Record<string,string>={
  forestExit:'toVillage',toVillage:'forestExit',toMill:'millBack',millBack:'toMill',
  toChurch:'churchBack',churchBack:'toChurch',toTower:'towerBack',towerBack:'toTower'
}

const boxes:Record<string,[string,number]>={
  vChest:['tea',2],fChest:['bow',1],mChest:['staff',1],cChest:['mail',1],tChest:['blade',1]
}

export function enter(s:GameState,id:string){
  const f=s.flags
  const say=(title:string,t:string)=>show(s,'note',title,t)
  if(links[id]){
    if(id==='forestExit'&&!f.gate)return say('守门人','等你练过一场，我才放心让你出去。')
    if(['toMill','toChurch','toTower'].includes(id)&&!f.bridge)return say('桥对岸','先把吊桥放下来吧。')
    if(id==='toTower'&&s.party.length!==4)return say('塔门上的刻字','弓弦，雷声，祈愿，剑光。四位同行者才能一起推开塔门。')
    s.entry=links[id]
    s.map=POINTS[s.entry].map
    s.position=null
    return
  }
  if(boxes[id]){
    if(f[id])return say('打开的宝箱','箱子里只剩下一颗亮晶晶的螺丝。')
    const [item,n]=boxes[id]
    add(s,item,n)
    f[id]=true
    s.gold+=8
    return say('发现宝箱','获得 '+ITEMS[item].name+' ×'+n+'，金币 +8。\n'+ITEMS[item].description)
  }
  switch(id){
    case 'elder':
      if(!f.elder)return scene(s,id)
      return say('村长',s.completed?'早安！好久没说这两个字了。':'灯还亮着。要是累了，就回来喝一口井水。')
    case 'gate':
      if(!f.elder)return say('守门人','村长正在找你。好像和晨钟有关。')
      if(f.gate)return say('守门人','那只小老鼠把面袋还了回来，还给我留了半颗坚果。')
      return scene(s,id)
    case 'shop':
      return show(s,id,'松果杂货铺','给远行的人，和每一个会回家的人。',{kind:'shop',canClose:true})
    case 'well':
    case 'altar':
      rest(s)
      return say(POINTS[id].name,'一缕温暖拂过肩头。全队的生命与魔力已完全恢复。')
    case 'baker':
      if(f.baker)return say('面包师','听！面包出炉时，外皮会噼啪作响。那是它在说早安。')
      if(!s.items.flour)return say('面包师','最后一张饼刚刚卖完了。孩子们还盼着早餐呢。你去磨坊的话，带袋月麦粉好吗？')
      consume(s,'flour')
      add(s,'herb',3)
      s.gold+=40
      f.baker=true
      return say('黑夜里的面包','火苗烤热了小麦的香气。整个村子闻起来都像早晨。\n金币 +40，回春草 ×3。')
    case 'lamp':
      if(f.lamp)return say('引路灯','萤蘑的光摇了摇，仿佛在和你打招呼。')
      if(!s.items.mushroom)return say('熄灭的灯','灯油用尽了。好在迷雾森林里还有会发光的蘑菇。')
      consume(s,'mushroom')
      add(s,'mail')
      f.lamp=true
      return say('小小引路灯','柔光从灯罩里透出来，照亮一件钟匠落下的锁甲。\n获得 钟匠锁甲 ×1。')
  }
  explore(s,id)
}

export function advancePanel(s:GameState,p:Panel,id:string){
  s.panel=null
  if(p.kind==='victory'){
    if(p.point==='dragon')scene(s,'ending')
    return
  }
  if(p.kind==='puzzle'){solve(s,p.point,id);return}
  const story=stories[p.point]
  if(!story)return
  if(story.length>p.step+1){scene(s,p.point,p.step+1);return}
  if(p.point==='gate'){begin(s,p.point);return}
  if(p.point==='dragonIntro'){begin(s,'dragon');return}
  if(p.point==='ending'){s.completed=true;return}
  s.flags[p.point]=true
  if(['net','mage','healer'].includes(p.point))join(s,p.point==='net'?'ranger':p.point as 'mage'|'healer')
}
function explore(s:GameState,id:string){
  const f=s.flags
  const say=(title:string,text:string)=>show(s,'note',title,text)
  const once=(text:string,done:string,item:string,n:number)=>{
    if(f[id])return say(POINTS[id].name,done)
    f[id]=true
    add(s,item,n)
    say(POINTS[id].name,text+'\n获得 '+ITEMS[item].name+' ×'+n+'。')
  }
  switch(id){
    case 'net':
      return puzzle(s,id)
    case 'tracks':
      if(!f.net)return say('铜绿','泥地上有一道弧形刮痕。最好找个懂追踪的人来。')
      if(f.tracks)return say('小小爪印','爪印停了一下，又折回去。它舍不得离开这里。')
      return scene(s,id)
    case 'boar':
      if(!f.tracks)return say('树影里','野猪的獠牙在暗处闪闪发亮。先查清这里发生了什么。')
      return begin(s,id)
    case 'bridge':
      if(!f.boar)return say('悬起的吊桥','野猪把桥桩当作了磨牙石，得先把它引开。')
      if(f.bridge)return say('吊桥','木板上多了一串新脚印。原来一直迷路的邮差终于找到回家的桥了。')
      return scene(s,id)
    case 'mushroom':
      return once('像藏在草丛里的小星星。拿去给村口的提灯试试吧。','','mushroom',1)
    case 'stump':
      return once('弯下身探一探，树洞里藏着一只小小的急救包。','树洞里好像住进了一对松鼠。','herb',2)
    case 'mage':
      if(!f.metMage)return scene(s,'metMage')
      if(!f.armor)return say('莉娅',f.wheel?'铜甲兽的弱点就在背后的两片甲壳之间。':'把水调到第四格，再让白色辐条转到水轮顶端。')
      return scene(s,id)
    case 'sluice':
      if(!f.metMage)return say('锈蚀的水闸','水里有电光在跳动。最好先问问岸边的姑娘。')
      if(f.sluice)return say('平静的水渠','水位正好停在铜线上，水轮可以推动了。')
      return puzzle(s,id)
    case 'wheel':
      if(!f.sluice)return say('飞转的水轮','转得太快了。水渠那头的闸门应该能控制住它。')
      if(f.wheel)return say('沉默的水轮','只有水滴一颗一颗落下。')
      return puzzle(s,id)
    case 'armor':
      if(!f.wheel)return say('休眠的铜甲兽','它抱着一袋面粉，耳朵紧贴水轮。')
      return begin(s,id)
    case 'flour':
      return once('仍有余温的新麦粉。面包师会高兴的。','','flour',1)
    case 'crate':
      return once('磨坊主的字迹。「送给第一个修好水闸的人。」','旧木箱上画着一枚小太阳。','tea',2)
    case 'healer':
      if(!f.metHealer)return scene(s,'metHealer')
      if(!f.guard)return say('米娅',f.organ?'守卫是铜铸的，雷电应该能让它停下来。':'谱架上写着前四个音。再唱一次给我听好吗？')
      return scene(s,id)
    case 'hymn':
      if(!f.metHealer)return say('抖动的乐谱','长椅下面有人在小声说话。')
      if(f.hymn)return say('《归巢》','前四拍：星、月、月、星。')
      return scene(s,id)
    case 'organ':
      if(!f.hymn)return say('风箱','盖子下夹着一张纸条。「修理之前，请先阅读谱架上的说明。」')
      if(f.organ)return say('归巢','你轻轻按下亮着星纹的琴键，空荡荡的大厅回荡起柔和的低音。')
      return puzzle(s,id)
    case 'guard':
      if(!f.organ)return say('沉睡的铜像','耳边刻着一行字。「以归巢之歌唤醒我。」')
      return begin(s,id)
    case 'bell':
      return once('你许了一个简单的愿望。愿村里每一扇窗都装满晨光。','一阵风从塔顶吹过，带来三声细细的回响。','tea',1)
    case 'candle':
      if(f.candle)return say('长明烛','烛光里浮现两声短音、三声长音的图案。')
      f.candle=true
      rest(s)
      return say('长明烛','你扶正倾倒的蜡烛，暖意漫上指尖。全队生命与魔力恢复。')
    case 'echo':
      if(!f.watcher)return say('回音石','钟灵正守着第一行刻文。')
      if(f.echo)return say('回音石','孩子叫两声，母亲答三声。')
      return puzzle(s,id)
    case 'sentinel':
      if(!f.echo)return say('铜卫长','守卫面前的石板上写着「请先回答回音石。」')
      return begin(s,id)
    case 'dragon':
      if(!f.sentinel)return say('塔顶的响动','是谁在用力晃动沉重的铜钟？守卫挡住了最后一段台阶。')
      return scene(s,'dragonIntro')
    case 'watcher':
    case 'wolf':
    case 'ghost':
    case 'rat':
      return begin(s,id)
  }
  check(false,'这里没有可用的行动')
}

type Puzzle = {
  description:string; options:string[]; labels?:string[]; sequence?:number[]; target?:number; delta?:number[]
}
const puzzles:Record<string,Puzzle>={
  net:{description:'松开绳结，先割断离地最近的细绳，再解开圈住靴子的活结，最后把诺尔接住。',options:['解开活结','接住诺尔','割断细绳'],sequence:[2,0,1]},
  sluice:{description:'让水位停在第 4 格。水渠只能容纳 0 至 6 格水。',options:['开上闸 +3','开下闸 −2'],delta:[3,-2],target:4},
  wheel:{description:'法杖卡在白色辐条上。将它转向正上方的北极星。',options:['顺推两格','逆拉一格'],labels:['北','东北','东','东南','南','西南','西','西北'],delta:[2,-1],target:0},
  organ:{description:'风箱合拢了，试着在音管上弹出《归巢》的前四拍。',options:['星','月','日'],sequence:[0,1,1,0]},
  echo:{description:'壁画上，幼龙先开口，母龙再回答。短音代表幼龙，长音代表母龙。完整敲出它们的对话。',options:['短音','长音'],sequence:[0,0,1,1,1]}
}
function puzzle(s:GameState,id:string,msg=''){
  const p=puzzles[id]
  const n=s.puzzle[id]??(id==='wheel'?4:0)
  const line=p.sequence?'已完成 '+n+' / '+p.sequence.length:
    p.labels?'当前位置 '+p.labels[n]:'当前水位 '+n+' / 6'
  show(s,id,POINTS[id].name,p.description+'\n'+line+(msg?'　'+msg:''),{
    kind:'puzzle',canClose:true,choices:p.options.map((label,i)=>({id:String(i),label}))
  })
}

function solve(s:GameState,id:string,choice:string){
  const p=puzzles[id]
  const i=Number(choice)
  const n=s.puzzle[id]??(id==='wheel'?4:0)
  if(p.sequence){
    if(p.sequence[n]!==i){
      s.puzzle[id]=0
      const hint=id==='echo'?'提示：两短三长':id==='organ'?'提示：星月月星':'再试一次'
      return puzzle(s,id,hint)
    }
    s.puzzle[id]=n+1
    if(n+1<p.sequence.length)return puzzle(s,id,p.options[i])
  }else{
    let next=n+p.delta![i]
    if(p.labels)next=(next+p.labels.length)%p.labels.length
    if(next<0||(!p.labels&&next>6))return puzzle(s,id,'水闸锁住了')
    s.puzzle[id]=next
    if(next!==p.target)return puzzle(s,id)
  }
  if(stories[id]){scene(s,id);return}
  s.flags[id]=true
  if(id==='sluice')show(s,'note','水流慢了下来','水线与第四道铜环齐平。可以去转动水轮了。')
  if(id==='echo')show(s,'note','回音石发出了光','两短三长，正是团聚的暗号。铜卫长从睡梦中抬起头。')
}
