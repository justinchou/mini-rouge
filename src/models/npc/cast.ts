// 身高、肩宽、腰围、常用手势和工作服各自独立。人名由故事层决定，造型不依赖对白文本。
function person(
  name: string,
  age: '幼' | '少' | '壮' | '老',
  height: number,
  shoulder: number,
  waist: number,
  hair: number,
  style: '髻' | '蓬' | '辫' | '卷' | '双' | '短' | '束' | '披' | '秃' | '翘',
  coat: number,
  trim: number,
  scarf: number,
  face: '慈' | '笑' | '静' | '毅' | '愁' | '奇',
  tool:
    | '杖'
    | '矛'
    | '秤'
    | '饼'
    | '铜片'
    | '信'
    | '旗'
    | '灯'
    | '绳'
    | '匙'
    | '哨'
    | '钟'
    | '草'
    | '鸟'
    | '杯'
    | '水袋'
    | '钩'
    | '花'
    | '纸'
    | '药'
    | '交班牌'
    | '竹片'
    | '空',
  stance: number
) {
  return { name, age, height, shoulder, waist, hair, style, coat, trim, scarf, face, tool, stance }
}
// prettier-ignore
export const cast = {
  elder:person('村长','老',.93,1.01,1.18,0xf5deb3,'秃',0x694469,0xe6ad54,0x424066,'慈','杖',.17),
  gate:person('守门人','壮',1.075,1.21,1.04,0x63301f,'短',0x39577b,0xffc976,0x973a33,'毅','矛',-.08),
  shop:person('松果店主','壮',.95,1.06,1.22,0x974522,'卷',0x30796a,0xf0be6f,0x803644,'笑','秤',.11),
  baker:person('面包师','壮',1.02,1.16,1.32,0x672e24,'蓬',0x94373a,0xffe3b4,0xffc352,'笑','饼',.05),
  chime:person('钟匠奶奶','老',.9,.89,1.04,0xe5d6c6,'髻',0x2e626f,0xe5a443,0xb64735,'慈','铜片',.14),
  childhood:person('五岁','幼',.62,.86,.86,0x542520,'翘',0x8e352d,0xffd07e,0xe04a36,'奇','空',-.03),
  ridgeCourier:person('阿谷','少',1,.97,.92,0x7b3c24,'翘',0x225674,0xeab76e,0xe85731,'笑','信',.087),
  ridgeHe:person('禾婶','老',.94,1.08,1.29,0x6c4234,'髻',0xbc472b,0xffdc9a,0x30585d,'笑','饼',.06),
  ridgeLetter:person('石伯','老',1.04,1.13,1.11,0xc3c6bd,'蓬',0x2a515f,0xe0c2a0,0xd17d30,'愁','旗',.19),
  harborLan:person('阿澜','少',.98,.936,.885,0x392739,'辫',0xee982e,0xffedc6,0x20627b,'毅','灯',-.084),
  harborDock:person('麦姨','壮',1.05,1.19,1.14,0x442c39,'束',0x1c4658,0xeeb159,0xae4132,'毅','绳',-.121),
  harborKwai:person('小葵','少',.88,.93,.863,0x502b38,'双',0x2c8388,0xf2d9a2,0xe7a138,'奇','绳',.08),
  harborCook:person('汤铺老板娘','壮',.906,1.12,1.34,0x35232d,'髻',0x974338,0xf3b780,0xf5d994,'笑','匙',.101),
  harborFisher:person('近岸渔户','壮',.963,1.084,1.08,0x773825,'短',0x518387,0xfaa551,0x54405a,'静','钩',.098),
  groveQing:person('青禾','少',1.016,.96,.87,0x563326,'束',0x336944,0xd4ae5c,0xc85427,'毅','哨',-.058),
  groveCen:person('岑叔','老',1.045,1.22,1.07,0xabb5a0,'短',0x434935,0xd9974d,0xa34427,'愁','钟',.165),
  groveOak:person('小栎','幼',.65,.915,.913,0x7d431f,'蓬',0xb4682e,0xf8d49d,0x4d8047,'奇','空',.068),
  groveElder:person('采药姐姐','幼',.762,.903,.89,0x5d3026,'辫',0x5b8348,0xffd97d,0xf5b951,'静','草',.097),
  groveYounger:person('采药妹妹','幼',.683,.913,.91,0x743926,'双',0x99484b,0xffe4a1,0x52844c,'奇','草',-.059),
  groveCoal:person('炭工','壮',.99,1.12,1.116,0x34252b,'短',0x3b3e4c,0xdca059,0x924136,'愁','空',.134),
  groveTao:person('老陶','老',.944,1.07,1.25,0xb8a38b,'秃',0x287976,0xe2be84,0x953e28,'笑','鸟',.068),
  saltShuo:person('朔','壮',1.085,1.09,.952,0x473134,'束',0x9d5137,0xecc175,0x286883,'毅','绳',.097),
  saltLan:person('兰姑','壮',.972,.971,.943,0x4b2a26,'披',0x634962,0xe79b65,0x516d85,'慈','匙',.048),
  saltJi:person('小霁','幼',.68,.83,.837,0x613224,'双',0xbc5f34,0xffdc9a,0x516d85,'奇','空',.04),
  saltLiang:person('老梁','壮',1.034,1.163,1.213,0x493432,'卷',0x956a38,0xffdb9d,0x516d85,'愁','杯',.087),
  saltCarrier:person('送水人','少',1.036,1.07,.92,0x572e26,'翘',0x315d78,0xf8bf6e,0xe78d39,'笑','水袋',.106),
  saltWell:person('守井人','老',.93,.957,1.17,0xe0c2a1,'辫',0x61526d,0xefca87,0xbd613b,'慈','匙',.125),
  capitalBoatman:person('渡工','壮',1.04,1.14,.998,0x4c322a,'短',0xb5502c,0xeac16e,0x395e76,'毅','钩',-.085),
  capitalDeck:person('接应渡工','少',.954,1.03,.961,0x8b482d,'辫',0xc7792a,0xffe39a,0x214552,'静','绳',.083),
  capitalKeeper:person('缆工','壮',.99,1.201,1.3,0x58332c,'秃',0x526274,0xe0ae58,0xa94639,'毅','绳',.115),
  capitalWen:person('闻砚','老',1.016,.86,.865,0xbbbbb9,'披',0x263549,0xeab268,0x387578,'愁','花',.105),
  capitalChild:person('窗边的孩子','幼',.664,.936,.945,0x492b30,'翘',0x406b80,0xf1c574,0xb34b2a,'笑','纸',-.043),
  capitalMedic:person('医生','壮',1.009,.951,1.005,0x563047,'髻',0xf0dabb,0x317874,0x703d57,'静','药',.041),
  capitalMoon:person('照月','少',.975,.914,.871,0x32293f,'披',0x3f6176,0xf7d884,0x994a36,'慈','纸',-.081),
  summitReceipt:person('货郎','壮',.93,1.12,1.25,0x643927,'短',0x874b34,0xebbd63,0x48867a,'笑','信',.155),
  summitWalker:person('夜行人','壮',.965,.939,1.11,0x7e3827,'卷',0x79547b,0xffd391,0x397576,'愁','灯',.127),
  outpostYu:person('阿榆','少',.98,1.04,1.006,0x743334,'辫',0x3c627e,0xffe5c6,0xc6462b,'静','交班牌',.111),
  postroadQing:person('豆青','少',.804,.88,.856,0x4f3026,'翘',0x4f854f,0xffca73,0xe55c2a,'奇','信',.066),
  seabedMan:person('满灯','少',.96,.965,.896,0x352641,'卷',0x276371,0xedbd67,0xe67f45,'笑','竹片',-.088),
  capitalRelief:person('临时值班人','壮',.991,.976,1.095,0x372735,'短',0x42585c,0xffd08e,0x8a5e39,'毅','钟',.049)
}
export type Persona = keyof typeof cast
export type Profile = ReturnType<typeof person>
