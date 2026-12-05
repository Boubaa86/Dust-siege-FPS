extends SceneTree

const ASSET_PATHS := [
    "res://assets/imported/assets/dust_siege_soldat.glb",
    "res://assets/imported/assets/Military_Male_03.glb",
    "res://assets/imported/assets/m_walk_neutral_01.glb",
    "res://assets/imported/assets/m_run_neutral_01.glb"
]

func _initialize() -> void:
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
        if path.contains("m_walk") or path.contains("m_run"):
            if animation_names.is_empty():
                push_error("ASSET_PROBE_FAIL animation clip missing in " + path)
                root.free()
                quit(2)
                return
        root.free()
    print("ASSET_PROBE_OK all original GLB assets imported")
    quit(0)
