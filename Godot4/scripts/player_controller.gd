extends CharacterBody3D
## FPS controller for keyboard/mouse and two-thumb mobile input.

@export var walk_speed := 5.2
@export var sprint_speed := 7.8
@export var jump_velocity := 4.5
@export var mouse_sensitivity := 0.0022
@export var touch_sensitivity := 0.004
@export var fire_rate := 0.16
@export var damage := 34
@export var weapon_range := 120.0

@onready var camera_pivot: Node3D = $CameraPivot
@onready var camera: Camera3D = $CameraPivot/Camera3D
@onready var body_collision: CollisionShape3D = $CollisionShape3D

var gravity := float(ProjectSettings.get_setting("physics/3d/default_gravity"))
var pitch := 0.0
var invert_y := false
var weapon_visual: Node3D
var weapon_base_position := Vector3(0.28, -0.24, -0.52)
var weapon_bob_time := 0.0
var weapon_recoil := 0.0
var weapon_animation_offset := Vector3.ZERO
var weapon_animation_rotation := Vector3.ZERO
var weapon_animation_tween: Tween
var is_crouched := false
var is_sliding := false
var slide_time_left := 0.0
var slide_direction := Vector3.ZERO
const CROUCH_SPEED := 2.8
const SLIDE_SPEED := 10.4
var selected_weapon := "rifle"
var move_finger := -1
var look_finger := -1
var move_origin := Vector2.ZERO
var move_input := Vector2.ZERO
var touch_look := Vector2.ZERO
var sprint_toggled := false
var next_fire_time := 0.0
var ammo := 30
var magazine_size := 30
var health := 100
signal health_changed(current: int, maximum: int)
signal player_died
signal weapon_fired(direction: Vector3, weapon_index: int)

func _ready() -> void:
    Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
    _ensure_actions()
    if body_collision.shape is CapsuleShape3D:
        body_collision.shape = (body_collision.shape as CapsuleShape3D).duplicate()
    var sensitivity := float(ProfileStore.get_setting("sensitivity", 1.0))
    mouse_sensitivity *= sensitivity
    touch_sensitivity *= sensitivity
    invert_y = bool(ProfileStore.get_setting("invert_y", false))
    _apply_weapon_loadout()


func _apply_weapon_loadout() -> void:
    var owned: Array = ProfileStore.profile.get("owned_weapons", ["rifle"])
    selected_weapon = str(ProfileStore.profile.get("selected_weapon", "rifle"))
    if not owned.has(selected_weapon):
        selected_weapon = "rifle"
        ProfileStore.profile["selected_weapon"] = selected_weapon
        ProfileStore.save_profile()
    var specs := {
        "rifle":{"damage":34,"rate":0.16,"mag":30,"range":120.0},
        "smg":{"damage":22,"rate":0.095,"mag":36,"range":85.0},
        "shotgun":{"damage":80,"rate":0.78,"mag":8,"range":32.0},
        "sniper":{"damage":100,"rate":1.0,"mag":5,"range":240.0}
    }
    var spec: Dictionary = specs.get(selected_weapon, specs.rifle)
    damage = int(spec.damage)
    fire_rate = float(spec.rate)
    magazine_size = int(spec.mag)
    weapon_range = float(spec.range)
    ammo = magazine_size
    _build_first_person_weapon()

