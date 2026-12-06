extends Control

const GAME_SCENE := "res://scenes/game.tscn"
const BG := Color("#080e15")
const PANEL := Color("#111e29")
const GOLD := Color("#e6bd67")
const CYAN := Color("#70d9ee")
const MUTED := Color("#a9bac8")
const WHITE := Color("#f3f6fa")

var status_label: Label
var email_input: LineEdit
var password_input: LineEdit
var selected_mode := "survival"
var selected_map := "forest"
var mode_buttons: Dictionary = {}
var map_buttons: Dictionary = {}
var social_nickname_input: LineEdit
var store_balance_label: Label
var section_panel: PanelContainer
var menu_scroll: ScrollContainer
var avatar_preview_root: Node3D
var avatar_model: Node3D
var avatar_yaw := 0.0
var selected_weapon := "rifle"
var social_list: VBoxContainer
var social_peer_id := ""
var menu_cinematic_soldier: Node3D

func _ready() -> void:
    _build_menu()
    _refresh_status()

func _build_menu() -> void:
    var bg := ColorRect.new()
    bg.color = BG
    bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    add_child(bg)
    var glow := ColorRect.new()
    glow.color = Color(0.10, 0.17, 0.22, 0.35)
    glow.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    glow.mouse_filter = Control.MOUSE_FILTER_IGNORE
    add_child(glow)
    var gradient := Gradient.new()
    gradient.colors = PackedColorArray([Color(0.08, 0.24, 0.31, 0.42), Color(0.03, 0.08, 0.12, 0.0)])
    gradient.offsets = PackedFloat32Array([0.0, 1.0])
    var gradient_texture := GradientTexture2D.new()
    gradient_texture.gradient = gradient
    gradient_texture.fill = GradientTexture2D.FILL_RADIAL
    gradient_texture.fill_from = Vector2(0.5, 0.12)
    gradient_texture.fill_to = Vector2(0.5, 0.88)
    gradient_texture.width = 1024
    gradient_texture.height = 1024
    var glow_texture := TextureRect.new()
    glow_texture.texture = gradient_texture
    glow_texture.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    glow_texture.mouse_filter = Control.MOUSE_FILTER_IGNORE
    add_child(glow_texture)
    var accent := ColorRect.new()
    accent.color = CYAN
    accent.anchor_right = 1.0
    accent.offset_bottom = 2.0
    accent.mouse_filter = Control.MOUSE_FILTER_IGNORE
    add_child(accent)

    var scroll := ScrollContainer.new()
    menu_scroll = scroll
    scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
    add_child(scroll)
    var margin := MarginContainer.new()
    margin.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    margin.add_theme_constant_override("margin_left", 16)
    margin.add_theme_constant_override("margin_right", 16)
    margin.add_theme_constant_override("margin_top", 22)
    margin.add_theme_constant_override("margin_bottom", 28)
    scroll.add_child(margin)
    var center := CenterContainer.new()
    center.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    margin.add_child(center)
    var body := VBoxContainer.new()
    body.custom_minimum_size.x = minf(720.0, maxf(280.0, get_viewport_rect().size.x - 32.0))
    body.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
    body.add_theme_constant_override("separation", 10)
    center.add_child(body)

    var title := Label.new()
    title.text = "WARWORLD"
    title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    title.add_theme_font_size_override("font_size", 72 if get_viewport_rect().size.x > 600.0 else 44)
    title.add_theme_color_override("font_color", WHITE)
    title.add_theme_color_override("font_shadow_color", Color("#70d9ee", 0.55))
    title.add_theme_constant_override("shadow_offset_x", 0)
    title.add_theme_constant_override("shadow_offset_y", 2)
    body.add_child(title)
    var subtitle := Label.new()
    subtitle.text = "F P S   T A C T I Q U E"
    subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    subtitle.add_theme_font_size_override("font_size", 12)
    subtitle.add_theme_color_override("font_color", CYAN)
    body.add_child(subtitle)
    _build_menu_cinematic(body)

    body.add_child(_make_briefing())
    body.add_child(_make_intel())
    var description := Label.new()
    description.text = "Tiens l’arène face aux vagues de soldats ennemis. Vise la tête, recharge à couvert et reste en mouvement."
    description.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    description.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    description.add_theme_color_override("font_color", WHITE)
    body.add_child(description)
    var controls := Label.new()
    controls.text = "PC : ZQSD / WASD · souris · clic tirer · R recharger · Maj sprint\nMobile : joystick à gauche · glisse à droite pour viser"
    controls.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    controls.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    controls.add_theme_color_override("font_color", MUTED)
    controls.add_theme_font_size_override("font_size", 12)
    body.add_child(controls)
    status_label = Label.new()
    status_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    status_label.add_theme_color_override("font_color", CYAN)
    body.add_child(status_label)

    _build_modes(body)
    _build_maps(body)
    var launch := Button.new()
    launch.text = "▶  LANCER L’OPÉRATION"
    launch.custom_minimum_size.y = 54
    launch.add_theme_font_size_override("font_size", 20)
    launch.add_theme_color_override("font_color", Color("#15120c"))
    launch.add_theme_stylebox_override("normal", _stylebox(GOLD, GOLD, 9))
    launch.pressed.connect(_launch_selected)
    body.add_child(launch)

    var actions := HFlowContainer.new()
    actions.add_theme_constant_override("h_separation", 8)
    actions.add_theme_constant_override("v_separation", 8)
    body.add_child(actions)
    _add_action(actions, "🪖  VESTIAIRE & ARSENAL", "loadout")
    _add_action(actions, "🛍  BOUTIQUES & CARRIÈRE", "shops")
    _add_action(actions, "👥  COMMUNAUTÉ", "community")
    _add_action(actions, "⚙  PARAMÈTRES", "settings")
    _add_action(actions, "🧠  AI COMMANDER", "commander")

    _build_account(body)
    section_panel = PanelContainer.new()
    section_panel.visible = false
    section_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    _style_panel(section_panel)
    body.add_child(section_panel)

func _make_briefing() -> PanelContainer:
    var panel := PanelContainer.new()
    _style_panel(panel)
    var box := VBoxContainer.new()
    panel.add_child(box)
    var top := Label.new()
    top.text = "●  DOSSIER DE COMBAT                              WW / V26.2"
    top.add_theme_color_override("font_color", GOLD)
    top.add_theme_font_size_override("font_size", 12)
    box.add_child(top)
    var grid := GridContainer.new()
    grid.columns = 3
    box.add_child(grid)
    _add_stat(grid, "VÉHICULE", "APC BLINDÉ")
    _add_stat(grid, "ENVIRONNEMENTS", "4 ZONES")
    _add_stat(grid, "ARSENAL", "ÉQUIPEMENT TACTIQUE")
    var foot := Label.new()
    foot.text = "PRÉPARE TON OPÉRATION   ━━━━━━━━━━━━━"
    foot.add_theme_color_override("font_color", MUTED)
    foot.add_theme_font_size_override("font_size", 10)
    box.add_child(foot)
    return panel

func _add_stat(parent: GridContainer, heading: String, value: String) -> void:
    var panel := PanelContainer.new()
    panel.add_theme_stylebox_override("panel", _stylebox(Color("#1b2b38"), Color("#3d5969"), 5))
    parent.add_child(panel)
    var box := VBoxContainer.new()
    panel.add_child(box)
    var a := Label.new()
    a.text = heading
    a.add_theme_font_size_override("font_size", 9)
    a.add_theme_color_override("font_color", MUTED)
    box.add_child(a)
    var b := Label.new()
    b.text = value
    b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    b.add_theme_font_size_override("font_size", 11)
    b.add_theme_color_override("font_color", WHITE)
    box.add_child(b)

func _make_intel() -> PanelContainer:
    var panel := PanelContainer.new()
    _style_panel(panel)
    var box := VBoxContainer.new()
    panel.add_child(box)
    var heading := Label.new()
    heading.text = "▣  BRIEFING TERRAIN                  CANAL SÉCURISÉ · WW"
    heading.add_theme_color_override("font_color", GOLD)
    heading.add_theme_font_size_override("font_size", 11)
    box.add_child(heading)
    var grid := GridContainer.new()
    grid.columns = 3
    box.add_child(grid)
    _add_intel(grid, "01 / OBJECTIF", "Survis aux vagues et neutralise les adversaires.")
    _add_intel(grid, "02 / COMBAT", "Vise juste, recharge avant la mêlée et change d’arme.")
    _add_intel(grid, "03 / SURVIE", "Garde tes distances et surveille les menaces.")
    var foot := Label.new()
    foot.text = "CONSEIL DU QG : RESTE EN MOUVEMENT"
    foot.add_theme_color_override("font_color", MUTED)
    foot.add_theme_font_size_override("font_size", 10)
    box.add_child(foot)
    return panel

func _add_intel(parent: GridContainer, heading: String, detail: String) -> void:
    var box := VBoxContainer.new()
    parent.add_child(box)
    var a := Label.new()
    a.text = heading
    a.add_theme_color_override("font_color", GOLD)
    a.add_theme_font_size_override("font_size", 10)
    box.add_child(a)
    var b := Label.new()
    b.text = detail
    b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    b.add_theme_color_override("font_color", MUTED)
    b.add_theme_font_size_override("font_size", 11)
    box.add_child(b)

