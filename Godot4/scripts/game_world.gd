extends Node3D
## Local procedural arena used to validate Godot rendering and controls during the port.

const PLAYER_SCENE := preload("res://scenes/player.tscn")
const TARGET_SCRIPT := preload("res://scripts/target_dummy.gd")
const ENEMY_SCENE := preload("res://scenes/enemy.tscn")
const APC_SCRIPT := preload("res://scripts/apc_vehicle.gd")
const DESTRUCTIBLE_SCRIPT := preload("res://scripts/destructible_prop.gd")
const SQUAD_SCRIPT := preload("res://scripts/squad_ally.gd")
const DRONE_SCRIPT := preload("res://scripts/recon_drone.gd")
const SECRET_CACHE_SCRIPT := preload("res://scripts/secret_cache.gd")
const TACTICAL_HUD_SCRIPT := preload("res://scripts/tactical_hud.gd")
const KILLCAM_SCRIPT := preload("res://scripts/killcam_controller.gd")
const BATTLE_AUDIO_SCRIPT := preload("res://scripts/battle_audio.gd")
var mode_id := "training"
var map_id := "forest"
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
var objective_node: Node3D
var objective_position := Vector3.ZERO
var objective_timer := 0.0
var objective_label := ""
var creative_block_count := 0
var parkour_checkpoint := 0
var parkour_points: Array[Vector3] = []
var match_started_at := 0
var match_recorded := false
var remote_players: Dictionary = {}
var remote_enemies: Dictionary = {}
var remote_player_animations: Dictionary = {}
var remote_enemy_animations: Dictionary = {}
var vehicle: VehicleBody3D
var vehicle_camera: Camera3D
var mounted_vehicle := false
var drone: Node3D
var drone_button: Button
var apc_button: Button
var drone_controls_panel: Control
var vehicle_controls_panel: Control
var killcam_controller: Node
var battle_audio: Node
var replay_samples: Array[Transform3D] = []
var replay_sample_timer := 0.0

func _ready() -> void:
    mode_id = str(get_tree().root.get_meta("selected_mode", "training"))
    map_id = str(get_tree().root.get_meta("selected_map", "forest"))
    match_started_at = int(Time.get_unix_time_from_system())
    _configure_mission()
    if mode_id == "real_world":
        _build_real_world_environment()
    else:
        _build_environment()
    if mode_id == "parkour":
        _build_parkour_course()
    _install_battle_audio()
    _spawn_player()
    _spawn_apc()
    _place_secret_caches()
    _make_targets()
    _build_hud()
    killcam_controller = Node.new()
    killcam_controller.set_script(KILLCAM_SCRIPT)
    add_child(killcam_controller)
    _connect_mode_network()

func _build_environment() -> void:
    var world_env := WorldEnvironment.new()
    var env := Environment.new()
    env.background_mode = Environment.BG_COLOR
    env.background_color = Color("#d6c6a0") if map_id == "desert" else (Color("#b7cbd4") if map_id == "snow" else (Color("#8b9295") if map_id == "city" else Color(0.43, 0.57, 0.68)))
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
    material.albedo_color = Color("#b99a62") if map_id == "desert" else (Color("#dce5e8") if map_id == "snow" else (Color("#45494b") if map_id == "city" else Color(0.19, 0.25, 0.16)))
    material.roughness = 0.96
    mesh_instance.material_override = material
    ground.add_child(mesh_instance)
    var collision := CollisionShape3D.new()
    var box_shape := BoxShape3D.new()
    box_shape.size = Vector3(120, 0.4, 120)
    collision.shape = box_shape
    ground.add_child(collision)

    if map_id == "forest":
        _make_grass()
    if map_id in ["forest", "snow"]:
        _make_trees()
    _make_rocks()
    _make_barriers()
    if map_id == "desert":
        _make_desert_props()
    elif map_id == "snow":
        _make_snow_props()
    elif map_id == "city":
        _make_city_blocks()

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
    trunk_material.albedo_color = Color("#554331")
    trunk_material.roughness = 0.98
    var leaf_materials: Array[StandardMaterial3D] = []
    var shades := [Color("#eef4f5"), Color("#b9d1d8"), Color("#d6e4e6")] if map_id == "snow" else [Color("#193b27"), Color("#285132"), Color("#41633a")]
    for shade in shades:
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
        if map_id == "snow":
            var cone := CylinderMesh.new()
            cone.top_radius = 0.0
            cone.bottom_radius = rng.randf_range(1.3, 2.0)
            cone.height = height * 0.9
            crown.mesh = cone
            crown.position = Vector3(x, height * 0.68, z)
        else:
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
            body.set_script(DESTRUCTIBLE_SCRIPT)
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


func _build_real_world_environment() -> void:
    var builder := Node3D.new()
    builder.set_script(load("res://scripts/real_world_builder.gd"))
    builder.set("latitude", float(get_tree().root.get_meta("real_world_lat", 46.73464)))
    builder.set("longitude", float(get_tree().root.get_meta("real_world_lon", 0.30899)))
    builder.set("location_name", str(get_tree().root.get_meta("real_world_name", "Vendeuvre-du-Poitou")))
    builder.set("name", "RealWorldTerrain")
    add_child(builder)
    builder.connect("status_changed", Callable(self, "_on_real_world_status"))
    builder.connect("world_ready", Callable(self, "_on_real_world_ready"))

