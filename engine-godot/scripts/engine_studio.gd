extends Node3D
var camera: Camera3D
var world: Node3D
var objects: Array[Node3D] = []
var selected: Node3D
var counter := 0
var list_box: VBoxContainer
var inspector: VBoxContainer
var status: Label

func _ready() -> void:
    _build_world()
    _build_ui()
    _add_object("Cube")
    _add_object("Tree")

func _build_world() -> void:
    var env_node := WorldEnvironment.new()
    var env := Environment.new()
    env.background_mode = Environment.BG_SKY
    var sky := Sky.new()
    var sky_mat := ProceduralSkyMaterial.new()
    sky_mat.sky_top_color = Color(0.08, 0.18, 0.30)
    sky_mat.sky_horizon_color = Color(0.55, 0.69, 0.78)
    sky.sky_material = sky_mat
    env.sky = sky
    env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
    env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
    env_node.environment = env
    add_child(env_node)
    var sun := DirectionalLight3D.new()
    sun.rotation_degrees = Vector3(-48, -30, 0)
    sun.light_energy = 1.25
    sun.shadow_enabled = true
    add_child(sun)
    world = Node3D.new()
    world.name = "WorldObjects"
    add_child(world)
    var floor := MeshInstance3D.new()
    var plane := PlaneMesh.new()
    plane.size = Vector2(80, 80)
    floor.mesh = plane
    var ground_mat := StandardMaterial3D.new()
    ground_mat.albedo_color = Color(0.16, 0.25, 0.19)
    ground_mat.roughness = 1.0
    floor.material_override = ground_mat
    floor.position.y = -0.08
    world.add_child(floor)
    var grid := MeshInstance3D.new()
    var mesh := ImmediateMesh.new()
    mesh.surface_begin(Mesh.PRIMITIVE_LINES)
    for i in range(-30, 31):
        mesh.surface_add_vertex(Vector3(i, 0.01, -30))
        mesh.surface_add_vertex(Vector3(i, 0.01, 30))
        mesh.surface_add_vertex(Vector3(-30, 0.01, i))
        mesh.surface_add_vertex(Vector3(30, 0.01, i))
    mesh.surface_end()
    grid.mesh = mesh
    var grid_mat := StandardMaterial3D.new()
    grid_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
    grid_mat.albedo_color = Color(0.22, 0.38, 0.48, 0.55)
    grid.material_override = grid_mat
    world.add_child(grid)
    camera = Camera3D.new()
    camera.position = Vector3(9, 8, 12)
    camera.look_at(Vector3.ZERO, Vector3.UP)
    camera.current = true
    add_child(camera)

func _panel_style(color: Color) -> StyleBoxFlat:
    var s := StyleBoxFlat.new()
    s.bg_color = color
    s.border_width_left = 1
    s.border_width_right = 1
    s.border_width_top = 1
    s.border_width_bottom = 1
    s.border_color = Color(0.13, 0.26, 0.38)
    s.corner_radius_top_left = 8
    s.corner_radius_top_right = 8
    s.corner_radius_bottom_left = 8
    s.corner_radius_bottom_right = 8
    s.content_margin_left = 8
    s.content_margin_right = 8
    s.content_margin_top = 7
    s.content_margin_bottom = 7
    return s

func _build_ui() -> void:
    var layer := CanvasLayer.new()
    add_child(layer)
    var root := Control.new()
    root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    layer.add_child(root)
    var top := PanelContainer.new()
    top.anchor_right = 1.0
    top.offset_bottom = 56
    top.add_theme_stylebox_override("panel", _panel_style(Color(0.035, 0.075, 0.12, 0.96)))
    root.add_child(top)
    var row := HBoxContainer.new()
    top.add_child(row)
    var title := Label.new()
    title.text = "WARWORLD ENGINE STUDIO"
    title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    title.add_theme_color_override("font_color", Color(0.48, 0.85, 1.0))
    row.add_child(title)
    _button(row, "+ Cube", func(): _add_object("Cube"))
    _button(row, "+ Sphere", func(): _add_object("Sphere"))
    _button(row, "+ Tree", func(): _add_object("Tree"))
    _button(row, "Save JSON", _save_scene)
    var left := PanelContainer.new()
    left.anchor_top = 0.09
    left.anchor_bottom = 0.92
    left.offset_left = 10
    left.offset_top = 4
    left.offset_right = 220
    left.add_theme_stylebox_override("panel", _panel_style(Color(0.035, 0.075, 0.12, 0.93)))
    root.add_child(left)
    var lv := VBoxContainer.new()
    left.add_child(lv)
    var lh := Label.new()
    lh.text = "SCÈNE / HIÉRARCHIE"
    lh.add_theme_color_override("font_color", Color(0.48, 0.85, 1.0))
    lv.add_child(lh)
    list_box = VBoxContainer.new()
    list_box.size_flags_vertical = Control.SIZE_EXPAND_FILL
    lv.add_child(list_box)
    var right := PanelContainer.new()
    right.anchor_left = 1.0
    right.anchor_top = 0.09
    right.anchor_bottom = 0.92
    right.offset_left = -220
    right.offset_top = 4
    right.offset_right = -10
    right.add_theme_stylebox_override("panel", _panel_style(Color(0.035, 0.075, 0.12, 0.93)))
    root.add_child(right)
    var rv := VBoxContainer.new()
    right.add_child(rv)
    var rh := Label.new()
    rh.text = "INSPECTEUR"
    rh.add_theme_color_override("font_color", Color(0.48, 0.85, 1.0))
    rv.add_child(rh)
    inspector = VBoxContainer.new()
    rv.add_child(inspector)
    var del := Button.new()
    del.text = "Supprimer l'objet"
    del.pressed.connect(_delete_selected)
    rv.add_child(del)
    status = Label.new()
    status.anchor_top = 1.0
    status.anchor_bottom = 1.0
    status.offset_left = 12
    status.offset_top = -27
    status.offset_bottom = -7
    status.text = "Molette : zoom · WASD : déplacer la caméra"
    status.add_theme_color_override("font_color", Color(0.72, 0.83, 0.92))
    root.add_child(status)
    _refresh_list()
    _refresh_inspector()