func _build_modes(parent: VBoxContainer) -> void:
    var heading := Label.new()
    heading.text = "CHOISIR UN MODE DE JEU"
    heading.add_theme_font_size_override("font_size", 19)
    heading.add_theme_color_override("font_color", GOLD)
    parent.add_child(heading)
    var grid := GridContainer.new()
    grid.columns = 1 if get_viewport_rect().size.x <= 600.0 else 3
    grid.add_theme_constant_override("h_separation", 9)
    grid.add_theme_constant_override("v_separation", 9)
    parent.add_child(grid)
    var icons := {"survival":"🪖","blitz":"⚡","zone_control":"📍","infection":"🧟","campaign":"🎖","boss_rush":"💀","duel":"⚔","arena":"🏟","coop":"🤝","server_coop":"🛰","parkour":"🏁","creative":"🛠","real_world":"🌍","extreme_survival":"☠","extraction":"🚁","total_war":"🔥","special_ops":"🎯","training":"🎓"}
    for mode in GameCatalog.all_modes():
        var id := str(mode.id)
        var button := Button.new()
        button.text = str(icons.get(id, "▣")) + "  " + str(mode.name) + "\n" + str(mode.group).to_upper()
        button.custom_minimum_size.y = 66
        button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        button.add_theme_font_size_override("font_size", 14)
        button.add_theme_color_override("font_color", WHITE)
        button.add_theme_stylebox_override("normal", _stylebox(Color("#1b2b38"), Color("#476071"), 8))
        button.add_theme_stylebox_override("hover", _stylebox(Color("#263f50"), CYAN, 8))
        button.pressed.connect(_select_mode.bind(id))
        grid.add_child(button)
        mode_buttons[id] = button
    _select_mode(selected_mode)

func _build_maps(parent: VBoxContainer) -> void:
    var heading := Label.new()
    heading.text = "CHOISIR UNE CARTE"
    heading.add_theme_font_size_override("font_size", 18)
    heading.add_theme_color_override("font_color", GOLD)
    parent.add_child(heading)
    var grid := GridContainer.new()
    grid.columns = 2 if get_viewport_rect().size.x <= 600.0 else 4
    grid.add_theme_constant_override("h_separation", 8)
    grid.add_theme_constant_override("v_separation", 8)
    parent.add_child(grid)
    var maps := {
        "forest":{"name":"FORÊT","detail":"Bois · rochers · végétation"},
        "desert":{"name":"DÉSERT","detail":"Dunes · roches · cactus"},
        "snow":{"name":"NEIGE","detail":"Terrain gelé · conifères"},
        "city":{"name":"VILLE","detail":"Rues · bâtiments · couverture"}
    }
    for id in maps:
        var button := Button.new()
        button.text = str(maps[id].name) + "\n" + str(maps[id].detail)
        button.custom_minimum_size = Vector2(0, 62)
        button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        button.add_theme_font_size_override("font_size", 13)
        button.add_theme_color_override("font_color", WHITE)
        button.add_theme_stylebox_override("normal", _stylebox(Color("#172631"), Color("#456174"), 8))
        button.pressed.connect(_select_map.bind(id))
        grid.add_child(button)
        map_buttons[id] = button
    _select_map(selected_map)

func _select_map(id: String) -> void:
    selected_map = id
    for key in map_buttons:
        map_buttons[key].modulate = GOLD if key == id else WHITE

func _select_mode(id: String) -> void:
    selected_mode = id
    for key in mode_buttons:
        var button: Button = mode_buttons[key]
        button.modulate = GOLD if key == id else WHITE

func _launch_selected() -> void:
    if selected_mode == "real_world":
        _open_section("real_world")
    else:
        _launch_mode(selected_mode)

func _add_action(parent: HFlowContainer, caption: String, section: String) -> void:
    var button := Button.new()
    button.text = caption
    button.custom_minimum_size.y = 46
    button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    button.add_theme_font_size_override("font_size", 13)
    button.add_theme_color_override("font_color", WHITE)
    button.add_theme_stylebox_override("normal", _stylebox(Color("#111e29"), Color("#70d9ee"), 16))
    button.add_theme_stylebox_override("hover", _stylebox(Color("#203b49"), CYAN, 16))
    button.pressed.connect(_open_section.bind(section))
    parent.add_child(button)

func _open_section(section: String) -> void:
    var preferred_tab := 0
    if section == "arsenal":
        preferred_tab = 1
    elif section == "premium":
        preferred_tab = 1
    elif section == "support":
        preferred_tab = 2
    elif section == "career":
        preferred_tab = 3
    elif section == "feedback":
        preferred_tab = 1
    if section in ["avatar", "arsenal"]:
        section = "loadout"
    elif section in ["store", "premium", "support", "career"]:
        section = "shops"
    elif section in ["social", "feedback"]:
        section = "community"

    section_panel.visible = true
    for child in section_panel.get_children():
        child.queue_free()
    var box := VBoxContainer.new()
    box.add_theme_constant_override("separation", 12)
    section_panel.add_child(box)
    var heading := Label.new()
    var names := {
        "loadout":"🪖  VESTIAIRE & ARSENAL",
        "shops":"🛍  BOUTIQUES & CARRIÈRE",
        "community":"👥  COMMUNAUTÉ WARWORLD",
        "settings":"⚙  PARAMÈTRES",
        "commander":"🧠  WARWORLD AI COMMANDER",
        "real_world":"🌍  REAL WORLD · CHOISIR UN LIEU"
    }
    heading.text = str(names.get(section, "WARWORLD"))
    heading.add_theme_font_size_override("font_size", 25)
    heading.add_theme_color_override("font_color", GOLD)
    box.add_child(heading)
    if not _build_grouped_tabs(box, section, preferred_tab):
        match section:
            "settings": _build_settings_panel(box)
            "commander": _build_commander_panel(box)
            "real_world": _build_real_world_panel(box)
    var back := Button.new()
    back.text = "← RETOUR AU MENU"
    back.custom_minimum_size.y = 48
    back.pressed.connect(func(): section_panel.visible = false)
    box.add_child(back)
    if is_instance_valid(menu_scroll):
        menu_scroll.call_deferred("ensure_control_visible", section_panel)

func _build_commander_panel(parent: VBoxContainer) -> void:
    var intro := Label.new()
    intro.text = "ASSISTANT TACTIQUE EMBARQUÉ · Analyse locale de ton opération, sans connexion à un service externe."
    intro.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    intro.add_theme_color_override("font_color", MUTED)
    parent.add_child(intro)

    var report := Label.new()
    report.name = "CommanderReport"
    report.custom_minimum_size.y = 150
    report.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    report.add_theme_color_override("font_color", WHITE)
    report.add_theme_font_size_override("font_size", 15)
    parent.add_child(report)

    var actions := HFlowContainer.new()
    actions.add_theme_constant_override("h_separation", 8)
    actions.add_theme_constant_override("v_separation", 8)
    parent.add_child(actions)
    for item in [
        {"title":"📋 BRIEFING", "kind":"brief"},
        {"title":"🎯 CONSEIL DE MODE", "kind":"mode"},
        {"title":"🗺 ANALYSE TERRAIN", "kind":"terrain"},
        {"title":"🏅 PROGRESSION", "kind":"progress"}
    ]:
        var button := Button.new()
        button.text = str(item.title)
        button.custom_minimum_size.y = 44
        button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        button.pressed.connect(_refresh_commander_report.bind(report, str(item.kind)))
        actions.add_child(button)
    report.text = _commander_report("brief")

func _refresh_commander_report(target: Label, kind: String) -> void:
    if is_instance_valid(target):
        target.text = _commander_report(kind)

