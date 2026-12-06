extends StaticBody3D
## Lightweight shootable cover prop used by the local battlefield.

@export var max_health := 180
var health := 180
var destroyed := false

func _ready() -> void:
    health = max_health
    add_to_group("warworld_destructibles")

func take_damage(amount: int) -> void:
    if destroyed:
        return
    health = maxi(0, health - maxi(0, amount))
    if health <= 0:
        destroyed = true
        collision_layer = 0
        collision_mask = 0
        for child in get_children():
            if child is CollisionShape3D:
                (child as CollisionShape3D).disabled = true
        var tween := create_tween()
        tween.tween_property(self, "scale", Vector3(0.08, 0.08, 0.08), 0.22)
        tween.finished.connect(queue_free)
    else:
        var mesh := get_node_or_null("MeshInstance3D") as MeshInstance3D
        if mesh:
            var material := mesh.material_override as StandardMaterial3D
            if material:
                var damaged := material.duplicate() as StandardMaterial3D
                damaged.albedo_color = damaged.albedo_color.darkened(0.16)
                mesh.material_override = damaged