func _on_real_world_ready() -> void:
    if is_instance_valid(player):
        player.global_position = Vector3(0, 3, 4)
        player.set_physics_process(true)
    if is_instance_valid(status_label):
        status_label.text = "REAL WORLD · terrain chargé"


func _on_real_world_status(message: String) -> void:
    if is_instance_valid(status_label):
        status_label.text = message

func _build_parkour_course() -> void:
    var points := [
        Vector3(0, 0.15, -4),
        Vector3(3, 1.15, -10),
        Vector3(-1, 2.15, -16),
        Vector3(-4, 3.15, -22),
        Vector3(0, 4.15, -28)
    ]
    parkour_points = points
    for i in range(points.size()):
        var platform := StaticBody3D.new()
        platform.position = points[i]
        add_child(platform)
        var mesh := MeshInstance3D.new()
        var box := BoxMesh.new()
        box.size = Vector3(3.2, 0.35, 3.2)
        mesh.mesh = box
        var mat := StandardMaterial3D.new()
        mat.albedo_color = Color("#586d72") if i % 2 == 0 else Color("#8d7046")
        mat.roughness = 0.78
        mesh.material_override = mat
        platform.add_child(mesh)
        var collision := CollisionShape3D.new()
        var shape := BoxShape3D.new()
        shape.size = box.size
        collision.shape = shape
        platform.add_child(collision)
        var marker := MeshInstance3D.new()
        var ring := CylinderMesh.new()
        ring.top_radius = 0.65
        ring.bottom_radius = 0.65
        ring.height = 0.08
        marker.mesh = ring
        marker.position = Vector3(0, 0.25, 0)
        var marker_mat := StandardMaterial3D.new()
        marker_mat.albedo_color = Color("#70d9ee")
        marker_mat.emission_enabled = true
        marker_mat.emission = Color("#167d91")
        marker.material_override = marker_mat
        platform.add_child(marker)

func _place_creative_block() -> void:
    if creative_block_count >= 50 or not is_instance_valid(player):
        return
    var camera: Camera3D = player.get_node("CameraPivot/Camera3D")
    var point := camera.global_position - camera.global_basis.z * 6.0
    point.x = snappedf(point.x, 1.5)
    point.y = maxf(0.75, snappedf(point.y, 1.5))
    point.z = snappedf(point.z, 1.5)
    var block := StaticBody3D.new()
    block.position = point
    var mesh := MeshInstance3D.new()
    var cube := BoxMesh.new()
    cube.size = Vector3(1.5, 1.5, 1.5)
    mesh.mesh = cube
    var mat := StandardMaterial3D.new()
    mat.albedo_color = [Color("#8c9a9d"), Color("#697e52"), Color("#b58a55"), Color("#465b70")][creative_block_count % 4]
    mat.roughness = 0.8
    mesh.material_override = mat
    block.add_child(mesh)
    var collision := CollisionShape3D.new()
    var shape := BoxShape3D.new()
    shape.size = cube.size
    collision.shape = shape
    block.add_child(collision)
    add_child(block)
    creative_block_count += 1
    if is_instance_valid(mission_label):
        mission_label.text = "MODE CRÉATIF · %d / 50 blocs placés" % creative_block_count

func _begin_control_zone() -> void:
    if is_instance_valid(objective_node):
        objective_node.queue_free()
    var zones := [Vector3(0, 0.15, -28), Vector3(22, 0.15, -20), Vector3(-22, 0.15, -12)]
    objective_position = zones[(wave_number - 1) % zones.size()]
    objective_timer = 0.0
    objective_label = "ZONE %d/%d · CAPTURE 18 S" % [wave_number, total_waves]
    objective_node = _create_objective_marker(objective_position, Color("#70d9ee"))
    _refresh_mission_label()

func _begin_extraction() -> void:
    if is_instance_valid(objective_node):
        objective_node.queue_free()
    objective_position = Vector3(0, 0.1, -42)
    objective_timer = 0.0
    objective_label = "EXTRACTION · RESTE DANS LA ZONE 5 S"
    objective_node = _create_objective_marker(objective_position, Color("#7de5a4"))
    _refresh_mission_label()

func _create_objective_marker(position_value: Vector3, color_value: Color) -> Node3D:
    var marker := Node3D.new()
    marker.position = position_value
    var ring := MeshInstance3D.new()
    var mesh := CylinderMesh.new()
    mesh.top_radius = 3.4
    mesh.bottom_radius = 3.4
    mesh.height = 0.08
    ring.mesh = mesh
    var material := StandardMaterial3D.new()
    material.albedo_color = color_value
    material.emission_enabled = true
    material.emission = color_value * 0.6
    ring.material_override = material
    marker.add_child(ring)
    add_child(marker)
    return marker

func _tick_objective(delta: float) -> void:
    if not is_instance_valid(objective_node) or not is_instance_valid(player):
        return
    var distance := Vector2(player.global_position.x - objective_position.x, player.global_position.z - objective_position.z).length()
    if distance <= 3.8:
        objective_timer += delta
    else:
        objective_timer = maxf(0.0, objective_timer - delta * 0.5)
    var required := 5.0 if mode_id == "extraction" else 18.0
    var remaining := maxf(0.0, required - objective_timer)
    if is_instance_valid(mission_label):
        mission_label.text = "%s · %.1f S RESTANTES" % [objective_label, remaining]
    if objective_timer >= required:
        objective_node.queue_free()
        objective_node = null
        if mode_id == "extraction":
            _complete_mission()
        elif wave_number >= total_waves:
            _complete_mission()
        else:
            wave_number += 1
            _spawn_wave_targets(_targets_per_wave())