func _commander_report(kind: String) -> String:
    var mode_names := {
        "survival":"Survie", "blitz":"Blitz", "zone_control":"Contrôle de zone",
        "infection":"Infection", "campaign":"Campagne", "boss_rush":"Boss Rush",
        "duel":"Duel", "arena":"Arène serveur", "coop":"Coop", "server_coop":"Coop serveur",
        "parkour":"Parcours", "creative":"Créatif", "real_world":"Real World",
        "extreme_survival":"Survie extrême", "extraction":"Extraction",
        "total_war":"Guerre totale", "special_ops":"Opérations spéciales", "training":"Entraînement"
    }
    var mode_name := str(mode_names.get(selected_mode, selected_mode))
    match kind:
        "brief":
            return "BRIEFING DU COMMANDANT\\nMode : %s\\nCarte : %s\\nOrdre : équipe-toi, vérifie tes munitions et identifie les couverts avant le départ." % [mode_name, selected_map.capitalize()]
        "mode":
            match selected_mode:
                "extraction":
                    return "EXTRACTION\\nTiens les vagues, attends l'ouverture du point d'extraction puis rejoins la zone et sécurise-la."
                "total_war":
                    return "GUERRE TOTALE\\nCapture les secteurs dans l'ordre. Reste dans la zone jusqu'à validation et avance avec prudence."
                "training":
                    return "ENTRAÎNEMENT\\nTravaille la précision, les tirs à la tête, les rechargements et les déplacements entre les cibles."
                "special_ops":
                    return "OPÉRATIONS SPÉCIALES\\nPriorise les menaces et termine les objectifs de mission avant de prendre des risques inutiles."
                "extreme_survival", "survival", "blitz", "infection", "boss_rush":
                    return "SURVIE & COMBAT\\nÉconomise les munitions, garde une voie de repli et concentre le feu sur les ennemis prioritaires."
                _:
                    return "CONSEIL\\nAdapte ton équipement au mode sélectionné et garde un couvert proche pendant les engagements."
        "terrain":
            if selected_map == "city":
                return "ANALYSE VILLE\\nUtilise les bâtiments comme couverts, vérifie les angles et évite les longues traversées à découvert."
            if selected_map == "snow":
                return "ANALYSE NEIGE\\nLes silhouettes ressortent davantage. Utilise les arbres et les rochers pour casser les lignes de vue."
            if selected_map == "desert":
                return "ANALYSE DÉSERT\\nLes couverts sont rares. Déplace-toi entre les rochers et évite de rester sur les crêtes."
            if selected_mode == "real_world":
                return "REAL WORLD\\nLa carte est générée à partir du lieu choisi. Repère les bâtiments, routes et obstacles avant de lancer l'opération."
            return "ANALYSE FORÊT\\nUtilise les arbres et les rochers pour masquer tes déplacements et éviter les lignes de tir directes."
        "progress":
            var profile: Dictionary = ProfileStore.profile
            return "PROGRESSION\\nNiveau : %d\\nXP : %d\\nCrédits : %d\\nContinue les défis quotidiens pour faire progresser ton soldat." % [int(profile.get("level", 1)), int(profile.get("xp", 0)), int(profile.get("currency", 0))]
    return "Commandant prêt. Sélectionne une analyse."

func _build_grouped_tabs(parent: VBoxContainer, section: String, preferred_tab: int = 0) -> bool:
    var definitions: Array = []
    match section:
        "loadout":
            definitions = [
                {"key":"avatar", "title":"VESTIAIRE"},
                {"key":"arsenal", "title":"ARSENAL"}
            ]
        "shops":
            definitions = [
                {"key":"store", "title":"BOUTIQUE"},
                {"key":"premium", "title":"PREMIUM"},
                {"key":"support", "title":"SOUTENIR"},
                {"key":"career", "title":"CARRIÈRE"}
            ]
        "community":
            definitions = [
                {"key":"social", "title":"AMIS & MESSAGES"},
                {"key":"feedback", "title":"COMMENTAIRES"}
            ]
        _:
            return false
    var tabs := TabContainer.new()
    tabs.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    tabs.custom_minimum_size = Vector2(0, 360)
    parent.add_child(tabs)
    for definition in definitions:
        var scroll := ScrollContainer.new()
        scroll.name = str(definition.title)
        scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
        scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
        var content := VBoxContainer.new()
        content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        content.add_theme_constant_override("separation", 10)
        scroll.add_child(content)
        tabs.add_child(scroll)
        match str(definition.key):
            "avatar": _build_avatar_panel(content)
            "arsenal": _build_arsenal_panel(content)
            "store": _build_store_panel(content)
            "premium", "support": _build_payment_info(content, str(definition.key))
            "career": _build_progression_panel(content)
            "social": _build_social_panel(content)
            "feedback": _build_feedback_panel(content)
        tabs.set_tab_title(tabs.get_tab_count() - 1, str(definition.title))
    tabs.current_tab = clampi(preferred_tab, 0, tabs.get_tab_count() - 1)
    return true

func _build_progression_panel(parent: VBoxContainer) -> void:
    var profile: Dictionary = ProfileStore.profile
    var level := int(profile.get("level", 1))
    var xp := int(profile.get("xp", 0))
    var credits := int(profile.get("currency", 0))
    _add_section_text(parent, "CARRIÈRE DU SOLDAT · Niveau %d · %d XP · %d crédits" % [level, xp, credits])
    var progress: Dictionary = ProgressionManager.get_daily_progress()
    _add_daily_challenge(parent, "ÉLIMINATIONS DU JOUR", int(progress.get("kills", 0)), 10, "150 XP + 100 crédits", progress)
    _add_daily_challenge(parent, "OPÉRATIONS TERMINÉES", int(progress.get("matches", 0)), 2, "100 XP + 75 crédits", progress)
    _add_daily_challenge(parent, "MISSIONS TACTIQUES", int(progress.get("operations", 0)), 1, "200 XP + 125 crédits", progress)
    _add_section_text(parent, "Les défis se réinitialisent chaque jour. Les scores et récompenses en ligne restent soumis à la sauvegarde du serveur.")

func _add_daily_challenge(parent: VBoxContainer, title: String, current: int, goal: int, reward: String, progress: Dictionary) -> void:
    var panel := PanelContainer.new()
    _style_panel(panel)
    parent.add_child(panel)
    var box := VBoxContainer.new()
    panel.add_child(box)
    var heading := Label.new()
    heading.text = title
    heading.add_theme_color_override("font_color", GOLD)
    box.add_child(heading)
    var detail := Label.new()
    detail.text = "%d / %d  ·  Récompense : %s" % [mini(current, goal), goal, reward]
    detail.add_theme_color_override("font_color", MUTED)
    box.add_child(detail)
    var bar := ProgressBar.new()
    bar.min_value = 0.0
    bar.max_value = float(goal)
    bar.value = float(mini(current, goal))
    bar.show_percentage = false
    bar.custom_minimum_size.y = 12
    box.add_child(bar)
    if current >= goal:
        var done := Label.new()
        done.text = "✓ DÉFI TERMINÉ"
        done.add_theme_color_override("font_color", CYAN)
        box.add_child(done)

func _build_menu_cinematic(parent: VBoxContainer) -> void:
    var panel := PanelContainer.new()
    panel.custom_minimum_size = Vector2(0, 148)
    _style_panel(panel)
    parent.add_child(panel)
    var viewport_container := SubViewportContainer.new()
    viewport_container.custom_minimum_size = Vector2(0, 138)
    viewport_container.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    viewport_container.stretch = true
    panel.add_child(viewport_container)
    var viewport := SubViewport.new()
    viewport.size = Vector2i(720, 260)
    viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    viewport.transparent_bg = true
    viewport_container.add_child(viewport)
    var stage := Node3D.new()
    viewport.add_child(stage)
    var camera := Camera3D.new()
    camera.position = Vector3(0, 1.35, 4.7)
    camera.look_at(Vector3(0, 1.0, 0))
    stage.add_child(camera)
    var light := DirectionalLight3D.new()
    light.rotation_degrees = Vector3(-28, -24, 0)
    light.light_energy = 1.5
    stage.add_child(light)
    var rim := OmniLight3D.new()
    rim.position = Vector3(-2, 1.6, 1.5)
    rim.light_color = CYAN
    rim.light_energy = 0.75
    stage.add_child(rim)
    menu_cinematic_soldier = Node3D.new()
    menu_cinematic_soldier.name = "MenuCinematicSoldier"
    stage.add_child(menu_cinematic_soldier)
    var model_path := "res://assets/imported/assets/dust_siege_soldat.glb"
    if ResourceLoader.exists(model_path):
        var packed := load(model_path) as PackedScene
        if packed:
            var model := packed.instantiate() as Node3D
            if model:
                model.rotation.x = -PI * 0.5
                menu_cinematic_soldier.add_child(model)
                SoldierAnimation.attach(model)
    else:
        var body := MeshInstance3D.new()
        var capsule := CapsuleMesh.new()
        capsule.radius = 0.35
        capsule.height = 1.85
        body.mesh = capsule
        body.position.y = 0.95
        var material := StandardMaterial3D.new()
        material.albedo_color = Color("#526b3b")
        material.roughness = 0.85
        body.material_override = material
        menu_cinematic_soldier.add_child(body)

func _process(delta: float) -> void:
    if is_instance_valid(menu_cinematic_soldier):
        menu_cinematic_soldier.rotate_y(delta * 0.16)

func _add_section_text(parent: VBoxContainer, value: String) -> void:
    var label := Label.new()
    label.text = value
    label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    label.add_theme_color_override("font_color", MUTED)
    parent.add_child(label)

