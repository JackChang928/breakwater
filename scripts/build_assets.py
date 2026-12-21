"""Build a rigid, animated Kestrel in Blender 4.5 LTS from the original design GLB.

Run with npm run blender. The default build replaces Kestrel.generated.blend.
Save hand-edited copies under a different name. Open a saved file and run with --export-only to publish manual edits.
"""

import math
import os
from pathlib import Path
import sys
from collections import defaultdict

import bpy
from mathutils import Vector, Euler

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "art/models/Kestrel.glb"
BLEND = ROOT / "art/source/Kestrel.generated.blend"
OUTPUT = ROOT / "public/assets/Kestrel.glb"
FPS = 30


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_start = 0
    scene.frame_end = 60
    bpy.ops.import_scene.gltf(filepath=str(SOURCE), merge_vertices=False)
    original = list(scene.objects)
    for obj in original:
        if obj.name in ("leftArm", "rightArm", "leftLeg", "rightLeg"):
            obj.rotation_quaternion.identity()
    bpy.context.view_layer.update()
    pivots = {
        obj.name: (
            obj.parent.name if obj.parent else None,
            obj.matrix_world.translation.copy(),
        )
        for obj in original
        if obj.type == "EMPTY"
    }
    for side, suffix in [("left", "L"), ("right", "R")]:
        arm, knee = side + "Arm", "knee" + suffix
        pivots["elbow" + suffix] = (arm, pivots[arm][1] + Vector((0, 0, -1)))
        pivots["ankle" + suffix] = (knee, pivots[knee][1] + Vector((0, -0.12, -0.97)))
    pivots["weaponMount"] = ("elbowR", pivots["weaponMount"][1])
    pivots["muzzle"] = ("weaponMount", pivots["muzzle"][1] + Vector((0.1, 0, 0)))

    # The original Forge emits consecutive, unindexed triangles per part.
    # Split only at part boundaries. Reject a changed layout before binding.
    vertices, triangles, colors = [], [], []
    groups = defaultdict(list)
    indices = {}

    def vertex(point, color, bone):
        key = (bone, tuple(round(x, 5) for x in point), tuple(color))
        if key not in indices:
            indices[key] = len(vertices)
            groups[bone].append(len(vertices))
            vertices.append(point)
            colors.append(color)
        return indices[key]

    for obj in original:
        if obj.type != "MESH" or obj.parent.name.startswith("thruster"):
            continue  # flame meshes are animated by the renderer
        parent, mesh = obj.parent.name, obj.data
        expected = {"leftArm": 1332, "rightArm": 2232, "kneeL": 1512, "kneeR": 1512}
        if parent in expected and len(mesh.vertices) != expected[parent]:
            raise ValueError("Update rigid groups for " + parent)
        attr = mesh.color_attributes["Color"]
        for face in mesh.polygons:
            bone = parent
            if parent.endswith("Arm") and face.index >= 324:
                bone = "elbowL" if parent == "leftArm" else "elbowR"
                if face.index >= 444:
                    bone = "weaponMount"
            if parent.startswith("knee") and face.index >= 372:
                bone = "ankle" + parent[-1]
            corners = []
            for loop in face.loop_indices:
                i = mesh.loops[loop].vertex_index
                color = attr.data[i if attr.domain == "POINT" else loop].color[:]
                corners.append(
                    vertex(obj.matrix_world @ mesh.vertices[i].co, color, bone)
                )
            triangles.append(corners)

    # Layered, recessed afterburner rings and radial ceramic vanes.
    for sign in (-1, 1):
        name = "thrusterL" if sign < 0 else "thrusterR"
        center = pivots[name][1]
        rot = Euler((1.97, 0, 0)).to_matrix()
        for j in range(20):

            def rim(k, radius, depth, color):
                t = math.tau * k / 20
                pos = center + rot @ Vector(
                    (math.cos(t) * radius, math.sin(t) * radius, depth)
                )
                return vertex(pos, (*color, 1), name)

            for r1, z1, r2, z2, color in [
                (
                    0.44,
                    -0.26,
                    0.387,
                    0.08,
                    (0.09, 0.13, 0.17) if j % 2 else (0.21, 0.25, 0.29),
                ),
                (0.387, 0.08, 0.295, 0.085, (0.038, 0.052, 0.068)),
                (0.295, 0.085, 0.245, -0.01, (0.04, 0.86, 0.96)),
            ]:
                a, b = rim(j, r1, z1, color), rim(j + 1, r1, z1, color)
                c, d = rim(j + 1, r2, z2, color), rim(j, r2, z2, color)
                triangles.extend([(a, b, c), (a, c, d)])
    for obj in original:
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.ops.outliner.orphans_purge(do_recursive=True)

    data = bpy.data.armatures.new("Kestrel")
    rig = bpy.data.objects.new("Kestrel", data)
    scene.collection.objects.link(rig)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (_, origin) in pivots.items():
        bone = data.edit_bones.new(name)
        bone.head = origin
        bone.tail = origin + Vector((0, 0.42, 0))
    for name, (parent, _) in pivots.items():
        if parent:
            data.edit_bones[name].parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    data.display_type = "STICK"

    geo = bpy.data.meshes.new("Kestrel armor")
    geo.from_pydata(vertices, [], triangles)
    geo.update()
    paint = geo.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
    for i, color in enumerate(colors):
        paint.data[i].color = color
    geo.color_attributes.active_color = paint
    material = bpy.data.materials.new("Cold enamel")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Metallic"].default_value = 0.25
    shader.inputs["Roughness"].default_value = 0.46
    rgb = material.node_tree.nodes.new("ShaderNodeVertexColor")
    rgb.layer_name = "Color"
    material.node_tree.links.new(rgb.outputs["Color"], shader.inputs["Base Color"])
    geo.materials.append(material)
    armor = bpy.data.objects.new("Armor", geo)
    scene.collection.objects.link(armor)
    armor.parent = rig
    for name, members in groups.items():
        armor.vertex_groups.new(name=name).add(members, 1, "REPLACE")
    armor.modifiers.new("Rigid plates", "ARMATURE").object = rig
    animate(rig)
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_location = (0, 0, 2.8)
            area.spaces.active.region_3d.view_distance = 10
            area.spaces.active.shading.color_type = "VERTEX"
    BLEND.parent.mkdir(exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), compress=True)


