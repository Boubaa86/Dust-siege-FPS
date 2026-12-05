extends CharacterBody3D
## Temporary migration smoke-test controller.
## This is not a replacement for the production player, weapons or touch controls.

@export var walk_speed: float = 5.2
@export var sprint_speed: float = 7.8
@export var jump_velocity: float = 4.5
@export var mouse_sensitivity: float = 0.0022

@onready var camera_pivot: Node3D = $CameraPivot

var gravity: float = float(ProjectSettings.get_setting("physics/3d/default_gravity"))

func _ready() -> void:
    Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _unhandled_input(event: InputEvent) -> void:
    if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
        rotate_y(-event.relative.x * mouse_sensitivity)
        camera_pivot.rotate_x(-event.relative.y * mouse_sensitivity)
        camera_pivot.rotation.x = clampf(camera_pivot.rotation.x, deg_to_rad(-85.0), deg_to_rad(85.0))
    elif event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
        Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
    elif event is InputEventMouseButton and event.pressed:
        Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _physics_process(delta: float) -> void:
    if not is_on_floor():
        velocity.y -= gravity * delta
    elif Input.is_key_pressed(KEY_SPACE):
        velocity.y = jump_velocity

    var input_vector := Vector2.ZERO
    input_vector.x = float(Input.is_key_pressed(KEY_D)) - float(Input.is_key_pressed(KEY_A))
    input_vector.y = float(Input.is_key_pressed(KEY_S)) - float(Input.is_key_pressed(KEY_W))
    input_vector = input_vector.normalized()

    var speed := sprint_speed if Input.is_key_pressed(KEY_SHIFT) else walk_speed
    var direction := (transform.basis * Vector3(input_vector.x, 0.0, input_vector.y)).normalized()

    if direction.length_squared() > 0.0:
        velocity.x = direction.x * speed
        velocity.z = direction.z * speed
    else:
        velocity.x = move_toward(velocity.x, 0.0, walk_speed * 7.0 * delta)
        velocity.z = move_toward(velocity.z, 0.0, walk_speed * 7.0 * delta)

    move_and_slide()