func _build_real_world_panel(parent: VBoxContainer) -> void:
    var root := get_tree().root
    if not root.has_meta("real_world_lat"):
        root.set_meta("real_world_lat", 46.73464)
        root.set_meta("real_world_lon", 0.30899)
        root.set_meta("real_world_name", "Vendeuvre-du-Poitou, France")
        root.set_meta("real_world_query", "Vendeuvre-du-Poitou, France")
    _add_section_text(parent, "Choisis une ville ou une adresse en France. Le terrain 3D sera construit avec le relief IGN, l'imagerie aérienne et les données OpenStreetMap disponibles.")
    var location := LineEdit.new()
    location.text = str(root.get_meta("real_world_query", "Vendeuvre-du-Poitou, France"))
    location.placeholder_text = "Ville, code postal ou adresse…"
    location.custom_minimum_size.y = 46
    parent.add_child(location)
    var status := Label.new()
    status.text = "Lieu sélectionné : " + str(root.get_meta("real_world_name", "Vendeuvre-du-Poitou, France"))
    status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    status.add_theme_color_override("font_color", CYAN)
    parent.add_child(status)
    var actions := HFlowContainer.new()
    parent.add_child(actions)
    var search := Button.new()
    search.text = "RECHERCHER L’ADRESSE"
    search.custom_minimum_size = Vector2(220, 48)
    search.pressed.connect(_search_real_world_location.bind(location, status))
    actions.add_child(search)
    var launch := Button.new()
    launch.text = "LANCER REAL WORLD"
    launch.custom_minimum_size = Vector2(220, 48)
    launch.add_theme_color_override("font_color", Color("#15120c"))
    launch.add_theme_stylebox_override("normal", _stylebox(GOLD, GOLD, 12))
    launch.pressed.connect(_launch_real_world.bind(location, status))
    actions.add_child(launch)
    _add_section_text(parent, "Position par défaut : Vendeuvre-du-Poitou. La localisation GPS Android n'est pas encore activée ; la recherche manuelle fonctionne sans autorisation GPS.")

func _search_real_world_location(location: LineEdit, status: Label) -> void:
    var query := location.text.strip_edges()
    if query.length() < 3:
        status.text = "Saisis une ville ou une adresse plus précise."
        return
    status.text = "Recherche de l’adresse…"
    var request := HTTPRequest.new()
    request.timeout = 20.0
    add_child(request)
    var url := "https://api-adresse.data.gouv.fr/search/?q=" + query.uri_encode() + "&limit=1"
    var request_error := request.request(url)
    if request_error != OK:
        request.queue_free()
        status.text = "Service de recherche indisponible."
        return
    var response: Array = await request.request_completed
    request.queue_free()
    var response_code := int(response[1])
    if response_code != 200:
        status.text = "Recherche impossible (HTTP %d)." % response_code
        return
    var response_body: PackedByteArray = response[3]
    var parsed: Variant = JSON.parse_string(response_body.get_string_from_utf8())
    if not parsed is Dictionary:
        status.text = "Réponse de recherche invalide."
        return
    var features: Array = parsed.get("features", [])
    if features.is_empty():
        status.text = "Aucun lieu trouvé. Essaie une autre adresse."
        return
    var feature: Dictionary = features[0]
    var geometry: Dictionary = feature.get("geometry", {})
    var coordinates: Array = geometry.get("coordinates", [])
    if coordinates.size() < 2:
        status.text = "Coordonnées du lieu indisponibles."
        return
    var root := get_tree().root
    root.set_meta("real_world_lon", float(coordinates[0]))
    root.set_meta("real_world_lat", float(coordinates[1]))
    root.set_meta("real_world_name", str(feature.get("properties", {}).get("label", query)))
    root.set_meta("real_world_query", query)
    status.text = "Lieu trouvé : " + str(root.get_meta("real_world_name"))

func _launch_real_world(location: LineEdit, status: Label) -> void:
    var query := location.text.strip_edges()
    var root := get_tree().root
    if str(root.get_meta("real_world_query", "")) != query:
        await _search_real_world_location(location, status)
    if not root.has_meta("real_world_lat") or str(root.get_meta("real_world_query", "")) != query:
        return
    _launch_mode("real_world")

func _build_avatar_panel(parent: VBoxContainer) -> void:
    _add_section_text(parent, "APERÇU 3D EN DIRECT · Fais glisser dans la fenêtre pour tourner ton soldat. Les changements sont enregistrés dans ton profil local.")
    var preview := SubViewportContainer.new()
    preview.custom_minimum_size = Vector2(0, 270)
    preview.stretch = true
    preview.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    parent.add_child(preview)
    var viewport := SubViewport.new()
    viewport.size = Vector2i(640, 360)
    viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    preview.add_child(viewport)
    avatar_preview_root = Node3D.new()
    viewport.add_child(avatar_preview_root)
    var camera := Camera3D.new()
    camera.position = Vector3(0, 1.35, 4.4)
    camera.look_at(Vector3(0, 1.0, 0))
    avatar_preview_root.add_child(camera)
    var key := DirectionalLight3D.new()
    key.rotation_degrees = Vector3(-28, -25, 0)
    key.light_energy = 1.6
    avatar_preview_root.add_child(key)
    var fill := OmniLight3D.new()
    fill.position = Vector3(-2, 2, 2)
    fill.light_color = CYAN
    fill.light_energy = 0.7
    avatar_preview_root.add_child(fill)
    var floor := MeshInstance3D.new()
    var disc := CylinderMesh.new()
    disc.top_radius = 1.25
    disc.bottom_radius = 1.25
    disc.height = 0.12
    floor.mesh = disc
    floor.position.y = -0.08
    floor.material_override = _material(Color("#202d35"), 0.85)
    avatar_preview_root.add_child(floor)
    preview.gui_input.connect(_on_avatar_preview_input)
    _rebuild_avatar_model()
    var color_title := Label.new()
    color_title.text = "TENUE / CAMOUFLAGE"
    color_title.add_theme_color_override("font_color", GOLD)
    parent.add_child(color_title)
    var colors := HFlowContainer.new()
    parent.add_child(colors)
    var palette := {"desert":Color("#b58a55"), "forest":Color("#526b3b"), "black":Color("#292d31"), "arctic":Color("#9cb8c8"), "olive":Color("#68734a"), "urban":Color("#73777b")}
    var owned_colors: Array = ProfileStore.profile.get("owned_avatar_colors", ["desert"])
    for id in palette:
        var button := Button.new()
        button.text = ("✓ " if str(ProfileStore.profile.get("avatar_color", "desert")) == id else "") + id.to_upper() + ("" if owned_colors.has(id) else " · VERROUILLÉ")
        button.disabled = not owned_colors.has(id)
        button.custom_minimum_size = Vector2(100, 44)
        button.add_theme_stylebox_override("normal", _stylebox(palette[id], Color("#d9a441"), 7))
        button.pressed.connect(func():
            ProfileStore.profile["avatar_color"] = id
            ProfileStore.save_profile()
            _rebuild_avatar_model()
            _open_section("avatar")
        )
        colors.add_child(button)
    var gear_title := Label.new()
    gear_title.text = "ÉQUIPEMENT 3D"
    gear_title.add_theme_color_override("font_color", GOLD)
    parent.add_child(gear_title)
    var gear: Dictionary = ProfileStore.profile.get("avatar_gear", {"helmet":"standard", "vest":"light", "pack":"small"})
    var gear_options := {"helmet":["Casque standard","Casque lourd","Sans casque"], "vest":["Gilet léger","Gilet renforcé","Porte-plaques"], "pack":["Petit sac","Sac tactique","Sans sac"]}
    var gear_ids := {"helmet":["standard","heavy","none"], "vest":["light","heavy","plate"], "pack":["small","tactical","none"]}
    for part in gear_options:
        var row := HFlowContainer.new()
        parent.add_child(row)
        var label := Label.new()
        label.text = str(part).to_upper() + " : "
        label.custom_minimum_size.x = 85
        row.add_child(label)
        for i in range(gear_options[part].size()):
            var id: String = gear_ids[part][i]
            var button := Button.new()
            button.text = str(gear_options[part][i])
            button.custom_minimum_size = Vector2(125, 42)
            button.modulate = GOLD if str(gear.get(part, gear_ids[part][0])) == id else WHITE
            button.pressed.connect(func():
                var updated: Dictionary = ProfileStore.profile.get("avatar_gear", {"helmet":"standard", "vest":"light", "pack":"small"})
                updated[part] = id
                ProfileStore.profile["avatar_gear"] = updated
                ProfileStore.save_profile()
                _rebuild_avatar_model()
                _open_section("avatar")
            )
            row.add_child(button)

func _on_avatar_preview_input(event: InputEvent) -> void:
    if event is InputEventMouseMotion and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
        avatar_yaw += event.relative.x * 0.012
        if is_instance_valid(avatar_model):
            avatar_model.rotation.y = avatar_yaw
    elif event is InputEventScreenDrag:
        avatar_yaw += event.relative.x * 0.012
        if is_instance_valid(avatar_model):
            avatar_model.rotation.y = avatar_yaw

