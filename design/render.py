"""Original source for the studio product renders. Blender 4.3 or later."""
import bpy
import math
import random
import sys
from pathlib import Path
from mathutils import Vector

OUT = Path(sys.argv[sys.argv.index('--') + 1])
OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 32
scene.cycles.use_denoising = False
scene.render.threads_mode = 'FIXED'
scene.render.threads = 3
scene.render.resolution_x = 920
scene.render.resolution_y = 920
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.film_transparent = True
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = .14
scene.world.color = (.19, .19, .19)

def material(name, color, metal=0, rough=.35, texture=0, coat=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    surface = nodes.get('Principled BSDF')
    surface.inputs['Base Color'].default_value = (*color, 1)
    surface.inputs['Metallic'].default_value = metal
    surface.inputs['Roughness'].default_value = rough
    surface.inputs['Coat Weight'].default_value = coat
    if texture:
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 120
        noise.inputs['Detail'].default_value = 2
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = texture
        bump.inputs['Distance'].default_value = .018
        mat.node_tree.links.new(noise.outputs['Fac'], bump.inputs['Height'])
        mat.node_tree.links.new(bump.outputs['Normal'], surface.inputs['Normal'])
    return mat

titanium = material('Brushed natural titanium', (.39, .361, .324), .84, .26, .12)
steel = material('Brushed nickel shield', (.51, .49, .43), .82, .31, .12)
bright = material('Polished stainless edge', (.57, .54, .49), .9, .18)
alum = material('Bead blasted aluminium', (.43, .43, .44), .82, .39, .17)
carbon = material('Graphite pressure film', (.029, .028, .028), .22, .45, .15)
rubber = material('Milled rubber and seal', (.024, .023, .023), 0, .66, .18)
abs_black = material('Graphite moulded plastic', (.053, .051, .052), .15, .41, .15)
pack = material('Battery matte polymer foil', (.059, .058, .056), .35, .37, .1)
ink = material('Faint thermal transfer ink', (.30, .30, .28), .10, .45)
metal_dark = material('Anodised grey', (.16, .161, .169), .73, .31, .12)
gold = material('Gold contacts', (.54, .326, .093), .83, .25, .08)
copper = material('Lacquered copper', (.46, .205, .087), .72, .4, .11)
flex = material('Amber polyimide flex', (.19, .105, .042), .37, .4, .1)
pcb = material('Matte olive solder mask', (.051, .070, .048), .2, .5, .15)
ceramic = material('SMD ceramic', (.31, .253, .159), .11, .38)
solder = material('SnAgCu solder', (.31, .32, .33), .71, .3)
glass = material('AR optical glass', (.025, .049, .086), .55, .094, 0, .7)
glass2 = material('Coated inner optic', (.018, .025, .043), .34, .075, 0, .9)
face = material('Black glass bezel', (.012, .012, .014), .32, .14, 0, .44)
band = material('Mineral grey fluoroelastomer', (.29, .282, .248), .05, .6, .22)
rear_glass = material('Satin titanium colour glass', (.36, .35, .32), .25, .33, .10, .12)
white = material('White ceramic', (.66, .64, .58), .1, .32)

def finish(obj, material_, parent=None, bevel=0):
    obj.data.materials.append(material_)
    if parent:
        obj.parent = parent
    if bevel:
        mod = obj.modifiers.new('Machined edges', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        mod.limit_method = 'ANGLE'
        obj.modifiers.new('Weighted corners', 'WEIGHTED_NORMAL')
    return obj

def group(name, parent=None, position=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = position
    return obj

def profile(w, h, r):
    points = []
    for cx,cy,start in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(9):
            a = math.radians(start + i * 90 / 8)
            points.append((cx+r*math.cos(a), cy+r*math.sin(a)))
    return points

def plate(parent, name, xy, thickness, mat, position=(0,0,0), bevel=.017):
    n = len(xy)
    vertices = [(x,y,z) for z in (-thickness/2,thickness/2) for x,y in xy]
    faces = [tuple(reversed(range(n))), tuple(range(n,2*n))]
    faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = position
    return finish(obj, mat, parent, min(bevel,thickness*.46))

def box(parent, name, w, h, d, x=0, y=0, z=0, mat=carbon, bevel=.016, r=None):
    if r:
        return plate(parent,name,profile(w,h,r),d,mat,(x,y,z),bevel)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,y,z))
    obj = bpy.context.object
    obj.name = name
    for v in obj.data.vertices:
        v.co.x *= w
        v.co.y *= h
        v.co.z *= d
    return finish(obj,mat,parent,bevel)

def ring(parent,name,w,h,r,wall,depth,z,mat):
    inner = profile(w-2*wall,h-2*wall,r-wall)
    outer = profile(w,h,r)
    n = len(outer)
    vertices = [(x,y,a) for contour,a in [(outer,z-depth/2),(outer,z+depth/2),(inner,z-depth/2),(inner,z+depth/2)] for x,y in contour]
    faces=[]
    for i in range(n):
        j=(i+1)%n
        faces.extend([(i,j,j+n,i+n),(i+n,j+n,j+3*n,i+3*n),(j+2*n,i+2*n,i+3*n,j+3*n),(j,i,i+2*n,j+2*n)])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    return finish(obj,mat,parent,.012)

def cylinder(parent,name,r,d,x,y,z,mat,n=32,bevel=.012):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=d, location=(x,y,z))
    obj=bpy.context.object
    obj.name=name
    for p in obj.data.polygons:
        p.use_smooth=len(p.vertices)==4
    return finish(obj,mat,parent,bevel)