func _button(parent: HBoxContainer, text_value: String, action: Callable) -> void:
    var b := Button.new()
    b.text = text_value
    b.pressed.connect(action)
    parent.add_child(b)

func _add_object(kind: String) -> void:
    counter += 1
    var root := Node3D.new()
    root.name = "%s_%02d" % [kind, counter]
    var material := StandardMaterial3D.new()
    material.albedo_color = Color(0.22, 0.57, 0.78) if kind != "Tree" else Color(0.24, 0.68, 0.43)
    material.roughness = 0.68
    if kind == "Tree":
        var trunk := MeshInstance3D.new()
        var trunk_mesh := CylinderMesh.new()
        trunk_mesh.top_radius = 0.12
        trunk_mesh.bottom_radius = 0.2
        trunk_mesh.height = 1.8
        trunk.mesh = trunk_mesh
        var brown := StandardMaterial3D.new()
        brown.albedo_color = Color(0.31, 0.18, 0.09)
        trunk.material_override = brown
        trunk.position.y = 0.9
        root.add_child(trunk)
        var crown := MeshInstance3D.new()
        var crown_mesh := SphereMesh.new()
        crown_mesh.radius = 0.95
        crown_mesh.height = 1.9
        crown.mesh = crown_mesh
        crown.material_override = material
        crown.position.y = 2.2
        root.add_child(crown)
    else:
        var visual := MeshInstance3D.new()
        if kind == "Cube":
            var m := BoxMesh.new()
            m.size = Vector3.ONE * 1.4
            visual.mesh = m
        elif kind == "Sphere":
            var m := SphereMesh.new()
            m.radius = 0.8
            m.height = 1.6
            visual.mesh = m
        else:
            visual.mesh = CylinderMesh.new()
        visual.material_override = material
        root.add_child(visual)
    root.position = Vector3(randf_range(-3, 3), 0.0 if kind == "Tree" else 0.8, randf_range(-3, 3))
    world.add_child(root)
    objects.append(root)
    _select(root)

func _select(node: Node3D) -> void:
    selected = node
    _refresh_list()
    _refresh_inspector()

func _refresh_list() -> void:
    if list_box == null:
        return
    for child in list_box.get_children():
        child.queue_free()
    for node in objects:
        var b := Button.new()
        b.text = ("◆ " if node == selected else "◇ ") + node.name
        b.alignment = HORIZONTAL_ALIGNMENT_LEFT
        b.pressed.connect(func(): _select(node))
        list_box.add_child(b)

func _refresh_inspector() -> void:
    if inspector == null:
        return
    for child in inspector.get_children():
        child.queue_free()
    if selected == null:
        var empty := Label.new()
        empty.text = "Sélectionne un objet."
        inspector.add_child(empty)
        return
    var name_label := Label.new()
    name_label.text = selected.name
    inspector.add_child(name_label)
    _vector_editor("Position", selected.position, func(v): selected.position = v)
    _vector_editor("Rotation", selected.rotation_degrees, func(v): selected.rotation_degrees = v)
    _vector_editor("Échelle", selected.scale, func(v): selected.scale = v)

func _vector_editor(label_text: String, value: Vector3, setter: Callable) -> void:
    var label := Label.new()
    label.text = label_text
    inspector.add_child(label)
    var row := HBoxContainer.new()
    inspector.add_child(row)
    for axis in range(3):
        var spin := SpinBox.new()
        spin.min_value = -1000
        spin.max_value = 1000
        spin.step = 0.1
        spin.custom_minimum_size.x = 55
        spin.value = value[axis]
        spin.value_changed.connect(func(new_value: float):
            if selected == null:
                return
            var current: Vector3
            if label_text == "Position":
                current = selected.position
            elif label_text == "Rotation":
                current = selected.rotation_degrees
            else:
                current = selected.scale
            current[axis] = new_value
            setter.call(current)
        )
        row.add_child(spin)

func _delete_selected() -> void:
    if selected == null:
        return
    objects.erase(selected)
    selected.queue_free()
    selected = null
    _refresh_list()
    _refresh_inspector()
    status.text = "Objet supprimé."

func _save_scene() -> void:
    var data := {"format": "warworld-engine-scene", "version": 1, "objects": []}
    for node in objects:
        data.objects.append({"name": node.name, "position": [node.position.x, node.position.y, node.position.z], "rotation": [node.rotation.x, node.rotation.y, node.rotation.z], "scale": [node.scale.x, node.scale.y, node.scale.z]})
    var file := FileAccess.open("user://warworld_scene.json", FileAccess.WRITE)
    if file:
        file.store_string(JSON.stringify(data, "  "))
        status.text = "Scène enregistrée dans user://warworld_scene.json"
    else:
        status.text = "Erreur pendant l'enregistrement."

func _unhandled_input(event: InputEvent) -> void:
    if event is InputEventMouseButton and event.pressed:
        if event.button_index == MOUSE_BUTTON_WHEEL_UP:
            camera.position *= 0.92
        elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
            camera.position *= 1.08
    elif event is InputEventKey and event.pressed:
        var step := 0.4
        if event.keycode == KEY_W:
            camera.position.z -= step
        elif event.keycode == KEY_S:
            camera.position.z += step
        elif event.keycode == KEY_A:
            camera.position.x -= step
        elif event.keycode == KEY_D:
            camera.position.x += step