func _rebuild_avatar_model() -> void:
    if not is_instance_valid(avatar_preview_root):
        return
    if is_instance_valid(avatar_model):
        avatar_model.queue_free()
    avatar_model = Node3D.new()
    avatar_model.rotation.y = avatar_yaw
    avatar_preview_root.add_child(avatar_model)
    var gear: Dictionary = ProfileStore.profile.get("avatar_gear", {"helmet":"standard", "vest":"light", "pack":"small"})
    if ResourceLoader.exists("res://assets/imported/assets/dust_siege_soldat.glb"):
        var packed := load("res://assets/imported/assets/dust_siege_soldat.glb") as PackedScene
        if packed:
            var soldier := packed.instantiate() as Node3D
            if soldier:
                soldier.rotation.x = -PI * 0.5
                avatar_model.add_child(soldier)
                _customize_imported_soldier(soldier, gear)
                return
    if ResourceLoader.exists("res://assets/imported/assets/Military_Male_03.glb"):
        var packed := load("res://assets/imported/assets/Military_Male_03.glb") as PackedScene
        if packed:
            var soldier := packed.instantiate() as Node3D
            if soldier:
                soldier.rotation.x = -PI * 0.5
                soldier.scale = Vector3.ONE
                avatar_model.add_child(soldier)
                return
    _build_procedural_preview_soldier(gear)

func _customize_imported_soldier(soldier: Node3D, gear: Dictionary) -> void:
    var palette := {
        "desert":Color("#b58a55"), "forest":Color("#526b3b"), "black":Color("#292d31"),
        "arctic":Color("#9cb8c8"), "olive":Color("#68734a"), "urban":Color("#73777b")
    }
    var tint: Color = palette.get(str(ProfileStore.profile.get("avatar_color", "desert")), palette.desert)
    for node in soldier.find_children("*", "MeshInstance3D", true, false):
        var mesh_node := node as MeshInstance3D
        var part := mesh_node.name.to_lower()
        if str(gear.get("helmet", "standard")) == "none" and part.contains("helmet"):
            mesh_node.visible = false
        if str(gear.get("pack", "small")) == "none" and part.contains("backpack"):
            mesh_node.visible = false
        if str(gear.get("vest", "light")) == "none" and (part.contains("plate") or part.contains("molle") or part.contains("vest") or part.contains("pouch") or part.contains("battle_belt")):
            mesh_node.visible = false
        if part.contains("thigh") or part.contains("shin") or part.contains("torso") or part.contains("upper_arm") or part.contains("forearm") or part.contains("shoulder") or part.contains("pelvis"):
            var material := mesh_node.get_active_material(0)
            if material is StandardMaterial3D:
                var tinted := material.duplicate() as StandardMaterial3D
                tinted.albedo_color = tinted.albedo_color.lerp(tint, 0.42)
                mesh_node.material_override = tinted

func _build_procedural_preview_soldier(gear: Dictionary) -> void:
    var colors := {"desert":Color("#b58a55"), "forest":Color("#526b3b"), "black":Color("#292d31"), "arctic":Color("#9cb8c8"), "olive":Color("#68734a"), "urban":Color("#73777b")}
    var color_id := str(ProfileStore.profile.get("avatar_color", "desert"))
    var cloth := _material(colors.get(color_id, colors.desert), 0.94)
    var dark := _material(Color("#252b2d"), 0.82)
    var skin := _material(Color("#b98c6a"), 0.8)
    var metal := _material(Color("#3a454a"), 0.42)
    _add_soldier_part(avatar_model, CapsuleMesh.new(), cloth, Vector3(0, 1.05, 0), Vector3(1.0, 1.0, 0.62))
    _add_soldier_part(avatar_model, SphereMesh.new(), skin, Vector3(0, 1.88, 0), Vector3(0.52, 0.56, 0.52))
    _add_soldier_part(avatar_model, SphereMesh.new(), dark, Vector3(0, 2.08, 0), Vector3(0.62, 0.30, 0.62))
    _add_soldier_part(avatar_model, BoxMesh.new(), dark, Vector3(-0.19, 0.36, 0), Vector3(0.32, 0.85, 0.38))
    _add_soldier_part(avatar_model, BoxMesh.new(), dark, Vector3(0.19, 0.36, 0), Vector3(0.32, 0.85, 0.38))
    _add_soldier_part(avatar_model, CapsuleMesh.new(), cloth, Vector3(-0.43, 1.08, 0), Vector3(0.48, 0.86, 0.48))
    _add_soldier_part(avatar_model, CapsuleMesh.new(), cloth, Vector3(0.43, 1.08, 0), Vector3(0.48, 0.86, 0.48))
    if str(gear.get("vest", "light")) != "none":
        _add_soldier_part(avatar_model, BoxMesh.new(), metal, Vector3(0, 1.12, -0.02), Vector3(1.0, 0.86, 0.72))
    if str(gear.get("pack", "small")) != "none":
        _add_soldier_part(avatar_model, BoxMesh.new(), dark, Vector3(0, 1.16, 0.34), Vector3(0.7, 0.9, 0.35))
    if str(gear.get("helmet", "standard")) == "heavy":
        _add_soldier_part(avatar_model, SphereMesh.new(), metal, Vector3(0, 2.1, 0), Vector3(0.7, 0.38, 0.7))
    elif str(gear.get("helmet", "standard")) != "none":
        _add_soldier_part(avatar_model, SphereMesh.new(), dark, Vector3(0, 2.1, 0), Vector3(0.62, 0.34, 0.62))

func _add_soldier_part(parent: Node3D, mesh: Mesh, material: Material, pos: Vector3, scale_value: Vector3) -> void:
    var part := MeshInstance3D.new()
    part.mesh = mesh
    part.material_override = material
    part.position = pos
    part.scale = scale_value
    parent.add_child(part)

func _material(color: Color, roughness: float) -> StandardMaterial3D:
    var material := StandardMaterial3D.new()
    material.albedo_color = color
    material.roughness = roughness
    return material

func _build_arsenal_panel(parent: VBoxContainer) -> void:
    _add_section_text(parent, "Choisis ton arme, sa peinture et ses accessoires. Le fusil d’assaut utilise le modèle 3D original avec bras en vue FPS ; les autres armes utilisent des modèles natifs provisoires.")
    var weapons := {"rifle":"Fusil d’assaut", "smg":"Pistolet-mitrailleur", "shotgun":"Fusil à pompe", "sniper":"Fusil de précision"}
    var owned: Array = ProfileStore.profile.get("owned_weapons", ["rifle"])
    selected_weapon = str(ProfileStore.profile.get("selected_weapon", "rifle"))
    for id in weapons:
        var button := Button.new()
        button.text = ("✓ " if selected_weapon == id else "") + str(weapons[id]) + ("  ·  VERROUILLÉ" if not owned.has(id) else "")
        button.custom_minimum_size.y = 44
        button.disabled = not owned.has(id)
        button.pressed.connect(func():
            selected_weapon = id
            ProfileStore.profile["selected_weapon"] = id
            ProfileStore.save_profile()
            _open_section("arsenal")
        )
        parent.add_child(button)
    var skin_title := Label.new()
    skin_title.text = "PEINTURES"
    skin_title.add_theme_color_override("font_color", GOLD)
    parent.add_child(skin_title)
    var skins := {"steel":"Acier", "desert":"Désert", "forest":"Forêt", "black":"Noir mat", "gold":"Or", "arctic":"Arctique", "red":"Rouge tactique", "purple":"Violet"}
    var owned_skins: Array = ProfileStore.profile.get("owned_weapon_skins", ["steel"])
    var skin_grid := HFlowContainer.new()
    parent.add_child(skin_grid)
    for id in skins:
        var button := Button.new()
        button.text = str(skins[id]) + ("" if owned_skins.has(id) else " · VERROUILLÉ")
        button.custom_minimum_size = Vector2(105, 44)
        button.disabled = not owned_skins.has(id)
        button.modulate = GOLD if str(ProfileStore.profile.get("weapon_skin", "steel")) == id else WHITE
        button.pressed.connect(func():
            ProfileStore.profile["weapon_skin"] = id
            ProfileStore.save_profile()
            _open_section("arsenal")
        )
        skin_grid.add_child(button)
    var mods_title := Label.new()
    mods_title.text = "ACCESSOIRES"
    mods_title.add_theme_color_override("font_color", GOLD)
    parent.add_child(mods_title)
    var mods: Dictionary = ProfileStore.profile.get("weapon_mods", {})
    var mod_names := {"optic":"Optique point rouge", "scope":"Lunette ×4", "suppressor":"Silencieux", "brake":"Frein de bouche", "grip":"Poignée verticale", "mag":"Chargeur étendu", "laser":"Laser tactique"}
    for id in mod_names:
        var toggle := CheckButton.new()
        toggle.text = str(mod_names[id])
        toggle.button_pressed = bool(mods.get(id, false))
        toggle.toggled.connect(func(enabled: bool):
            var updated: Dictionary = ProfileStore.profile.get("weapon_mods", {})
            updated[id] = enabled
            ProfileStore.profile["weapon_mods"] = updated
            ProfileStore.save_profile()
        )
        parent.add_child(toggle)

