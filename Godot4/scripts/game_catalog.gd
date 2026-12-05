class_name GameCatalog
extends RefCounted

const MODES := [
    {"id":"survival","name":"Survie","group":"Combat"},
    {"id":"blitz","name":"Blitz","group":"Combat"},
    {"id":"zone_control","name":"Contrôle de zone","group":"Combat"},
    {"id":"infection","name":"Infection","group":"Combat"},
    {"id":"campaign","name":"Campagne","group":"Missions"},
    {"id":"boss_rush","name":"Boss Rush","group":"Combat"},
    {"id":"duel","name":"Duel","group":"Multijoueur"},
    {"id":"arena","name":"Arène","group":"Multijoueur"},
    {"id":"coop","name":"Coop","group":"Multijoueur"},
    {"id":"server_coop","name":"Coop serveur","group":"Multijoueur"},
    {"id":"parkour","name":"Parcours","group":"Entraînement"},
    {"id":"creative","name":"Créatif","group":"Sandbox"},
    {"id":"real_world","name":"Real World","group":"Exploration"},
    {"id":"extreme_survival","name":"Survie extrême","group":"Missions"},
    {"id":"extraction","name":"Extraction","group":"Missions"},
    {"id":"total_war","name":"Guerre totale","group":"Multijoueur"},
    {"id":"special_ops","name":"Opérations spéciales","group":"Missions"},
    {"id":"training","name":"Entraînement","group":"Entraînement"}
]

static func get_mode(mode_id: String) -> Dictionary:
    for mode in MODES:
        if mode.id == mode_id:
            return mode
    return MODES[0]

static func all_modes() -> Array:
    return MODES.duplicate(true)
