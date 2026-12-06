extends Node
## Local fallback profile only. The server remains authoritative for online progress.

const SAVE_PATH := "user://warworld_profile.json"
var profile: Dictionary = {
    "schema_version": 1,
    "display_name": "Soldat",
    "currency": 0,
    "level": 1,
    "xp": 0,
    "owned_skins": ["default"],
    "selected_skin": "default",
    "avatar_color": "desert",
    "avatar_gear": {"helmet":"standard", "vest":"light", "pack":"small"},
    "owned_weapons": ["rifle"],
    "selected_weapon": "rifle",
    "owned_weapon_skins": ["steel"],
    "owned_avatar_colors": ["desert"],
    "owned_shop_items": [],
    "weapon_skin": "steel",
    "weapon_mods": {},
    "settings": {
        "quality": "auto",
        "sensitivity": 1.0,
        "music_volume": 0.7,
        "effects_volume": 0.85,
        "invert_y": false,
        "master_volume": 0.85
    },
    "statistics": {}
}

func _ready() -> void:
    load_profile()

func load_profile() -> void:
    if not FileAccess.file_exists(SAVE_PATH):
        return
    var file := FileAccess.open(SAVE_PATH, FileAccess.READ)
    if file == null:
        push_warning("WARWORLD: profil local illisible.")
        return
    var parsed: Variant = JSON.parse_string(file.get_as_text())
    if parsed is Dictionary and int(parsed.get("schema_version", 0)) <= 1:
        profile.merge(parsed, true)

func save_profile() -> bool:
    var file := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
    if file == null:
        push_error("WARWORLD: impossible d'enregistrer le profil local.")
        return false
    file.store_string(JSON.stringify(profile))
    return true

func get_setting(key: String, fallback: Variant = null) -> Variant:
    return profile.get("settings", {}).get(key, fallback)

func set_setting(key: String, value: Variant) -> void:
    var settings: Dictionary = profile.get("settings", {})
    settings[key] = value
    profile["settings"] = settings
    save_profile()

func add_local_xp(amount: int) -> void:
    profile["xp"] = maxi(0, int(profile.get("xp", 0)) + amount)
    recalculate_level()
    save_profile()

func recalculate_level() -> void:
    var remaining_xp := maxi(0, int(profile.get("xp", 0)))
    var level := 1
    var required := 500
    while remaining_xp >= required:
        remaining_xp -= required
        level += 1
        required = 500 + (level - 1) * 250
    profile["level"] = level
    profile["level_xp"] = remaining_xp
    profile["next_level_xp"] = required