func _build_settings_panel(parent: VBoxContainer) -> void:
    _add_section_text(parent, "Réglages enregistrés automatiquement sur cet appareil.")
    var quality := OptionButton.new()
    quality.add_item("Économie (mobile)", 0)
    quality.add_item("Équilibré", 1)
    quality.add_item("Élevé", 2)
    var quality_id: int = int({"low":0, "balanced":1, "high":2}.get(str(ProfileStore.get_setting("quality", "balanced")), 1))
    quality.select(int(quality_id))
    quality.item_selected.connect(func(index: int):
        var values := ["low", "balanced", "high"]
        ProfileStore.set_setting("quality", values[index])
        get_viewport().msaa_3d = Viewport.MSAA_DISABLED if index == 0 else (Viewport.MSAA_2X if index == 1 else Viewport.MSAA_4X)
    )
    _add_labeled_control(parent, "QUALITÉ GRAPHIQUE", quality)
    var sensitivity := HSlider.new()
    sensitivity.min_value = 0.4
    sensitivity.max_value = 2.0
    sensitivity.step = 0.05
    sensitivity.value = float(ProfileStore.get_setting("sensitivity", 1.0))
    sensitivity.value_changed.connect(func(value: float): ProfileStore.set_setting("sensitivity", value))
    _add_labeled_control(parent, "SENSIBILITÉ", sensitivity)
    var invert := CheckButton.new()
    invert.text = "Inverser l’axe vertical"
    invert.button_pressed = bool(ProfileStore.get_setting("invert_y", false))
    invert.toggled.connect(func(value: bool): ProfileStore.set_setting("invert_y", value))
    parent.add_child(invert)
    var volume := HSlider.new()
    volume.min_value = 0.0
    volume.max_value = 1.0
    volume.step = 0.05
    volume.value = float(ProfileStore.get_setting("master_volume", 0.85))
    volume.value_changed.connect(func(value: float):
        ProfileStore.set_setting("master_volume", value)
        var bus := AudioServer.get_bus_index("Master")
        if bus >= 0:
            AudioServer.set_bus_volume_db(bus, linear_to_db(maxf(value, 0.001)))
    )
    _add_labeled_control(parent, "VOLUME GÉNÉRAL", volume)

func _add_labeled_control(parent: VBoxContainer, caption: String, control: Control) -> void:
    var label := Label.new()
    label.text = caption
    label.add_theme_color_override("font_color", GOLD)
    parent.add_child(label)
    control.custom_minimum_size = Vector2(0, 42)
    control.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    parent.add_child(control)

func _build_store_panel(parent: VBoxContainer) -> void:
    _add_section_text(parent, "BOUTIQUE WARWORLD · Catalogue en direct, achats sécurisés et collection synchronisée avec ton compte.")
    var status := Label.new()
    status.text = "Chargement de la boutique…"
    status.add_theme_color_override("font_color", CYAN)
    parent.add_child(status)
    var list := VBoxContainer.new()
    list.add_theme_constant_override("separation", 8)
    parent.add_child(list)
    _load_store(list, status)

func _apply_owned_shop_items(purchases: Array) -> void:
    var weapons: Array = ["rifle"]
    var weapon_skins: Array = ["steel"]
    var avatar_colors: Array = ["desert"]
    var valid_weapons := ["smg", "shotgun", "sniper"]
    var valid_skins := ["desert", "forest", "black", "gold", "arctic", "red", "purple"]
    var valid_colors := ["forest", "black", "arctic", "olive", "urban"]
    for item in purchases:
        var data: Dictionary = item.get("itemData", {})
        var unlock: Variant = data.get("unlock", {})
        if unlock is Dictionary:
            data.merge(unlock, true)
        var category := str(item.get("category", data.get("category", ""))).to_lower()
        var weapon_id := str(data.get("weaponId", data.get("weapon_id", data.get("weapon", "")))).to_lower()
        if weapon_id.is_empty() and category == "weapon":
            weapon_id = str(data.get("id", data.get("value", ""))).to_lower()
        if valid_weapons.has(weapon_id) and not weapons.has(weapon_id):
            weapons.append(weapon_id)
        var skin_id := str(data.get("weaponSkin", data.get("weapon_skin", data.get("skin", "")))).to_lower()
        if valid_skins.has(skin_id) and not weapon_skins.has(skin_id):
            weapon_skins.append(skin_id)
        var color_id := str(data.get("avatarColor", data.get("avatar_color", data.get("camouflage", "")))).to_lower()
        if valid_colors.has(color_id) and not avatar_colors.has(color_id):
            avatar_colors.append(color_id)
    ProfileStore.profile["owned_weapons"] = weapons
    ProfileStore.profile["owned_weapon_skins"] = weapon_skins
    ProfileStore.profile["owned_avatar_colors"] = avatar_colors
    ProfileStore.profile["owned_shop_items"] = purchases
    ProfileStore.save_profile()

func _load_store(list: VBoxContainer, status: Label) -> void:
    for child in list.get_children():
        child.queue_free()
    var catalog_result: Dictionary = await NetworkService.api_get("/shop")
    if not catalog_result.ok:
        status.text = "Boutique indisponible : " + str(catalog_result.error)
        return
    var catalog: Dictionary = catalog_result.get("data", {})
    var offers: Array = catalog.get("offers", [])
    var owned_ids: Dictionary = {}
    if not NetworkService.access_token.is_empty():
        var owned_result: Dictionary = await NetworkService.api_get("/api/shop/purchases")
        if owned_result.ok and owned_result.data is Dictionary:
            var purchases: Array = owned_result.data.get("items", [])
            _apply_owned_shop_items(purchases)
            for item in purchases:
                owned_ids[str(item.get("id", ""))] = true
    var collection: Array = ProfileStore.profile.get("owned_shop_items", [])
    if not collection.is_empty():
        _add_section_text(list, "MA COLLECTION · %d article(s)" % collection.size())
        for owned_item in collection:
            _add_section_text(list, "✓ " + str(owned_item.get("name", owned_item.get("id", "Article WARWORLD"))) + " · " + str(owned_item.get("category", "équipement")))
    status.text = "%d articles · crédits et achats vérifiés par le serveur" % offers.size()
    if offers.is_empty():
        _add_section_text(list, "Aucun article n’est actuellement proposé.")
    for offer in offers:
        var card := PanelContainer.new()
        _style_panel(card)
        list.add_child(card)
        var details := VBoxContainer.new()
        card.add_child(details)
        var name := Label.new()
        name.text = str(offer.get("name", "Article WARWORLD")) + ("  ·  ⭐ À LA UNE" if bool(offer.get("featured", false)) else "")
        name.add_theme_color_override("font_color", GOLD)
        name.add_theme_font_size_override("font_size", 17)
        details.add_child(name)
        var desc := Label.new()
        desc.text = str(offer.get("description", "Équipement WARWORLD"))
        desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
        desc.add_theme_color_override("font_color", MUTED)
        details.add_child(desc)
        var price := Label.new()
        price.text = "%s crédits" % str(offer.get("price", "?"))
        price.add_theme_color_override("font_color", CYAN)
        details.add_child(price)
        var buy := Button.new()
        var item_id := str(offer.get("id", ""))
        var owned := owned_ids.has(item_id)
        buy.text = "DÉJÀ POSSÉDÉ" if owned else ("SE CONNECTER POUR ACHETER" if NetworkService.access_token.is_empty() else "ACHETER")
        buy.disabled = owned or NetworkService.access_token.is_empty() or item_id.is_empty()
        buy.custom_minimum_size.y = 44
        buy.pressed.connect(_purchase_shop_item.bind(item_id, status, list))
        details.add_child(buy)

func _purchase_shop_item(item_id: String, status: Label, list: VBoxContainer) -> void:
    status.text = "Validation de l’achat par le serveur…"
    var result: Dictionary = await NetworkService.api_post("/api/shop/purchase", {"itemId": item_id})
    if result.ok:
        var data: Dictionary = result.get("data", {})
        if data.has("balance"):
            ProfileStore.profile["currency"] = int(data.get("balance", 0))
            ProfileStore.save_profile()
            if is_instance_valid(store_balance_label):
                store_balance_label.text = "CRÉDITS : " + str(ProfileStore.profile["currency"])
        status.text = "Achat confirmé · solde serveur : %s crédits" % str(data.get("balance", "actualisé"))
        await _load_store(list, status)
    else:
        status.text = _api_error(result, "Achat refusé par le serveur.")

func _build_social_panel(parent: VBoxContainer) -> void:
    _add_section_text(parent, "AMIS, ÉQUIPES ET MESSAGES PRIVÉS · Compte connecté requis. Les actions passent par les routes sécurisées du serveur WARWORLD.")
    var status := Label.new()
    status.text = "Connexion requise." if NetworkService.access_token.is_empty() else "Chargement des amis…"
    status.add_theme_color_override("font_color", CYAN)
    parent.add_child(status)
    social_list = VBoxContainer.new()
    social_list.add_theme_constant_override("separation", 8)
    parent.add_child(social_list)
    if NetworkService.access_token.is_empty():
        _add_section_text(social_list, "Connecte-toi dans le bloc COMPTE WARWORLD pour utiliser les fonctions sociales.")
        return
    var profile_row := HFlowContainer.new()
    social_list.add_child(profile_row)
    var nickname := LineEdit.new()
    social_nickname_input = nickname
    nickname.text = str(ProfileStore.profile.get("display_name", "Soldat"))
    nickname.placeholder_text = "Ton pseudo (3 à 20 caractères)"
    nickname.custom_minimum_size.x = 220
    profile_row.add_child(nickname)
    var save_name := Button.new()
    save_name.text = "ENREGISTRER LE PSEUDO"
    save_name.pressed.connect(_save_social_nickname.bind(nickname, status))
    profile_row.add_child(save_name)
    var search_row := HFlowContainer.new()
    social_list.add_child(search_row)
    var search_input := LineEdit.new()
    search_input.placeholder_text = "Rechercher un joueur"
    search_input.custom_minimum_size.x = 220
    search_row.add_child(search_input)
    var search_button := Button.new()
    search_button.text = "RECHERCHER"
    search_button.pressed.connect(_search_social_players.bind(search_input, status, social_list))
    search_row.add_child(search_button)
    _load_social_data(status, social_list)

