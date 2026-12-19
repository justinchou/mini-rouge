"""在 Blender 后台创建八栋房屋的陈设。通过 Blender MCP 运行 build(项目根目录)。"""

import bpy
import bmesh
from math import pi, sin, cos, tau
from mathutils import Matrix, Vector

OAK, WALNUT, CHESTNUT, GOLD = 0xAE6942, 0x552E2D, 0x80402E, 0xF7B851
WHEAT, CREAM, EMERALD, RED, TEAL = 0xECA65A, 0xFFF5BD, 0x3F9D77, 0xB84237, 0x246F77
BRICK, CLAY, IRON = 0xAF5137, 0xD77849, 0x3A3444


class Prop:
    """以游戏坐标建模，写入 Blender 的 Z 轴向上坐标系。"""
    def __init__(self, name, scene, materials):
        self.bm = bmesh.new()
        self.name = name
        self.scene = scene
        self.materials = materials
        self.colors = []

    def shape(self, paint, pos, rot, scale, op, bevel=0, **options):
        x, h, d = pos
        matrix = Matrix.Translation((x, -d, h))
        matrix @= Matrix.Rotation(rot, 4, 'Y')
        matrix @= Matrix.Diagonal(Vector((*scale, 1)))
        piece = bmesh.new()
        op(piece, matrix=matrix, **options)
        if bevel:
            bmesh.ops.bevel(piece, geom=list(piece.edges), offset=bevel, segments=1, affect='EDGES', clamp_overlap=True)
        if paint not in self.colors:
            self.colors.append(paint)
        verts = {v: self.bm.verts.new(v.co) for v in piece.verts}
        for f in piece.faces:
            face = self.bm.faces.new([verts[v] for v in f.verts])
            face.material_index = self.colors.index(paint)
        piece.free()

    def box(self, paint, x, h, d, w, height, depth, angle=0, bevel=0.017):
        self.shape(paint, (x,h,d), angle, (w,depth,height), bmesh.ops.create_cube, bevel, size=1)

    def ball(self, paint, x, h, d, w, height, depth):
        self.shape(paint,(x,h,d),0,(w,depth,height),bmesh.ops.create_icosphere,subdivisions=2,radius=1)

    def lathe(self, paint, x, h, d, base, top, height, n=14):
        self.shape(paint,(x,h,d),0,(1,1,1),bmesh.ops.create_cone,cap_ends=True,cap_tris=False,
                   segments=n,radius1=base,radius2=top,depth=height)

    def arch(self, paint, h, d, radius, width, depth, n=11):
        for j in range(n):
            a = pi * ((j+.5)/n - .5)
            self.box(paint if j % 2 else GOLD if paint == OAK else paint,
                     sin(a)*radius,h+cos(a)*radius,d,pi*radius/n*1.05,width,depth,a)

    def finish(self, at):
        mesh = bpy.data.meshes.new(self.name+'Mesh')
        for c in self.colors:
            if c not in self.materials:
                m = bpy.data.materials.new('Glaze %06X' % c)
                m.diffuse_color = tuple((((c >> shift) & 255)/255)**2.2 for shift in (16,8,0)) + (1,)
                m.roughness = .78
                m.use_nodes = True
                shader = next(node for node in m.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
                shader.inputs['Base Color'].default_value = m.diffuse_color
                shader.inputs['Roughness'].default_value = .78
                self.materials[c] = m
            mesh.materials.append(self.materials[c])
        self.bm.normal_update()
        self.bm.to_mesh(mesh)
        self.bm.free()
        ob = bpy.data.objects.new(self.name,mesh)
        self.scene.collection.objects.link(ob)
        ob.location = at
        return ob


def shop(p):
    for s in (-1,1):
        p.box(WALNUT,.64*s,.13,0,.28,.25,.79)
        p.box(OAK,.64*s,1.19,0,.16,2.12,.25)
        for h in (.38,1.66,2.04):
            p.box(GOLD,.64*s,h,0,.211,.094,.293)
        p.ball(GOLD,.64*s,2.31,0,.129,.17,.129)
    p.box(TEAL,0,1.34,0,1.18,1.93,.14)
    p.box(0x87D5CE,0,1.34,.083,1.01,1.71,.04)
    for x in (-.18,.07):
        p.box(CREAM,x,1.68,.11,.083,.76,.028,.63)
    for y in (.41,2.16):
        p.box(GOLD,0,y,.08,1.23,.126,.15)
    p.arch(OAK,2.12,.045,.55,.149,.18)
    p.ball(EMERALD,0,2.42,.09,.158,.203,.128)


def hearth(p,oven):
    p.box(IRON,0,.84,0,2.35,1.58,.76,bevel=.08)
    for s in (-1,1):
        for j in range(5):
            p.box(CLAY if (j+s)%3 else BRICK,s*.956,j*.228+.16,.249,.46,.218,.72,bevel=.032)
    p.box(WALNUT,0,.14,.41,2.63,.245,.94)
    for i in range(3):
        p.box(CHESTNUT,0,.34+.11*i,.63,.97,.125,.19,.3*(i-1))
    for i in range(7):
        p.ball(0xFFBF3A if i%2 else 0xFF692E,(i-3)*.158,.59,.46,.153,.14+(6-abs(i-3))*.07,.172)
    if oven:
        p.ball(BRICK,0,1.1,0,1.16,1.15,.83)
        p.ball(IRON,0,1.1,.59,.75,.74,.231)
        p.arch(CLAY,1.12,.72,.821,.27,.343,13)
        p.box(BRICK,.73,2.15,0,.5,.86,.57)
        p.box(CLAY,.73,2.54,0,.654,.17,.63)
        p.box(CHESTNUT,0,.98,.815,1.61,.11,.646)
        for x in (-.456,0,.456):
            p.ball(WHEAT,x,1.14,.896,.21,.151,.315)
            for z in (.793,.942):
                p.box(CREAM,x,1.273,z,.239,.028,.062)
    else:
        p.box(CLAY,0,1.31,.14,2.22,.55,.71)
        p.box(OAK,0,1.66,.11,2.67,.176,.994)
        p.box(CHESTNUT,0,2.12,0,1.78,.798,.68)
        p.box(GOLD,0,2.16,.36,.41,.41,.09,.785)
        for x in (-.78,.78):
            p.lathe(CREAM,x,1.936,.31,.087,.087,.4)
            p.ball(GOLD,x,2.175,.31,.062,.101,.062)


def elder(p):
    for x in (-1,1):
        for z in (-.48,.48):
            p.box(WALNUT,x,.458,z,.186,.96,.18)
            p.box(GOLD,x,.184,z,.217,.089,.201)
    p.box(CHESTNUT,0,.891,0,2.33,.23,1.29)
    p.box(OAK,0,1,0,2.54,.135,1.51)
    p.box(CREAM,0,1.09,0,1.95,.04,1.25)
    for x in (-.92,.92):
        p.box(WHEAT,x,1.13,0,.16,.14,1.271,bevel=.05)
    for i in range(11):
        p.box(TEAL,.133*sin(i*.7),1.121,.112*(i-5),.124,.022,.14)
    for x,d in ((-.5,.255),(.43,.38),(.36,-.3)):
        p.box(RED,x,1.171,d,.19,.123,.17)
        p.lathe(RED,x,1.273,d,.17,0,.14,4)
    for j in range(8):
        p.lathe(EMERALD,-.52+.192*cos(tau*j/8),1.206,-.259+.153*sin(tau*j/8),.089,.002,.185,6)


def chime(p):
    p.box(WALNUT,0,1.275,0,1.172,2.53,.592)
    for h,w in ((.16,1.41),(.45,1.31),(1.76,1.246),(2.53,1.41)):
        p.box(OAK,0,h,0,w,.157,.726)
        p.box(GOLD,0,h+.079,0,w-.06,.032,.701)
    for s in (-1,1):
        p.box(CHESTNUT,s*.495,1.08,.323,.129,1.29,.098)
        p.ball(GOLD,s*.497,2.737,0,.075,.181,.092)
    p.ball(CHESTNUT,0,2.47,0,.626,.613,.354)
    p.ball(GOLD,0,2.184,.34,.497,.497,.09)
    p.ball(CREAM,0,2.184,.38,.422,.422,.076)
    for i in range(12):
        a = i*tau/12
        p.box(WALNUT,sin(a)*.341,2.184+.341*cos(a),.449,.052,.094,.04,a)
    for sign in (-1,1):
        p.box(IRON,.096*sign,2.276,.477,.063,.342,.04,.81*sign)


def post(p):
    p.box(CHESTNUT,0,1.21,0,2.82,2.38,.62)
    for i in range(4):
        for j in range(3):
            x,h = (i-1.5)*.665,1+j*.499
            p.box(WALNUT,x,h,.326,.585,.427,.053)
            if (j+i)%3:
                p.box(CREAM,x,h,.406,.42,.263,.042, (i-j)*.086)
                p.ball(RED,x,h,.43,.059,.052,.038)
            p.box(GOLD,x,h-.181,.413,.307,.044,.056)
    p.box(OAK,0,.59,.33,2.94,.149,.96)
    p.box(OAK,0,2.416,0,2.97,.176,.79)


def machine(p):
    # 轴心即模型局部原点，Three.js 依据存档中的格数旋转。
    for i in range(32):
        a = i*tau/32
        p.box(CHESTNUT,sin(a),cos(a),0,.235,.139,.34,a)
        if i%2 == 0:
            p.box(GOLD,1.085*sin(a),1.085*cos(a),0,.162,.171,.246,a)
        if i%4 == 0:
            p.box(CREAM if i==0 else OAK,.514*sin(a),.514*cos(a),0,.122,.979,.21,a)
            p.ball(GOLD,sin(a),cos(a),.185,.049,.049,.044)
    p.ball(IRON,0,0,0,.288,.288,.236)
    p.ball(GOLD,0,0,.218,.153,.153,.067)


def grain(p):
    for x,h,d in ((-.68,.76,-.265),(.69,.838,-.25),(0,.676,.217)):
        p.ball(0xDEB071,x,h*.73,d,.542,h*.81,.478)
        p.lathe(CREAM,x,h*1.513,d,.354,.191,.197)
        p.lathe(CHESTNUT,x,h*1.661,d,.202,.189,.101)
        p.lathe(0xF6DDA7,x,h*1.804,d,.168,.319,.177)
        p.ball(WHEAT,x,h*1.921,d,.254,.067,.254)
        p.box(TEAL,x,h*.86,d+.469,.25,.25,.026,.785)


def build(root):
    scene = bpy.data.scenes.new('Hearth and Home')
    bpy.context.window.scene = scene
    mats, objects = {}, []
    for i, (name, factory) in enumerate([
        ('shop',shop), ('baker',lambda p: hearth(p,True)), ('elder',elder),
        ('chime',chime), ('inn',lambda p: hearth(p,False)), ('post',post),
        ('machine',machine), ('grain',grain)
    ]):
        p = Prop(name,scene,mats)
        factory(p)
        ob = p.finish(((i%4)*4,(i//4)*5,1.35 if name=='machine' else 0))
        objects.append(ob)
    bpy.context.view_layer.update()
    bpy.data.libraries.write(root+'/art/rooms.blend',{scene},fake_user=True,compress=True)
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(filepath=root+'/public/models/rooms.glb', use_selection=True,export_format='GLB',export_animations=False,export_yup=True)
    return {o.name: [len(o.data.polygons),list(o.dimensions)] for o in objects}