func _build_first_person_weapon() -> void:
    if is_instance_valid(weapon_visual):
        weapon_visual.queue_free()
    weapon_visual = Node3D.new()
    weapon_visual.position = weapon_base_position
    weapon_animation_offset = Vector3.ZERO
    weapon_animation_rotation = Vector3.ZERO
    camera.add_child(weapon_visual)
    if selected_weapon == "rifle" and ResourceLoader.exists("res://assets/imported/assets/dust_siege_soldat.glb"):
        _build_imported_rifle()
        return
    var skin_colors := {
        "steel":Color("#65737d"), "desert":Color("#a98755"), "forest":Color("#53694a"),
        "black":Color("#20262b"), "gold":Color("#c79b42"), "arctic":Color("#b7cbd4"),
        "red":Color("#8c3434"), "purple":Color("#624b83")
    }
    var skin := str(ProfileStore.profile.get("weapon_skin", "steel"))
    var metal := _weapon_material(skin_colors.get(skin, skin_colors.steel), 0.38)
    var dark := _weapon_material(Color("#171d22"), 0.62)
    var polymer := _weapon_material(Color("#343a3e"), 0.78)
    if selected_weapon == "shotgun":
        _weapon_box(weapon_visual, Vector3(0.14, 0.16, 0.58), Vector3(0, 0, 0), metal)
        _weapon_box(weapon_visual, Vector3(0.12, 0.13, 0.25), Vector3(0, -0.12, 0.08), polymer)
        _weapon_box(weapon_visual, Vector3(0.09, 0.09, 0.62), Vector3(0, 0.015, -0.48), dark)
    elif selected_weapon == "sniper":
        _weapon_box(weapon_visual, Vector3(0.13, 0.15, 0.62), Vector3(0, 0, 0), metal)
        _weapon_box(weapon_visual, Vector3(0.10, 0.10, 0.78), Vector3(0, 0.01, -0.65), dark)
        _weapon_box(weapon_visual, Vector3(0.11, 0.16, 0.28), Vector3(0, 0.13, -0.16), polymer)
        _weapon_box(weapon_visual, Vector3(0.09, 0.09, 0.25), Vector3(0, -0.15, 0.10), polymer)
    elif selected_weapon == "smg":
        _weapon_box(weapon_visual, Vector3(0.14, 0.17, 0.48), Vector3(0, 0, 0), metal)
        _weapon_box(weapon_visual, Vector3(0.09, 0.09, 0.35), Vector3(0, 0, -0.37), dark)
        _weapon_box(weapon_visual, Vector3(0.10, 0.22, 0.12), Vector3(0, -0.18, 0.04), polymer)
    else:
        _weapon_box(weapon_visual, Vector3(0.15, 0.17, 0.56), Vector3(0, 0, 0), metal)
        _weapon_box(weapon_visual, Vector3(0.09, 0.09, 0.58), Vector3(0, 0.01, -0.52), dark)
        _weapon_box(weapon_visual, Vector3(0.11, 0.22, 0.16), Vector3(0, -0.18, 0.02), polymer)
        _weapon_box(weapon_visual, Vector3(0.10, 0.12, 0.28), Vector3(0, 0.13, -0.04), dark)
    var mods: Dictionary = ProfileStore.profile.get("weapon_mods", {})
    if bool(mods.get("optic", false)) or bool(mods.get("scope", false)):
        _weapon_box(weapon_visual, Vector3(0.08, 0.08, 0.24), Vector3(0, 0.16, -0.05), dark)
    if bool(mods.get("suppressor", false)):
        _weapon_box(weapon_visual, Vector3(0.10, 0.10, 0.25), Vector3(0, 0.01, -0.88), dark)
    if bool(mods.get("grip", false)):
        _weapon_box(weapon_visual, Vector3(0.09, 0.17, 0.11), Vector3(0, -0.13, -0.23), polymer)

func _build_imported_rifle() -> void:
    var packed := load("res://assets/imported/assets/dust_siege_soldat.glb") as PackedScene
    if packed == null:
        return
    var model := packed.instantiate() as Node3D
    if model == null:
        return
    model.name = "OriginalRifleAndArms"
    model.rotation.x = -PI * 0.5
    model.position = Vector3(0, -1.0, 0)
    weapon_visual.add_child(model)
    var mods: Dictionary = ProfileStore.profile.get("weapon_mods", {})
    var colors := {
        "steel":Color("#65737d"), "desert":Color("#a98755"), "forest":Color("#53694a"),
        "black":Color("#20262b"), "gold":Color("#c79b42"), "arctic":Color("#b7cbd4"),
        "red":Color("#8c3434"), "purple":Color("#624b83")
    }
    var tint: Color = colors.get(str(ProfileStore.profile.get("weapon_skin", "steel")), colors.steel)
    for node in model.find_children("*", "MeshInstance3D", true, false):
        var part := node as MeshInstance3D
        var part_name := part.name.to_lower()
        var is_rifle_part := part_name.begins_with("rifle_")
        var is_arm_part := part_name in ["left_shoulder", "right_shoulder", "left_upper_arm", "left_forearm", "left_glove", "right_upper_arm", "right_forearm", "right_glove"]
        part.visible = is_rifle_part or is_arm_part
        if part_name == "rifle_optic":
            part.visible = bool(mods.get("optic", false)) or bool(mods.get("scope", false))
            if bool(mods.get("scope", false)):
                part.scale = Vector3(1.2, 1.2, 1.35)
        elif part_name == "rifle_grip":
            part.visible = bool(mods.get("grip", false))
        elif part_name == "rifle_magazine" and bool(mods.get("mag", false)):
            part.scale = Vector3(1.0, 1.35, 1.0)
        if is_rifle_part:
            var active := part.get_active_material(0)
            if active is StandardMaterial3D:
                var material := active.duplicate() as StandardMaterial3D
                material.albedo_color = material.albedo_color.lerp(tint, 0.38)
                part.material_override = material
    if bool(mods.get("suppressor", false)):
        _weapon_cylinder(weapon_visual, 0.047, 0.30, Vector3(0, 0.06, -1.58), Color("#252b30"))
    elif bool(mods.get("brake", false)):
        _weapon_cylinder(weapon_visual, 0.052, 0.13, Vector3(0, 0.06, -1.48), Color("#343c42"))
    if bool(mods.get("laser", false)):
        var laser_material := _weapon_material(Color("#d84b45"), 0.35)
        laser_material.emission_enabled = true
        laser_material.emission = Color("#d84b45")
        _weapon_box(weapon_visual, Vector3(0.07, 0.06, 0.15), Vector3(0.13, -0.02, -0.70), laser_material)