func _update_social_presence() -> void:
    if NetworkService.access_token.is_empty():
        return
    await NetworkService.api_post("/api/social/presence", {})

func _invite_social_team(target_id: String, status: Label, list: VBoxContainer) -> void:
    var result: Dictionary = await NetworkService.api_post("/api/social/team/invite", {"targetUserId": target_id})
    status.text = "Invitation d’équipe envoyée." if result.ok else _api_error(result, "Action impossible.")
    if result.ok:
        await _load_social_data(status, list)


func _api_error(result: Dictionary, fallback: String) -> String:
    var data: Variant = result.get("data")
    if data is Dictionary:
        return str(data.get("error", result.get("error", fallback)))
    var message := str(result.get("error", fallback))
    return fallback if message.is_empty() else message

func _save_social_nickname(input: LineEdit, status: Label) -> void:
    var result: Dictionary = await NetworkService.api_post("/api/social/profile", {"nickname": input.text.strip_edges()})
    if result.ok:
        ProfileStore.profile["display_name"] = input.text.strip_edges()
        ProfileStore.save_profile()
    status.text = "Pseudo enregistré." if result.ok else _api_error(result, "Action impossible.")

func _search_social_players(input: LineEdit, status: Label, list: VBoxContainer) -> void:
    var query := input.text.strip_edges()
    if query.length() < 2:
        status.text = "Saisis au moins deux caractères."
        return
    status.text = "Recherche des joueurs…"
    var result: Dictionary = await NetworkService.api_get("/api/social/search?q=" + query.uri_encode())
    if not result.ok:
        status.text = _api_error(result, "Action impossible.")
        return
    var data: Dictionary = result.get("data", {})
    var players: Array = data.get("players", [])
    status.text = "%d joueur(s) trouvé(s)." % players.size()
    for child in list.get_children():
        if child.name == "SearchResults":
            child.queue_free()
    var results := VBoxContainer.new()
    results.name = "SearchResults"
    list.add_child(results)
    for player_data in players:
        var row := HFlowContainer.new()
        results.add_child(row)
        var name := Label.new()
        name.text = str(player_data.get("nickname", "Joueur"))
        name.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        row.add_child(name)
        var add := Button.new()
        var target_id := str(player_data.get("user_id", ""))
        add.text = "AJOUTER"
        add.pressed.connect(_send_friend_request.bind(target_id, status, list))
        row.add_child(add)

func _send_friend_request(target_id: String, status: Label, list: VBoxContainer) -> void:
    var result: Dictionary = await NetworkService.api_post("/api/social/friends/request", {"targetUserId": target_id})
    status.text = "Demande d’ami envoyée." if result.ok else _api_error(result, "Action impossible.")
    if result.ok:
        await _load_social_data(status, list)

func _load_social_data(status: Label, list: VBoxContainer) -> void:
    var result: Dictionary = await NetworkService.api_get("/api/social")
    if not result.ok:
        status.text = _api_error(result, "Action impossible.")
        return
    var data: Dictionary = result.get("data", {})
    var team: Variant = data.get("team")
    if is_instance_valid(social_nickname_input):
        var server_nickname := str(data.get("nickname", "")).strip_edges()
        if server_nickname.is_empty():
            server_nickname = str(ProfileStore.profile.get("display_name", "Soldat"))
        social_nickname_input.text = server_nickname
        ProfileStore.profile["display_name"] = server_nickname
        ProfileStore.save_profile()
    status.text = "Amis : %d · demandes reçues : %d" % [data.get("friends", []).size(), data.get("incoming", []).size()]
    var section := VBoxContainer.new()
    section.name = "SocialSnapshot"
    for child in list.get_children():
        if child.name == "SocialSnapshot":
            child.queue_free()
    list.add_child(section)
    var friends_title := Label.new()
    friends_title.text = "AMIS"
    friends_title.add_theme_color_override("font_color", GOLD)
    section.add_child(friends_title)
    for friend in data.get("friends", []):
        var row := HFlowContainer.new()
        section.add_child(row)
        var name := Label.new()
        name.text = str(friend.get("nickname", "Joueur")) + ("  ·  EN LIGNE" if friend.get("online", false) else "  ·  HORS LIGNE")
        name.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        row.add_child(name)
        var message := Button.new()
        message.text = "MESSAGE"
        var peer_id := str(friend.get("id", ""))
        message.pressed.connect(_open_social_conversation.bind(peer_id, status, list))
        row.add_child(message)
        if team != null:
            var invite := Button.new()
            invite.text = "INVITER ÉQUIPE"
            invite.pressed.connect(_invite_social_team.bind(peer_id, status, list))
            row.add_child(invite)
    var incoming_title := Label.new()
    incoming_title.text = "DEMANDES REÇUES"
    incoming_title.add_theme_color_override("font_color", GOLD)
    section.add_child(incoming_title)
    for request in data.get("incoming", []):
        var row := HFlowContainer.new()
        section.add_child(row)
        var name := Label.new()
        name.text = str(request.get("nickname", "Joueur"))
        row.add_child(name)
        var accept := Button.new()
        accept.text = "ACCEPTER"
        accept.pressed.connect(_respond_social_request.bind(str(request.get("id", "")), true, status, list))
        row.add_child(accept)
        var decline := Button.new()
        decline.text = "REFUSER"
        decline.pressed.connect(_respond_social_request.bind(str(request.get("id", "")), false, status, list))
        row.add_child(decline)
    for outgoing in data.get("outgoing", []):
        _add_section_text(section, "Demande envoyée à " + str(outgoing.get("nickname", "un joueur")) + " · EN ATTENTE")
    var invites: Array = data.get("invites", [])
    if not invites.is_empty():
        var invite_title := Label.new()
        invite_title.text = "INVITATIONS D’ÉQUIPE"
        invite_title.add_theme_color_override("font_color", GOLD)
        section.add_child(invite_title)
        for invite in invites:
            var row := HFlowContainer.new()
            section.add_child(row)
            var name := Label.new()
            name.text = str(invite.get("teamName", "Équipe"))
            row.add_child(name)
            var accept := Button.new()
            accept.text = "REJOINDRE"
            accept.pressed.connect(_respond_team_invite.bind(str(invite.get("id", "")), true, status, list))
            row.add_child(accept)
            var decline := Button.new()
            decline.text = "REFUSER"
            decline.pressed.connect(_respond_team_invite.bind(str(invite.get("id", "")), false, status, list))
            row.add_child(decline)
    if team == null:
        var create_row := HFlowContainer.new()
        section.add_child(create_row)
        var team_name := LineEdit.new()
        team_name.placeholder_text = "Nom de ton équipe"
        team_name.custom_minimum_size.x = 180
        create_row.add_child(team_name)
        var create := Button.new()
        create.text = "CRÉER UNE ÉQUIPE"
        create.pressed.connect(_create_social_team.bind(team_name, status, list))
        create_row.add_child(create)
    else:
        var team_label := Label.new()
        team_label.text = "ÉQUIPE : " + str(team.get("name", ""))
        team_label.add_theme_color_override("font_color", CYAN)
        section.add_child(team_label)
        for member in data.get("members", []):
            _add_section_text(section, str(member.get("nickname", "Joueur")) + " · " + str(member.get("role", "membre")))

func _respond_social_request(request_id: String, accept: bool, status: Label, list: VBoxContainer) -> void:
    var result: Dictionary = await NetworkService.api_post("/api/social/friends/respond", {"requestId": request_id, "accept": accept})
    status.text = "Demande traitée." if result.ok else _api_error(result, "Action impossible.")
    if result.ok:
        await _load_social_data(status, list)

func _create_social_team(input: LineEdit, status: Label, list: VBoxContainer) -> void:
    var result: Dictionary = await NetworkService.api_post("/api/social/team/create", {"name": input.text.strip_edges()})
    status.text = "Équipe créée." if result.ok else _api_error(result, "Action impossible.")
    if result.ok:
        await _load_social_data(status, list)

func _respond_team_invite(invite_id: String, accept: bool, status: Label, list: VBoxContainer) -> void:
    var result: Dictionary = await NetworkService.api_post("/api/social/team/respond", {"inviteId": invite_id, "accept": accept})
    status.text = "Invitation traitée." if result.ok else _api_error(result, "Action impossible.")
    if result.ok:
        await _load_social_data(status, list)

