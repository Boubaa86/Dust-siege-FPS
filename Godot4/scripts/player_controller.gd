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

var gravity := float(ProjectSettings.get_setting("physics/3d/default_gravity"))
var pitch := 0.0
var invert_y := false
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

func _ready() -> void:
    Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
    _ensure_actions()
    var sensitivity := float(ProfileStore.get_setting("sensitivity", 1.0))
    mouse_sensitivity *= sensitivity
    touch_sensitivity *= sensitivity
    invert_y = bool(ProfileStore.get_setting("invert_y", false))

func _ensure_actions() -> void:
    _add_key_action("move_forward", KEY_W)
    _add_key_action("move_back", KEY_S)
    _add_key_action("move_left", KEY_A)
    _add_key_action("move_right", KEY_D)
    _add_key_action("jump", KEY_SPACE)
    _add_key_action("sprint", KEY_SHIFT)
    _add_key_action("reload", KEY_R)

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

func _physics_process(delta: float) -> void:
    if look_finger != -1 and touch_look.length_squared() > 0.0:
        _rotate_view(touch_look * touch_sensitivity)
        touch_look = Vector2.ZERO

    if not is_on_floor():
        velocity.y -= gravity * delta
    elif Input.is_action_just_pressed("jump"):
        velocity.y = jump_velocity

    var input_axis := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
    if move_finger != -1:
        input_axis = move_input
    var direction := (transform.basis * Vector3(input_axis.x, 0.0, input_axis.y)).normalized()
    var speed := sprint_speed if Input.is_action_pressed("sprint") or sprint_toggled else walk_speed
    var horizontal := direction * speed
    velocity.x = move_toward(velocity.x, horizontal.x, 24.0 * delta)
    velocity.z = move_toward(velocity.z, horizontal.z, 24.0 * delta)
    move_and_slide()

func toggle_sprint() -> void:
    sprint_toggled = not sprint_toggled

func reload_weapon() -> void:
    ammo = magazine_size

func take_damage(amount: int) -> void:
    health = maxi(0, health - maxi(0, amount))
    health_changed.emit(health, 100)
    if health <= 0:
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
    var query := PhysicsRayQueryParameters3D.create(camera.global_position, camera.global_position - camera.global_basis.z * weapon_range)
    query.exclude = [get_rid()]
    var hit := get_world_3d().direct_space_state.intersect_ray(query)
    if not hit.is_empty():
        var collider: Object = hit.get("collider")
        if collider != null and collider.has_method("take_damage"):
            collider.call("take_damage", damage)

func get_ammo_text() -> String:
    return str(ammo) + " / " + str(magazine_size)