def text(parent, label, size, x, y, z, mat=ink):
    curve=bpy.data.curves.new(label,'FONT')
    curve.body=label
    curve.size=size
    obj=bpy.data.objects.new(label,curve)
    scene.collection.objects.link(obj)
    obj.location=(x,y,z)
    return finish(obj,mat,parent)

def screw(g,x,y,z):
    cylinder(g,'Threaded standoff',.125,.12,x,y,z,metal_dark,24,.009)
    cylinder(g,'Machined screw head',.084,.055,x,y,z+.077,steel,24,.007)
    for angle in (0, math.pi / 2):
        slot=box(g,'Recess',.11,.018,.005,x,y,z+.106,carbon,0)
        slot.rotation_euler.z=angle

def connector(g,x,y,z,width=.65):
    box(g,'Socket body',width,.23,.09,x,y,z,abs_black)
    box(g,'Shielded socket rim',width-.09,.16,.03,x,y,z+.05,steel,.006)
    box(g,'Socket cavity',width-.15,.092,.012,x,y,z+.069,carbon,.003)
    for i in range(11):
        box(g,'Connector pin',.014,.078,.013,x+(i-5)*(width-.17)/10,y,z+.081,gold,.002)

def opt(g, x,y,z,r, mat=steel):
    cylinder(g,'Lens barrel',r,.43,x,y,z,mat,64,.026)
    cylinder(g,'Lens shoulder',r*.92,.17,x,y,z+.235,carbon,64,.016)
    cylinder(g,'Retainer ring',r*.83,.066,x,y,z+.334,metal_dark,64,.012)
    cylinder(g,'Optical recess',r*.75,.058,x,y,z+.347,face,64,.014)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=16,radius=r*.63,location=(x,y,z+.337))
    obj=bpy.context.object
    obj.name='Convex anti-reflection optical element'
    for v in obj.data.vertices: v.co.z *= .22
    for p in obj.data.polygons: p.use_smooth=True
    finish(obj,glass,g)
    cylinder(g,'Entrance pupil',r*.29,.011,x,y,z+.436,glass2,40,.002)

def rear_cameras(g):
    shape=[(-1.63,-1.47),(-.39,-1.52),(-.32,-1.05),(.91,-1.07),(1.54,-.54),(1.63,.66),(1.28,1.08),(-.22,1.1),(-.42,1.66),(-1.37,1.65),(-1.63,1.34)]
    plate(g,'Stamped OIS assembly bracket',shape,.19,steel,bevel=.042)
    plate(g,'Optical assembly gasket',[(x*.93,y*.93) for x,y in shape],.15,carbon,(0,0,.13),.04)
    for x,y,r in [(-.86,.89,.62),(-.84,-.73,.63),(.61,.07,.68)]:
        opt(g,x,y,.36,r)
    for x,y in [(-1.4,1.34),(1.28,-.43),(-1.38,-1.23)]:
        screw(g,x,y,.13)
    for i,(x,y) in enumerate([(1.32,-.8),(.46,-1.03),(-.35,1.51)]):
        f=box(g,'Camera flex',.35,.76,.045,x,y,-.04,flex,.011,.05)
        f.rotation_euler.z=math.radians(22-i*27)
        connector(g,x,y-.3,0,.38)
    return g

