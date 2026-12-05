extends StaticBody3D
## Damageable combat target used by mode objectives.

signal defeated

@export var max_health := 100
var health := 100
var is_defeated := false

func _ready() -> void:
    health = max_health

func take_damage(amount: int) -> void:
    if is_defeated:
        return
    health = maxi(0, health - maxi(0, amount))
    if health == 0:
        is_defeated = true
        defeated.emit()
        queue_free()