func _tick_parkour() -> void:
    if parkour_checkpoint >= parkour_points.size() or not is_instance_valid(player):
        return
    var target := parkour_points[parkour_checkpoint] + Vector3(0, 1.0, 0)
    if player.global_position.distance_to(target) <= 2.5:
        parkour_checkpoint += 1
        if parkour_checkpoint >= parkour_points.size():
            mission_kills = parkour_points.size()
            _complete_mission()
        elif is_instance_valid(mission_label):
            mission_label.text = "PARCOURS · POINT DE CONTRÔLE %d/%d" % [parkour_checkpoint + 1, parkour_points.size()]

func _submit_match_result(bonus_xp: int = 0, bonus_credits: int = 0) -> void:
    if match_recorded or NetworkService.access_token.is_empty():
        return
    match_recorded = true
    var result: Dictionary = await NetworkService.api_post("/score", {
        "id":NetworkService.user_id,
        "name":str(ProfileStore.profile.get("display_name", "Soldat")),
        "score":mission_kills * 100,
        "wave":wave_number
    })
    if not result.ok:
        push_warning("WARWORLD : résultat de partie non synchronisé : " + str(result.error))
    var cloud_result: Dictionary = await NetworkService.load_cloud_save()
    if cloud_result.ok:
        var payload: Dictionary = cloud_result.get("data", {})
        var cloud: Dictionary = payload.get("data", {})
        cloud["bank"] = int(cloud.get("bank", 0)) + mission_kills * 5 + bonus_credits
        cloud["xp"] = int(cloud.get("xp", 0)) + mission_kills * 100 + bonus_xp
        cloud["best"] = maxi(int(cloud.get("best", 0)), mission_kills * 100)
        cloud["bestWave"] = maxi(int(cloud.get("bestWave", 0)), wave_number)
        cloud["games"] = int(cloud.get("games", 0)) + 1
        cloud["kills"] = int(cloud.get("kills", 0)) + mission_kills
        var saved: Dictionary = await NetworkService.save_cloud_save(cloud)
        if saved.ok:
            ProfileStore.profile["currency"] = int(cloud["bank"])
            ProfileStore.profile["xp"] = int(cloud["xp"])
            ProfileStore.profile["best_score"] = int(cloud["best"])
            ProfileStore.recalculate_level()
            ProfileStore.save_profile()
        else:
            ProfileStore.add_local_xp(bonus_xp)
            ProfileStore.profile["currency"] = int(ProfileStore.profile.get("currency", 0)) + bonus_credits
            ProfileStore.save_profile()
    else:
        ProfileStore.add_local_xp(bonus_xp)
        ProfileStore.profile["currency"] = int(ProfileStore.profile.get("currency", 0)) + bonus_credits
        ProfileStore.save_profile()


func _make_desert_props() -> void:
    var rng := RandomNumberGenerator.new()
    rng.seed = 3011
    var sand := StandardMaterial3D.new()
    sand.albedo_color = Color("#c2a16a")
    sand.roughness = 1.0
    var cactus := StandardMaterial3D.new()
    cactus.albedo_color = Color("#3d6040")
    cactus.roughness = 0.95
    for i in range(24):
        var dune := MeshInstance3D.new()
        var sphere := SphereMesh.new()
        sphere.radius = rng.randf_range(3.0, 7.0)
        sphere.height = sphere.radius * 0.35
        dune.mesh = sphere
        dune.position = Vector3(rng.randf_range(-50, 50), -0.1, rng.randf_range(-50, 50))
        dune.scale = Vector3(1.7, 0.45, 1.2)
        dune.material_override = sand
        add_child(dune)
    for i in range(34):
        var root := Node3D.new()
        root.position = Vector3(rng.randf_range(-50, 50), 0.0, rng.randf_range(-50, 50))
        var stem := MeshInstance3D.new()
        var stem_mesh := CylinderMesh.new()
        stem_mesh.top_radius = 0.22
        stem_mesh.bottom_radius = 0.3
        stem_mesh.height = rng.randf_range(1.8, 3.8)
        stem.mesh = stem_mesh
        stem.position.y = stem_mesh.height * 0.5
        stem.material_override = cactus
        root.add_child(stem)
        add_child(root)

func _make_snow_props() -> void:
    var rng := RandomNumberGenerator.new()
    rng.seed = 8812
    var snow := StandardMaterial3D.new()
    snow.albedo_color = Color("#eef4f4")
    snow.roughness = 0.95
    var ice := StandardMaterial3D.new()
    ice.albedo_color = Color("#8da8b4")
    ice.roughness = 0.5
    for i in range(70):
        var mound := MeshInstance3D.new()
        var sphere := SphereMesh.new()
        sphere.radius = rng.randf_range(1.0, 3.2)
        sphere.height = sphere.radius * 0.5
        mound.mesh = sphere
        mound.position = Vector3(rng.randf_range(-54, 54), -0.12, rng.randf_range(-54, 54))
        mound.scale = Vector3(1.5, 0.4, 1.2)
        mound.material_override = snow if i % 4 != 0 else ice
        add_child(mound)