func _weapon_cylinder(parent: Node3D, radius: float, length: float, pos: Vector3, color: Color) -> void:
    var part := MeshInstance3D.new()
    var mesh := CylinderMesh.new()
    mesh.top_radius = radius
    mesh.bottom_radius = radius
    mesh.height = length
    part.mesh = mesh
    part.position = pos
    part.rotation.x = PI * 0.5
    part.material_override = _weapon_material(color, 0.42)
    parent.add_child(part)

func _weapon_box(parent: Node3D, dimensions: Vector3, pos: Vector3, material: Material) -> void:
    var part := MeshInstance3D.new()
    var mesh := BoxMesh.new()
    mesh.size = dimensions
    part.mesh = mesh
    part.material_override = material
    part.position = pos
    parent.add_child(part)

func _weapon_material(color: Color, roughness: float) -> StandardMaterial3D:
    var material := StandardMaterial3D.new()
    material.albedo_color = color
    material.metallic = 0.42
    material.roughness = roughness
    return material

func _ensure_actions() -> void:
    _add_key_action("move_forward", KEY_W)
    _add_key_action("move_back", KEY_S)
    _add_key_action("move_left", KEY_A)
    _add_key_action("move_right", KEY_D)
    _add_key_action("jump", KEY_SPACE)
    _add_key_action("sprint", KEY_SHIFT)
    _add_key_action("reload", KEY_R)
    _add_key_action("crouch", KEY_C)
    _add_key_action("inspect", KEY_I)

func _add_key_action(action: String, key: Key) -> void:
    if not InputMap.has_action(action):
        InputMap.add_action(action)
    var event := InputEventKey.new()
    event.physical_keycode = key
    if not InputMap.action_has_event(action, event):
        InputMap.action_add_event(action, event)

func _unhandled_input(event: InputEvent) -> void:
    if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
        _rotate_view(event.relative * mouse_sensitivity)
    elif event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
        Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
    elif event is InputEventKey and event.pressed and event.keycode == KEY_R:
        reload_weapon()
    elif event is InputEventMouseButton and event.pressed:
        if event.button_index == MOUSE_BUTTON_LEFT:
            fire_weapon()
        Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
    elif event is InputEventScreenTouch:
        _handle_touch(event)
    elif event is InputEventScreenDrag:
        if event.index == look_finger:
            touch_look += event.relative
        elif event.index == move_finger:
            var scale := maxf(1.0, get_viewport().get_visible_rect().size.y * 0.12)
            move_input = Vector2(
                clampf((event.position.x - move_origin.x) / scale, -1.0, 1.0),
                clampf((event.position.y - move_origin.y) / scale, -1.0, 1.0)
            )

func _handle_touch(event: InputEventScreenTouch) -> void:
    var width := get_viewport().get_visible_rect().size.x
    if event.pressed:
        if event.position.x < width * 0.48 and move_finger == -1:
            move_finger = event.index
            move_origin = event.position
            move_input = Vector2.ZERO
        elif event.position.x >= width * 0.48 and look_finger == -1:
            look_finger = event.index
    else:
        if event.index == move_finger:
            move_finger = -1
            move_input = Vector2.ZERO
        if event.index == look_finger:
            look_finger = -1

