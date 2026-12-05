extends Node3D
## Local procedural arena used to validate Godot rendering and controls during the port.

const PLAYER_SCENE := preload("res://scenes/player.tscn")
const TARGET_SCRIPT := preload("res://scripts/target_dummy.gd")
const ENEMY_SCENE := preload("res://scenes/enemy.tscn")
var mode_id := "training"
var player
var ammo_label: Label
var health_label: Label
var status_label: Label
var mission_label: Label
var presence_timer := 0.0
var mission_kills := 0
var wave_number := 1
var total_waves := 1
var targets_per_wave := 5
var wave_kills := 0
var wave_target_count := 0
var mission_complete := false
var blitz_time_left := 60.0

func _ready() -> void:
    mode_id = str(get_tree().root.get_meta("selected_mode", "training"))
    _configure_mission()
    _build_environment()
    _spawn_player()
    _make_targets()
    _build_hud()
    _connect_mode_network()

func _build_environment() -> void:
    var world_env := WorldEnvironment.new()
    var env := Environment.new()
    env.background_mode = Environment.BG_COLOR
    env.background_color = Color(0.43, 0.57, 0.68)
    env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    env.ambient_light_color = Color(0.66, 0.73, 0.78)
    env.ambient_light_energy = 0.65
    world_env.environment = env
    add_child(world_env)

    var sun := DirectionalLight3D.new()
    sun.rotation_degrees = Vector3(-48, -28, 0)
    sun.light_energy = 1.25
    sun.shadow_enabled = true
    add_child(sun)

    var ground := StaticBody3D.new()
    ground.position.y = -0.2
    add_child(ground)
    var mesh_instance := MeshInstance3D.new()
    var plane := PlaneMesh.new()
    plane.size = Vector2(120, 120)
    mesh_instance.mesh = plane
    var material := StandardMaterial3D.new()
    material.albedo_color = Color(0.19, 0.25, 0.16)
    material.roughness = 0.96
    mesh_instance.material_override = material
    ground.add_child(mesh_instance)
    var collision := CollisionShape3D.new()
    var box_shape := BoxShape3D.new()
    box_shape.size = Vector3(120, 0.4, 120)
    collision.shape = box_shape
    ground.add_child(collision)

    _make_grass()
    _make_trees()
    _make_rocks()
    _make_barriers()

func _make_grass() -> void:
    var multimesh_instance := MultiMeshInstance3D.new()
    var multimesh := MultiMesh.new()
    var blade := PrismMesh.new()
    blade.size = Vector3(0.10, 0.42, 0.035)
    multimesh.mesh = blade
    multimesh.transform_format = MultiMesh.TRANSFORM_3D
    multimesh.instance_count = 2400
    var rng := RandomNumberGenerator.new()
    rng.seed = 9251
    for i in range(multimesh.instance_count):
        var x := rng.randf_range(-54.0, 54.0)
        var z := rng.randf_range(-54.0, 54.0)
        if absf(x) < 5.0 and z > -4.0 and z < 40.0:
            x += 8.0 if x >= 0.0 else -8.0
        var height := rng.randf_range(0.65, 1.35)
        var basis := Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3(1, height, 1))
        multimesh.set_instance_transform(i, Transform3D(basis, Vector3(x, height * 0.21, z)))
    multimesh_instance.multimesh = multimesh
    var grass_material := StandardMaterial3D.new()
    grass_material.albedo_color = Color(0.28, 0.34, 0.18)
    grass_material.roughness = 1.0
    grass_material.cull_mode = BaseMaterial3D.CULL_DISABLED
    multimesh_instance.material_override = grass_material
    add_child(multimesh_instance)

