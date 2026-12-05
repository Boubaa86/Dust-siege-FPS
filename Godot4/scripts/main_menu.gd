extends Control

const GAME_SCENE := "res://scenes/game.tscn"
var status_label: Label
var email_input: LineEdit
var password_input: LineEdit

func _ready() -> void:
    _build_menu()
    _refresh_status()

func _build_menu() -> void:
    var background := ColorRect.new()
    background.color = Color(0.035, 0.047, 0.055)
    background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    add_child(background)

    var margin := MarginContainer.new()
    margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    margin.add_theme_constant_override("margin_left", 24)
    margin.add_theme_constant_override("margin_right", 24)
    margin.add_theme_constant_override("margin_top", 20)
    margin.add_theme_constant_override("margin_bottom", 20)
    add_child(margin)

    var columns := HBoxContainer.new()
    columns.add_theme_constant_override("separation", 24)
    margin.add_child(columns)

    var left := VBoxContainer.new()
    left.custom_minimum_size.x = 280
    columns.add_child(left)

    var title := Label.new()
    title.text = "WARWORLD"
    title.add_theme_font_size_override("font_size", 34)
    left.add_child(title)

    var subtitle := Label.new()
    subtitle.text = "NOUVELLE BASE GODOT 4"
    subtitle.add_theme_color_override("font_color", Color(0.55, 0.72, 0.62))
    left.add_child(subtitle)

    status_label = Label.new()
    status_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    status_label.text = "Mode local prêt · connexion en attente"
    left.add_child(status_label)

    left.add_child(HSeparator.new())
    var login_title := Label.new()
    login_title.text = "COMPTE WARWORLD"
    left.add_child(login_title)

    email_input = LineEdit.new()
    email_input.placeholder_text = "Adresse e-mail"
    email_input.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    left.add_child(email_input)

    password_input = LineEdit.new()
    password_input.placeholder_text = "Mot de passe"
    password_input.secret = true
    left.add_child(password_input)

    var login := Button.new()
    login.text = "SE CONNECTER"
    login.pressed.connect(_login)
    left.add_child(login)

    var create_account := Button.new()
    create_account.text = "CRÉER UN COMPTE"
    create_account.pressed.connect(_create_account)
    left.add_child(create_account)

    var server := Button.new()
    server.text = "TESTER LE SERVEUR"
    server.pressed.connect(_test_server)
    left.add_child(server)

    var note := Label.new()
    note.text = "Les modes sont listés dans le catalogue. Leur logique complète doit encore être portée et testée."
    note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    note.add_theme_font_size_override("font_size", 12)
    left.add_child(note)

    columns.add_child(VSeparator.new())

    var mode_scroll := ScrollContainer.new()
    mode_scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    mode_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
    columns.add_child(mode_scroll)

    var mode_list := VBoxContainer.new()
    mode_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    mode_list.add_theme_constant_override("separation", 8)
    mode_scroll.add_child(mode_list)

    var heading := Label.new()
    heading.text = "CHOISIR UN MODE"
    heading.add_theme_font_size_override("font_size", 22)
    mode_list.add_child(heading)

    for mode in GameCatalog.all_modes():
        var button := Button.new()
        button.text = str(mode.name) + "   ·   " + str(mode.group)
        button.custom_minimum_size.y = 48
        button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        button.pressed.connect(_launch_mode.bind(str(mode.id)))
        mode_list.add_child(button)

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
