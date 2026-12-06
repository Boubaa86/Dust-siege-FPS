extends CharacterBody3D
## Lightweight ally that follows the player and supports against nearby hostiles.

@export var move_speed := 4.2
@export var attack_range := 11.0
@export var follow_distance := 3.4
var leader: Node3D
var attack_timer := 0.0
var gravity := float(ProjectSettings.get_setting("physics/3d/default_gravity"))
var animation_player: AnimationPlayer

func _ready() -> void:
    add_to_group("warworld_allies")
    var capsule := CollisionShape3D.new()
    var shape := CapsuleShape3D.new()
    shape.radius = 0.34
    shape.height = 1.75
    capsule.shape = shape
    capsule.position.y = 0.88
    add_child(capsule)
    if ResourceLoader.exists("res://assets/imported/assets/Military_Male_03.glb"):
        var packed := load("res://assets/imported/assets/Military_Male_03.glb") as PackedScene
        if packed:
            var soldier := packed.instantiate() as Node3D
            if soldier:
                soldier.rotation.x = -PI * 0.5
                add_child(soldier)
                animation_player = SoldierAnimation.attach(soldier)
    if get_child_count() <= 1:
        var body := MeshInstance3D.new()
        var mesh := CapsuleMesh.new()
        mesh.radius = 0.34
        mesh.height = 1.7
        body.mesh = mesh
        body.position.y = 0.9
        var material := StandardMaterial3D.new()
        material.albedo_color = Color("#506d63")
        body.material_override = material
        add_child(body)

func configure(player_node: Node3D) -> void:
    leader = player_node

func _physics_process(delta: float) -> void:
    if not is_instance_valid(leader):
        return
    attack_timer = maxf(0.0, attack_timer - delta)
    var target := _find_nearest_enemy()
    var destination := leader.global_position + leader.global_transform.basis * Vector3(1.7 if name.ends_with("1") else -1.7, 0.0, 2.8)
    var should_move := true
    if is_instance_valid(target):
        var to_enemy: Vector3 = target.global_position - global_position
        to_enemy.y = 0.0
        if to_enemy.length() <= attack_range:
            destination = global_position
            should_move = false
            if attack_timer <= 0.0 and target.has_method("take_damage"):
                target.call("take_damage", 7)
                attack_timer = 1.35
        else:
            destination = target.global_position - to_enemy.normalized() * 5.0
    var offset := destination - global_position
    offset.y = 0.0
    if should_move and offset.length() > follow_distance * 0.65:
        var direction := offset.normalized()
        velocity.x = move_toward(velocity.x, direction.x * move_speed, 16.0 * delta)
        velocity.z = move_toward(velocity.z, direction.z * move_speed, 16.0 * delta)
        if direction.length_squared() > 0.001:
            look_at(global_position + direction, Vector3.UP)
    else:
        velocity.x = move_toward(velocity.x, 0.0, 18.0 * delta)
        velocity.z = move_toward(velocity.z, 0.0, 18.0 * delta)
    if not is_on_floor():
        velocity.y -= gravity * delta
    else:
        velocity.y = 0.0
    SoldierAnimation.set_motion(animation_player, Vector2(velocity.x, velocity.z).length() > 0.15, Vector2(velocity.x, velocity.z).length() > move_speed * 0.8)
    move_and_slide()

func _find_nearest_enemy() -> Node3D:
    var closest: Node3D
    var nearest := attack_range + 4.0
    for node in get_tree().get_nodes_in_group("warworld_enemies"):
        if not is_instance_valid(node) or not node is Node3D:
            continue
        var distance := global_position.distance_to((node as Node3D).global_position)
        if distance < nearest:
            nearest = distance
            closest = node as Node3D
    return closest
