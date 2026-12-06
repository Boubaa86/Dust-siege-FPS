extends RefCounted
class_name SoldierAnimation
## Retargets the original Bip01 walk/run clips onto the imported WARWORLD soldier rig.

static var _cached_library: AnimationLibrary

static func _load_library() -> AnimationLibrary:
    if _cached_library:
        return _cached_library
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
        var source_players := source_root.find_children("*", "AnimationPlayer", true, false)
        var source_player: AnimationPlayer = null
        if not source_players.is_empty():
            source_player = source_players[0] as AnimationPlayer
        if source_player and source_player.has_animation("Take 001"):
            var clip := source_player.get_animation("Take 001").duplicate(true) as Animation
            clip.loop_mode = Animation.LOOP_LINEAR
            for track_index in range(clip.get_track_count() - 1, -1, -1):
                if str(clip.track_get_path(track_index)) == "RootNode/Bip01":
                    clip.remove_track(track_index)
            library.add_animation(animation_name, clip)
        source_root.free()
    _cached_library = library
    return library

static func attach(model: Node3D) -> AnimationPlayer:
    if model == null:
        return null
    var library := _load_library()
    if not library.has_animation("walk") and not library.has_animation("run"):
        return null
    var player := AnimationPlayer.new()
    player.name = "SoldierAnimationPlayer"
    player.root_node = NodePath("..")
    model.add_child(player)
    player.add_animation_library("", library)
    player.play("walk" if library.has_animation("walk") else "run")
    return player

static func set_motion(player_value: Variant, moving: bool, running := false) -> void:
    if not player_value is AnimationPlayer:
        return
    var player := player_value as AnimationPlayer
    if not is_instance_valid(player):
        return
    var target := "run" if running and player.has_animation("run") else "walk"
    if moving:
        if player.current_animation != target or not player.is_playing():
            player.play(target)
    elif player.is_playing():
        player.pause()