def battery(g):
    shape=[(-2.10,-4.29),(2.09,-4.29),(2.24,-4.12),(2.24,2.38),(.65,2.38),(.52,2.54),(.52,3.98),(.34,4.14),(-2.10,4.14),(-2.27,3.97),(-2.27,-4.13)]
    plate(g,'Thermally sealed L-shaped cell',shape,.43,carbon,bevel=.105)
    plate(g,'Polymer pouch face',[(x*.963,y*.977) for x,y in shape],.42,pack,(0,0,.08),.10)
    plate(g,'Peripheral foil seam',[(x*.985,y*.984) for x,y in shape],.033,metal_dark,(0,0,-.18),.014)
    box(g,'Cell flex stem',.24,.79,.05,1.18,2.67,.08,flex,.016,.06)
    connector(g,1.27,3.03,.095,.46)
    for i in range(9):
        box(g,'Foil terminal lead',.016,.31,.014,1.11+i*.020,2.65,.115,gold,.002)
    text(g,'Rechargeable Li-ion Battery',.163,-1.7,-1.21,.294)
    text(g,'3.87 V     12.70 Wh',.119,-1.7,-1.51,.294)
    text(g,'Do not disassemble or puncture.',.087,-1.7,-1.78,.295)
    text(g,'Li-ion',.23,-1.7,-2.36,.294)
    text(g,'A3011       3274 mAh',.10,-1.7,-2.69,.294)
    rng=random.Random(15)
    for i in range(35):
        box(g,'Cell batch barcode',rng.uniform(.009,.028),.22,.005,-1.7+i*.037,-3.15,.294,ink,0)
    return g

def logic(g):
    shape=[(-.83,-3.09),(.60,-3.09),(.99,-2.72),(.99,-1.18),(.74,-.99),(.74,.37),(1.08,.72),(1.08,2.75),(.72,3.13),(-.95,3.13),(-1.12,2.86),(-1.12,1.46),(-.81,1.22),(-.81,.50),(-1.03,.27),(-1.03,-2.78)]
    plate(g,'Low profile stacked PCB',shape,.20,pcb,bevel=.016)
    plate(g,'Interposer edge plating',[(x*.993,y*.993) for x,y in shape],.057,gold,(0,0,-.078),.008)
    plate(g,'Back stack',[(x*.972,y*.988) for x,y in shape],.11,pcb,(0,0,-.17),.014)
    chips=[(-.37,2.41,1.22,1.00),(-.19,1.20,1.31,1.14),(-.03,-.01,1.01,1.09),(-.08,-1.15,1.50,.88),(-.19,-2.32,1.38,.88)]
    for i,(x,y,w,h) in enumerate(chips):
        box(g,'Soldered EMI can seam',w+.046,h+.043,.16,x,y,.15,steel,.016,.06)
        box(g,'EMI lid' if i!=1 else 'SoC package',w,h,.075,x,y,.24,steel if i!=1 else metal_dark,.02,.05)
        text(g,('A17 PRO' if i==1 else f'G3{i}  37A'),.10,x-w*.31,y-h*.09,.279,carbon if i!=1 else ink)
    rng=random.Random(78)
    for i in range(125):
        y=rng.uniform(-2.84,2.91)
        x=rng.choice([-.97,.79]) + rng.uniform(-.1,.10)
        if abs(x)>.87 and abs(y)<.76:
            x*=.75
        box(g,'Discrete component',.087,.049,.043,x,y,.13,rng.choice([ceramic,solder,abs_black,gold]),.004)
        if i%3==0:
            box(g,'Discrete termination',.015,.05,.024,x+.044,y,.15,solder,.002)
    for x,y in [(-.83,2.86),(.78,-2.70),(-.76,-2.92)]:
        screw(g,x,y,.092)
    for y in (.63,-1.71):
        connector(g,.33,y,.144)
    return g

