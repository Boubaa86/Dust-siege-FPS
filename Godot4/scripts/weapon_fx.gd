extends Node
## Lightweight first-person weapon feedback: muzzle flash, camera kick and brass ejection.

var player: CharacterBody3D
var camera: Camera3D
var muzzle_light: OmniLight3D
var flash_tween: Tween
var camera_tween: Tween
var casings: Array[Node3D] = []
var base_fov := 78.0

func _ready() -> void:
    player = get_parent() as CharacterBody3D
    if not is_instance_valid(player):
        return
    camera = player.get_node_or_null("CameraPivot/Camera3D") as Camera3D
    if not is_instance_valid(camera):
        return
    base_fov = camera.fov
    _create_muzzle_flash()
    if player.has_signal("weapon_fired"):
        player.weapon_fired.connect(_on_weapon_fired)

func _create_muzzle_flash() -> void:
    muzzle_light = OmniLight3D.new()
    muzzle_light.name = "ProceduralMuzzleFlash"
    muzzle_light.position = Vector3(0.18, -0.14, -0.92)
    muzzle_light.light_color = Color(1.0, 0.72, 0.34)
    muzzle_light.light_energy = 0.0
    muzzle_light.omni_range = 3.2
    muzzle_light.shadow_enabled = false
    camera.add_child(muzzle_light)

func _on_weapon_fired(_direction: Vector3, _weapon_index: int) -> void:
    if not is_instance_valid(camera):
        return
    _flash()
    _camera_kick()
    _eject_casing()

func _flash() -> void:
    if not is_instance_valid(muzzle_light):
        return
    if is_instance_valid(flash_tween) and flash_tween.is_running():
        flash_tween.kill()
    muzzle_light.light_energy = 2.0
    flash_tween = create_tween()
    flash_tween.tween_property(muzzle_light, "light_energy", 0.0, 0.065)

func _camera_kick() -> void:
    if is_instance_valid(camera_tween) and camera_tween.is_running():
        camera_tween.kill()
    camera.fov = base_fov + 1.8
    camera_tween = create_tween()
    camera_tween.set_trans(Tween.TRANS_SINE)
    camera_tween.set_ease(Tween.EASE_OUT)
    camera_tween.tween_property(camera, "fov", base_fov, 0.13)

func _eject_casing() -> void:
    if casings.size() >= 8:
        var oldest: Node3D = casings.pop_front() as Node3D
        if is_instance_valid(oldest):
            oldest.queue_free()
    var casing := MeshInstance3D.new()
    casing.name = "BrassCasing"
    var mesh := CylinderMesh.new()
    mesh.top_radius = 0.018
    mesh.bottom_radius = 0.018
    mesh.height = 0.075
    casing.mesh = mesh
    var material := StandardMaterial3D.new()
    material.albedo_color = Color("#c99a45")
    material.metallic = 0.78
    material.roughness = 0.28
    casing.material_override = material
    var world_root := player.get_parent()
    if not is_instance_valid(world_root):
        return
    world_root.add_child(casing)
    casing.global_position = camera.global_position + camera.global_basis.x * 0.25 - camera.global_basis.y * 0.16 - camera.global_basis.z * 0.28
    casing.global_rotation = camera.global_rotation + Vector3(0.7, 0.4, 0.2)
    casings.append(casing)
    var target := casing.global_position + camera.global_basis.x * 0.42 + Vector3.UP * 0.16 + camera.global_basis.z * 0.12
    var tween := create_tween()
    tween.set_parallel(true)
    tween.set_trans(Tween.TRANS_SINE)
    tween.set_ease(Tween.EASE_OUT)
    tween.tween_property(casing, "global_position", target, 0.32)
    tween.tween_property(casing, "global_rotation", casing.global_rotation + Vector3(5.2, 4.1, 3.4), 0.32)
    tween.chain().tween_interval(0.55)
    tween.tween_callback(func() -> void:
        casings.erase(casing)
        if is_instance_valid(casing):
            casing.queue_free()
    )
