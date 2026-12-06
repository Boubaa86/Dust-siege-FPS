@tool
extends EditorPlugin

const DOCK_SCENE = preload("res://addons/warworld_ai/warworld_ai_dock.gd")
var dock: Control

func _enter_tree() -> void:
	dock = DOCK_SCENE.new()
	dock.name = "WARWORLD AI"
	add_control_to_dock(DOCK_SLOT_RIGHT_UL, dock)

func _exit_tree() -> void:
	if is_instance_valid(dock):
		remove_control_from_docks(dock)
		dock.queue_free()
