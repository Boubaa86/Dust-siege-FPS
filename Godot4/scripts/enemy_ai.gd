extends CharacterBody3D
## WARWORLD combat AI: grounded movement, obstacle-aware pursuit and line-of-sight attacks.

signal defeated

@export var max_health := 100
@export var move_speed := 2.7
@export var acceleration := 11.0
@export var attack_damage := 8
@export var attack_range := 1.65
@export var attack_cooldown := 1.15
@export var sight_range := 42.0
@export var eye_height := 1.15

var health := 100
var target: Node3D
var attack_timer := 0.0
var gravity := float(ProjectSettings.get_setting("physics/3d/default_gravity"))
var dead := false
var imported_soldier: Node3D
var animation_player: AnimationPlayer
var infected := false
var avoidance_side := 1.0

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
                imported_soldier.scale = Vector3.ONE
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

func _has_line_of_sight() -> bool:
    if not is_instance_valid(target):
        return false
    var from := global_position + Vector3.UP * eye_height
    var to := target.global_position + Vector3.UP * 1.0
    var query := PhysicsRayQueryParameters3D.create(from, to)
    query.exclude = [get_rid()]
    query.collision_mask = collision_mask
    var hit := get_world_3d().direct_space_state.intersect_ray(query)
    if hit.is_empty():
        return true
    return hit.get("collider") == target

func _physics_process(delta: float) -> void:
    if dead:
        return

    attack_timer = maxf(0.0, attack_timer - delta)
    var has_target := is_instance_valid(target)
    var offset := Vector3.ZERO
    var distance := INF
    var visible_target := false

    if has_target:
        offset = target.global_position - global_position
        offset.y = 0.0
        distance = offset.length()
        visible_target = distance <= sight_range and _has_line_of_sight()

    var desired := Vector3.ZERO
    if has_target and distance > attack_range:
        desired = offset.normalized() * move_speed
        if not visible_target:
            # Slide along a blocking surface instead of repeatedly pushing into it.
            var from := global_position + Vector3.UP * eye_height
            var to := target.global_position + Vector3.UP * 1.0
            var query := PhysicsRayQueryParameters3D.create(from, to)
            query.exclude = [get_rid()]
            query.collision_mask = collision_mask
            var obstacle := get_world_3d().direct_space_state.intersect_ray(query)
            if not obstacle.is_empty() and obstacle.get("collider") != target:
                var normal: Vector3 = obstacle.get("normal", Vector3.ZERO)
                var tangent := normal.cross(Vector3.UP).normalized()
                if tangent.length_squared() > 0.01:
                    if tangent.dot(offset) < 0.0:
                        tangent = -tangent
                    desired = tangent * move_speed * 0.72
        if desired.length_squared() > 0.001:
            look_at(global_position + Vector3(desired.x, 0.0, desired.z), Vector3.UP)
    elif has_target and distance <= attack_range and visible_target:
        if attack_timer <= 0.0 and target.has_method("take_damage"):
            target.call("take_damage", attack_damage)
            attack_timer = attack_cooldown

    velocity.x = move_toward(velocity.x, desired.x, acceleration * delta)
    velocity.z = move_toward(velocity.z, desired.z, acceleration * delta)
    if not is_on_floor():
        velocity.y -= gravity * delta
    else:
        velocity.y = 0.0

    SoldierAnimation.set_motion(animation_player, Vector2(velocity.x, velocity.z).length() > 0.1, Vector2(velocity.x, velocity.z).length() > move_speed * 0.8)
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
