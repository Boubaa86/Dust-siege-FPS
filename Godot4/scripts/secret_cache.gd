extends Area3D
## Hidden collectible. The game world handles the one-time reward and persistence.

signal discovered(cache_id: String)
@export var cache_id := "cache_unknown"

func _ready() -> void:
    name = "SecretCache_" + cache_id
    collision_layer = 0
    collision_mask = 1
    monitoring = true
    var shape_node := CollisionShape3D.new()
    var sphere := SphereShape3D.new()
    sphere.radius = 1.45
    shape_node.shape = sphere
    add_child(shape_node)
    var crate := MeshInstance3D.new()
    var box := BoxMesh.new()
    box.size = Vector3(0.68, 0.48, 0.56)
    crate.mesh = box
    var material := StandardMaterial3D.new()
    material.albedo_color = Color("#b68a3e")
    material.metallic = 0.5
    material.roughness = 0.34
    material.emission_enabled = true
    material.emission = Color("#d7a64e")
    material.emission_energy_multiplier = 0.35
    crate.material_override = material
    crate.position.y = 0.35
    add_child(crate)
    var light := OmniLight3D.new()
    light.light_color = Color("#e6bd67")
    light.light_energy = 0.55
    light.omni_range = 4.0
    light.position.y = 0.7
    add_child(light)
    body_entered.connect(_on_body_entered)

func _process(delta: float) -> void:
    rotate_y(delta * 0.45)

func _on_body_entered(body: Node3D) -> void:
    if body.is_in_group("player"):
        discovered.emit(cache_id)