func _make_city_blocks() -> void:
    var rng := RandomNumberGenerator.new()
    rng.seed = 7119
    var materials: Array[StandardMaterial3D] = []
    for color in [Color("#8b8b85"), Color("#b2a58f"), Color("#656d70"), Color("#9c806c")]:
        var material := StandardMaterial3D.new()
        material.albedo_color = color
        material.roughness = 0.92
        materials.append(material)
    var glass := StandardMaterial3D.new()
    glass.albedo_color = Color("#253a43")
    glass.metallic = 0.28
    glass.roughness = 0.28
    var road := StandardMaterial3D.new()
    road.albedo_color = Color("#252a2d")
    road.roughness = 0.96
    var marking := StandardMaterial3D.new()
    marking.albedo_color = Color("#d5c9a0")
    marking.roughness = 0.9
    for lane in range(-4, 5):
        var lane_offset := float(lane) * 12.0 - 6.0
        var vertical := MeshInstance3D.new()
        var vertical_mesh := BoxMesh.new()
        vertical_mesh.size = Vector3(4.2, 0.07, 108.0)
        vertical.mesh = vertical_mesh
        vertical.position = Vector3(lane_offset, 0.03, 0)
        vertical.material_override = road
        add_child(vertical)
        var horizontal := MeshInstance3D.new()
        var horizontal_mesh := BoxMesh.new()
        horizontal_mesh.size = Vector3(108.0, 0.07, 4.2)
        horizontal.mesh = horizontal_mesh
        horizontal.position = Vector3(0, 0.03, lane_offset)
        horizontal.material_override = road
        add_child(horizontal)
        for dash in range(7):
            var line := MeshInstance3D.new()
            var line_mesh := BoxMesh.new()
            line_mesh.size = Vector3(0.10, 0.02, 1.8)
            line.mesh = line_mesh
            line.position = Vector3(lane_offset, 0.08, -48.0 + dash * 16.0)
            line.material_override = marking
            add_child(line)
    for x in range(-4, 5):
        for z in range(-4, 5):
            if abs(x) <= 1 and abs(z) <= 1:
                continue
            if rng.randf() < 0.22:
                continue
            var width := rng.randf_range(4.0, 7.0)
            var depth := rng.randf_range(4.0, 8.0)
            var height := rng.randf_range(4.0, 13.0)
            var building := StaticBody3D.new()
            building.position = Vector3(float(x) * 12.0, height * 0.5, float(z) * 12.0)
            add_child(building)
            var mesh := MeshInstance3D.new()
            var box := BoxMesh.new()
            box.size = Vector3(width, height, depth)
            mesh.mesh = box
            mesh.material_override = materials[rng.randi_range(0, materials.size() - 1)]
            building.add_child(mesh)
            var collision := CollisionShape3D.new()
            var shape := BoxShape3D.new()
            shape.size = box.size
            collision.shape = shape
            building.add_child(collision)
            var floors := mini(3, maxi(1, int(height / 3.0)))
            for floor_index in range(floors):
                for window_index in range(2):
                    var window := MeshInstance3D.new()
                    var window_mesh := BoxMesh.new()
                    window_mesh.size = Vector3(0.62, 0.72, 0.08)
                    window.mesh = window_mesh
                    window.position = Vector3((float(window_index) - 0.5) * width * 0.48, -height * 0.5 + 1.5 + floor_index * 2.2, -depth * 0.5 - 0.045)
                    window.material_override = glass
                    building.add_child(window)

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
    if total_waves <= 0 or mode_id == "arena":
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
            elif mode_id == "infection":
                target.set("move_speed", 2.9)
                target.set("attack_damage", 12)
                target.call("set_infected", true)
            var body_mesh := target.get_node_or_null("BodyVisual") as MeshInstance3D
            if body_mesh:
                var uniform := StandardMaterial3D.new()
                uniform.albedo_color = Color(0.19, 0.25, 0.18) if mode_id != "boss_rush" else Color(0.42, 0.29, 0.12)
                uniform.roughness = 0.94
                body_mesh.material_override = uniform
        target.add_to_group("warworld_targets")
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
        if mode_id in ["zone_control", "total_war"]:
            _begin_control_zone()
        elif mode_id == "extraction" and wave_number >= total_waves:
            _begin_extraction()
        elif wave_number >= total_waves:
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
    var daily_reward: Dictionary = ProgressionManager.record_match(mode_id, mission_kills)
    var bonus_xp := int(daily_reward.get("xp", 0))
    var bonus_credits := int(daily_reward.get("credits", 0))
    var xp_reward := mission_kills * 100 + bonus_xp
    if NetworkService.access_token.is_empty():
        ProfileStore.add_local_xp(xp_reward)
        ProfileStore.profile["currency"] = int(ProfileStore.profile.get("currency", 0)) + mission_kills * 5 + bonus_credits
        ProfileStore.save_profile()
    else:
        ProfileStore.add_local_xp(mission_kills * 100)
        _submit_match_result(bonus_xp, bonus_credits)
    if is_instance_valid(battle_audio):
        battle_audio.call("play_radio_ping")
    if is_instance_valid(mission_label):
        mission_label.text = "MISSION ACCOMPLIE · %d éliminations · +%d XP" % [mission_kills, xp_reward]

