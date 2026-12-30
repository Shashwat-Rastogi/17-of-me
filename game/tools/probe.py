import bpy,sys
Q=sys.argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=Q+'/universal-animation-library/Unreal-Godot/UAL1.glb')
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
for b in arm.data.bones:
    if not any(k in b.name for k in('index','middle','pinky','ring','thumb')): print(b.name,[round(x,3) for x in arm.matrix_world@b.head_local],[round(x,3) for x in arm.matrix_world@b.tail_local])
for o in bpy.data.objects:
    if o.type=='MESH': print(o.name,len(o.data.vertices),len(o.data.polygons),[tuple(round(x,2) for x in o.matrix_world@__import__('mathutils').Vector(c)) for c in o.bound_box], o.scale[:], [m.name for m in o.data.materials])
