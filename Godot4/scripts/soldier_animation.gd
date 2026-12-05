extends RefCounted
class_name SoldierAnimation
## Retargets the original Bip01 walk/run clips onto the imported WARWORLD soldier rig.

static func attach(model: Node3D) -> AnimationPlayer:
    if model == null:
        return null
    var player := AnimationPlayer.new()
    player.name = "SoldierAnimationPlayer"
    player.root_node = NodePath("..")
    model.add_child(player)
    var library := AnimationLibrary.new()
    var sources := {
        "walk":"res://assets/imported/assets/m_walk_neutral_01.glb",
        "run":"res://assets/imported/assets/m_run_neutral_01.glb"
    }
    for animation_name in sources:
        var path: String = sources[animation_name]
        if not ResourceLoader.exists(path):
            continue
        var packed := load(path) as PackedScene
        if packed == null:
            continue
        var source_root := packed.instantiate()
        var source_player := source_root.find_child("*", "AnimationPlayer", true, false) as AnimationPlayer
        if source_player and source_player.has_animation("Take 001"):
            var clip := source_player.get_animation("Take 001").duplicate(true) as Animation
            library.add_animation(animation_name, clip)
        source_root.free()
    if library.has_animation("walk") or library.has_animation("run"):
        player.add_animation_library("", library)
        player.play("walk" if library.has_animation("walk") else "run")
        return player
    player.queue_free()
    return null

static func set_motion(player: AnimationPlayer, moving: bool, running := false) -> void:
    if not is_instance_valid(player):
        return
    var target := "run" if running and player.has_animation("run") else "walk"
    if moving:
        if player.current_animation != target or not player.is_playing():
            player.play(target)
    elif player.is_playing():
        player.pause()