func _refresh_mission_label() -> void:
    if not is_instance_valid(mission_label):
        return
    if total_waves <= 0:
        mission_label.text = "PARCOURS · POINT DE CONTRÔLE %d/%d" % [mini(parkour_checkpoint + 1, parkour_points.size()), parkour_points.size()] if mode_id == "parkour" else ("MODE CRÉATIF · %d / 50 blocs placés" % creative_block_count if mode_id == "creative" else "EXPLORATION REAL WORLD · DONNÉES IGN + OSM")
    elif is_instance_valid(objective_node) and mode_id in ["zone_control", "total_war", "extraction"]:
        mission_label.text = objective_label
    elif mode_id == "blitz":
        mission_label.text = "BLITZ · %d éliminations · %ds" % [mission_kills, ceili(blitz_time_left)]
    else:
        mission_label.text = "VAGUE %d/%d · ÉLIMINATIONS %d · TOTAL %d" % [wave_number, total_waves, wave_kills, mission_kills]

func _spawn_player() -> void:
    player = PLAYER_SCENE.instantiate()
    player.position = Vector3(0, 3 if mode_id == "real_world" else 1, 4)
    add_child(player)
    player.add_to_group("player")
    if mode_id == "real_world":
        player.set_physics_process(false)
    player.health_changed.connect(_on_player_health_changed)
    player.player_died.connect(_on_player_died)
    if mode_id in ["survival", "campaign", "special_ops", "extraction", "total_war", "coop", "server_coop", "extreme_survival"]:
        for index in range(2):
            var ally := CharacterBody3D.new()
            ally.set_script(SQUAD_SCRIPT)
            ally.name = "SquadAlly%d" % (index + 1)
            ally.position = Vector3(-2.2 if index == 0 else 2.2, 1.0, 6.5)
            add_child(ally)
            ally.call("configure", player)

func _spawn_apc() -> void:
    vehicle = VehicleBody3D.new()
    vehicle.name = "WARWORLD_APC"
    vehicle.set_script(APC_SCRIPT)
    vehicle.position = Vector3(9.0, 1.1, 6.0)
    add_child(vehicle)
    vehicle_camera = Camera3D.new()
    vehicle_camera.name = "APCChaseCamera"
    vehicle_camera.position = Vector3(0.0, 3.6, 7.2)
    vehicle_camera.rotation_degrees = Vector3(-13.0, 0.0, 0.0)
    vehicle_camera.current = false
    vehicle.add_child(vehicle_camera)

func _install_battle_audio() -> void:
    battle_audio = Node.new()
    battle_audio.name = "BattleAudio"
    battle_audio.set_script(BATTLE_AUDIO_SCRIPT)
    add_child(battle_audio)

func _place_secret_caches() -> void:
    var found: Array = ProfileStore.profile.get("found_secrets", [])
    var locations := [
        Vector3(-22.0, 0.2, -24.0),
        Vector3(24.0, 0.2, -17.0),
        Vector3(-27.0, 0.2, 27.0)
    ]
    for index in range(locations.size()):
        var cache_id := "%s_cache_%d" % [map_id, index + 1]
        if found.has(cache_id):
            continue
        var cache := Area3D.new()
        cache.set_script(SECRET_CACHE_SCRIPT)
        cache.set("cache_id", cache_id)
        cache.position = locations[index]
        add_child(cache)
        cache.connect("discovered", Callable(self, "_on_secret_discovered"))

func _on_secret_discovered(cache_id: String) -> void:
    var found: Array = ProfileStore.profile.get("found_secrets", [])
    if found.has(cache_id):
        return
    found.append(cache_id)
    ProfileStore.profile["found_secrets"] = found
    ProfileStore.profile["currency"] = int(ProfileStore.profile.get("currency", 0)) + 75
    ProfileStore.add_local_xp(125)
    ProfileStore.save_profile()
    if is_instance_valid(battle_audio):
        battle_audio.call("play_secret_found")
    if is_instance_valid(mission_label):
        mission_label.text = "CACHE SECRET DÉCOUVERT · +125 XP · +75 CRÉDITS"

func _on_player_died() -> void:
    if not is_instance_valid(player) or not is_instance_valid(killcam_controller):
        return
    var camera := player.get_node_or_null("CameraPivot/Camera3D") as Camera3D
    if camera and replay_samples.size() >= 4:
        killcam_controller.call("play", replay_samples.duplicate(), camera, status_label)
    replay_samples.clear()

func _toggle_vehicle() -> void:
    if not is_instance_valid(player) or not is_instance_valid(vehicle) or not is_instance_valid(vehicle_camera):
        return
    if is_instance_valid(drone):
        _toggle_drone()
    var player_camera := player.get_node_or_null("CameraPivot/Camera3D") as Camera3D
    mounted_vehicle = not mounted_vehicle
    if mounted_vehicle:
        if player_camera:
            player_camera.current = false
        player.set_physics_process(false)
        player.visible = false
        vehicle_camera.make_current()
        vehicle_controls_panel.visible = true
        apc_button.text = "SORTIR APC"
    else:
        vehicle_camera.current = false
        player.global_position = vehicle.global_position + Vector3(2.4, 1.0, 0.0)
        player.visible = true
        player.set_physics_process(true)
        if player_camera:
            player_camera.make_current()
        vehicle_controls_panel.visible = false
        apc_button.text = "PILOTER APC"