def phone_body(g):
    box(g,'Rear enclosure',7.05,14.64,.25,0,0,-.25,rear_glass,.07,.97)
    ring(g,'Titanium outer chassis',7.06,14.66,1.02,.16,.67,.06,titanium)
    ring(g,'Inner bonding ledge',6.73,14.31,.84,.105,.17,.33,carbon)
    ring(g,'Inner rail',6.70,14.25,.84,.090,.27,.112,metal_dark)
    box(g,'Aluminium structural plate',6.56,14.05,.11,0,0,-.075,alum,.043,.74)
    cylinder(g,'Recessed graphite heat spreader',2.45,.04,-.10,-.63,.004,carbon,100,.019)
    box(g,'Battery release channels',2.95,.26,.047,-.01,-3.93,.042,rubber,.014,.12)
    box(g,'Battery release channels',2.67,.20,.045,-.01,-1.13,.052,rubber,.014,.085)
    for x,y,w,h in [(-2.87,-1.5,.20,4.14),(2.93,1.08,.22,6.64),(2.56,4.83,.57,1.54),(-2.68,-4.43,.67,.40)]:
        box(g,'Pressure fitted reinforcement',w,h,.09,x,y,.095,metal_dark,.021,.065)
    wire_anchor=[(2.78,4.62),(2.86,3.98),(2.79,1.28),(2.85,-1.24),(2.70,-2.62),(2.66,-4.42),(2.12,-4.91)]
    for offset,material_ in ((0,carbon),(.095,copper)):
        wire=bpy.data.curves.new('Coaxial signals','CURVE')
        wire.dimensions='3D'
        wire.bevel_depth=.025
        wire.bevel_resolution=2
        spline=wire.splines.new('POLY')
        spline.points.add(len(wire_anchor)-1)
        for node,(x,y) in zip(spline.points,wire_anchor):
            node.co=(x+offset,y,.163,1)
        lead=bpy.data.objects.new('Coaxial antenna lead',wire)
        scene.collection.objects.link(lead)
        finish(lead,material_,g)
    for x,y in [(2.81,3.67),(2.74,-2.54),(-2.66,-4.43),(-2.77,3.31)]:
        box(g,'Grounding clip',.22,.175,.064,x,y,.175,steel,.016,.045)

    plate(g,'Upper support platform',[(-3.17,6.32),(-2.81,6.82),(2.24,6.82),(2.72,6.42),(2.72,4.64),(1.89,4.27),(1.89,3.93),(-2.79,3.93),(-3.17,4.36)],.12,metal_dark,(0,0,.084),.041)
    for x,y,r in [(-2.38,5.86,.59),(-2.34,4.45,.61),(-1.03,5.12,.62)]:
        cylinder(g,'Camera well seating rim',r+.08,.087,x,y,.18,steel,58,.022)
        cylinder(g,'Empty camera well',r,.090,x,y,.204,carbon,58,.021)
    box(g,'Speaker and charging shelf',5.96,1.39,.18,0,-5.95,.11,carbon,.032,.20)
    box(g,'Taptic engine support',2.42,.77,.14,-1.18,-5.72,.23,metal_dark,.024,.10)
    box(g,'USB C contact enclosure',1.25,.42,.13,.0,-6.47,.182,steel,.032,.13)
    connector(g,.0,-6.47,.253,.73)
    for x,y in [(-2.92,5.22),(-2.98,3.72),(2.64,6.29),(3.04,3.01),(-3.08,.92),(3.04,1.22),(3.03,-1.69),(-3.05,-3.85),(2.82,-4.27),(-2.60,-5.53),(2.65,-5.80),(-2.28,-6.65),(2.12,-6.65)]:
        screw(g,x,y,.12)
    for x in (-3.54,3.54):
        box(g,'Antenna isolation line',.025,.045,.58,x,5.54,.06,carbon,.008)
        box(g,'Antenna isolation line',.025,.045,.58,x,-5.25,.06,carbon,.008)
    for y,h in [(3.86,.44),(2.85,.89),(1.77,.89)]:
        box(g,'Titanium control',.11,h,.24,-3.55,y,.064,titanium,.025,.052)
    box(g,'Power key',.11,1.45,.25,3.55,2.79,.064,titanium,.025,.052)
    for x in (-1.88,-1.61,-1.34,-1.07,1.04,1.31,1.58,1.85):
        hole=cylinder(g,'Bottom grille',.068,.026,x,-7.321,.05,carbon,20,.003)
        hole.rotation_euler.x=math.pi/2
    slot=box(g,'External USB C opening',.78,.028,.239,0,-7.327,.04,carbon,.014)
    return g

