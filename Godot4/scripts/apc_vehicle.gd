extends VehicleBody3D
## Prototype APC vehicle. Instantiate this node in a 3D scene to enable driving.
## Controls: W/S throttle and reverse, A/D steering, Space handbrake.

@export var engine_power := 1150.0
@export var reverse_power := 650.0
@export var steering_limit := 0.42
@export var steering_speed := 2.4
@export var brake_force := 24.0

var steering_target := 0.0
var brake_pressed := false

func _ready() -> void:
    mass = 4200.0
    center_of_mass = Vector3(0, -0.55, 0)
    linear_damp = 0.18
    angular_damp = 1.4
    _build_chassis()
    _build_wheels()
    _ensure_vehicle_actions()

func _build_chassis() -> void:
    var chassis_mesh := MeshInstance3D.new()
    var box := BoxMesh.new()
    box.size = Vector3(2.35, 1.15, 4.65)
    chassis_mesh.mesh = box
    chassis_mesh.position = Vector3(0, 0.42, 0)
    chassis_mesh.material_override = _material(Color("#46534b"), 0.88)
    add_child(chassis_mesh)

    var hull_collision := CollisionShape3D.new()
    var hull_shape := BoxShape3D.new()
    hull_shape.size = Vector3(2.25, 1.0, 4.45)
    hull_collision.shape = hull_shape
    hull_collision.position = Vector3(0, 0.42, 0)
    add_child(hull_collision)

    var upper := MeshInstance3D.new()
    var upper_box := BoxMesh.new()
    upper_box.size = Vector3(1.75, 0.52, 2.05)
    upper.mesh = upper_box
    upper.position = Vector3(0, 1.15, -0.25)
    upper.material_override = _material(Color("#59665b"), 0.82)
    add_child(upper)

    var turret := Node3D.new()
    turret.name = "Turret"
    turret.position = Vector3(0, 1.48, -0.45)
    add_child(turret)
    var turret_mesh := MeshInstance3D.new()
    var turret_box := BoxMesh.new()
    turret_box.size = Vector3(1.05, 0.42, 1.0)
    turret_mesh.mesh = turret_box
    turret_mesh.material_override = _material(Color("#3c4840"), 0.8)
    turret.add_child(turret_mesh)
    var barrel := MeshInstance3D.new()
    var barrel_mesh := CylinderMesh.new()
    barrel_mesh.top_radius = 0.075
    barrel_mesh.bottom_radius = 0.09
    barrel_mesh.height = 1.55
    barrel.mesh = barrel_mesh
    barrel.rotation.x = PI * 0.5
    barrel.position = Vector3(0, 0.04, -0.82)
    barrel.material_override = _material(Color("#252b27"), 0.55)
    turret.add_child(barrel)

    for side in [-1.0, 1.0]:
        var lamp := MeshInstance3D.new()
        var lamp_mesh := SphereMesh.new()
        lamp_mesh.radius = 0.11
        lamp_mesh.height = 0.22
        lamp.mesh = lamp_mesh
        lamp.position = Vector3(side * 0.82, 0.5, -2.31)
        var lamp_mat := _material(Color("#f4e7b0"), 0.3)
        lamp_mat.emission_enabled = true
        lamp_mat.emission = Color("#d6bd70")
        lamp.material_override = lamp_mat
        add_child(lamp)

func _build_wheels() -> void:
    # Six wheels per side: three forward/steerable axles and three rear traction axles.
    for side in [-1.0, 1.0]:
        for axle in range(3):
            var wheel := VehicleWheel3D.new()
            wheel.name = "Wheel_%s_%d" % ["L" if side < 0.0 else "R", axle]
            wheel.position = Vector3(side * 1.12, 0.0, -1.55 + float(axle) * 1.5)
            wheel.wheel_radius = 0.43
            wheel.wheel_rest_length = 0.22
            wheel.suspension_travel = 0.18
            wheel.suspension_stiffness = 28.0
            wheel.damping_compression = 4.2
            wheel.damping_relaxation = 4.8
            wheel.wheel_friction_slip = 3.2
            wheel.use_as_traction = axle >= 1
            wheel.use_as_steering = axle == 0
            add_child(wheel)

            var tire := MeshInstance3D.new()
            var tire_mesh := CylinderMesh.new()
            tire_mesh.top_radius = 0.43
            tire_mesh.bottom_radius = 0.43
            tire_mesh.height = 0.28
            tire.mesh = tire_mesh
            tire.rotation.z = PI * 0.5
            tire.material_override = _material(Color("#202321"), 0.98)
            wheel.add_child(tire)

func _ensure_vehicle_actions() -> void:
    _bind_key("vehicle_forward", KEY_W)
    _bind_key("vehicle_reverse", KEY_S)
    _bind_key("vehicle_left", KEY_A)
    _bind_key("vehicle_right", KEY_D)
    _bind_key("vehicle_brake", KEY_SPACE)

func _bind_key(action: String, key: Key) -> void:
    if not InputMap.has_action(action):
        InputMap.add_action(action)
    var event := InputEventKey.new()
    event.physical_keycode = key
    if not InputMap.action_has_event(action, event):
        InputMap.action_add_event(action, event)

func _physics_process(delta: float) -> void:
    var throttle := Input.get_action_strength("vehicle_forward") - Input.get_action_strength("vehicle_reverse")
    engine_force = throttle * (engine_power if throttle >= 0.0 else reverse_power)
    steering_target = (Input.get_action_strength("vehicle_left") - Input.get_action_strength("vehicle_right")) * steering_limit
    steering = move_toward(steering, steering_target, steering_speed * delta)
    brake_pressed = Input.is_action_pressed("vehicle_brake")
    brake = brake_force if brake_pressed else 0.0

func _material(color: Color, roughness_value: float) -> StandardMaterial3D:
    var material := StandardMaterial3D.new()
    material.albedo_color = color
    material.roughness = roughness_value
    material.metallic = 0.18
    return material
