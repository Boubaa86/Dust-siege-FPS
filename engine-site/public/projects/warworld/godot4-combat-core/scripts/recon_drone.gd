extends Node3D
## Low-cost scout drone camera. Movement is driven by the on-screen hold buttons.

var move_speed := 10.0
var pressed_controls: Dictionary = {}
var drone_camera: Camera3D

func _ready() -> void:
    name = "ReconDrone"
    var body := MeshInstance3D.new()
    var shell := BoxMesh.new()
    shell.size = Vector3(0.55, 0.16, 0.55)
    body.mesh = shell
    var shell_material := StandardMaterial3D.new()
    shell_material.albedo_color = Color("#26343b")
    shell_material.metallic = 0.42
    shell_material.roughness = 0.48
    body.material_override = shell_material
    add_child(body)
    for side in [-1.0, 1.0]:
        for front in [-1.0, 1.0]:
            var arm := MeshInstance3D.new()
            var arm_mesh := BoxMesh.new()
            arm_mesh.size = Vector3(0.72, 0.035, 0.045)
            arm.mesh = arm_mesh
            arm.position = Vector3(side * 0.34, 0.0, front * 0.34)
            arm.rotation.y = PI * 0.25
            arm.material_override = shell_material
            add_child(arm)
    drone_camera = Camera3D.new()
    drone_camera.name = "ScoutCamera"
    drone_camera.position = Vector3(0.0, 5.2, 7.8)
    drone_camera.rotation_degrees.x = -27.0
    drone_camera.current = false
    add_child(drone_camera)

func set_control(control_name: String, pressed: bool) -> void:
    pressed_controls[control_name] = pressed

func _physics_process(delta: float) -> void:
    var forward := float(pressed_controls.get("forward", false)) - float(pressed_controls.get("back", false))
    var strafe := float(pressed_controls.get("right", false)) - float(pressed_controls.get("left", false))
    var vertical := float(pressed_controls.get("up", false)) - float(pressed_controls.get("down", false))
    var direction := Vector3(strafe, vertical, -forward)
    if direction.length_squared() > 0.001:
        global_position += direction.normalized() * move_speed * delta

func activate() -> void:
    if is_instance_valid(drone_camera):
        drone_camera.make_current()

func deactivate() -> void:
    if is_instance_valid(drone_camera):
        drone_camera.current = false
    pressed_controls.clear()
