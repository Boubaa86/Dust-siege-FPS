extends Control

const GAME_SCENE := "res://scenes/game.tscn"
const BG := Color("#080e15")
const PANEL := Color("#111e29")
const PANEL_ALT := Color("#1b2b38")
const GOLD := Color("#e6bd67")
const CYAN := Color("#70d9ee")
const MUTED := Color("#a9bac8")
const WHITE := Color("#f3f6fa")

var status_label: Label
var email_input: LineEdit
var password_input: LineEdit
var selected_mode := "survival"
var mode_buttons: Dictionary = {}
var content_column: VBoxContainer
var section_panel: PanelContainer

func _ready() -> void:
    _build_menu()
    _refresh_status()

func _build_menu() -> void:
    var bg := ColorRect.new()
    bg.color = BG
    bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    add_child(bg)

    var gradient := ColorRect.new()
    gradient.color = Color(0.10, 0.17, 0.22, 0.38)
    gradient.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    add_child(gradient)

    var scroll := ScrollContainer.new()
    scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
    add_child(scroll)

    var center := CenterContainer.new()
    center.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    center.size_flags_vertical = Control.SIZE_EXPAND_FILL
    scroll.add_child(center)

    content_column = VBoxContainer.new()
    content_column.custom_minimum_size = Vector2(0, 0)
    content_column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    content_column.add_theme_constant_override("separation", 10)
    center.add_child(content_column)

    var margin := MarginContainer.new()
    margin.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    margin.add_theme_constant_override("margin_left", 16)
    margin.add_theme_constant_override("margin_right", 16)
    margin.add_theme_constant_override("margin_top", 22)
    margin.add_theme_constant_override("margin_bottom", 28)
    content_column.add_child(margin)

    var body := VBoxContainer.new()
    body.add_theme_constant_override("separation", 10)
    margin.add_child(body)

    var title := Label.new()
    title.text = "WARWORLD"
    title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    title.add_theme_font_size_override("font_size", 48)
    title.add_theme_color_override("font_color", GOLD)
    title.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
    title.add_theme_constant_override("shadow_offset_x", 0)
    title.add_theme_constant_override("shadow_offset_y", 4)
    body.add_child(title)

    var subtitle := Label.new()
    subtitle.text = "FPS TACTIQUE"
    subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    subtitle.add_theme_font_size_override("font_size", 12)
    subtitle.add_theme_color_override("font_color", CYAN)
    body.add_child(subtitle)

    body.add_child(_make_briefing_card())
    body.add_child(_make_field_intel())

    var description := Label.new()
    description.text = "Tiens l’arène face aux vagues de soldats ennemis. Vise la tête, recharge à couvert et reste en mouvement."
    description.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    description.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    description.add_theme_color_override("font_color", WHITE)
    description.add_theme_font_size_override("font_size", 15)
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
    status_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    status_label.add_theme_color_override("font_color", CYAN)
    body.add_child(status_label)

    _build_mode_grid(body)
    _build_primary_actions(body)
    _build_account_panel(body)

    section_panel = PanelContainer.new()
    section_panel.visible = false
    section_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    _style_panel(section_panel)
    body.add_child(section_panel)

func _make_briefing_card() -> PanelContainer:
    var panel := PanelContainer.new()
    _style_panel(panel)
    var box := VBoxContainer.new()
    box.add_theme_constant_override("separation", 8)
    panel.add_child(box)

    var top := HBoxContainer.new()
    box.add_child(top)
    var heading := Label.new()
    heading.text = "●  DOSSIER DE COMBAT"
    heading.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    heading.add_theme_color_override("font_color", GOLD)
    heading.add_theme_font_size_override("font_size", 12)
    top.add_child(heading)
    var code := Label.new()
    code.text = "WW / GODOT 4"
    code.add_theme_color_override("font_color", MUTED)
    code.add_theme_font_size_override("font_size", 11)
    top.add_child(code)

    var cards := GridContainer.new()
    cards.columns = 3
    cards.add_theme_constant_override("h_separation", 8)
    cards.add_theme_constant_override("v_separation", 8)
    box.add_child(cards)
    _add_briefing_stat(cards, "VÉHICULE", "APC BLINDÉ")
    _add_briefing_stat(cards, "ENVIRONNEMENTS", "4 ZONES")
    _add_briefing_stat(cards, "ARSENAL", "ÉQUIPEMENT TACTIQUE")

    var bottom := Label.new()
    bottom.text = "PRÉPARE TON OPÉRATION   ━━━━━━━━━━━━━"
    bottom.add_theme_color_override("font_color", MUTED)
    bottom.add_theme_font_size_override("font_size", 10)
    box.add_child(bottom)
    return panel