def animate(rig):
    anim = rig.animation_data_create()
    bones = rig.pose.bones

    def clip(name, rows):
        anim.action = bpy.data.actions.new(name)
        anim.action.use_fake_user = True
        for frame, pose in rows:
            for key, value in pose.items():
                bone = bones[key]
                if key == "pelvis":
                    bone.location = (0, 0, value)
                    field = "location"
                else:
                    # Pose tables are in game axes (Y up, forward -Z).
                    pitch, yaw, roll = value
                    bone.rotation_quaternion = Euler(
                        (pitch, -roll, yaw), "XYZ"
                    ).to_quaternion()
                    field = "rotation_quaternion"
                bone.keyframe_insert(data_path=field, frame=frame, group=key)
        anim.action = None
        for b in bones:
            b.matrix_basis.identity()

    def lower(drop=0, thigh=0.17, knee=-0.31, spread=0.135):
        pose = {"pelvis": -0.047 - drop}
        for side, suffix, sign in [("left", "L", -1), ("right", "R", 1)]:
            pose[side + "Leg"] = (thigh, 0, spread * sign)
            pose["knee" + suffix] = (knee, 0, 0)
            pose["ankle" + suffix] = (-thigh - knee, 0, -spread * sign)
        return pose

    clip("stance", [(0, lower()), (30, lower(0.016, 0.19, -0.35)), (60, lower())])
    for name, lateral in [("walk", False), ("strafe", True)]:
        keys = []
        for f in range(0, 25, 3):
            phase = f * math.tau / 24
            pose = lower(0.045 + 0.06 * math.sin(phase) ** 2)
            for side, suffix, sign in [("left", "L", -1), ("right", "R", 1)]:
                advance = math.cos(phase) * sign
                lift = max(0, math.sin(phase) * sign)
                shin = -0.38 - 0.67 * lift
                thigh = -0.5 * shin + (0 if lateral else 0.38 * advance)
                spread = 0.16 * sign + (0.26 * advance if lateral else 0)
                pose[side + "Leg"] = (thigh, 0, spread)
                pose["knee" + suffix] = (shin, 0, 0)
                pose["ankle" + suffix] = (-thigh - shin - 0.22 * lift, 0, -spread)
            keys.append((f, pose))
        clip(name, keys)
    clip(
        "boost",
        [
            (0, lower()),
            (3, lower(0.25, 0.48, -0.94)),
            (7, lower(0.03, -0.34, -0.49)),
            (18, lower(0, -0.21, -0.36)),
        ],
    )
    clip(
        "rise",
        [
            (0, lower(0.15, 0.45, -0.81)),
            (4, lower(0, -0.2, -0.29)),
            (15, lower(0.06, 0.54, -0.93)),
        ],
    )
    clip("fall", [(0, lower(0.06, 0.54, -0.93)), (14, lower(0.02, 0.27, -0.41, 0.21))])
    clip("land", [(0, lower()), (2, lower(0.36, 0.62, -1.13, 0.21)), (6, lower())])

    def upper(
        lean=-0.06,
        twist=0,
        roll=0,
        right=0.29,
        rifle=0.43,
        left=0.14,
        elbow=0.26,
        reach=0,
    ):
        return {
            "torso": (lean, twist, roll),
            "headSensor": (-lean * 0.66, -twist * 0.6, 0),
            "leftArm": (left, 0, -0.14 + reach),
            "rightArm": (right, 0, 0.11),
            "elbowL": (elbow, 0, 0),
            "elbowR": (rifle, 0, 0),
            "weaponMount": (max(0, 0.62 - lean - right - rifle), 0, 0),
        }

    clip(
        "idle", [(0, upper()), (30, upper(-0.03, left=0.18, right=0.32)), (60, upper())]
    )
    clip(
        "drive",
        [
            (0, upper()),
            (4, upper(-0.48, right=0.04, left=-0.5)),
            (16, upper(-0.33, right=0.18, left=-0.26)),
        ],
    )
    for name, ready, kick, end, weight in [
        ("fire", 4, 5, 12, 0.15),
        ("heavy", 10, 12, 27, 0.32),
    ]:
        clip(
            name,
            [
                (0, upper()),
                (ready - 2, upper(-weight, right=0.4, rifle=0.71)),
                (ready, upper(-0.09, right=0.52, rifle=0.82, left=0.5, elbow=0.74)),
                (
                    kick,
                    upper(weight, -0.13, right=0.19, rifle=1.11, left=0.39, elbow=0.91),
                ),
                (end - 3, upper(-0.1, right=0.45, rifle=0.68)),
                (end, upper()),
            ],
        )
    clip(
        "blade",
        [
            (0, upper()),
            (4, upper(-0.18, 0.85, 0.1, left=-0.48, reach=-0.65)),
            (7, upper(-0.36, -0.18, -0.1, left=1.97, elbow=0.08)),
            (11, upper(-0.28, -0.96, -0.19, left=1.29, reach=0.63)),
            (21, upper()),
        ],
    )
    clip(
        "combo",
        [
            (0, upper(-0.28, -0.96, -0.19, left=1.29, reach=0.63)),
            (5, upper(-0.16, -0.62, left=2.79, elbow=0.19)),
            (9, upper(-0.43, 0.27, left=1.56, elbow=0.07)),
            (13, upper(-0.4, 0.74, left=0.28, reach=-0.44)),
            (26, upper()),
        ],
    )
    clip(
        "guard",
        [
            (0, upper()),
            (3, upper(-0.23, -0.36, left=0.72, elbow=1.39, reach=0.52)),
            (12, upper(-0.19, -0.31, left=0.68, elbow=1.33, reach=0.51)),
        ],
    )
    clip(
        "hit",
        [
            (0, upper()),
            (2, upper(0.39, -0.23, 0.19, right=-0.19, left=-0.49)),
            (10, upper()),
        ],
    )
    clip(
        "destroy",
        [
            (0, upper()),
            (5, upper(0.28, roll=0.24)),
            (20, upper(-1.03, roll=-0.36, left=-0.3)),
        ],
    )
    anim.action = bpy.data.actions["idle"]
    bpy.context.scene.frame_set(0)


def export():
    OUTPUT.parent.mkdir(exist_ok=True)
    temp = OUTPUT.with_suffix(".tmp.glb")
    result = bpy.ops.export_scene.gltf(
        filepath=str(temp),
        export_format="GLB",
        export_animation_mode="ACTIONS",
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_optimize_animation_keep_anim_armature=False,
        export_anim_single_armature=True,
        export_skins=True,
        export_yup=True,
        export_cameras=False,
        export_lights=False,
    )
    if "FINISHED" not in result:
        raise RuntimeError("GLB export failed")
    os.replace(temp, OUTPUT)


if "--export-only" not in sys.argv:
    build()
export()
