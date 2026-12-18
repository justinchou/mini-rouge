"""在独立后台 Blender MCP 中执行，传入要制作的角色代号 MODEL。"""
import bpy
import bmesh
from math import sin, cos, pi, tau, exp, sqrt, radians
from mathutils import Vector
from pathlib import Path

assert bpy.app.background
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

def surf(rows,c,gloss=False,closed=True):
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
    for j in range(len(rows)-1):
        for k in range(n):
            a=idx+j*n+k
            b=idx+j*n+(k+1)%n
            fs.append((a,b,b+n,a+n))
            ms.append(int(gloss))
    if closed:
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
    last=Vector(axis) if axis else None
    for j,p in enumerate(pp):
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
    surf(rows,c,gloss)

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
        sweep([(x,0,.59,.103),(.124*s,0,.429,.102),(.133*s,.012,.267,.071)],'402b38',12)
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
    bone='Arm.R'
    def blade(z,w):
        return (-.333-z*.44,.18+z*.93,.667+z*.64,w)
    sweep([blade(-.137,.022),blade(.117,.022)],leather)
    ball(*blade(-.145,.04),.04,.04,gold,10,6,True)
    sweep([blade(.105,.052),blade(.156,.066),blade(.61,.042),blade(.713,.001)],'c7e2ed',4,True,.43)
    x,y,z,_=blade(.129,0)
    line((x-.128,y-.045,z),(x+.128,y+.045,z),.023,gold,8,True)
    ball(x,y,z,.049,.049,.049,gold,10,6,True)
    bone='Arm.L'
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

def pose(name,p,k):
    a,b=sin(tau*p),cos(tau*p)
    x=y=z=h=0
    sign=1 if k.endswith('.R') else -1
    if name=='Walk':
        if k=='Root': h=.035*a*a
        if k=='Torso': x=-5; y=6*a
        if k=='Head': x=4; y=-3*a
        if k.startswith('Leg.'): x=30*a*sign-5
        if k.startswith('Boot.'): x=max(0,b*sign)*37
        if k.startswith('Arm.'): x=-17*a*sign
        if k=='Cape': x=14+6*b
    elif name=='Attack':
        strike=sin(pi*p)**2
        wind=sin(tau*p)*strike
        if k=='Torso': y=-42*wind; x=-13*strike
        if k=='Head': y=22*wind; x=9*strike
        if k=='Arm.R': x=-54*strike-70*wind; y=14*wind
        if k=='Arm.L': x=-19*strike
        if k=='Cape': x=25*strike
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
    for name,length in [('Idle',60),('Walk',20),('Attack',24)]:
        action=bpy.data.actions.new(name)
        ad.action=action
        for k in bones:
            j=rig.pose.bones[k]
            j.rotation_mode='XYZ'
            for t in range(0,length+1,2):
                x,y,z,h=pose(name,t/length,k)
                j.rotation_euler=(radians(x),radians(y),radians(z))
                j.location=(0,h,0)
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
    bpy.ops.export_scene.gltf(filepath=str(filepath),export_format='GLB',export_animation_mode='NLA_TRACKS',export_normals=True,export_vertex_color='MATERIAL',export_optimize_animation_size=True,export_force_sampling=True)
    import struct,json
    with filepath.open('rb') as f:
        f.seek(12)
        length,=struct.unpack('<I',f.read(4))
        f.read(4)
        doc=json.loads(f.read(length))
    return {'bytes':filepath.stat().st_size,'animations':[a['name'] for a in doc.get('animations',[])],'skinCount':len(doc.get('skins',[])),'meshes':[m['name'] for m in doc['meshes']],'materials':len(doc['materials']),'triangles':sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives'])}
