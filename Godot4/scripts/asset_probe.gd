extends SceneTree

const ASSET_PATHS := [
    "res://assets/imported/assets/dust_siege_soldat.glb",
    "res://assets/imported/assets/Military_Male_03.glb",
    "res://assets/imported/assets/m_walk_neutral_01.glb",
    "res://assets/imported/assets/m_run_neutral_01.glb"
]

func _initialize() -> void:
    call_deferred("_run_probe")

func _run_probe() -> void:
    for path in ASSET_PATHS:
        if not ResourceLoader.exists(path):
            push_error("ASSET_PROBE_FAIL missing " + path)
            quit(2)
            return
        var packed := load(path) as PackedScene
        if packed == null:
            push_error("ASSET_PROBE_FAIL cannot load " + path)
            quit(2)
            return
        var root := packed.instantiate()
        var animation_names: Array[String] = []
        for node in root.find_children("*", "AnimationPlayer", true, false):
            var player := node as AnimationPlayer
            for animation_name in player.get_animation_list():
                animation_names.append(str(animation_name))
        print("ASSET_PROBE_OK ", path, " animations=", animation_names)
        if path.contains("Military_Male_03"):
            for skeleton_node in root.find_children("*", "Skeleton3D", true, false):
                var skeleton := skeleton_node as Skeleton3D
                var names: Array[String] = []
                for bone_index in range(skeleton.get_bone_count()):
                    names.append(str(skeleton.get_bone_name(bone_index)))
                print("ASSET_PROBE_SKELETON path=", root.get_path_to(skeleton), " bones=", names.size(), " first=", names.slice(0, 8))
        if path.contains("m_walk") or path.contains("m_run"):
            if animation_names.is_empty():
                push_error("ASSET_PROBE_FAIL animation clip missing in " + path)
                root.free()
                quit(2)
                return
            for animation_node in root.find_children("*", "AnimationPlayer", true, false):
                var source_player := animation_node as AnimationPlayer
                print("ASSET_PROBE_ANIMATION root=", source_player.root_node, " tracks=", source_player.get_animation("Take 001").get_track_count())
                var animation := source_player.get_animation("Take 001")
                for track_index in range(mini(6, animation.get_track_count())):
                    print("ASSET_PROBE_TRACK ", animation.track_get_path(track_index))
        root.free()

    var soldier_scene := load("res://assets/imported/assets/Military_Male_03.glb") as PackedScene
    var soldier := soldier_scene.instantiate() as Node3D
    get_root().add_child(soldier)
    var animation_player := SoldierAnimation.attach(soldier)
    if animation_player == null or not animation_player.has_animation("walk") or not animation_player.has_animation("run"):
        push_error("ASSET_PROBE_FAIL Bip01 walk/run animations did not attach to soldier")
        quit(2)
        return
    animation_player.play("walk")
    await process_frame
    print("ASSET_PROBE_ANIMATION_RETARGET_OK clips=", animation_player.get_animation_list(), " current=", animation_player.current_animation, " playing=", animation_player.is_playing())
    soldier.queue_free()
    print("ASSET_PROBE_OK all original GLB assets and retargeted animation")
    quit(0)