func _add_briefing_stat(parent: GridContainer, heading: String, value: String) -> void:
    var panel := PanelContainer.new()
    panel.add_theme_stylebox_override("panel", _stylebox(Color("#1b2b38"), Color("#3d5969"), 5))
    parent.add_child(panel)
    var box := VBoxContainer.new()
    box.add_theme_constant_override("separation", 3)
    panel.add_child(box)
    var small := Label.new()
    small.text = heading
    small.add_theme_font_size_override("font_size", 9)
    small.add_theme_color_override("font_color", MUTED)
    box.add_child(small)
    var big := Label.new()
    big.text = value
    big.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    big.add_theme_font_size_override("font_size", 11)
    big.add_theme_color_override("font_color", WHITE)
    box.add_child(big)

func _make_field_intel() -> PanelContainer:
    var panel := PanelContainer.new()
    _style_panel(panel)
    var box := VBoxContainer.new()
    box.add_theme_constant_override("separation", 7)
    panel.add_child(box)
    var title := Label.new()
    title.text = "▣  BRIEFING TERRAIN                         CANAL SÉCURISÉ · WW"
    title.add_theme_color_override("font_color", GOLD)
    title.add_theme_font_size_override("font_size", 11)
    box.add_child(title)
    var grid := GridContainer.new()
    grid.columns = 3
    grid.add_theme_constant_override("h_separation", 10)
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
    box.add_theme_constant_override("separation", 4)
    parent.add_child(box)
    var title := Label.new()
    title.text = heading
    title.add_theme_color_override("font_color", GOLD)
    title.add_theme_font_size_override("font_size", 10)
    box.add_child(title)
    var body := Label.new()
    body.text = detail
    body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    body.add_theme_color_override("font_color", MUTED)
    body.add_theme_font_size_override("font_size", 11)
    box.add_child(body)

func _build_mode_grid(parent: VBoxContainer) -> void:
    var heading := Label.new()
    heading.text = "CHOISIR UN MODE DE JEU"
    heading.add_theme_color_override("font_color", GOLD)
    heading.add_theme_font_size_override("font_size", 19)
    parent.add_child(heading)

    var grid := GridContainer.new()
    grid.columns = 2 if get_viewport_rect().size.x < 650 else 3
    grid.add_theme_constant_override("h_separation", 9)
    grid.add_theme_constant_override("v_separation", 9)
    parent.add_child(grid)

    var icons := {
        "survival":"🪖", "blitz":"⚡", "zone_control":"📍", "infection":"🧟",
        "campaign":"🎖", "boss_rush":"💀", "duel":"⚔", "arena":"🏟",
        "coop":"🤝", "server_coop":"🛰", "parkour":"🏁", "creative":"🛠",
        "real_world":"🌍", "extreme_survival":"☠", "extraction":"🚁",
        "total_war":"🔥", "special_ops":"🎯", "training":"🎓"
    }
    for mode in GameCatalog.all_modes():
        var id := str(mode.id)
        var button := Button.new()
        button.text = str(icons.get(id, "▣")) + "  " + str(mode.name) + "\n" + str(mode.group).to_upper()
        button.custom_minimum_size = Vector2(0, 66)
        button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        button.add_theme_font_size_override("font_size", 15)
        button.add_theme_color_override("font_color", WHITE)
        button.add_theme_color_override("font_hover_color", GOLD)
        button.add_theme_stylebox_override("normal", _stylebox(PANEL_ALT, Color("#476071"), 8))
        button.add_theme_stylebox_override("hover", _stylebox(Color("#263f50"), CYAN, 8))
        button.add_theme_stylebox_override("pressed", _stylebox(Color("#4b3920"), GOLD, 8))
        button.pressed.connect(_select_mode.bind(id))
        grid.add_child(button)
        mode_buttons[id] = button
    _select_mode(selected_mode)

