"""用 Blender 5.3 的独立后台实例制作 Mini Rouge 的角色模型。

在 Blender MCP 的 execute_blender_code_for_cli 中运行如下两行，并替换项目路径及角色代号。
import runpy
result = runpy.run_path('/项目路径/art/models.py', init_globals={'MODEL': 'hero'})['result']

hero、ranger、mage、healer、dragon 分别导出独立的战斗姿势与技能动画。
执行时会清空后台场景，重建对应的 art/*.blend 和 public/models/*.glb。
"""
import bpy
import bmesh
from math import sin, cos, pi, tau, exp, sqrt, radians
from mathutils import Vector
from pathlib import Path

assert bpy.app.background
if MODEL not in ('hero','ranger','mage','healer','dragon'):
    raise ValueError(MODEL)
root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_homefile(use_empty=True, use_factory_startup=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.render.fps = 24

# 造型坐标为横、前、高，导出后面向 +Z。
groups = {}
bones = {}
part = 'Body'
bone = 'Torso'
def switch(name, owner):
    global part, bone
    part, bone = name, owner

def joint(name, xyz, parent=None):
    bones[name] = (xyz, parent)

def srgb(c):
    return [(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4) for v in (int(c[i:i+2],16)/255 for i in (0,2,4))]

def surf(rows,c,gloss=False,closed=True,looped=False):
    # 将同一部件合进单一网格，颜色与手绘明暗保存在顶点。
    vs,fs,cs,ws,ms=groups.setdefault(part,([],[],[],{},[]))
    rgb=srgb(c)
    idx=len(vs)
    n=len(rows[0])
    for j,row in enumerate(rows):
        for k,p in enumerate(row):
            x,y,z=p[:3]
            lit=p[3] if len(p)>3 else .81+.22*j/(len(rows)-1)
            cs.extend([min(1, a*lit) for a in rgb]+[1])
            ws.setdefault(bone,[]).append(len(vs))
            vs.append((x,-y,z))
    for j in range(len(rows) if looped else len(rows)-1):
        for k in range(n if closed else n-1):
            a=idx+j*n+k
            b=idx+j*n+(k+1)%n
            d=n if j<len(rows)-1 else -j*n
            fs.append((a,b,b+d,a+d))
            ms.append(int(gloss))
    if closed and not looped:
        fs.extend([tuple(range(idx+n-1,idx-1,-1)),tuple(range(len(vs)-n,len(vs)))])
        ms.extend([int(gloss)]*2)

def loft(rings,c,n=20,gloss=False,fold=0):
    rows=[]
    for ring in rings:
        x,y,z,rx,ry=ring[:5]
        row=[]
        for k in range(n):
            a=tau*k/n
            s=sin(7*a+.45)
            r=1+fold*s
            row.append((x+r*rx*sin(a),y+r*ry*cos(a),z,(ring[5] if len(ring)>5 else .94)+fold*s*1.6))
        rows.append(row)
    surf(rows,c,gloss)

def ball(x,y,z,a,b,h,c,n=12,m=8,gloss=False):
    rings=[]
    for j in range(m+1):
        t=pi*(j/m-.5)
        w=max(.001,cos(t))
        rings.append((x,y,z+h*sin(t),a*w,b*w,.89+.15*sin(t)))
    loft(rings,c,n,gloss)

def sweep(points,c,n=9,gloss=False,aspect=1,axis=None):
    rows=[]
    pp=[Vector(p[:3]) for p in points]
    looped=len(pp)>2 and (pp[0]-pp[-1]).length<1e-6
    if looped: pp.pop()
    last=Vector(axis) if axis else None
    for j,p in enumerate(pp):
        if looped:
            d=(pp[(j+1)%len(pp)]-pp[j-1]).normalized()
        else:
            d=(pp[min(j+1,len(pp)-1)]-pp[max(j-1,0)]).normalized()
        if last is None or abs(last.dot(d))>.99:
            last=Vector((1,0,0) if abs(d.x)<.88 else (0,1,0))
        u=d.cross(last).normalized()
        v=u.cross(d).normalized()
        last=v
        r=points[j][3]
        row=[]
        for k in range(n):
            a=tau*k/n
            vtx=p+(v*cos(a)+u*sin(a)*aspect)*r
            row.append((*vtx,.91+.1*sin(a)+.05*j/(len(pp)-1)))
        rows.append(row)
    surf(rows,c,gloss,looped=looped)

def line(a,b,r,c,n=8,gloss=False):
    sweep([(*a,r),(*b,r)],c,n,gloss)

def arc(x,y,z,rx,rz,t,c,start=0,end=tau,n=22,gloss=False):
    sweep([(x+rx*sin(a),y,z+rz*cos(a),t) for a in (start+(end-start)*i/n for i in range(n+1))],c,6,gloss,axis=(0,1,0))

gold='f3af42'
shine='ffdb74'
skin='ffa770'
saddle='814324'
leather='502533'
choco='351822'
white='fff4db'
ink='271525'
scarlet='c62f34'

def crest(x,y,z,r,side=1):
    ball(x,y,z,r*.46,r*.13,r*.46,shine,14,6,True)
    arc(x,y,z,r*.52,r*.52,.009,gold,gloss=True)
    for i in range(8):
        a=tau*i/8
        sweep([(x+r*d*sin(a),y,z+r*d*cos(a),r*s) for d,s in ((.58,.08),(.68,.133),(1 if i%2==0 else .88,.007))],gold,5,True)

def face(hair, iris):
    global bone
    bone='Head'
    loft([(0,.034,1.134,.05,.06,.77),(0,.034,1.158,.129,.13,.83),(0,.021,1.20,.216,.188,.87),
          (0,.01,1.28,.264,.237,.94),(0,0,1.37,.273,.245,1),(0,0,1.49,.266,.232,1),
          (0,0,1.605,.171,.182),(0,0,1.65,.065,.06)],skin,30)
    for s in [-1,1]:
        ball(.265*s,-.012,1.307,.058,.042,.076,skin)
        ball(.28*s,.023,1.304,.023,.008,.039,'db704f')
        x=.111*s
        ball(x,.216,1.344,.066,.029,.087,ink,16,10)
        ball(x,.219,1.338,.064,.03,.082,'fff7de',16,10)
        ball(.104*s,.24,1.34,.046,.02,.073,'311623',16)
        ball(.103*s,.244,1.329,.042,.019,.062,iris,16)
        ball(.102*s,.254,1.352,.032,.014,.051,ink)
        ball(.10*s-.014,.269,1.374,.014,.007,.019,'ffffff',8,5)
        ball(.108*s+.012,.264,1.31,.007,.004,.007,shine,7,4)
        sweep([(.048*s,.239,1.454,.006),(.102*s,.227,1.477,.017),(.15*s,.202,1.474,.012),(.189*s,.172,1.46,.003)],hair)
        for j in range(3):
            b=.158+j*.016
            y=.232-1.00*(b-.132)
            line((b*s,y,1.268),(s*(b+.009),y-.007,1.28),.004,'e97865',5)
    ball(0,.244,1.293,.023,.024,.019,'f8995c')
    sweep([(-.054,.221,1.249,.003),(-.03,.222,1.239,.005),(.012,.225,1.238,.005),(.04,.221,1.243,.005),(.057,.219,1.252,.002)],'913e3d',6)

def locks(hair,light,hero):
    ball(0,-.082,1.442,.306,.227,.283,hair,24,13)
    if hero:
        ball(0,-.011,1.571,.291,.206,.175,hair,22,10)
        # 后脑的层叠发束
        for i in range(12):
            a=-1.20+i*.505
            if cos(a)>.47:
                continue
            sweep([(r*sin(a+d),r*cos(a+d)-.06,z,w) for r,z,d,w in (
                (.15,1.66,.14,.063),(.222,1.55,.13,.106),(.275,1.405,0,.089),
                (.263,1.318,-.09,.061),(.271,1.211-.024*sin(i),-.18,.003))],
                [hair,light,'5e2c24'][i%3],10,aspect=.74)
        for i in range(11):
            a=-1.5+i*.48
            if cos(a)>.72:
                continue
            sweep([(r*sin(a+d),r*cos(a+d)-.052,z,w) for r,z,d,w in (
                (.09,1.705,.12,.049),(.219,1.65,.19,.104),(.295,1.544,.07,.088),
                (.324,1.486,-.05,.057),(.381,1.469+.036*sin(i),-.18,.003))],
                [light,hair,'743220'][i%3],10,aspect=.73)
        for s in [-1,1]:
            sweep([(.18*s,.055,1.612,.092),(.28*s,.096,1.524,.067),(.277*s,.11,1.41,.054),(.245*s,.123,1.315,.003)],hair)
        sweep([(0,0,1.686,.076),(.051,-.02,1.764,.055),(.026,-.058,1.807,.034),(-.053,-.084,1.838,.002)],light)
        sweep([(.024,.02,1.697,.082),(-.11,.03,1.737,.056),(-.23,.039,1.736,.041),(-.31,0,1.79,.003)],hair)
        sweep([(.091,.022,1.676,.059),(.02,.106,1.742,.082),(-.107,.107,1.709,.078),(-.224,.078,1.721,.003)],'673023',11)
    for i,(start,end,z) in enumerate([(-.12,-.311,1.43),(.014,-.232,1.45),(.045,-.073,1.411),(.113,.207,1.44),(.19,.302,1.422)]):
        if not hero:
            end *= .84
        sweep([(start,.08,1.651,.055),(start*.73+end*.27,.187-.42*abs(start),1.62,.086),
               (end*.62+start*.38,.271-.49*abs(end),1.552,.079),
               (end*.86+start*.14,.315-.55*abs(end),1.492,.048),(end,.288-.45*abs(end),z,.002)],
               [hair,light,hair,light,hair][i],10,aspect=.73,axis=(1,0,0))

def costume(hero,base,trim):
    global bone
    bone='Torso'
    loft([(0,0,.45,.225,.171),(0,0,.55,.186,.149),(0,0,.69,.151,.139),(0,0,.917,.209,.152),
          (0,0,1.01,.211,.129),(0,0,1.07,.102,.087)],base,24,fold=.035)
    loft([(0,0,.457,.226,.177),(0,0,.48,.22,.171)],trim,24,fold=.03)
    loft([(0,0,.635,.184,.159),(0,0,.721,.181,.151)],saddle)
    arc(0,.161,.68,.053,.039,.011,gold,gloss=True)
    line((0,.163,.68),(.054,.162,.68),.006,shine)
    ball(0,0,1.105,.103,.098,.125,skin)
    for s in [-1,1]:
        key='L' if s==1 else 'R'
        x=.107*s
        bone='Leg.'+key
        sweep([(x,0,.59,.071),(.113*s,0,.429,.079),(.133*s,.012,.267,.071)],'402b38',12)
        bone='Boot.'+key
        x=.135*s
        ball(x,.053,.047,.098,.155,.045,'35212b')
        ball(x,.054,.09,.096,.15,.078,saddle)
        loft([(x,0,.088,.092,.092),(x,0,.146,.086,.089),(x,0,.258,.094,.092)],'633329',14)
        loft([(x,0,.224,.105,.102),(x,0,.279,.11,.104),(x,0,.286,.104,.097)],saddle,14)
        ball(x,.106,.251,.028,.009,.021,gold,10,6,True)
        bone='Arm.'+key
        sweep([(.196*s,0,.974,.084),(.246*s,.012,.904,.093),(.285*s,.047,.802,.085)],'fff1c8' if hero else base,14)
        sweep([(.274*s,.04,.838,.088),(.288*s,.053,.806,.093),(.293*s,.057,.792,.082)],trim,14)
        sweep([(.29*s,.056,.798,.067),(.324*s,.145,.679,.065)],saddle)
        sweep([(.305*s,.1,.737,.076),(.314*s,.12,.712,.075)],leather)
        ball(.329*s,.17,.664,.073,.078,.081,leather)
        ball(.286*s,.20,.69,.041,.04,.039,saddle)
    bone='Torso'
    for i in range(2):
        loft([(0,0,1.002+i*.053,.201,.151),(0,0,1.046+i*.05,.223,.169),(0,0,1.099+i*.05,.166,.146)],scarlet if hero else base,24,fold=.032)
    if hero:
        crest(0,.18,1.047,.062)

def champion():
    global bone
    costume(True,'315578',gold)
    sweep([(-.18,.073,.996,.042),(-.107,.15,.928,.044),(.026,.158,.799,.041),(.122,.117,.716,.037)],saddle,7,aspect=.32)
    arc(-.065,.178,.885,.035,.035,.009,gold,gloss=True)
    for i in range(3):
        ball(.012+i*.024,.157-i*.011,.808-i*.023,.008,.007,.008,shine,7,4)
    ball(-.179,.085,.617,.077,.076,.093,saddle)
    ball(-.179,.141,.661,.073,.025,.042,leather)
    ball(-.179,.169,.641,.016,.008,.015,gold)
    bone='Cape'
    rows=[]
    for j in range(12):
        f=j/11
        row=[]
        for i in range(23):
            u=2*i/22-1
            x=u*(.215+.151*f)
            y=-.129-.292*f+.087*u**2 + .032*cos(3*pi*u)*(.15+f)
            z=1.056-.65*f+.041*(u**2+.59*cos(3*pi*u))*f
            row.append((x,y,z,.91+.115*cos(3*pi*u)))
        rows.append(row)
    surf(rows,'ae172b',closed=False)
    for row in (rows[-1],rows[-2]):
        sweep([(x,y-.006,z,.007 if row==rows[-2] else .013) for x,y,z,_ in row],gold,6)
    for side in [0,-1]:
        sweep([(row[side][0],row[side][1],row[side][2],.009) for row in rows],gold,6)
    crest(0,-.261,.807,.111)
    bone='Grip.R'
    def blade(z,w):
        return (-.333-z*.44,.18+z*.93,.667+z*.64,w)
    sweep([blade(-.137,.022),blade(.117,.022)],leather)
    ball(*blade(-.145,.04),.04,.04,gold,10,6,True)
    sweep([blade(.105,.052),blade(.156,.066),blade(.61,.042),blade(.713,.001)],'c7e2ed',4,True,.43)
    x,y,z,_=blade(.129,0)
    line((x-.128,y-.045,z),(x+.128,y+.045,z),.023,gold,8,True)
    ball(x,y,z,.049,.049,.049,gold,10,6,True)
    bone='Grip.L'
    ball(.344,.246,.744,.225,.056,.237,leather,24,8)
    ball(.344,.274,.744,.202,.046,.215,'9b2e27',24,8)
    arc(.344,.264,.744,.216,.227,.022,gold,n=32,gloss=True)
    crest(.344,.325,.744,.155)
    face('542521','b7632f')
    locks('59281e','793721',True)

def humanoid():
    joint('Root',(0,0,0))
    joint('Torso',(0,0,.59),'Root')
    joint('Head',(0,0,1.131),'Torso')
    joint('Cape',(0,-.12,1.01),'Torso')
    for s,key in [(-1,'R'),(1,'L')]:
        joint('Leg.'+key,(.112*s,0,.566),'Root')
        joint('Boot.'+key,(.132*s,.01,.294),'Leg.'+key)
        joint('Arm.'+key,(.203*s,.0,.955),'Torso')
        joint('Grip.'+key,(.329*s,.17,.664),'Arm.'+key)

# 战斗动作用归一化时间，0.32 蓄势，0.48 松弦，0.58 接触，1.0 复位。
def battle_pose(name,t,k):
    sign=1 if k.endswith('.R') else -1
    def ramp(a,b):
        u=min(1,max(0,(t-a)/(b-a)))
        return u*u*(3-2*u)
    def pulse(a,b,c,d):
        return ramp(a,b)*(1-ramp(c,d))
    wind=pulse(0,.31,.36,.54)
    strike=pulse(.32,.56,.65,.97)
    brace=pulse(0,.44,.74,1)
    lift=pulse(.18,.43,.51,.88)
    snap=pulse(0,.18,.24,.81)
    step=sin(pi*t)**2
    if MODEL=='dragon':
        beat=sin(4*pi*t)*step
        if name=='Ready':
            data={'Torso':(7*brace,), 'Head':(9*brace,4*beat), 'Tail':(0,24*beat),
                  'Wing':(-7*brace,14*sign*brace,sign*(18*brace+8*beat))}
        elif name=='Charge':
            data={'Torso':(6*wind+7*strike,0,0,.09*lift), 'Head':(13*wind-6*strike,),
                  'Tail':(-17*strike,24*beat), 'Wing':(0,-34*sign*lift,sign*(36*wind-41*strike)),
                  'Foot':(29*sign*beat-21*strike,), 'Hind':(-27*sign*beat,)}
        elif name=='Attack':
            data={'Torso':(-10*wind+9*strike,16*wind-24*strike,0,.055*step),
                  'Head':(9*wind,-12*wind+16*strike), 'Tail':(0,33*step),
                  'Foot.R':(-58*lift-22*strike,26*strike,-12*step),
                  'Wing':(4*wind,14*sign*beat,-25*sign*step)}
        else:  # 解开束缚后呼气
            data={'Torso':(-4*lift+4*strike,0,0,-.034*strike),
                  'Head':(-9*lift+7*strike,9*step), 'Tail':(-6*strike,20*step),
                  'Wing':(0,8*sign*step,sign*(9*lift-20*strike))}
        return data.get(k,data.get(k.split('.')[0],()))
    data={'Torso':(6*step,), 'Head':(-4*step,), 'Cape':(18*step,),
          'Leg.L':(-14*step,), 'Leg.R':(12*step,), 'Boot.L':(16*step,)}
    if name=='Recoil':
        data.update({'Torso':(-19*snap,13*snap,-4*snap), 'Head':(-11*snap,),
                     'Arm.L':(22*snap,), 'Arm.R':(27*snap,), 'Cape':(-7*step,)})
    elif name=='Rise':
        data.update({'Torso':(28*wind-6*strike,), 'Head':(16*wind-9*strike,),
                     'Arm.L':(-25*strike,0,24*lift), 'Arm.R':(-25*strike,0,-24*lift)})
    elif name in ('Item','Untie'):
        reach=name=='Untie'
        data.update({'Torso':((29 if reach else 6)*step,-21*step), 'Head':(11*wind-10*strike,),
                     'Arm.R':(-37*wind-(82 if reach else 53)*strike,27*strike,14*step),
                     'Arm.L':(-26*lift,0,28*step), 'Grip.L':(25*lift,), 'Cape':(-12*step,)})
    elif name in ('Guard','Cover'):
        cover=name=='Cover'
        data.update({'Torso':(12*brace,(31 if cover else 21)*brace), 'Head':(-7*brace,-17*brace),
                     'Leg.R':(21*brace,), 'Boot.R':(12*brace,), 'Arm.R':(13*brace,0,-16*brace)})
        if MODEL=='hero':
            data.update({'Arm.L':((-58 if cover else -40)*brace,-27*brace,-13*brace),
                         'Grip.L':((48 if cover else 32)*brace,4*brace)})
        elif MODEL=='ranger':
            data.update({'Torso':(24*brace,-17*brace), 'Arm.R':(-78*brace,41*brace,14*brace),
                         'Arm.L':(-23*brace,0,28*brace), 'Grip.L':(7*brace,0,38*brace)})
        else:
            data.update({'Arm.L':(-45*brace,-32*brace), 'Arm.R':(-53*brace,37*brace),
                         'Grip.L':(28*brace,0,(66 if MODEL=='mage' else 9)*brace)})
    elif MODEL=='hero':
        if name=='Slash':
            data.update({'Torso':(22*wind-4*strike,-34*wind+34*strike),
                         'Head':(-17*wind+8*strike,26*wind-28*strike),
                         'Arm.R':(24*wind-55*strike,0,-26*wind), 'Grip.R':(28*wind+61*strike,),
                         'Arm.L':(-23*wind+13*strike,), 'Cape':(41*strike,)})
        else:
            data.update({'Torso':(11*strike,-31*wind+21*strike),
                         'Head':(-7*strike,21*wind-17*strike), 'Arm.L':(-23*wind,),
                         'Arm.R':(-36*step,-31*wind+16*strike,-23*wind),
                         'Grip.R':(52*step,-11*wind-12*strike)})
    elif MODEL=='ranger':
        draw=pulse(0,.33,.4,.5)
        aim=pulse(.04,.34,.58,.92)
        angle={'Attack':26,'Arrow':36,'Shoot':31}[name]
        tilt=-8 if name=='Shoot' else 0
        data.update({'Torso':((-3+tilt)*aim,-angle*aim), 'Head':(3*aim,angle*aim),
                     'Arm.L':(-84*aim,-12*aim), 'Grip.L':(85*aim,0,angle*aim),
                     'Arm.R':(-78*draw-23*strike,88*draw,3*draw-27*strike),
                     'Cape':(16*strike,)})
    else:
        arc=sin(2*pi*t)*step
        if name=='Prayer':
            data.update({'Torso':(14*wind-3*strike,), 'Head':(17*wind-8*strike,),
                         'Arm.L':(-33*step,-34*wind+13*strike,13*strike),
                         'Grip.L':(14*step,), 'Arm.R':(-49*step,35*wind-32*strike,-19*strike)})
        elif name=='Glow':
            data.update({'Torso':(-9*wind+12*strike,23*arc), 'Head':(4*wind,-14*arc),
                         'Arm.L':(-67*lift-29*strike,34*arc,28*arc), 'Grip.L':(54*lift,),
                         'Arm.R':(-62*strike,24*strike)})
        elif name=='Lightning':
            data.update({'Torso':(-14*wind+19*strike,-11*step), 'Head':(-12*wind+6*strike,),
                         'Arm.L':(-108*wind-24*strike,11*strike), 'Grip.L':(99*wind+31*strike,),
                         'Arm.R':(-27*step,0,-29*step)})
        elif name=='Spark':
            data.update({'Arm.L':(-61*step,), 'Grip.L':(44*step,), 'Arm.R':(-64*lift,33*lift),
                         'Head':(-12*step,)})
        else:
            data.update({'Arm.L':(-36*lift,11*strike), 'Grip.L':(25*wind+51*strike,),
                         'Arm.R':(-14*strike,), 'Torso':(9*strike,14*arc)})
    return data.get(k,())

def pose(name,p,k):
    if name not in ('Idle','Walk'):
        angles=battle_pose(name,p,k)
        return angles+(0,)*(4-len(angles))
    a,b=sin(tau*p),cos(tau*p)
    x=y=z=h=0
    sign=1 if k.endswith('.R') else -1
    if MODEL=='dragon':
        if k=='Torso': x=1.45*a; h=.018*(1-b)
        if k=='Head': x=3.5*b; y=3*a
        if k.startswith('Wing.'): z=sign*6*a; y=sign*3*b
        if k=='Tail': y=8*a; x=-3*b
        if name=='Walk':
            if k.startswith('Foot.'): x=26*a*sign
            if k.startswith('Hind.'): x=-19*a*sign
            if k=='Torso': h=.046*a*a
        return (x,y,z,h)
    if name=='Walk':
        if k=='Root': h=.035*a*a
        if k=='Torso': x=-5; y=6*a
        if k=='Head': x=4; y=-3*a
        robe=MODEL in ('mage','healer')
        if k.startswith('Leg.'): x=(17 if robe else 30)*a*sign-5
        if k.startswith('Boot.'): x=max(0,b*sign)*(16 if robe else 37)
        if k.startswith('Arm.'): x=-(11 if robe else 17)*a*sign
        if k=='Cape': x=14+6*b
    else:
        if k=='Torso': x=1.7*a; h=.012*(1-b)
        if k=='Head': x=-1.5*a; y=4*b
        if k.startswith('Arm.'): x=2.9*a*sign
        if k=='Cape': x=4+4*a
    return (x,y,z,h)

def build():
    arm=bpy.data.armatures.new('Bones')
    rig=bpy.data.objects.new('Rig',arm)
    scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for name, ((x,y,z),parent) in bones.items():
        j=arm.edit_bones.new(name)
        j.head=(x,-y,z)
        j.tail=(x,-y,z+.125)
        if parent: j.parent=arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    mats=[]
    for name,rough,metal in [('Pigment',.77,0),('Gilding',.32,.36)]:
        m=bpy.data.materials.new(name)
        m.use_nodes=True
        nodes=m.node_tree.nodes
        bs=nodes.get('Principled BSDF')
        attr=nodes.new('ShaderNodeVertexColor')
        attr.layer_name='Color'
        attr.location=(-640,270)
        m.node_tree.links.new(attr.outputs['Color'],bs.inputs['Base Color'])
        bs.inputs['Roughness'].default_value=rough
        bs.inputs['Metallic'].default_value=metal
        mats.append(m)
    for name,(vs,fs,cs,ws,ms) in groups.items():
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(vs,[],fs)
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
        bm.to_mesh(mesh)
        bm.free()
        for m in mats: mesh.materials.append(m)
        mesh.polygons.foreach_set('material_index',ms)
        mesh.polygons.foreach_set('use_smooth',[True]*len(ms))
        col=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        col.data.foreach_set('color',cs)
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(obj)
        obj.parent=rig
        for k,idx in ws.items():
            obj.vertex_groups.new(name=k).add(idx,1.0,'REPLACE')
        obj.modifiers.new(name='Puppet',type='ARMATURE').object=rig
    rig.animation_data_create()
    ad=rig.animation_data
    moves={'hero':['Slash','Cover'], 'ranger':['Arrow','Shoot'], 'mage':['Lightning','Spark'],
           'healer':['Prayer','Glow'], 'dragon':['Ready','Charge','Relief']}[MODEL]
    if MODEL!='dragon':
        moves+=['Guard','Recoil','Rise','Item','Untie']
    for name,length in [('Idle',60),('Walk',20),('Attack',24)]+[(m,24) for m in moves]:
        action=bpy.data.actions.new(name)
        ad.action=action
        for k in bones:
            j=rig.pose.bones[k]
            j.rotation_mode='XYZ'
            for t in range(0,length+1,2):
                x,y,z,h=pose(name,t/length,k)
                j.rotation_euler=(radians(x),radians(y),radians(z))
                j.location=(0,h,0)
                if k=='String' and name in ('Attack','Arrow','Shoot'):
                    draw=max(0,min(t/7,1,(11-t)/2))
                    j.location=(-.132*draw,0,-.05*draw)
                j.keyframe_insert(data_path='rotation_euler',frame=t+1)
                j.keyframe_insert(data_path='location',frame=t+1)
        track=ad.nla_tracks.new()
        track.name=name
        track.strips.new(name,1,action)
        track.mute=True
        ad.action=None
    scene.frame_start=1
    scene.frame_end=61
    ad.nla_tracks[0].mute=False
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'art'/(MODEL+'.blend')))
    filepath=root/'public'/'models'/(MODEL+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(filepath),export_format='GLB',export_animation_mode='NLA_TRACKS',export_normals=True,export_vertex_color='MATERIAL',export_optimize_animation_size=True,export_force_sampling=True,export_anim_slide_to_zero=True)
    import struct,json
    with filepath.open('rb') as f:
        f.seek(12)
        length,=struct.unpack('<I',f.read(4))
        f.read(4)
        doc=json.loads(f.read(length))
    return {'bytes':filepath.stat().st_size,'animations':[a['name'] for a in doc.get('animations',[])],'skinCount':len(doc.get('skins',[])),'meshes':[m['name'] for m in doc['meshes']],'materials':len(doc['materials']),'triangles':sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives'])}

def hood(c,edge,ranger):
    # 风帽内沿绕脸，上部轻轻下垂
    loft([(0,-.091,1.126,.227,.184),(0,-.102,1.232,.334,.259),
          (0,-.103,1.482,.376,.295),(0,-.094,1.628,.342,.263),
          (0,-.08,1.731,.239,.208),(0,-.053,1.799,.08,.086)],c,26,fold=.023)
    if ranger:
        sweep([(0,-.082,1.672,.178),(.062,-.163,1.744,.132),(.148,-.27,1.714,.095),
               (.199,-.353,1.652,.071),(.205,-.427,1.552,.023)],c,14)
        ball(.205,-.428,1.541,.041,.041,.046,gold)
    for s in (-1,1):
        pts=[(0,.219,1.722,.068),(.171*s,.212,1.672,.062),(.289*s,.157,1.558,.066),
             (.325*s,.1,1.404,.068),(.293*s,.102,1.242,.06),(.228*s,.085,1.158,.069)]
        sweep(pts,c,11)
        sweep([(x,y+r*.994,z,.012) for x,y,z,r in pts],edge,7)
        sweep([(.267*s,.154,1.52,.045),(.248*s,.145,1.393,.037),(.245*s,.145,1.264,.018),(.227*s,.16,1.225,.003)],'74331d' if ranger else 'e39b43')
        if not ranger:
            crest(.256*s,.222,1.574,.047)
    if ranger:
        # 折叶帽徽
        sweep([(-.235,.234,1.62,.012),(-.292,.228,1.695,.038),(-.373,.2,1.76,.004)],'8ac362',7)
        sweep([(-.237,.213,1.627,.01),(-.318,.191,1.657,.043),(-.399,.134,1.671,.001)],'4f9542',7)
        ball(-.245,.241,1.613,.031,.015,.03,gold)
    else:
        crest(0,.291,1.696,.062)

def cloak(c,edge,long=False):
    global bone
    bone='Torso'
    if long:
        # 绣边长袍
        loft([(0,0,.161,.317,.248),(0,0,.225,.296,.229),(0,0,.538,.215,.187),(0,0,.656,.155,.14)],c,36,fold=.047)
        for z in (.17,.218):
            loft([(0,0,z,.322-(z-.16)*.39,.25-(z-.16)*.39),(0,0,z+.013,.316-(z-.16)*.39,.249-(z-.16)*.39)],edge,36,fold=.047)
        for i in range(20):
            a=i*tau/20
            w=1+.047*sin(7*a+.45)
            x,y=.302*sin(a)*w,.233*cos(a)*w
            sweep([(x,y,.245,.003),(x,y,.278,.017),(x*.964,y*.964,.319,.002)],edge,5,True)
        for s in (-1,1):
            line((s*.076,.147,.675),(s*.164,.216,.17),.012,edge)
        loft([(0,0,.626,.187,.163),(0,0,.695,.19,.16)],saddle,18)
        crest(0,.182,.663,.063)
    loft([(0,0,.875,.361,.212),(0,0,.963,.299,.2),(0,0,1.085,.198,.156),(0,0,1.134,.155,.141)],c,34,fold=.022)
    loft([(0,0,.87,.363,.213),(0,0,.888,.357,.215)],edge,34,fold=.022)
    if not long:
        crest(0,.226,.941,.068)
    if long:
        for s in [-1,1]:
            bone='Arm.L' if s==1 else 'Arm.R'
            sweep([(.236*s,0,.92,.09),(.294*s,.015,.827,.109),(.329*s,.042,.688,.129),(.332*s,.066,.617,.137)],c,18)
            sweep([(.334*s,.064,.612,.139),(.332*s,.063,.638,.139)],edge,18)

def rogue():
    global bone
    c,edge='4f7638','ffbb4c'
    costume(False,'507745',saddle)
    face('68321f','458366')
    locks('74331d','ad5b2c',False)
    hood(c,edge,True)
    cloak(c,edge)
    # 背后箭筒与皮质肩带
    sweep([(-.19,-.207,.45,.068),(.242,-.3,1.009,.09)],saddle,13)
    sweep([(.236,-.302,1.001,.096),(.259,-.309,1.034,.096)],edge,13)
    for i in [-1,0,1]:
        p=(.221+i*.046,-.316,1)
        q=(.353+i*.067,-.365,1.201-.025*i*i)
        line(p,q,.009,'d78a3d')
        sweep([(.318+i*.063,-.341,1.126,.013),(*q,.024),(q[0]+.026,q[1],q[2]+.04,.014)],white,5)
    line((-.102,.15,.725),(.113,.175,.867),.024,saddle)
    crest(.007,.175,.796,.04)
    bone='Grip.L'
    # 木制反曲弓和拉弦
    for s in [-1,1]:
        sweep([(.331,.206,.664,.022),(.357,.197,.664+s*.18,.025),(.425,.135,.664+s*.33,.026),
               (.425,.014,.664+s*.461,.017),(.422,-.075,.664+s*.488,.01),(.424,-.08,.664+s*.535,.003)],saddle)
        ball(.422,-.065,.664+s*.49,.021,.022,.026,gold)
        ball(.344,.21,.664+s*.122,.027,.027,.025,gold)
    # 弦两端跟弓，中央跟随右手蓄势，在箭离弦时回弹。
    joint('String',(.42,-.061,.664),'Grip.L')
    sweep([(.42,-.061,.176,.005),(.42,-.061,.664,.005),(.42,-.061,1.154,.005)],white,5)
    weights=groups[part][3]
    weights['String']=weights['Grip.L'][-10:-5]
    del weights['Grip.L'][-10:-5]

def caster(is_healer):
    global bone
    base,trim=('395d9d','fbce6c') if is_healer else ('65397c','dd914b')
    c='f9f0d9' if is_healer else '552668'
    costume(False,base,trim)
    face('67332c' if is_healer else '421f46','2875a0' if is_healer else '872488')
    hair,light=('d58439','f4ba59') if is_healer else ('512354','793b79')
    locks(hair,light,False)
    for i in range(11):
        a=1.245+.373*i
        sweep([(sin(a+d)*r,cos(a+d)*r-.049,z,w) for d,r,z,w in
              ((.1,.206,1.545,.062),(.0,.28,1.396,.069),(-.156,.247,1.232,.079),
               (.113,.271,1.118,.061),(.133,.218,1.028+.032*sin(i),.035),(.01,.256,1.009+.026*cos(i),.001))],
              [light,hair][i%2],9)
    if is_healer:
        hood(c,trim,False)
    else:
        # 翘边巫师帽，偏心帽尖与星月饰物
        wave=[]
        for d,z in [(.285,1.56),(.468,1.551),(.48,1.568),(.454,1.594),(.29,1.612)]:
            wave.append([(d*sin(a),.89*d*cos(a),z+d*.091*sin(2*a+.21),.89+.09*cos(a)) for a in (i*tau/36 for i in range(36))])
        surf(wave,c)
        sweep([(x,y,z,.009) for x,y,z,_ in wave[2]]+[(*wave[2][0][:3],.009)],gold,6)
        loft([(0,0,1.547,.337,.306),(-.012,0,1.695,.291,.264),(-.017,-.041,1.818,.209,.185),
              (.024,-.063,1.909,.149,.129),(.095,-.079,1.963,.087,.083),(.16,-.085,1.985,.018,.014)],c,21,fold=.035)
        sweep([(.074,-.054,1.884,.115),(.139,-.085,1.923,.083),(.234,-.087,1.903,.046),(.28,-.116,1.846,.006)],c)
        ball(.281,-.115,1.832,.032,.032,.038,gold)
        loft([(0,0,1.603,.332,.308),(-.01,0,1.671,.314,.289)],'873950',24)
        loft([(0,0,1.648,.323,.30),(-.009,0,1.668,.317,.293)],trim,24)
        arc(.027,.319,1.667,.065,.064,.018,shine,start=.605,end=4.56,n=18,gloss=True)
        ball(-.018,.317,1.65,.022,.02,.025,'d672fd')
    cloak(base,trim,True)
    loft([(0,0,.91,.349,.223),(0,0,1.031,.276,.198),(0,0,1.136,.214,.165)],c,32,fold=.048)
    loft([(0,0,.898,.361,.234),(0,0,.925,.35,.227)],trim,32,fold=.048)
    bone='Torso'
    crest(0,.233,.957,.071)
    bone='Grip.L'
    x=.388
    line((x,.213,.121),(x,.214,1.32),.024,'804827',11)
    for z in [.151,.583,.75,1.252,1.301]:
        ball(x,.213,z,.043,.04,.031,gold,10,6,True)
    if is_healer:
        arc(x,.211,1.465,.127,.127,.021,shine,gloss=True)
        crest(x,.211,1.465,.206)
    else:
        for s in [-1,1]:
            sweep([(x,.211,1.267,.029),(x+.094*s,.212,1.346,.019),(x+.113*s,.212,1.418,.006)],gold,8,True)
        loft([(x,.211,1.32,.003,.003,.47),(x,.211,1.451,.098,.096),(x,.211,1.476,.096,.096,1.12),(x,.211,1.544,.029,.029,1.42)],'dd60ff',6,True)
        line((x-.074,.269,1.479),(x-.016,.236,1.546),.005,'ffe6fd',5)
        ball(x,.211,1.287,.025,.027,.027,'c04ee4')


def dragon():
    sea='328894'
    deep='245470'
    scale='53a4a6'
    belly='f6cb93'
    claw='ffe7bb'
    brass='bb6529'
    copper='d18731'
    joint('Root',(0,0,0))
    joint('Torso',(0,-.212,.573),'Root')
    joint('Head',(0,.362,.97),'Torso')
    joint('Tail',(0,-.646,.429),'Torso')
    for s,key in [(-1,'R'),(1,'L')]:
        joint('Foot.'+key,(s*.48,.277,.634),'Root')
        joint('Hind.'+key,(s*.452,-.511,.547),'Root')
        joint('Wing.'+key,(s*.39,-.153,.993),'Torso')
    switch('Body','Torso')
    ball(0,-.135,.636,.63,.875,.566,sea,26,14)
    ball(0,.325,.687,.444,.466,.578,belly,22,14)
    for i in range(4):
        z=.232+i*.136
        sweep([(.364*sin(a),.337+.467*sqrt(max(.02,1-((z-.687)/.578)**2-(.364*sin(a)/.445)**2)),z+.065*sin(a)**2,.013) for a in (-.9,-.68,-.46,-.24,0,.24,.46,.68,.9)],'ce9d67',6)
    for i in range(4):
        y=-.081-i*.237
        z=.654+.517*sqrt(1-((y+.135)/.875)**2)
        sweep([(0,y,z-.063,.125),(0,y-.058,z+.097,.083),(0,y-.143,z+.179,.003)],deep,8)
    for s,key in [(-1,'R'),(1,'L')]:
        switch('Body','Foot.'+key)
        ball(.51*s,.281,.484,.23,.262,.309,sea,15,10)
        sweep([(.523*s,.315,.525,.208),(.581*s,.43,.29,.175),(.607*s,.589,.159,.165)],sea,14)
        ball(.606*s,.631,.136,.209,.223,.134,sea,16,9)
        for i in [-1,0,1]:
            x=.61*s+i*.111
            sweep([(x,.714,.119,.071),(x,.826,.108,.059),(x,.941-.057*abs(i),.052,.005)],claw,9)
        for i in range(3):
            for j in range(2):
                ball((.696+i*.019-.036*j)*s,.263+.128*j+.074*i,.55-.097*i,.041,.068,.055,scale,7,4)
        switch('Body','Hind.'+key)
        ball(.514*s,-.566,.456,.306,.43,.379,sea,16,10)
        ball(.576*s,-.417,.159,.226,.293,.155,sea,15,9)
        for i in [-1,0,1]:
            x=.581*s+i*.108
            sweep([(x,-.254,.122,.073),(x,-.173,.104,.053),(x,-.075-.037*abs(i),.047,.004)],claw,8)
        for i in range(3):
            for j in range(2):
                ball((.771+.024*i-.01*j)*s,-.601+j*.116-.049*i,.632-.103*i,.036,.073,.068,scale,7,4)
        # 翅脉与弧形薄翼
        switch('Body','Wing.'+key)
        shoulder=(.4*s,-.167,.922)
        elbow=(.787*s,-.187,1.535)
        sweep([(*shoulder,.126),(.632*s,-.186,1.176,.108),(.709*s,-.19,1.428,.072),(*elbow,.061),
               (1.01*s,-.242,1.417,.05),(1.229*s,-.328,1.23,.043),(1.386*s,-.428,.986,.015)],deep,11)
        rays=[(.426*s,-.232,.78),(.807*s,-.302,.846),(1.119*s,-.398,.835),(1.386*s,-.428,.986)]
        for i in range(3):
            p,q=Vector(rays[i]),Vector(rays[i+1])
            rows=[]
            for f in [.015,.27,.51,.74,1.0]:
                row=[]
                for t in [0,.2,.4,.6,.8,1]:
                    v=p.lerp(q,t)
                    v.z+=.146*sin(t*pi)
                    v=Vector(elbow).lerp(v,f)
                    v.y-=.055*sin(t*pi)*sin(f*pi)
                    row.append((*v,.75+.21*t))
                rows.append(row)
            surf(rows,belly,closed=False)
            line(elbow,rays[i],.025 if i else .043,sea)
        sweep([(*elbow,.053),(.822*s,-.176,1.608,.025),(.877*s,-.179,1.659,.004)],claw)
    switch('Body','Tail')
    path=[(0,-.67,.437,.351),(.268,-.986,.342,.304),(.737,-1.208,.278,.25),
          (1.078,-1.215,.233,.202),(1.362,-1.142,.308,.16),(1.502,-1.014,.454,.133),
          (1.541,-.861,.668,.096),(1.444,-.803,.87,.064),(1.347,-.762,.918,.003)]
    sweep(path,sea,18)
    for i,(x,y,z,r) in enumerate(path[1:-3]):
        sweep([(x,y,z+.48*r,r*.441),(x+.028,y,z+.952*r,r*.285),(x-.09,y,z+r*1.45,.005)],deep,7)
    switch('Body','Head')
    ball(0,.648,1.144,.635,.565,.524,sea,26,14)
    ball(0,.938,1.005,.527,.37,.311,scale,22,12)
    ball(0,1.103,.899,.419,.353,.191,belly,21,10)
    ball(0,1.159,.994,.395,.349,.161,scale,22,12)
    for s in (-1,1):
        ball(.286*s,1.102,1.197,.192,.084,.18,'16344a',18,12)
        ball(.284*s,1.115,1.182,.173,.078,.166,'fff1c8',17,11)
        ball(.258*s,1.175,1.187,.117,.044,.142,'ba4b17',16,11)
        ball(.257*s,1.186,1.171,.105,.043,.124,'ffae25',15,10)
        ball(.248*s,1.213,1.203,.063,.032,.099,'291726',12,9)
        ball(.25*s-.033,1.244,1.247,.031,.012,.037,'ffffff',9,6)
        ball(.26*s+.027,1.237,1.136,.013,.007,.019,'fff9ad',8,5)
        sweep([(.047*s,1.161,1.309,.023),(.177*s,1.158,1.342,.074),(.336*s,1.114,1.377,.078),(.529*s,1.001,1.371,.019)],sea,10)
        ball(.117*s,1.433,1.069,.045,.061,.031,'317883',9,6)
        ball(.118*s,1.472,1.073,.029,.031,.018,deep,9,6)
        for i in range(3):
            ball((.414+.046*i)*s,1.152-.061*i,1.018+.02*i,.03,.024,.021,'f6ad77',8,4)
        sweep([(.222*s,1.422,.918,.041),(.225*s,1.424,.875,.029),(.237*s,1.402,.814,.002)],claw)
        for a in range(3):
            sweep([(.505*s,.562,1.239-.132*a,.104),(.659*s,.456,1.181-.109*a,.091),(.756*s,.284,1.18-.151*a,.005)],deep,8)
    sweep([(x,1.16+.341*sqrt(1-(x/.41)**2),.922+.126*x*x,.011) for x in [-.36,-.303,-.21,-.115,0,.115,.21,.303,.36]],'944438',7)
    switch('Bell','Head')
    # 晨钟的铜质卷边、铸造纹与吊环
    def bellband(points,color):
        loft([(0,.612,z,r,r*1.025,l) for z,r,l in points],color,44,True)
    bellband([(1.44,.772,.61),(1.497,.771,1.09),(1.53,.745,1.04),(1.583,.718,.81),
              (1.695,.679,.91),(1.942,.607,1.03),(2.019,.562,1.06),(2.105,.451,1.05),
              (2.155,.304,1.14),(2.179,.168,.95)],copper)
    bellband([(1.406,.754,.63),(1.417,.798,.92),(1.439,.803,1.17),(1.458,.788,1.04),(1.471,.774,.71)],gold)
    bellband([(1.542,.729,.79),(1.55,.748,1.07),(1.567,.742,.98),(1.57,.723,.91)],gold)
    bellband([(2.063,.515,.8),(2.073,.518,1),(2.086,.492,1.2)],gold)
    arc(0,.612,2.3,.167,.164,.057,copper,n=32,gloss=True)
    arc(0,.568,2.3,.148,.15,.012,gold,n=32,gloss=True)
    for i in range(16):
        a=tau*i/16
        ball(.776*sin(a),.612+.795*cos(a),1.492,.021,.021,.022,gold,8,5,True)
    # 太阳印记随钟面的弧度起伏
    for i in range(9):
        a=pi*(i/8-.5)
        pts=[]
        for d,w in [(.177,.017),(.198,.04),(.292 if i%2==0 else .252,.002)]:
            x,z=sin(a)*d,cos(a)*d
            pts.append((x,.612+.747-.324*z-.778*x*x,1.57+z,w))
        sweep(pts,shine,6,True)
    ball(0,1.314,1.594,.17,.055,.131,gold,19,9,True)
    arc(0,1.346,1.58,.176,.142,.018,shine,-pi*.5,pi*.5,16,True)
    switch('Knot','Head')
    # 旋拧的双色红绳与蝴蝶结
    for s in [-1,1]:
        pts=[]
        for i in range(121):
            a=tau*i/120
            t=24*a
            r=.62+.019*s*sin(t)
            pts.append((r*sin(a),.612+1.033*r*cos(a),1.966+.018*s*cos(t),.036))
        sweep(pts,'e83424' if s==1 else 'a21825',7)
    for s in [-1,1]:
        pts=[]
        for i in range(23):
            a=tau*i/22
            pts.append((.432+.136*s*(1-cos(a)),1.173+.033*sin(a)-.068*s*(1-cos(a)),1.955+.116*sin(a)+.073*(1-cos(a)),.041))
        sweep(pts,scarlet,8)
    ball(.43,1.188,1.954,.117,.094,.098,'dc3226',11,7)
    for s in [-1,1]:
        sweep([(.43,1.177,1.943,.041),(.445+.074*s,1.209,1.861,.042),(.449+.108*s,1.195,1.696,.04),(.48+.158*s,1.174,1.612-.056*s,.03)],scarlet,9)
        ball(.48+.158*s,1.174,1.612-.056*s,.039,.039,.044,gold,8,6,True)
    switch('Clasp','Head')
    sweep([(-.417,1.075,2.015,.063),(-.432,1.156,1.846,.07),(-.457,1.221,1.547,.065),(-.444,1.242,1.411,.062)],leather,9,aspect=.55,axis=(1,0,0))
    arc(-.452,1.248,1.688,.115,.111,.033,shine,n=18,gloss=True)
    ball(-.452,1.268,1.684,.083,.042,.084,'1a757a',12,8,True)
    ball(-.452,1.294,1.69,.059,.042,.059,'68f3ce',10,6,True)
    ball(-.442,1.266,1.488,.023,.021,.028,gold,9,6,True)

if MODEL=='dragon':
    dragon()
else:
    humanoid()
    if MODEL=='hero':
        champion()
    elif MODEL=='ranger':
        rogue()
    else:
        caster(MODEL=='healer')
result=build()
