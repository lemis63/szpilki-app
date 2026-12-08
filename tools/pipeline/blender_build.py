"""
Etap Blendera pipeline modeli 3D szpilki-app.

Uruchamiany przez tools/pipeline/run.ts:
    blender -b --factory-startup -P tools/pipeline/blender_build.py -- <job.json>

job.json (ścieżki absolutne, przygotowane przez run.ts):
{
  "import": {"scale": 0.001, "upAxis": "Z", "forwardAxis": "Y"},
  "center": "bounds" | "none",
  "meshes": [{"name": "humerus_R", "file": "...", "objects": [...] | null,
              "targetTriangles": 15000, "mirrorX": false}],
  "output": ".../raw.glb",
  "report": ".../report.json"
}

Dla każdego mesha: import → złączenie obiektów → skala do metrów → (lustro) → scalenie zdublowanych
wierzchołków → decymacja do targetTriangles → gładkie cieniowanie → nazwa → wspólny materiał "bone".
Na końcu: wyśrodkowanie całości i eksport GLB (Y-up, bez UV, bez kompresji — tę robi gltf-transform).
"""

import json
import os
import sys

import bmesh
import bpy
from mathutils import Vector


def log(msg):
    print(f"[blender_build] {msg}", flush=True)


def fail(msg):
    print(f"[blender_build] BŁĄD: {msg}", file=sys.stderr, flush=True)
    sys.exit(1)


def read_job():
    argv = sys.argv
    if "--" not in argv or len(argv) <= argv.index("--") + 1:
        fail("brak ścieżki do job.json po '--'")
    with open(argv[argv.index("--") + 1], encoding="utf-8") as f:
        return json.load(f)


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.collections):
        for item in list(block):
            if item.users == 0:
                block.remove(item)


def import_source(path, objects, imp):
    """Importuje plik i zwraca listę nowych obiektów typu MESH."""
    if not os.path.isfile(path):
        fail(f"brak pliku źródłowego: {path}")
    before = set(bpy.data.objects)
    ext = os.path.splitext(path)[1].lower()

    if ext == ".stl":
        bpy.ops.wm.stl_import(filepath=path, up_axis=imp["upAxis"], forward_axis=imp["forwardAxis"])
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=path, up_axis=imp["upAxis"], forward_axis=imp["forwardAxis"])
    elif ext in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=path)
    elif ext == ".blend":
        if not objects:
            fail(f"dla pliku .blend podaj source.objects ({path})")
        with bpy.data.libraries.load(path, link=False) as (data_from, data_to):
            missing = [n for n in objects if n not in data_from.objects]
            if missing:
                fail(f"w {os.path.basename(path)} brak obiektów: {missing}")
            data_to.objects = list(objects)
        keep = list(data_to.objects)
        # Z-Anatomy: obiekty podpięte pod obiekty-grupy (".g") — cała dociągnięta hierarchia trafia na chwilę do sceny,
        # żeby Blender policzył położenia w świecie; potem odpinamy wybrane obiekty i usuwamy resztę (rodzice, przekroje).
        for obj in [o for o in bpy.data.objects if o not in before]:
            if obj.name not in bpy.context.scene.collection.objects:
                bpy.context.scene.collection.objects.link(obj)
        bpy.context.view_layer.update()
        for obj in keep:
            mw = obj.matrix_world.copy()
            obj.parent = None
            obj.matrix_world = mw
        for o in [o for o in bpy.data.objects if o not in before and o not in keep]:
            bpy.data.objects.remove(o, do_unlink=True)
        # Modyfikatory (np. wygładzanie + pogrubienie więzadeł z kilku trójkątów) stosujemy — liczy się kształt końcowy.
        # Krzywe (naczynia, oskrzela w Z-Anatomy: krzywa + bevel) zamieniamy na mesh tak samo.
        for obj in keep:
            if (obj.type == "MESH" and obj.modifiers) or obj.type == "CURVE":
                select_only([obj])
                bpy.ops.object.convert(target="MESH")
    else:
        fail(f"nieobsługiwany format: {ext}")

    new = [o for o in bpy.data.objects if o not in before]
    if objects and ext != ".blend":
        keep = [o for o in new if o.name in objects]
        missing = sorted(set(objects) - {o.name for o in keep})
        if missing:
            fail(f"w {os.path.basename(path)} brak obiektów: {missing}")
        for o in new:
            if o not in keep:
                bpy.data.objects.remove(o, do_unlink=True)
        new = keep

    meshes = [o for o in new if o.type == "MESH"]
    for o in new:
        if o.type != "MESH" and o.name in bpy.data.objects:
            bpy.data.objects.remove(o, do_unlink=True)
    if not meshes:
        fail(f"{os.path.basename(path)}: nie znaleziono żadnego mesha")
    return meshes


def select_only(objs, active=None):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = active or objs[0]


def join(objs):
    if len(objs) == 1:
        return objs[0]
    select_only(objs)
    bpy.ops.object.join()
    return bpy.context.view_layer.objects.active


def triangle_count(obj):
    return sum(len(p.vertices) - 2 for p in obj.data.polygons)


