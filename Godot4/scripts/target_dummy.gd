extends StaticBody3D
## Destructible training target used by the Godot 4 migration test range.
## This is a local gameplay target; it never grants online currency or progression.

@export_range(1, 10000, 1) var max_health: int = 100

var current_health: int = 100
var destroyed: bool = false

func _ready() -> void:
    current_health = maxi(1, max_health)
    destroyed = false

func take_damage(amount: int) -> void:
    if destroyed or amount <= 0:
        return

    current_health = maxi(0, current_health - amount)
    if current_health == 0:
        _destroy()

func _destroy() -> void:
    if destroyed:
        return
    destroyed = true
    hide()
    set_deferred("collision_layer", 0)
    set_deferred("collision_mask", 0)
    queue_free()
