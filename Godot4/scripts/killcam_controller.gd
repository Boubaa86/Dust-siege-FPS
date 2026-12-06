extends Node
## Rewinds the last few seconds of the local player's camera path after a respawn.

var active_camera: Camera3D
var replay_tween: Tween

func play(samples: Array[Transform3D], follow_camera: Camera3D, status_label: Label) -> void:
    if samples.size() < 2 or not is_instance_valid(follow_camera):
        return
    if is_instance_valid(active_camera):
        active_camera.queue_free()
    var ordered := samples.duplicate()
    ordered.reverse()
    active_camera = Camera3D.new()
    active_camera.name = "KillcamReplayCamera"
    get_parent().add_child(active_camera)
    active_camera.global_transform = ordered[0]
    active_camera.make_current()
    if is_instance_valid(status_label):
        status_label.text = "REPLAY · RETOUR SUR LES DERNIÈRES SECONDES"
    replay_tween = create_tween()
    replay_tween.set_trans(Tween.TRANS_SINE)
    replay_tween.set_ease(Tween.EASE_IN_OUT)
    for index in range(1, ordered.size()):
        var sample: Transform3D = ordered[index]
        replay_tween.tween_property(active_camera, "global_position", sample.origin, 0.11)
        replay_tween.parallel().tween_property(active_camera, "global_rotation", sample.basis.get_euler(), 0.11)
    replay_tween.finished.connect(_finish.bind(follow_camera, status_label))

func _finish(follow_camera: Camera3D, status_label: Label) -> void:
    if is_instance_valid(active_camera):
        active_camera.queue_free()
    active_camera = null
    if is_instance_valid(follow_camera):
        follow_camera.make_current()
    if is_instance_valid(status_label):
        status_label.text = "RÉAPPARITION · REPRENDS L’OPÉRATION"
