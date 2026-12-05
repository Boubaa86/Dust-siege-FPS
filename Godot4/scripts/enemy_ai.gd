extends CharacterBody3D
## Lightweight close-combat AI used while the original WARWORLD enemy systems are ported.

signal defeated

@export var max_health := 100
@export var move_speed := 2.7
@export var attack_damage := 8
@export var attack_range := 1.65
@export var attack_cooldown := 1.15

var health := 100
var target: Node3D
var attack_timer := 0.0
var gravity := float(ProjectSettings.get_setting("physics/3d/default_gravity"))
var dead := false
var imported_soldier: Node3D
var animation_player: AnimationPlayer
var infected := false

func _ready() -> void:
    health = max_health
    add_to_group("enemies")
    add_to_group("warworld_enemies")
    if ResourceLoader.exists("res://assets/imported/assets/Military_Male_03.glb"):
        var packed := load("res://assets/imported/assets/Military_Male_03.glb") as PackedScene
        if packed:
            imported_soldier = packed.instantiate() as Node3D
            if imported_soldier:
                imported_soldier.name = "ImportedSoldier"
                imported_soldier.rotation.x = -PI * 0.5
                imported_soldier.scale = Vector3.ONE * 1.9
                add_child(imported_soldier)
                var body_visual := get_node_or_null("BodyVisual")
                if body_visual:
                    body_visual.visible = false
                var head_visual := get_node_or_null("Head")
                if head_visual:
                    head_visual.visible = false
                animation_player = SoldierAnimation.attach(imported_soldier)

func set_target(value: Node3D) -> void:
    target = value

func _physics_process(delta: float) -> void:
    if dead or not is_instance_valid(target):
        velocity.x = move_toward(velocity.x, 0.0, move_speed * 4.0 * delta)
        velocity.z = move_toward(velocity.z, 0.0, move_speed * 4.0 * delta)
        SoldierAnimation.set_motion(animation_player, false)
        move_and_slide()
        return

    attack_timer = maxf(0.0, attack_timer - delta)
    var offset := target.global_position - global_position
    offset.y = 0.0
    var distance := offset.length()

    if distance > attack_range:
        var direction := offset.normalized()
        velocity.x = direction.x * move_speed
        velocity.z = direction.z * move_speed
        if direction.length_squared() > 0.001:
            look_at(global_position + direction, Vector3.UP)
    else:
        velocity.x = move_toward(velocity.x, 0.0, move_speed * 5.0 * delta)
        velocity.z = move_toward(velocity.z, 0.0, move_speed * 5.0 * delta)
        if attack_timer <= 0.0 and target.has_method("take_damage"):
            target.call("take_damage", attack_damage)
            attack_timer = attack_cooldown

    if not is_on_floor():
        velocity.y -= gravity * delta
    else:
        velocity.y = 0.0
    SoldierAnimation.set_motion(animation_player, velocity.length() > 0.1, velocity.length() > move_speed * 0.8)
    move_and_slide()

func set_infected(enabled: bool) -> void:
    infected = enabled
    if is_instance_valid(imported_soldier):
        for node in imported_soldier.find_children("*", "MeshInstance3D", true, false):
            var mesh_node := node as MeshInstance3D
            var active := mesh_node.get_active_material(0)
            if active is StandardMaterial3D:
                var material := active.duplicate() as StandardMaterial3D
                material.albedo_color = material.albedo_color.lerp(Color("#557b38"), 0.38)
                mesh_node.material_override = material
    else:
        var body := get_node_or_null("BodyVisual") as MeshInstance3D
        if body:
            var material := StandardMaterial3D.new()
            material.albedo_color = Color("#557b38")
            body.material_override = material

func take_damage(amount: int) -> void:
    if dead:
        return
    health = maxi(0, health - maxi(0, amount))
    if health <= 0:
        dead = true
        defeated.emit()
        queue_free()
