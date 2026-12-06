extends Control
## Compact radar and compass designed for mobile screens.

var tracked_player: Node3D
var refresh_timer := 0.0
var radar_radius := 72.0

func configure(player_node: Node3D) -> void:
    tracked_player = player_node
    mouse_filter = Control.MOUSE_FILTER_IGNORE
    custom_minimum_size = Vector2(172, 172)
    set_process(true)
    queue_redraw()

func _process(delta: float) -> void:
    refresh_timer += delta
    if refresh_timer >= 0.16:
        refresh_timer = 0.0
        queue_redraw()

func _draw() -> void:
    var center := Vector2(size.x * 0.5, size.y * 0.58)
    var radius := minf(radar_radius, minf(size.x, size.y) * 0.43)
    draw_circle(center, radius + 7.0, Color(0.025, 0.065, 0.085, 0.86))
    draw_arc(center, radius, 0.0, TAU, 48, Color("#70d9ee"), 1.6, true)
    draw_arc(center, radius * 0.66, 0.0, TAU, 40, Color(0.44, 0.78, 0.85, 0.5), 1.0, true)
    draw_arc(center, radius * 0.33, 0.0, TAU, 32, Color(0.44, 0.78, 0.85, 0.42), 1.0, true)
    draw_line(center - Vector2(radius, 0), center + Vector2(radius, 0), Color(0.44, 0.78, 0.85, 0.34), 1.0)
    draw_line(center - Vector2(0, radius), center + Vector2(0, radius), Color(0.44, 0.78, 0.85, 0.34), 1.0)
    draw_circle(center, 4.0, Color("#f0c46d"))
    var heading := "—"
    if is_instance_valid(tracked_player):
        var degrees := int(round(rad_to_deg(wrapf(tracked_player.global_rotation.y, -PI, PI)) + 360.0)) % 360
        var direction := "N"
        if degrees >= 45 and degrees < 135:
            direction = "E"
        elif degrees >= 135 and degrees < 225:
            direction = "S"
        elif degrees >= 225 and degrees < 315:
            direction = "O"
        heading = "%s  %03d°" % [direction, degrees]
        _draw_contacts(center, radius)
    draw_string(ThemeDB.fallback_font, Vector2(8, 17), "RADAR  ·  " + heading, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color("#70d9ee"))

func _draw_contacts(center: Vector2, radius: float) -> void:
    if not is_instance_valid(tracked_player):
        return
    var contacts := get_tree().get_nodes_in_group("warworld_enemies")
    for candidate in get_tree().get_nodes_in_group("warworld_targets"):
        if not contacts.has(candidate):
            contacts.append(candidate)
    for node in contacts:
        if not is_instance_valid(node) or not node is Node3D:
            continue
        var offset: Vector3 = tracked_player.global_transform.basis.inverse() * ((node as Node3D).global_position - tracked_player.global_position)
        var point := center + Vector2(offset.x, offset.z) * 2.0
        var relative := point - center
        if relative.length() > radius - 5.0:
            point = center + relative.normalized() * (radius - 5.0)
        draw_circle(point, 3.8, Color("#f06b5b"))
    for node in get_tree().get_nodes_in_group("warworld_allies"):
        if not is_instance_valid(node) or not node is Node3D:
            continue
        var offset: Vector3 = tracked_player.global_transform.basis.inverse() * ((node as Node3D).global_position - tracked_player.global_position)
        var point := center + Vector2(offset.x, offset.z) * 2.0
        var relative := point - center
        if relative.length() > radius - 5.0:
            point = center + relative.normalized() * (radius - 5.0)
        draw_circle(point, 3.2, Color("#70d9a2"))