func _open_social_conversation(peer_id: String, status: Label, list: VBoxContainer) -> void:
    social_peer_id = peer_id
    var result: Dictionary = await NetworkService.api_get("/api/social/messages?with=" + peer_id)
    if not result.ok:
        status.text = _api_error(result, "Action impossible.")
        return
    var data: Dictionary = result.get("data", {})
    var chat := VBoxContainer.new()
    chat.name = "PrivateConversation"
    for child in list.get_children():
        if child.name == "PrivateConversation":
            child.queue_free()
    list.add_child(chat)
    var title := Label.new()
    title.text = "CONVERSATION PRIVÉE"
    title.add_theme_color_override("font_color", GOLD)
    chat.add_child(title)
    var transcript := RichTextLabel.new()
    transcript.custom_minimum_size = Vector2(0, 150)
    transcript.fit_content = false
    transcript.scroll_following = true
    transcript.bbcode_enabled = false
    for message in data.get("messages", []):
        var speaker := "Moi" if str(message.get("sender_id", "")) == NetworkService.user_id else "Ami"
        transcript.append_text(speaker + "  " + str(message.get("body", "")) + "\n")
    chat.add_child(transcript)
    var compose := LineEdit.new()
    compose.placeholder_text = "Ton message…"
    chat.add_child(compose)
    var send := Button.new()
    send.text = "ENVOYER"
    send.pressed.connect(_send_social_message.bind(peer_id, compose, status, list))
    chat.add_child(send)

func _send_social_message(peer_id: String, input: LineEdit, status: Label, list: VBoxContainer) -> void:
    var body := input.text.strip_edges()
    if body.is_empty():
        return
    var result: Dictionary = await NetworkService.api_post("/api/social/messages", {"to": peer_id, "body": body})
    status.text = "Message envoyé." if result.ok else _api_error(result, "Action impossible.")
    if result.ok:
        await _open_social_conversation(peer_id, status, list)

func _build_feedback_panel(parent: VBoxContainer) -> void:
    _add_section_text(parent, "ENVOIE UN COMMENTAIRE À L’ÉQUIPE WARWORLD. Les messages envoyés avec ton compte apparaissent dans la console d’administration.")
    var category := OptionButton.new()
    category.add_item("Suggestion", 0)
    category.add_item("Bug / problème", 1)
    category.add_item("Équilibrage", 2)
    category.add_item("Autre", 3)
    _add_labeled_control(parent, "CATÉGORIE", category)
    var message := TextEdit.new()
    message.custom_minimum_size = Vector2(0, 130)
    message.placeholder_text = "Ton message (8 caractères minimum)…"
    parent.add_child(message)
    var send := Button.new()
    send.text = "ENVOYER À L’ÉQUIPE"
    send.custom_minimum_size.y = 48
    send.disabled = NetworkService.access_token.is_empty()
    send.pressed.connect(_submit_player_feedback.bind(message, category, status_label))
    parent.add_child(send)
    if NetworkService.access_token.is_empty():
        _add_section_text(parent, "Connecte-toi pour envoyer un commentaire. Tu peux toujours enregistrer un brouillon local.")
    var save := Button.new()
    save.text = "ENREGISTRER UN BROUILLON LOCAL"
    save.pressed.connect(func():
        var file := FileAccess.open("user://warworld_feedback.txt", FileAccess.WRITE)
        if file:
            file.store_string(message.text)
            status_label.text = "Brouillon de commentaire enregistré."
        else:
            status_label.text = "Impossible d’enregistrer le brouillon."
    )
    parent.add_child(save)

func _submit_player_feedback(message: TextEdit, category: OptionButton, status: Label) -> void:
    var text_value := message.text.strip_edges()
    if text_value.length() < 8:
        status.text = "Écris au moins 8 caractères."
        return
    if NetworkService.access_token.is_empty():
        status.text = "Connecte-toi pour envoyer ton commentaire."
        return
    var categories := ["suggestion", "bug", "balance", "other"]
    var result: Dictionary = await NetworkService.api_post("/api/player/feedback", {
        "category":categories[category.selected],
        "message":text_value
    })
    if result.ok:
        status.text = "Commentaire envoyé · visible dans la console d’administration."
        message.clear()
    else:
        status.text = _api_error(result, "Envoi du commentaire impossible.")


func _build_payment_info(parent: VBoxContainer, section: String) -> void:
    if section == "premium":
        _add_section_text(parent, "La boutique Premium est conservée dans le menu. Le paiement natif et la validation des achats ne sont pas encore reliés à un fournisseur sécurisé ; aucun paiement ne sera déclenché ici.")
    else:
        _add_section_text(parent, "Merci de soutenir WARWORLD ! Les liens de soutien et paiements doivent être configurés avant d’être activés dans l’application native.")

func _build_account(parent: VBoxContainer) -> void:
    var panel := PanelContainer.new()
    _style_panel(panel)
    parent.add_child(panel)
    var box := VBoxContainer.new()
    panel.add_child(box)
    var title := Label.new()
    title.text = "COMPTE WARWORLD"
    title.add_theme_color_override("font_color", GOLD)
    box.add_child(title)
    email_input = LineEdit.new()
    email_input.placeholder_text = "Adresse e-mail"
    box.add_child(email_input)
    password_input = LineEdit.new()
    password_input.placeholder_text = "Mot de passe"
    password_input.secret = true
    box.add_child(password_input)
    var row := HBoxContainer.new()
    box.add_child(row)
    var login := Button.new()
    login.text = "SE CONNECTER"
    login.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    login.pressed.connect(_login)
    row.add_child(login)
    var signup := Button.new()
    signup.text = "CRÉER UN COMPTE"
    signup.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    signup.pressed.connect(_create_account)
    row.add_child(signup)

func _refresh_status() -> void:
    status_label.text = "Profil local prêt · non connecté" if NetworkService.access_token.is_empty() else "Connecté · " + NetworkService.user_id

func _login() -> void:
    if email_input.text.strip_edges().is_empty() or password_input.text.is_empty():
        status_label.text = "Saisis ton e-mail et ton mot de passe."
        return
    status_label.text = "Connexion en cours…"
    var result: Dictionary = await NetworkService.sign_in(email_input.text.strip_edges(), password_input.text)
    status_label.text = "Connexion réussie." if result.ok else "Connexion impossible : " + str(result.error)
    if result.ok:
        password_input.clear()
        await _sync_profile_from_cloud()

func _create_account() -> void:
    if email_input.text.strip_edges().is_empty() or password_input.text.length() < 6:
        status_label.text = "Saisis un e-mail et un mot de passe de 6 caractères minimum."
        return
    status_label.text = "Création du compte…"
    var result: Dictionary = await NetworkService.sign_up(email_input.text.strip_edges(), password_input.text)
    if result.ok and NetworkService.access_token.is_empty():
        status_label.text = "Compte créé. Vérifie ton e-mail si la confirmation est activée."
    else:
        status_label.text = "Compte créé et connecté." if result.ok else "Création impossible : " + str(result.error)
    if result.ok:
        password_input.clear()
        if not NetworkService.access_token.is_empty():
            await _sync_profile_from_cloud()

func _sync_profile_from_cloud() -> void:
    var result: Dictionary = await NetworkService.load_cloud_save()
    if not result.ok:
        status_label.text = "Compte connecté · sauvegarde cloud indisponible."
        return
    var payload: Dictionary = result.get("data", {})
    var cloud: Dictionary = payload.get("data", {})
    ProfileStore.profile["currency"] = int(cloud.get("bank", ProfileStore.profile.get("currency", 0)))
    ProfileStore.profile["xp"] = int(cloud.get("xp", ProfileStore.profile.get("xp", 0)))
    ProfileStore.profile["best_score"] = int(cloud.get("best", ProfileStore.profile.get("best_score", 0)))
    ProfileStore.profile["display_name"] = str(cloud.get("nickname", ProfileStore.profile.get("display_name", "Soldat")))
    ProfileStore.recalculate_level()
    ProfileStore.save_profile()
    status_label.text = "Compte connecté · progression synchronisée."

func _launch_mode(mode_id: String) -> void:
    get_tree().root.set_meta("selected_mode", mode_id)
    get_tree().root.set_meta("selected_map", selected_map)
    get_tree().change_scene_to_file(GAME_SCENE)

func _style_panel(panel: PanelContainer) -> void:
    var style := _stylebox(Color("#0d1822"), Color("#3d6475"), 14)
    style.shadow_color = Color(0, 0, 0, 0.35)
    style.shadow_size = 8
    panel.add_theme_stylebox_override("panel", style)

func _stylebox(fill: Color, border: Color, radius: int) -> StyleBoxFlat:
    var style := StyleBoxFlat.new()
    style.bg_color = fill
    style.border_color = border
    style.set_border_width_all(1)
    style.set_corner_radius_all(radius)
    style.content_margin_left = 12
    style.content_margin_right = 12
    style.content_margin_top = 10
    style.content_margin_bottom = 10
    return style