func _make_trees() -> void:
    var rng := RandomNumberGenerator.new()
    rng.seed = 4402
    var trunk_material := StandardMaterial3D.new()
    trunk_material.albedo_color = Color(0.20, 0.14, 0.09)
    trunk_material.roughness = 0.98
    var leaf_materials: Array[StandardMaterial3D] = []
    for shade in [Color(0.10, 0.20, 0.10), Color(0.14, 0.25, 0.12), Color(0.19, 0.27, 0.13)]:
        var mat := StandardMaterial3D.new()
        mat.albedo_color = shade
        mat.roughness = 0.94
        leaf_materials.append(mat)
    for i in range(34):
        var x := rng.randf_range(-52.0, 52.0)
        var z := rng.randf_range(-52.0, 52.0)
        if absf(x) < 12.0 and z > -2.0 and z < 38.0:
            continue
        var height := rng.randf_range(4.0, 7.0)
        var trunk := MeshInstance3D.new()
        var trunk_mesh := CylinderMesh.new()
        trunk_mesh.top_radius = 0.16
        trunk_mesh.bottom_radius = 0.28
        trunk_mesh.height = height * 0.48
        trunk.mesh = trunk_mesh
        trunk.position = Vector3(x, trunk_mesh.height * 0.5, z)
        trunk.material_override = trunk_material
        add_child(trunk)
        var crown := MeshInstance3D.new()
        var crown_mesh := SphereMesh.new()
        crown_mesh.radius = rng.randf_range(1.5, 2.4)
        crown_mesh.height = crown_mesh.radius * 2.0
        crown.mesh = crown_mesh
        crown.position = Vector3(x, height * 0.68, z)
        crown.scale = Vector3(1.0, 1.35, 1.0)
        crown.material_override = leaf_materials[rng.randi_range(0, leaf_materials.size() - 1)]
        add_child(crown)

func _make_rocks() -> void:
    var rng := RandomNumberGenerator.new()
    rng.seed = 1773
    var rock_material := StandardMaterial3D.new()
    rock_material.albedo_color = Color(0.32, 0.33, 0.30)
    rock_material.roughness = 0.95
    for i in range(24):
        var rock := MeshInstance3D.new()
        var sphere := SphereMesh.new()
        sphere.radius = rng.randf_range(0.45, 1.2)
        sphere.height = sphere.radius * 1.3
        rock.mesh = sphere
        rock.material_override = rock_material
        rock.position = Vector3(rng.randf_range(-52, 52), sphere.radius * 0.45, rng.randf_range(-52, 52))
        rock.scale = Vector3(1.3, 0.65, 1.0)
        add_child(rock)

func _make_barriers() -> void:
    var barrier_material := StandardMaterial3D.new()
    barrier_material.albedo_color = Color(0.37, 0.38, 0.35)
    barrier_material.roughness = 0.9
    for i in range(6):
        for side in [-1, 1]:
            var body := StaticBody3D.new()
            body.position = Vector3(float(side) * 7.2, 0.7, 7.0 + i * 5.2)
            add_child(body)
            var mesh := MeshInstance3D.new()
            var cube := BoxMesh.new()
            cube.size = Vector3(1.4, 1.4, 2.8)
            mesh.mesh = cube
            mesh.material_override = barrier_material
            body.add_child(mesh)
            var shape := CollisionShape3D.new()
            var box := BoxShape3D.new()
            box.size = cube.size
            shape.shape = box
            body.add_child(shape)

func _configure_mission() -> void:
    match mode_id:
        "training":
            total_waves = 1
        "special_ops":
            total_waves = 3
        "extraction":
            total_waves = 3
        "survival":
            total_waves = 5
        "extreme_survival":
            total_waves = 10
        "boss_rush":
            total_waves = 3
            targets_per_wave = 1
        "campaign":
            total_waves = 5
        "blitz":
            total_waves = 999
            blitz_time_left = 60.0
        "infection":
            total_waves = 5
        "zone_control", "total_war":
            total_waves = 3
        "duel", "arena", "coop", "server_coop":
            total_waves = 3
        "parkour", "creative", "real_world":
            total_waves = 0
        _:
            total_waves = 3

func _targets_per_wave() -> int:
    return targets_per_wave

func _target_health() -> int:
    return 600 if mode_id == "boss_rush" else (150 if mode_id == "extreme_survival" else 100)

func _make_targets() -> void:
    if total_waves <= 0:
        return
    _spawn_wave_targets(_targets_per_wave())