func _build_primary_actions(parent: VBoxContainer) -> void:
    var launch := Button.new()
    launch.text = "▶  LANCER L’OPÉRATION"
    launch.custom_minimum_size.y = 54
    launch.add_theme_font_size_override("font_size", 20)
    launch.add_theme_color_override("font_color", Color("#15120c"))
    launch.add_theme_stylebox_override("normal", _stylebox(GOLD, GOLD, 9))
    launch.pressed.connect(_launch_mode.bind(selected_mode))
    parent.add_child(launch)

    var actions := GridContainer.new()
    actions.columns = 2
    actions.add_theme_constant_override("h_separation", 8)
    actions.add_theme_constant_override("v_separation", 8)
    parent.add_child(actions)
    _add_action(actions, "🪖  MODIFIER MON AVATAR", "avatar")
    _add_action(actions, "🔫  ARSENAL", "arsenal")
    _add_action(actions, "⚙  PARAMÈTRES", "settings")
    _add_action(actions, "💎  BOUTIQUE PREMIUM", "premium")
    _add_action(actions, "❤  SOUTENIR LE JEU", "support")
    _add_action(actions, "🛍  BOUTIQUE WARWORLD", "store")
    _add_action(actions, "👥  AMIS & MESSAGES", "social")
    _add_action(actions, "✉  ENVOYER UN COMMENTAIRE", "feedback")

func _add_action(parent: GridContainer, caption: String, section: String) -> void:
    var button := Button.new()
    button.text = caption
    button.custom_minimum_size.y = 46
    button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    button.add_theme_font_size_override("font_size", 13)
    button.add_theme_color_override("font_color", WHITE)
    button.add_theme_stylebox_override("normal", _stylebox(Color("#142432"), Color("#456174"), 8))
    button.add_theme_stylebox_override("hover", _stylebox(Color("#233b4a"), CYAN, 8))
    button.pressed.connect(_open_section.bind(section))
    parent.add_child(button)

func _build_account_panel(parent: VBoxContainer) -> void:
    var account := PanelContainer.new()
    _style_panel(account)
    parent.add_child(account)
    var box := VBoxContainer.new()
    box.add_theme_constant_override("separation", 7)
    account.add_child(box)
    var title := Label.new()
    title.text = "COMPTE WARWORLD"
    title.add_theme_color_override("font_color", GOLD)
    box.add_child(title)
    email_input = LineEdit.new()
    email_input.placeholder_text = "Adresse e-mail"
    email_input.size_flags_horizontal = Control.SIZE_EXPAND_FILL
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
    var create_account := Button.new()
    create_account.text = "CRÉER UN COMPTE"
    create_account.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    create_account.pressed.connect(_create_account)
    row.add_child(create_account)

func _select_mode(mode_id: String) -> void:
    selected_mode = mode_id
    for id in mode_buttons:
        var button: Button = mode_buttons[id]
        button.modulate = GOLD if id == mode_id else WHITE

func _open_section(section: String) -> void:
    section_panel.visible = true
    for child in section_panel.get_children():
        child.queue_free()
    var box := VBoxContainer.new()
    section_panel.add_child(box)
    var heading := Label.new()
    var names := {
        "avatar":"🪖  MODIFIER MON AVATAR",
        "arsenal":"🔫  ARSENAL",
        "settings":"⚙  PARAMÈTRES",
        "premium":"💎  BOUTIQUE PREMIUM",
        "support":"❤  SOUTENIR LE JEU",
        "store":"🛍  BOUTIQUE WARWORLD",
        "social":"👥  AMIS & MESSAGES",
        "feedback":"✉  ENVOYER UN COMMENTAIRE"
    }
    heading.text = str(names.get(section, "WARWORLD"))
    heading.add_theme_font_size_override("font_size", 21)
    heading.add_theme_color_override("font_color", GOLD)
    box.add_child(heading)
    var message := Label.new()
    message.text = "Cette rubrique est présente dans le menu Godot. Son système complet (aperçu 3D, inventaire, achats, amis et synchronisation) doit encore être raccordé aux fonctionnalités WARWORLD d’origine."
    message.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    message.add_theme_color_override("font_color", MUTED)
    box.add_child(message)
    var back := Button.new()
    back.text = "RETOUR AU MENU"
    back.pressed.connect(func(): section_panel.visible = false)
    box.add_child(back)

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

func _test_server() -> void:
    status_label.text = "Vérification du serveur…"
    var result: Dictionary = await NetworkService.check_server()
    status_label.text = "Serveur joignable." if result.ok else "Serveur indisponible ou authentification requise."

func _launch_mode(mode_id: String) -> void:
    get_tree().root.set_meta("selected_mode", mode_id)
    get_tree().change_scene_to_file(GAME_SCENE)

func _style_panel(panel: PanelContainer) -> void:
    panel.add_theme_stylebox_override("panel", _stylebox(Color("#0c1721"), Color("#385568"), 12))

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