func _toggle_drone() -> void:
    if not is_instance_valid(player):
        return
    if is_instance_valid(drone):
        drone.call("deactivate")
        drone.queue_free()
        drone = null
        player.set_physics_process(true)
        var player_camera := player.get_node_or_null("CameraPivot/Camera3D") as Camera3D
        if player_camera:
            player_camera.make_current()
        drone_controls_panel.visible = false
        drone_button.text = "DRONE"
        return
    if mounted_vehicle:
        _toggle_vehicle()
    var scout := Node3D.new()
    scout.set_script(DRONE_SCRIPT)
    scout.global_position = player.global_position + Vector3(0.0, 8.0, 0.0)
    add_child(scout)
    drone = scout
    player.set_physics_process(false)
    var player_camera := player.get_node_or_null("CameraPivot/Camera3D") as Camera3D
    if player_camera:
        player_camera.current = false
    scout.call("activate")
    drone_controls_panel.visible = true
    drone_button.text = "RETOUR PILOTE"

func _set_drone_control(control_name: String, pressed: bool) -> void:
    if is_instance_valid(drone):
        drone.call("set_control", control_name, pressed)

func _set_vehicle_input(action: String, pressed: bool) -> void:
    if pressed:
        Input.action_press(action)
    else:
        Input.action_release(action)

func _make_hold_button(parent: GridContainer, caption: String, action: String, vehicle_control: bool) -> void:
    var button := Button.new()
    button.text = caption
    button.custom_minimum_size = Vector2(62, 42)
    if vehicle_control:
        button.button_down.connect(_set_vehicle_input.bind(action, true))
        button.button_up.connect(_set_vehicle_input.bind(action, false))
    else:
        button.button_down.connect(_set_drone_control.bind(action, true))
        button.button_up.connect(_set_drone_control.bind(action, false))
    parent.add_child(button)

func _build_drone_controls(root: Control) -> void:
    drone_controls_panel = PanelContainer.new()
    drone_controls_panel.visible = false
    drone_controls_panel.anchor_left = 1.0
    drone_controls_panel.anchor_top = 1.0
    drone_controls_panel.anchor_right = 1.0
    drone_controls_panel.anchor_bottom = 1.0
    drone_controls_panel.offset_left = -228
    drone_controls_panel.offset_top = -240
    drone_controls_panel.offset_right = -12
    drone_controls_panel.offset_bottom = -112
    root.add_child(drone_controls_panel)
    var grid := GridContainer.new()
    grid.columns = 3
    drone_controls_panel.add_child(grid)
    _make_hold_button(grid, "↑", "forward", false)
    _make_hold_button(grid, "↖", "left", false)
    _make_hold_button(grid, "↓", "back", false)
    _make_hold_button(grid, "→", "right", false)
    _make_hold_button(grid, "ALT +", "up", false)
    _make_hold_button(grid, "ALT −", "down", false)

func _build_vehicle_controls(root: Control) -> void:
    vehicle_controls_panel = PanelContainer.new()
    vehicle_controls_panel.visible = false
    vehicle_controls_panel.anchor_left = 1.0
    vehicle_controls_panel.anchor_top = 1.0
    vehicle_controls_panel.anchor_right = 1.0
    vehicle_controls_panel.anchor_bottom = 1.0
    vehicle_controls_panel.offset_left = -228
    vehicle_controls_panel.offset_top = -240
    vehicle_controls_panel.offset_right = -12
    vehicle_controls_panel.offset_bottom = -112
    root.add_child(vehicle_controls_panel)
    var grid := GridContainer.new()
    grid.columns = 2
    vehicle_controls_panel.add_child(grid)
    _make_hold_button(grid, "AVANCER", "vehicle_forward", true)
    _make_hold_button(grid, "RECULER", "vehicle_reverse", true)
    _make_hold_button(grid, "GAUCHE", "vehicle_left", true)
    _make_hold_button(grid, "DROITE", "vehicle_right", true)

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

    var tactical := Control.new()
    tactical.set_script(TACTICAL_HUD_SCRIPT)
    tactical.anchor_left = 1.0
    tactical.anchor_right = 1.0
    tactical.offset_left = -184
    tactical.offset_right = -8
    tactical.offset_top = 8
    tactical.offset_bottom = 184
    root.add_child(tactical)
    tactical.call("configure", player)

    apc_button = Button.new()
    apc_button.text = "PILOTER APC"
    apc_button.position = Vector2(18, 122)
    apc_button.custom_minimum_size = Vector2(124, 42)
    root.add_child(apc_button)
    apc_button.pressed.connect(_toggle_vehicle)

    drone_button = Button.new()
    drone_button.text = "DRONE"
    drone_button.position = Vector2(150, 122)
    drone_button.custom_minimum_size = Vector2(104, 42)
    root.add_child(drone_button)
    drone_button.pressed.connect(_toggle_drone)
    _build_drone_controls(root)
    _build_vehicle_controls(root)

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

    var inspect := Button.new()
    inspect.text = "INSPECTER"
    inspect.custom_minimum_size = Vector2(104, 42)
    inspect.anchor_left = 1
    inspect.anchor_top = 1
    inspect.anchor_right = 1
    inspect.anchor_bottom = 1
    inspect.offset_left = -244
    inspect.offset_top = -152
    inspect.offset_right = -140
    inspect.offset_bottom = -110
    root.add_child(inspect)
    inspect.pressed.connect(func(): player.inspect_weapon())

    var crouch := Button.new()
    crouch.text = "ACCROUPI"
    crouch.custom_minimum_size = Vector2(104, 42)
    crouch.position = Vector2(18, 174)
    root.add_child(crouch)
    crouch.pressed.connect(func(): player.call("_toggle_crouch_or_slide"))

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

    if mode_id == "creative":
        var build := Button.new()
        build.text = "POSER UN BLOC"
        build.custom_minimum_size = Vector2(132, 48)
        build.anchor_left = 0.5
        build.anchor_right = 0.5
        build.anchor_top = 1
        build.anchor_bottom = 1
        build.offset_left = -66
        build.offset_top = -76
        build.offset_right = 66
        build.offset_bottom = -28
        root.add_child(build)
        build.pressed.connect(_place_creative_block)
    var menu := Button.new()
    menu.text = "MENU"
    menu.position = Vector2(18, 80)
    root.add_child(menu)
    menu.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/main.tscn"))

