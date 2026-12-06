@tool
extends VBoxContainer

const MAX_FILES := 80
const MAX_FILE_BYTES := 12000
var output: TextEdit
var status_label: Label

func _ready() -> void:
	custom_minimum_size = Vector2(320, 420)
	var heading := Label.new()
	heading.text = "WARWORLD AI ASSISTANT"
	heading.add_theme_font_size_override("font_size", 18)
	add_child(heading)

	var intro := Label.new()
	intro.text = "Analyse locale du projet Godot. Aucun fichier n'est modifié automatiquement."
	intro.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	add_child(intro)

	status_label = Label.new()
	status_label.text = "Prêt — analyse en lecture seule"
	add_child(status_label)

	var scan_button := Button.new()
	scan_button.text = "Analyser le projet"
	scan_button.pressed.connect(_scan_project)
	add_child(scan_button)

	var context_button := Button.new()
	context_button.text = "Copier le contexte IA"
	context_button.pressed.connect(_copy_context)
	add_child(context_button)

	var output_label := Label.new()
	output_label.text = "Rapport / contexte"
	add_child(output_label)
	output = TextEdit.new()
	output.size_flags_vertical = Control.SIZE_EXPAND_FILL
	output.editable = true
	output.placeholder_text = "Le rapport d'analyse apparaîtra ici."
	add_child(output)

	var safety := Label.new()
	safety.text = "Sécurité : lecture seule. Fais une sauvegarde avant toute modification."
	safety.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	add_child(safety)

func _scan_project() -> void:
	var report := []
	var scripts := _collect_files("res://", [".gd", ".tscn", ".tres", ".godot"])
	report.append("WARWORLD — AUDIT DU PROJET")
	report.append("Racine : " + ProjectSettings.globalize_path("res://"))
	report.append("Fichiers pertinents trouvés : " + str(scripts.size()))
	var errors := 0
	for path in scripts:
		if path.ends_with(".gd"):
			var file := FileAccess.open(path, FileAccess.READ)
			if file == null:
				errors += 1
				report.append("LECTURE IMPOSSIBLE : " + path)
			else:
				file.close()
	report.append("Erreurs de lecture détectées : " + str(errors))
	report.append("Limite : cet audit repère les fichiers lisibles, il ne remplace pas l'exécution ni le débogueur Godot.")
	output.text = "\n".join(report)
	status_label.text = "Analyse terminée — " + str(scripts.size()) + " fichiers"

func _copy_context() -> void:
	var paths := _collect_files("res://", [".gd", ".tscn", ".tres", ".godot"])
	var lines := ["# Contexte WARWORLD pour assistant IA", "Projet : " + str(ProjectSettings.get_setting("application/config/name", "WARWORLD"))]
	var count := 0
	for path in paths:
		if count >= MAX_FILES:
			break
		if path.ends_with(".gd"):
			var file := FileAccess.open(path, FileAccess.READ)
			if file == null:
				continue
			var content := file.get_as_text()
			file.close()
			if content.length() > MAX_FILE_BYTES:
				content = content.substr(0, MAX_FILE_BYTES) + "\n[TRONQUÉ]"
			lines.append("\n## " + path + "\n\n```gdscript\n" + content + "\n```")
			count += 1
	DisplayServer.clipboard_set("\n".join(lines))
	status_label.text = "Contexte copié — " + str(count) + " scripts"

func _collect_files(root: String, extensions: Array) -> Array[String]:
	var found: Array[String] = []
	var dir := DirAccess.open(root)
	if dir == null:
		return found
	dir.list_dir_begin()
	var name := dir.get_next()
	while name != "":
		if name.begins_with(".") or name in ["android", "ios"]:
			name = dir.get_next()
			continue
		var path := root.path_join(name)
		if dir.current_is_dir():
			found.append_array(_collect_files(path, extensions))
		else:
			for ext in extensions:
				if name.ends_with(ext):
					found.append(path)
					break
		name = dir.get_next()
	dir.list_dir_end()
	return found