func _rotate_view(delta: Vector2) -> void:
    rotate_y(-delta.x)
    var vertical_sign := 1.0 if invert_y else -1.0
    pitch = clampf(pitch + delta.y * vertical_sign, deg_to_rad(-82), deg_to_rad(82))
    camera_pivot.rotation.x = pitch

func _process(delta: float) -> void:
    if Input.is_action_just_pressed("inspect"):
        inspect_weapon()
    if not is_instance_valid(weapon_visual):
        return
    var moving := Vector2(velocity.x, velocity.z).length() > 0.2
    var sprinting := Input.is_action_pressed("sprint") or sprint_toggled
    if moving:
        weapon_bob_time += delta * (13.5 if sprinting else (5.5 if is_crouched else 8.0))
    var bob_scale := 0.58 if is_crouched else 1.0
    var bob := Vector3(sin(weapon_bob_time) * 0.012, absf(cos(weapon_bob_time)) * 0.012 if moving else 0.0, 0.0) * bob_scale
    if sprinting and moving:
        bob.y -= 0.025
    weapon_recoil = move_toward(weapon_recoil, 0.0, delta * 0.18)
    weapon_visual.position = weapon_base_position + bob + Vector3(0, 0, weapon_recoil) + weapon_animation_offset
    weapon_visual.rotation_degrees = weapon_animation_rotation

func _physics_process(delta: float) -> void:
    if look_finger != -1 and touch_look.length_squared() > 0.0:
        _rotate_view(touch_look * touch_sensitivity)
        touch_look = Vector2.ZERO

    if Input.is_action_just_pressed("crouch"):
        _toggle_crouch_or_slide()

    if not is_on_floor():
        velocity.y -= gravity * delta
    elif Input.is_action_just_pressed("jump") and not is_sliding:
        velocity.y = jump_velocity

    if is_sliding:
        slide_time_left -= delta
        velocity.x = move_toward(velocity.x, slide_direction.x * SLIDE_SPEED, 10.0 * delta)
        velocity.z = move_toward(velocity.z, slide_direction.z * SLIDE_SPEED, 10.0 * delta)
        if slide_time_left <= 0.0:
            is_sliding = false
            velocity.x *= 0.55
            velocity.z *= 0.55
            _set_crouched(false)
    else:
        var input_axis := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
        if move_finger != -1:
            input_axis = move_input
        var direction := (transform.basis * Vector3(input_axis.x, 0.0, input_axis.y)).normalized()
        var sprinting := Input.is_action_pressed("sprint") or sprint_toggled
        var speed := CROUCH_SPEED if is_crouched else (sprint_speed if sprinting else walk_speed)
        var horizontal := direction * speed
        velocity.x = move_toward(velocity.x, horizontal.x, 24.0 * delta)
        velocity.z = move_toward(velocity.z, horizontal.z, 24.0 * delta)
    move_and_slide()

func toggle_sprint() -> void:
    sprint_toggled = not sprint_toggled

func _toggle_crouch_or_slide() -> void:
    var sprinting := Input.is_action_pressed("sprint") or sprint_toggled
    if sprinting and is_on_floor() and not is_crouched:
        _begin_slide()
    else:
        _set_crouched(not is_crouched)

func _begin_slide() -> void:
    var horizontal_velocity := Vector3(velocity.x, 0.0, velocity.z)
    slide_direction = horizontal_velocity.normalized() if horizontal_velocity.length() > 0.25 else -global_basis.z
    slide_direction.y = 0.0
    slide_direction = slide_direction.normalized()
    is_sliding = true
    slide_time_left = 0.68
    velocity.x = slide_direction.x * SLIDE_SPEED
    velocity.z = slide_direction.z * SLIDE_SPEED
    _set_crouched(true)

func _set_crouched(enabled: bool) -> void:
    if is_crouched == enabled:
        return
    is_crouched = enabled
    var capsule := body_collision.shape as CapsuleShape3D
    if capsule:
        capsule.height = 1.25 if enabled else 1.8
    body_collision.position.y = -0.26 if enabled else 0.0
    var target_height := 1.02 if enabled else 1.55
    var camera_tween := create_tween()
    camera_tween.set_trans(Tween.TRANS_SINE)
    camera_tween.set_ease(Tween.EASE_OUT)
    camera_tween.tween_property(camera_pivot, "position", Vector3(0.0, target_height, 0.0), 0.16)