def keep_half(obj, half):
    """Zostawia tylko rozłączne części siatki, których środek leży po stronie `half` ("-X"/"+X") płaszczyzny X=0."""
    select_only([obj])
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.separate(type="LOOSE")
    bpy.ops.object.mode_set(mode="OBJECT")
    parts = list(bpy.context.selected_objects)
    keep = []
    for part in parts:
        xs = [(part.matrix_world @ Vector(c)).x for c in part.bound_box]
        center = (min(xs) + max(xs)) / 2
        if (center < 0) == (half == "-X"):
            keep.append(part)
        else:
            bpy.data.objects.remove(part, do_unlink=True)
    if not keep:
        fail(f"po stronie {half} nie ma żadnej części siatki")
    log(f"half {half}: zostaje {len(keep)} z {len(parts)} części")
    return join(keep)


def process_mesh(spec, imp, material):
    objs = import_source(spec["file"], spec.get("objects"), imp)
    obj = join(objs)
    if spec.get("half"):
        obj = keep_half(obj, spec["half"])
    select_only([obj])

    # Zastosuj transformacje źródła (np. rodzic/skala z .glb), potem skalę do metrów i ewentualne lustro.
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    obj.scale = obj.scale * imp["scale"]
    if spec.get("mirrorX"):
        obj.scale.x *= -1
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    # Scalenie zdublowanych wierzchołków (STL ma osobne wierzchołki dla każdej ściany) + poprawa normalnych.
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()

    before = triangle_count(obj)
    target = spec["targetTriangles"]
    if before > target:
        mod = obj.modifiers.new("decimate", "DECIMATE")
        mod.decimate_type = "COLLAPSE"
        mod.ratio = target / before
        mod.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    levels = spec.get("subdivide") or 0
    if levels:
        mod = obj.modifiers.new("subdivide", "SUBSURF")
        mod.levels = levels
        mod.render_levels = levels
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.quads_convert_to_tris()
        bpy.ops.object.mode_set(mode="OBJECT")
    after = triangle_count(obj)

    bpy.ops.object.shade_smooth()
    obj.name = spec["name"]
    obj.data.name = spec["name"]
    obj.data.materials.clear()
    obj.data.materials.append(material)
    log(f"{spec['name']}: {before} → {after} trójkątów")
    return obj, {"name": spec["name"], "trianglesSource": before, "triangles": after}


def bake_ao(objs, soft, distance):
    """
    Okluzja otoczenia (Cycles) → atrybut koloru wierzchołków „AO” (eksport jako COLOR_0).
    Tkanki miękkie (mięśnie, więzadła) można chować przy szpilkach i w Atlasie, więc nie rzucają cienia na inne struktury:
    kości pieczemy razem (same kości), a każdą tkankę miękką osobno — z samą sobą i kośćmi.
    Inaczej mięsień głęboki po schowaniu powierzchownego byłby prawie czarny.
    """
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 64
    if scene.world is None:
        scene.world = bpy.data.worlds.new("World")
    scene.world.light_settings.distance = distance
    for o in objs:
        o.hide_render = False  # Z-Anatomy: część obiektów ma wyłączone renderowanie
        attr = o.data.color_attributes.new(name="AO", type="BYTE_COLOR", domain="POINT")
        o.data.color_attributes.active_color = attr
    bones = [o for o in objs if o.name not in soft]

    def bake(targets):
        visible = set(targets) | set(bones)
        for o in objs:
            o.hide_render = o not in visible
        select_only(targets)
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS", use_clear=True)

    if bones:
        bake(bones)
    for o in objs:
        if o.name in soft:
            bake([o])
    for o in objs:
        o.hide_render = False
    log(f"AO wypalone ({len(bones)} kości razem, {len(soft)} tkanek miękkich osobno; zasięg {distance} m)")


def center_all(objs):
    corners = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    lo = Vector((min(c.x for c in corners), min(c.y for c in corners), min(c.z for c in corners)))
    hi = Vector((max(c.x for c in corners), max(c.y for c in corners), max(c.z for c in corners)))
    offset = -(lo + hi) / 2
    for o in objs:
        o.location += offset
    select_only(objs)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    return [round(v, 4) for v in (hi - lo)]


def main():
    job = read_job()
    clear_scene()

    material = bpy.data.materials.new("bone")
    material.diffuse_color = (0.82, 0.76, 0.62, 1.0)
    if material.node_tree is not None:
        bsdf = next((n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf is not None:
            bsdf.inputs["Base Color"].default_value = (0.82, 0.76, 0.62, 1.0)
            bsdf.inputs["Roughness"].default_value = 0.8

    objs, stats = [], []
    for spec in job["meshes"]:
        obj, info = process_mesh(spec, job["import"], material)
        objs.append(obj)
        stats.append(info)

    size = center_all(objs) if job["center"] == "bounds" else None
    if job.get("bakeAO"):
        soft = {spec["name"] for spec in job["meshes"] if spec.get("soft")}
        bake_ao(objs, soft, job.get("aoDistance", 0.02))

    select_only(objs)
    extra = {"export_vertex_color": "ACTIVE"} if job.get("bakeAO") else {}
    bpy.ops.export_scene.gltf(
        **extra,
        filepath=job["output"],
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=False,
        export_normals=True,
        export_tangents=False,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        export_extras=False,
        export_animations=False,
        export_skins=False,
        export_morph=False,
        export_draco_mesh_compression_enable=False,
    )
    with open(job["report"], "w", encoding="utf-8") as f:
        json.dump({"meshes": stats, "sizeBlenderZUp": size}, f, indent=2)
    log(f"eksport: {job['output']}")


main()
