extends StaticBody3D
## Simple damageable target used by the migration test range.

@export var max_health := 100
var health := 100

func _ready() -> void:
    health = max_health

func take_damage(amount: int) -> void:
    health = maxi(0, health - maxi(0, amount))
    if health == 0:
        queue_free()