func _animate_weapon(action: String) -> void:
    if not is_instance_valid(weapon_visual):
        return
    if is_instance_valid(weapon_animation_tween) and weapon_animation_tween.is_running():
        weapon_animation_tween.kill()
    weapon_animation_offset = Vector3.ZERO
    weapon_animation_rotation = Vector3.ZERO
    weapon_animation_tween = create_tween()
    weapon_animation_tween.set_trans(Tween.TRANS_SINE)
    weapon_animation_tween.set_ease(Tween.EASE_IN_OUT)
    if action == "reload":
        weapon_animation_tween.tween_property(self, "weapon_animation_offset", Vector3(0.0, -0.48, 0.18), 0.2)
        weapon_animation_tween.parallel().tween_property(self, "weapon_animation_rotation", Vector3(28.0, 0.0, -13.0), 0.2)
        weapon_animation_tween.tween_interval(0.12)
        weapon_animation_tween.tween_property(self, "weapon_animation_offset", Vector3(0.02, -0.08, 0.02), 0.14)
        weapon_animation_tween.parallel().tween_property(self, "weapon_animation_rotation", Vector3(8.0, -8.0, 4.0), 0.14)
        weapon_animation_tween.tween_property(self, "weapon_animation_offset", Vector3.ZERO, 0.22)
        weapon_animation_tween.parallel().tween_property(self, "weapon_animation_rotation", Vector3.ZERO, 0.22)
    else:
        weapon_animation_tween.tween_property(self, "weapon_animation_offset", Vector3(0.22, 0.02, 0.10), 0.24)
        weapon_animation_tween.parallel().tween_property(self, "weapon_animation_rotation", Vector3(12.0, 34.0, -24.0), 0.24)
        weapon_animation_tween.tween_property(self, "weapon_animation_offset", Vector3(-0.12, -0.04, 0.03), 0.26)
        weapon_animation_tween.parallel().tween_property(self, "weapon_animation_rotation", Vector3(-9.0, -22.0, 13.0), 0.26)
        weapon_animation_tween.tween_property(self, "weapon_animation_offset", Vector3.ZERO, 0.25)
        weapon_animation_tween.parallel().tween_property(self, "weapon_animation_rotation", Vector3.ZERO, 0.25)

func reload_weapon() -> void:
    if ammo >= magazine_size:
        return
    ammo = magazine_size
    _animate_weapon("reload")

func inspect_weapon() -> void:
    _animate_weapon("inspect")

func take_damage(amount: int) -> void:
    health = maxi(0, health - maxi(0, amount))
    health_changed.emit(health, 100)
    if health <= 0:
        player_died.emit()
        health = 100
        global_position = Vector3(0, 1, 4)
        velocity = Vector3.ZERO
        health_changed.emit(health, 100)

func fire_weapon() -> void:
    var now := float(Time.get_ticks_msec()) / 1000.0
    if now < next_fire_time or ammo <= 0:
        return
    next_fire_time = now + fire_rate
    ammo -= 1
    weapon_recoil = 0.045 if selected_weapon == "sniper" else 0.025
    var query := PhysicsRayQueryParameters3D.create(camera.global_position, camera.global_position - camera.global_basis.z * weapon_range)
    query.exclude = [get_rid()]
    var mode_id := str(get_tree().root.get_meta("selected_mode", ""))
    var direction := -camera.global_basis.z
    if mode_id == "arena" and NetworkService.socket_active:
        var weapon_index := 0 if selected_weapon in ["rifle", "smg"] else (1 if selected_weapon == "shotgun" else 2)
        NetworkService.send_multiplayer_event("shot", {"w":weapon_index, "dx":direction.x, "dz":direction.z})
        weapon_fired.emit(direction, weapon_index)
        return
    var hit := get_world_3d().direct_space_state.intersect_ray(query)
    if not hit.is_empty():
        var collider: Object = hit.get("collider")
        if collider != null and collider.has_method("take_damage"):
            collider.call("take_damage", damage)
    weapon_fired.emit(direction, 0 if selected_weapon in ["rifle", "smg"] else (1 if selected_weapon == "shotgun" else 2))

func get_ammo_text() -> String:
    return str(ammo) + " / " + str(magazine_size)