func _spawn_wave_targets(count: int) -> void:
    var lanes := [-3.0, 0.0, 3.0, -1.5, 1.5]
    wave_target_count = count
    wave_kills = 0
    for i in range(count):
        var spawn_position := Vector3(lanes[i % lanes.size()], 1.0, -12.0 - (i % lanes.size()) * 5.0)
        var target: Node3D
        if mode_id == "training":
            var dummy := StaticBody3D.new()
            dummy.set_script(TARGET_SCRIPT)
            dummy.max_health = _target_health()
            var mesh := MeshInstance3D.new()
            var capsule := CapsuleMesh.new()
            capsule.radius = 0.36
            capsule.height = 1.9
            mesh.mesh = capsule
            var mat := StandardMaterial3D.new()
            mat.albedo_color = Color(0.22, 0.34, 0.20)
            mat.roughness = 0.92
            mesh.material_override = mat
            dummy.add_child(mesh)
            var shape := CollisionShape3D.new()
            var capsule_shape := CapsuleShape3D.new()
            capsule_shape.radius = 0.36
            capsule_shape.height = 1.9
            shape.shape = capsule_shape
            dummy.add_child(shape)
            target = dummy
        else:
            target = ENEMY_SCENE.instantiate()
            target.set("max_health", _target_health())
            target.call("set_target", player)
            if mode_id == "extreme_survival":
                target.set("move_speed", 3.8)
            elif mode_id == "boss_rush":
                target.set("move_speed", 1.7)
            var body_mesh := target.get_node_or_null("BodyVisual") as MeshInstance3D
            if body_mesh:
                var uniform := StandardMaterial3D.new()
                uniform.albedo_color = Color(0.19, 0.25, 0.18) if mode_id != "boss_rush" else Color(0.42, 0.29, 0.12)
                uniform.roughness = 0.94
                body_mesh.material_override = uniform
        target.position = spawn_position
        if mode_id == "boss_rush":
            target.scale = Vector3(2.2, 2.2, 2.2)
        target.connect("defeated", Callable(self, "_on_target_defeated"))
        add_child(target)
    _refresh_mission_label()

func _on_target_defeated() -> void:
    if mission_complete:
        return
    mission_kills += 1
    wave_kills += 1
    if wave_kills >= wave_target_count:
        if wave_number >= total_waves:
            _complete_mission()
        else:
            wave_number += 1
            _spawn_wave_targets(_targets_per_wave())
    else:
        _refresh_mission_label()

func _complete_mission() -> void:
    if mission_complete:
        return
    mission_complete = true
    var xp_reward := 25 + mission_kills * 2
    ProfileStore.add_local_xp(xp_reward)
    if is_instance_valid(mission_label):
        mission_label.text = "MISSION ACCOMPLIE · %d éliminations · +%d XP" % [mission_kills, xp_reward]

func _refresh_mission_label() -> void:
    if not is_instance_valid(mission_label):
        return
    if total_waves <= 0:
        mission_label.text = "EXPLORATION LIBRE · aucun objectif de combat"
    elif mode_id == "blitz":
        mission_label.text = "BLITZ · %d éliminations · %ds" % [mission_kills, ceili(blitz_time_left)]
    else:
        mission_label.text = "VAGUE %d/%d · ÉLIMINATIONS %d · TOTAL %d" % [wave_number, total_waves, wave_kills, mission_kills]

func _spawn_player() -> void:
    player = PLAYER_SCENE.instantiate()
    player.position = Vector3(0, 1, 4)
    add_child(player)
    player.health_changed.connect(_on_player_health_changed)