func _on_player_health_changed(current: int, maximum: int) -> void:
    if is_instance_valid(health_label):
        health_label.text = "SANTÉ %d / %d" % [current, maximum]


func _create_remote_soldier(is_enemy := false) -> Node3D:
    var root := Node3D.new()
    if ResourceLoader.exists("res://assets/imported/assets/Military_Male_03.glb"):
        var packed := load("res://assets/imported/assets/Military_Male_03.glb") as PackedScene
        if packed:
            var imported := packed.instantiate() as Node3D
            if imported:
                imported.name = "ImportedSoldier"
                imported.rotation.x = -PI * 0.5
                imported.scale = Vector3.ONE
                root.add_child(imported)
                root.set_meta("soldier_animation", SoldierAnimation.attach(imported))
                if is_enemy:
                    for mesh_node in imported.find_children("*", "MeshInstance3D", true, false):
                        var material := (mesh_node as MeshInstance3D).get_active_material(0)
                        if material is StandardMaterial3D:
                            var tinted := material.duplicate() as StandardMaterial3D
                            tinted.albedo_color = tinted.albedo_color.lerp(Color("#a14c40"), 0.25)
                            (mesh_node as MeshInstance3D).material_override = tinted
                return root
    var cloth := StandardMaterial3D.new()
    cloth.albedo_color = Color("#693c32") if is_enemy else Color("#526b3b")
    cloth.roughness = 0.9
    var dark := StandardMaterial3D.new()
    dark.albedo_color = Color("#20272a")
    dark.roughness = 0.72
    var body := MeshInstance3D.new()
    var capsule := CapsuleMesh.new()
    capsule.radius = 0.36
    capsule.height = 1.65
    body.mesh = capsule
    body.position.y = 0.95
    body.material_override = cloth
    root.add_child(body)
    var head := MeshInstance3D.new()
    var sphere := SphereMesh.new()
    sphere.radius = 0.23
    sphere.height = 0.46
    head.mesh = sphere
    head.position.y = 1.9
    head.material_override = dark
    root.add_child(head)
    var vest := MeshInstance3D.new()
    var box := BoxMesh.new()
    box.size = Vector3(0.68, 0.62, 0.28)
    vest.mesh = box
    vest.position = Vector3(0, 1.08, -0.02)
    vest.material_override = dark
    root.add_child(vest)
    return root

func _on_server_event(payload: Variant) -> void:
    if not payload is Dictionary:
        return
    var event_type := str(payload.get("t", ""))
    match event_type:
        "welcome":
            status_label.text = "Connecté · identifiant " + str(payload.get("id", ""))
            for peer in payload.get("peers", []):
                _ensure_remote_player(str(peer.get("id", "")))
        "peer+":
            var joined_id := str(payload.get("id", ""))
            if joined_id != NetworkService.peer_id:
                _ensure_remote_player(joined_id)
        "peer-":
            var peer_id := str(payload.get("id", ""))
            if remote_players.has(peer_id):
                remote_players[peer_id].queue_free()
                remote_players.erase(peer_id)
                remote_player_animations.erase(peer_id)
        "p":
            var peer_id := str(payload.get("from", ""))
            if peer_id != NetworkService.peer_id and not peer_id.is_empty():
                var remote := _ensure_remote_player(peer_id)
                var old_position := remote.position
                remote.position = Vector3(float(payload.get("x", 0.0)), 0.0, float(payload.get("z", 0.0)))
                remote.rotation.y = float(payload.get("ya", 0.0))
                SoldierAnimation.set_motion(remote_player_animations.get(peer_id), old_position.distance_to(remote.position) > 0.03)
        "st":
            _apply_authoritative_state(payload)
        "kill":
            mission_kills += 1
            if is_instance_valid(mission_label):
                mission_label.text = "ARÈNE SERVEUR · %d éliminations · vague %s" % [mission_kills, str(payload.get("w", wave_number))]
        "dead":
            if is_instance_valid(player):
                player.visible = false
                player.set_physics_process(false)
                player.get_node("CameraPivot/Camera3D").current = false
                status_label.text = "ÉLIMINÉ · réapparition serveur en cours…"
        "resp":
            if is_instance_valid(player):
                player.global_position = Vector3(float(payload.get("x", 0.0)), 1.0, float(payload.get("z", 0.0)))
                player.health = 100
                player.visible = true
                player.set_physics_process(true)
                player.get_node("CameraPivot/Camera3D").current = true
                player.health_changed.emit(100, 100)
                status_label.text = "ARÈNE SERVEUR · réapparition"
        "full":
            status_label.text = "Salle complète · maximum 12 joueurs"
        _:
            pass