def display_material(name,variant):
    mat = material(name,(.08,.077,.068),.38,.23,0,.52)
    nodes=mat.node_tree.nodes
    links=mat.node_tree.links
    surface=nodes.get('Principled BSDF')
    tex=nodes.new('ShaderNodeTexCoord')
    wave=nodes.new('ShaderNodeTexWave')
    wave.wave_type='RINGS'
    wave.rings_direction='Z'
    wave.wave_profile='SIN'
    wave.inputs['Scale'].default_value=.82 if variant==0 else 1.18
    wave.inputs['Distortion'].default_value=2.38 if variant==0 else 1.62
    wave.inputs['Detail Scale'].default_value=.88
    wave.inputs['Detail'].default_value=2.2
    adjust=nodes.new('ShaderNodeVectorMath')
    adjust.operation='SUBTRACT'
    adjust.inputs[1].default_value=(.39,.68,0) if variant==0 else (.51,.59,0)
    links.new(tex.outputs['Generated'],adjust.inputs[0])
    links.new(adjust.outputs['Vector'],wave.inputs['Vector'])
    ramp=nodes.new('ShaderNodeValToRGB')
    colors=[
        (0,(.014,.020,.034,1)),(.50,(.025,.041,.070,1)),(.76,(.064,.105,.15,1)),
        (.94,(.20,.31,.36,1)),(1,(.37,.48,.53,1)),
    ] if variant==0 else [
        (0,(.048,.053,.058,1)),(.42,(.13,.147,.162,1)),(.72,(.33,.38,.43,1)),
        (.93,(.46,.53,.58,1)),(1,(.68,.74,.77,1)),
    ]
    ramp.color_ramp.elements.remove(ramp.color_ramp.elements[-1])
    for i,(p,c) in enumerate(colors):
        element=ramp.color_ramp.elements[0] if not i else ramp.color_ramp.elements.new(p)
        element.position=p
        element.color=c
    links.new(wave.outputs['Color'],ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'],surface.inputs['Base Color'])
    links.new(ramp.outputs['Color'],surface.inputs['Emission Color'])
    surface.inputs['Emission Strength'].default_value=.34 if variant==0 else .49
    return mat

oled=display_material('Original slate OLED wallpaper',0)
lcd=display_material('Original slate LCD wallpaper',1)

def display(g):
    box(g,'Stainless OLED backing',6.99,14.54,.157,0,0,0,steel,.044,1.0)
    box(g,'Graphite laminated edge',6.98,14.54,.135,0,0,.096,face,.041,1.0)
    box(g,'OLED front glass',6.70,14.26,.081,0,0,.174,oled,.028,.89)
    box(g,'Sensor island',1.99,.53,.024,0,6.65,.224,face,.008,.258)
    cylinder(g,'Front sensor',.09,.012,.67,6.64,.244,glass,32,.003)
    box(g,'Bottom edge seal',1.31,.13,.024,.11,-7.13,-.126,carbon,.007,.060)
    poly=[(-2.38,-1.69),(-2.38,-.88),(-2.04,-.63),(-1.92,-.55),(-1.92,-1.09),(-2.10,-1.30),(-2.10,-1.69)]
    plate(g,'Display flex trailing behind glass',poly,.062,flex,(-1.40,0,-.129),.014)
    connector(g,-3.66,-1.70,-.12,.41)
    return g

def product_phone(g):
    box(g,'Natural titanium phone',7.06,14.66,.81,0,0,0,titanium,.09,1.02)
    box(g,'Satin back glass',6.83,14.43,.133,0,0,.421,rear_glass,.055,.92)
    box(g,'Raised rear camera island',3.31,3.52,.23,-1.54,4.97,.55,rear_glass,.08,.54)
    for x,y,r in [(-2.23,5.78,.68),(-2.23,4.11,.68),(-.9,4.94,.69)]:
        opt(g,x,y,.83,r,titanium)
    cylinder(g,'Dual tone flash',.245,.04,-.86,5.94,.697,white,36,.009)
    cylinder(g,'Depth sensor',.23,.04,-.80,3.99,.697,face,36,.009)
    return g

def laptop(g):
    box(g,'Milled laptop enclosure',15.0,10.36,.32,0,-2.0,0,alum,.078,.38)
    box(g,'Top case',14.82,10.20,.12,0,-2.0,.185,alum,.047,.35)
    box(g,'Trackpad bevel',5.60,3.14,.027,0,-4.96,.257,metal_dark,.010,.20)
    box(g,'Glass trackpad',5.53,3.07,.025,0,-4.96,.271,alum,.009,.18)
    box(g,'Keyboard recess',12.22,4.67,.024,0,-.58,.26,metal_dark,.009,.27)
    for row in range(5):
        widths=[.72]*14 if row<4 else [.76,.77,.78,.85,4.3,.85,.76,.72,.72,.66]
        width_all=sum(widths)+.13*(len(widths)-1)
        x=-width_all/2
        for i,w in enumerate(widths):
            y=1.21-row*.91
            box(g,'Scissor switch key',w,.57,.103,x+w/2,y,.336,face,.020,.10)
            if row!=4 and (i+row)%3!=0:
                text(g,chr(65+(i+row*13)%26),.125,x+w/2-.055,y-.022,.389,ink)
            x+=w+.13
    lid=group('Display hinge',g,(0,3.05,.20))
    lid.rotation_euler.x=1.05
    box(lid,'Thin aluminium laptop lid',15.,9.85,.235,0,4.915,0,alum,.068,.36)
    box(lid,'Display cover glass',14.75,9.60,.075,0,4.94,.159,face,.028,.30)
    box(lid,'Laptop display',14.38,9.04,.030,0,5.02,.205,lcd,.011,.22)
    box(lid,'Webcam notch',1.07,.28,.020,0,9.48,.228,face,.008,.072)
    return g

def tablet(g):
    box(g,'Thin tablet aluminium',10.7,14.5,.42,0,0,0,alum,.07,.62)
    box(g,'Tablet bezel',10.56,14.35,.115,0,0,.252,face,.042,.56)
    box(g,'Tablet liquid crystal',9.95,13.69,.055,0,0,.329,lcd,.019,.41)
    cylinder(g,'Tablet front camera',.067,.014,0,7.011,.32,glass,32,.003)
    sibling=group('Second tablet',g,(1.93,.85,-.83))
    sibling.rotation_euler.z=math.radians(9)
    box(sibling,'Tablet back',10.71,14.5,.41,0,0,0,metal_dark,.062,.64)
    box(sibling,'Tablet camera housing',1.65,1.63,.165,4.00,6.00,.24,metal_dark,.05,.27)
    opt(sibling,4.,6.,.40,.40,metal_dark)
    return g

def watch(g):
    for y in (-4.2,4.2):
        box(g,'Soft watch strap',2.62,5.65,.35,0,y,-.39,band,.15,.65)
        for i in range(12):
            box(g,'Strap texture rib',2.38,.036,.027,0,y+(i-5.5)*.37,-.20,band,.012,.017)
    for i in range(4):
        box(g,'Adjustment slot',.61,.14,.025,0,-3.48-i*.525,-.19,carbon,.011,.066)
    box(g,'Watch case',3.88,4.55,.85,0,0,0,titanium,.125,.92)
    box(g,'Curved cover glass',3.76,4.44,.283,0,0,.499,face,.105,.862)
    box(g,'Watch display',3.34,4.02,.056,0,0,.654,face,.024,.723)
    crown=cylinder(g,'Milled digital crown',.385,.37,2.02,.79,.05,titanium,64,.039)
    crown.rotation_euler.y=math.pi/2
    for angle in range(0,360,10):
        a=math.radians(angle)
        d=box(g,'Crown knurl',.26,.024,.029,2.02,.79+.369*math.cos(a),.05+.369*math.sin(a),metal_dark,.008)
        d.rotation_euler.x=a
    for theta in range(0,360,30):
        a=math.radians(theta)
        tick=box(g,'Dial graduation',.041,.16,.009,1.26*math.sin(a),1.26*math.cos(a),.686,ink,.004)
        tick.rotation_euler.z=-a
    for theta,w,h in [(-44,.071,1.12),(46,.062,.92)]:
        a=math.radians(theta)
        hand=box(g,'Dial hand',w,h,.018,-math.sin(a)*h*.38,math.cos(a)*h*.38,.7,white,.006)
        hand.rotation_euler.z=a
    cylinder(g,'Hand pin',.081,.018,0,0,.719,white,32,.006)
    return g

def usb(g):
    box(g,'Charging dock flex foundation',4.65,.77,.081,0,0,0,flex,.037,.27)
    box(g,'Flex ribbon',.41,1.96,.052,1.48,.95,.024,flex,.016,.14)
    box(g,'USB C housing',1.98,.86,.54,-.48,-.10,.145,steel,.058,.23)
    box(g,'Receptacle end plate',1.77,.14,.42,-.48,-.52,.138,metal_dark,.035,.065)
    box(g,'Receptacle opening',1.42,.032,.20,-.48,-.6,.139,carbon,.014)
    box(g,'Receptacle tongue',1.19,.13,.039,-.48,-.635,.128,flex,.013)
    for i in range(22):
        box(g,'USB pin',.020,.11,.015,-.99+i*.05,-.63,.147,gold,.002)
    connector(g,1.49,1.80,.067,.63)
    for x in [-2.0,1.86]:
        screw(g,x,-.057,.006)
    return g

def point(object_,target):
    object_.rotation_euler=(Vector(target)-object_.location).to_track_quat('-Z','Y').to_euler()

def light(name,location,power,size,size_y,color):
    bpy.ops.object.light_add(type='AREA',location=location)
    obj=bpy.context.object
    obj.name=name
    obj.data.energy=power
    obj.data.shape='RECTANGLE'
    obj.data.size=size
    obj.data.size_y=size_y
    obj.data.color=color
    point(obj,(0,0,0))

light('Large overhead softbox',(-7,1,14),2440,9,13,(1,.96,.89))
light('White side bounce',(9,-5,9),1730,6,12,(.82,.89,1))
light('Rim strip',(1,10,7),1660,11,3,(1,.93,.81))
light('Front diffuser',(-1,-10,11),620,8,7,(1,1,1))
bpy.ops.object.camera_add(location=(0,0,36))
camera=bpy.context.object
camera.data.type='ORTHO'
point(camera,(0,0,0))
scene.camera=camera

shots=[
    ('display',display,(22,-21,-17),16.7),
    ('battery',battery,(19,-16,-15),10.6),
    ('board',logic,(18,-14,-13),7.8),
    ('camera',rear_cameras,(24,-13,-13),5.1),
    ('body',phone_body,(24,-19,-16),16.8),
    ('port',usb,(31,-7,-13),6.1),
    ('phone-product',product_phone,(28,-20,-22),16.8),
    ('laptop-product',laptop,(-11,-11,11),19.6),
    ('tablet-product',tablet,(25,-13,-21),19.6),
    ('watch-product',watch,(29,-22,-26),15.9),
]
only=sys.argv[sys.argv.index('--')+2:]
for name,model,rot,scale in shots:
    if only and name not in only:
        continue
    existing=set(scene.objects)
    root=group(name)
    model(root)
    root.rotation_euler=[math.radians(v) for v in rot]
    camera.data.ortho_scale=scale
    scene.render.filepath=str(OUT / (name+'.png'))
    bpy.ops.render.render(write_still=True)
    for obj in list(scene.objects):
        if obj not in existing:
            bpy.data.objects.remove(obj,do_unlink=True)