func _build_hud() -> void:
    var layer := CanvasLayer.new()
    add_child(layer)
    var root := Control.new()
    root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    layer.add_child(root)

    status_label = Label.new()
    status_label.text = "WARWORLD · " + str(GameCatalog.get_mode(mode_id).name).to_upper() + " · TEST DE MIGRATION"
    status_label.position = Vector2(18, 18)
    status_label.add_theme_font_size_override("font_size", 17)
    root.add_child(status_label)

    mission_label = Label.new()
    mission_label.position = Vector2(18, 42)
    mission_label.add_theme_font_size_override("font_size", 15)
    root.add_child(mission_label)
    _refresh_mission_label()

    var crosshair := Label.new()
    crosshair.text = "+"
    crosshair.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
    crosshair.position = Vector2(-7, -15)
    crosshair.add_theme_font_size_override("font_size", 28)
    root.add_child(crosshair)

    ammo_label = Label.new()
    ammo_label.position = Vector2(18, 68)
    root.add_child(ammo_label)

    health_label = Label.new()
    health_label.position = Vector2(18, 90)
    health_label.text = "SANTÉ 100 / 100"
    root.add_child(health_label)

    var fire := Button.new()
    fire.text = "TIR"
    fire.custom_minimum_size = Vector2(104, 66)
    fire.anchor_left = 1
    fire.anchor_top = 1
    fire.anchor_right = 1
    fire.anchor_bottom = 1
    fire.offset_left = -126
    fire.offset_top = -94
    fire.offset_right = -22
    fire.offset_bottom = -28
    root.add_child(fire)
    fire.pressed.connect(func(): player.fire_weapon())

    var reload := Button.new()
    reload.text = "RECHARGER"
    reload.custom_minimum_size = Vector2(104, 48)
    reload.anchor_left = 1
    reload.anchor_top = 1
    reload.anchor_right = 1
    reload.anchor_bottom = 1
    reload.offset_left = -126
    reload.offset_top = -152
    reload.offset_right = -22
    reload.offset_bottom = -104
    root.add_child(reload)
    reload.pressed.connect(func(): player.reload_weapon())

    var sprint := Button.new()
    sprint.text = "SPRINT"
    sprint.custom_minimum_size = Vector2(104, 48)
    sprint.anchor_left = 0
    sprint.anchor_top = 1
    sprint.anchor_right = 0
    sprint.anchor_bottom = 1
    sprint.offset_left = 18
    sprint.offset_top = -76
    sprint.offset_right = 122
    sprint.offset_bottom = -28
    root.add_child(sprint)
    sprint.pressed.connect(func(): player.toggle_sprint())

    var menu := Button.new()
    menu.text = "MENU"
    menu.position = Vector2(18, 80)
    root.add_child(menu)
    menu.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/main.tscn"))

func _on_player_health_changed(current: int, maximum: int) -> void:
    if is_instance_valid(health_label):
        health_label.text = "SANTÉ %d / %d" % [current, maximum]

func _connect_mode_network() -> void:
    if mode_id not in ["duel", "arena", "coop", "server_coop", "total_war"]:
        return
    NetworkService.connection_changed.connect(_on_network_status)
    NetworkService.connect_multiplayer("duel" if mode_id == "duel" or mode_id == "arena" else "coop", mode_id == "arena")
    status_label.text += " · CONNEXION RÉSEAU"

func _on_network_status(online: bool, message: String) -> void:
    if is_instance_valid(status_label):
        status_label.text = "WARWORLD · " + str(GameCatalog.get_mode(mode_id).name).to_upper() + " · " + message

func _process(delta: float) -> void:
    if mode_id == "blitz" and not mission_complete:
        blitz_time_left = maxf(0.0, blitz_time_left - delta)
        _refresh_mission_label()
        if blitz_time_left <= 0.0:
            _complete_mission()
    if is_instance_valid(player) and is_instance_valid(ammo_label):
        ammo_label.text = "MUNITIONS  " + player.get_ammo_text()
    if mode_id in ["duel", "arena", "coop", "server_coop", "total_war"] and NetworkService.socket_active and is_instance_valid(player):
        presence_timer += delta
        if presence_timer >= 0.12:
            presence_timer = 0.0
            NetworkService.send_multiplayer_event("p", {
                "x": snappedf(player.global_position.x, 0.1),
                "z": snappedf(player.global_position.z, 0.1),
                "ya": snappedf(player.rotation.y, 0.01),
                "k": 0,
                "d": 0
            })