func _ensure_remote_player(peer_id: String) -> Node3D:
    if remote_players.has(peer_id) and is_instance_valid(remote_players[peer_id]):
        return remote_players[peer_id]
    var avatar := _create_remote_soldier(false)
    avatar.name = "Remote_" + peer_id
    add_child(avatar)
    remote_players[peer_id] = avatar
    remote_player_animations[peer_id] = avatar.get_meta("soldier_animation", null)
    return avatar

func _ensure_remote_enemy(enemy_id: String) -> Node3D:
    if remote_enemies.has(enemy_id) and is_instance_valid(remote_enemies[enemy_id]):
        return remote_enemies[enemy_id]
    var enemy := _create_remote_soldier(true)
    enemy.name = "ServerEnemy_" + enemy_id
    add_child(enemy)
    remote_enemies[enemy_id] = enemy
    remote_enemy_animations[enemy_id] = enemy.get_meta("soldier_animation", null)
    return enemy

func _apply_authoritative_state(payload: Dictionary) -> void:
    wave_number = int(payload.get("w", wave_number))
    var seen_players: Dictionary = {}
    for row in payload.get("pl", []):
        if row.size() < 8:
            continue
        var peer_id := str(row[0])
        if peer_id == NetworkService.peer_id:
            continue
        seen_players[peer_id] = true
        var avatar := _ensure_remote_player(peer_id)
        var old_position := avatar.position
        var target_position := Vector3(float(row[1]), 0.0, float(row[2]))
        avatar.position = avatar.position.lerp(target_position, 0.35)
        avatar.rotation.y = float(row[3])
        avatar.visible = int(row[7]) == 1
        SoldierAnimation.set_motion(remote_player_animations.get(peer_id), old_position.distance_to(avatar.position) > 0.03)
    var seen_enemies: Dictionary = {}
    for row in payload.get("en", []):
        if row.size() < 8:
            continue
        var enemy_id := str(row[0])
        if int(row[7]) == 1:
            if remote_enemies.has(enemy_id):
                remote_enemies[enemy_id].queue_free()
                remote_enemies.erase(enemy_id)
                remote_enemy_animations.erase(enemy_id)
            continue
        seen_enemies[enemy_id] = true
        var enemy := _ensure_remote_enemy(enemy_id)
        var old_position := enemy.position
        var target_position := Vector3(float(row[1]), 0.0, float(row[2]))
        enemy.position = enemy.position.lerp(target_position, 0.45)
        enemy.rotation.y = float(row[3])
        enemy.scale = Vector3.ONE * (2.0 if int(row[6]) == 1 else 1.0)
        SoldierAnimation.set_motion(remote_enemy_animations.get(enemy_id), old_position.distance_to(enemy.position) > 0.03, old_position.distance_to(enemy.position) > 0.15)
    if is_instance_valid(mission_label):
        mission_label.text = "ARÈNE SERVEUR · VAGUE %d · %d JOUEUR(S) · %d MENACES" % [wave_number, payload.get("pl", []).size(), payload.get("en", []).size()]

func _connect_mode_network() -> void:
    if mode_id not in ["duel", "arena", "coop", "server_coop", "total_war"]:
        return
    NetworkService.connection_changed.connect(_on_network_status)
    NetworkService.server_event.connect(_on_server_event)
    NetworkService.connect_multiplayer("duel" if mode_id == "duel" or mode_id == "arena" else "coop", mode_id == "arena")
    status_label.text += " · CONNEXION RÉSEAU"

func _on_network_status(online: bool, message: String) -> void:
    if is_instance_valid(status_label):
        status_label.text = "WARWORLD · " + str(GameCatalog.get_mode(mode_id).name).to_upper() + " · " + message

func _process(delta: float) -> void:
    replay_sample_timer += delta
    if replay_sample_timer >= 0.12:
        replay_sample_timer = 0.0
        if is_instance_valid(player) and not mounted_vehicle and not is_instance_valid(drone):
            var camera := player.get_node_or_null("CameraPivot/Camera3D") as Camera3D
            if camera and camera.current:
                replay_samples.append(camera.global_transform)
                if replay_samples.size() > 32:
                    replay_samples.pop_front()
    if mode_id in ["zone_control", "total_war", "extraction"] and not mission_complete:
        _tick_objective(delta)
    if mode_id == "parkour" and not mission_complete:
        _tick_parkour()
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
            if mode_id == "arena":
                NetworkService.send_multiplayer_event("in", {
                    "x": snappedf(player.global_position.x, 0.1),
                    "z": snappedf(player.global_position.z, 0.1),
                    "ya": snappedf(player.rotation.y, 0.01),
                    "w": 0
                })
            else:
                NetworkService.send_multiplayer_event("p", {
                    "x": snappedf(player.global_position.x, 0.1),
                    "z": snappedf(player.global_position.z, 0.1),
                    "ya": snappedf(player.rotation.y, 0.01),
                    "k": 0,
                    "d": 0
                })
