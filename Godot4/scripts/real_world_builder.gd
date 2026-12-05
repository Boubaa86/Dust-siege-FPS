extends Node3D
class_name RealWorldBuilder
## Native 3D terrain built from IGN elevation/orthophoto and OpenStreetMap features.
signal status_changed(message: String)
signal world_ready

const HALF_SIZE := 1450.0
const GRID := 49
const IGN_BASE := "https://data.geopf.fr"
const OVERPASS_URL := "https://overpass-api.de/api/interpreter"
var latitude := 46.73464
var longitude := 0.30899
var location_name := "Vendeuvre-du-Poitou"
var elevations := PackedFloat32Array()
var center_elevation := 0.0
var world_root: Node3D

func _ready() -> void:
    _build_lighting()
    world_root = Node3D.new()
    add_child(world_root)
    _load_real_world()

func _build_lighting() -> void:
    var env_node := WorldEnvironment.new()
    var env := Environment.new()
    env.background_mode = Environment.BG_SKY
    var sky := Sky.new()
    var sky_material := ProceduralSkyMaterial.new()
    sky_material.sky_top_color = Color("#6590aa")
    sky_material.sky_horizon_color = Color("#c4d2d3")
    sky_material.ground_bottom_color = Color("#34413a")
    sky_material.ground_horizon_color = Color("#a5ad9e")
    sky.sky_material = sky_material
    env.sky = sky
    env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
    env.ambient_light_energy = 0.75
    env_node.environment = env
    add_child(env_node)
    var sun := DirectionalLight3D.new()
    sun.rotation_degrees = Vector3(-48, -28, 0)
    sun.light_energy = 1.25
    sun.shadow_enabled = true
    add_child(sun)

func _load_real_world() -> void:
    status_changed.emit("REAL WORLD · Recherche des données IGN et OpenStreetMap…")
    var bounds := _bounds()
    var imagery_result: Dictionary = await _fetch_imagery(bounds)
    status_changed.emit("REAL WORLD · Chargement du relief IGN…")
    var elevation_result: Dictionary = await _fetch_elevations(bounds)
    status_changed.emit("REAL WORLD · Construction du terrain 3D…")
    var osm_result: Dictionary = await _fetch_osm(bounds)
    if elevation_result.ok:
        elevations = elevation_result.values
        center_elevation = _sample_height(0.0, 0.0)
    else:
        status_changed.emit("REAL WORLD · Relief simplifié : " + str(elevation_result.error))
    _build_terrain(imagery_result.get("image"))
    var buildings := 0
    var roads := 0
    var trees := 0
    if osm_result.ok:
        for element in osm_result.data.get("elements", []):
            var tags: Dictionary = element.get("tags", {})
            if element.get("type") == "way" and tags.has("building") and buildings < 900:
                if _add_building(element):
                    buildings += 1
            elif element.get("type") == "way" and tags.has("highway") and roads < 450:
                if _add_road(element):
                    roads += 1
            elif element.get("type") == "way" and (tags.get("natural") == "wood" or tags.get("landuse") == "forest") and trees < 350:
                _add_forest(element)
                trees += 1
            elif element.get("type") == "node" and tags.get("natural") == "tree" and trees < 350:
                _add_tree(element)
                trees += 1
    else:
        status_changed.emit("REAL WORLD · Bâtiments OSM indisponibles : " + str(osm_result.error))
    status_changed.emit("REAL WORLD · %s · %d bâtiments · %d routes · %d zones végétalisées/arbres" % [location_name, buildings, roads, trees])
    world_ready.emit()

func _bounds() -> Dictionary:
    var delta_lat := HALF_SIZE / 111320.0
    var delta_lon := HALF_SIZE / (111320.0 * cos(deg_to_rad(latitude)))
    return {
        "south":latitude - delta_lat,
        "north":latitude + delta_lat,
        "west":longitude - delta_lon,
        "east":longitude + delta_lon
    }

func _request(url: String, method: int, headers: PackedStringArray, body: String, body_limit := 8388608) -> Dictionary:
    var request := HTTPRequest.new()
    request.timeout = 35.0
    request.body_size_limit = body_limit
    add_child(request)
    var error := request.request(url, headers, method, body)
    if error != OK:
        request.queue_free()
        return {"ok":false, "error":"HTTP request impossible : " + str(error)}
    var response: Array = await request.request_completed
    request.queue_free()
    var response_code := int(response[1])
    var bytes: PackedByteArray = response[3]
    if int(response[0]) != HTTPRequest.RESULT_SUCCESS or response_code < 200 or response_code >= 300:
        return {"ok":false, "error":"HTTP " + str(response_code)}
    return {"ok":true, "bytes":bytes, "text":bytes.get_string_from_utf8()}

func _fetch_imagery(bounds: Dictionary) -> Dictionary:
    var bbox := "%f,%f,%f,%f" % [bounds.west, bounds.south, bounds.east, bounds.north]
    var url := IGN_BASE + "/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&STYLES=&CRS=CRS:84&BBOX=" + bbox + "&WIDTH=1024&HEIGHT=1024&FORMAT=image/jpeg"
    var result: Dictionary = await _request(url, HTTPClient.METHOD_GET, PackedStringArray(), "", 8388608)
    if not result.ok:
        return result
    var image := Image.new()
    var error := image.load_jpg_from_buffer(result.bytes)
    if error != OK:
        return {"ok":false, "error":"Image IGN illisible"}
    return {"ok":true, "image":ImageTexture.create_from_image(image)}

func _fetch_elevations(bounds: Dictionary) -> Dictionary:
    var lon_values := PackedStringArray()
    var lat_values := PackedStringArray()
    for z in range(GRID):
        var lat := lerpf(bounds.south, bounds.north, float(z) / float(GRID - 1))
        for x in range(GRID):
            var lon := lerpf(bounds.west, bounds.east, float(x) / float(GRID - 1))
            lon_values.append("%.7f" % lon)
            lat_values.append("%.7f" % lat)
    var body := JSON.stringify({
        "lon":"|".join(lon_values),
        "lat":"|".join(lat_values),
        "resource":"ign_rge_alti_wld",
        "delimiter":"|",
        "indent":"false",
        "measures":"false",
        "zonly":"true"
    })
    var headers := PackedStringArray(["Content-Type: application/json", "Accept: application/json"])
    var result: Dictionary = await _request(IGN_BASE + "/altimetrie/1.0/calcul/alti/rest/elevation.json", HTTPClient.METHOD_POST, headers, body, 2097152)
    if not result.ok:
        return result
    var parsed: Variant = JSON.parse_string(result.text)
    if not parsed is Dictionary or not parsed.has("elevations"):
        return {"ok":false, "error":"Réponse IGN invalide"}
    var values := PackedFloat32Array()
    for item in parsed.elevations:
        var value: float = float(item if item is float or item is int else item.get("z", 0.0))
        if not is_finite(value) or value < -1000.0:
            return {"ok":false, "error":"Relief IGN incomplet"}
        values.append(value)
    if values.size() != GRID * GRID:
        return {"ok":false, "error":"Nombre de points de relief incorrect"}
    return {"ok":true, "values":values}

func _fetch_osm(bounds: Dictionary) -> Dictionary:
    var box := "%f,%f,%f,%f" % [bounds.south, bounds.west, bounds.north, bounds.east]
    var query := "[out:json][timeout:35];(way[\"building\"](" + box + ");way[\"highway\"](" + box + ");way[\"natural\"=\"wood\"](" + box + ");way[\"landuse\"=\"forest\"](" + box + ");node[\"natural\"=\"tree\"](" + box + "););out body geom;"
    var headers := PackedStringArray(["Content-Type: application/x-www-form-urlencoded;charset=UTF-8", "Accept: application/json"])
    var result: Dictionary = await _request(OVERPASS_URL, HTTPClient.METHOD_POST, headers, "data=" + query.uri_encode(), 12582912)
    if not result.ok:
        return result
    var parsed: Variant = JSON.parse_string(result.text)
    if not parsed is Dictionary:
        return {"ok":false, "error":"Réponse OpenStreetMap invalide"}
    return {"ok":true, "data":parsed}

func _sample_height(x: float, z: float) -> float:
    if elevations.size() != GRID * GRID:
        return 0.0
    var gx := clampf((x + HALF_SIZE) / (HALF_SIZE * 2.0) * (GRID - 1), 0.0, GRID - 1.0)
    var gz := clampf((HALF_SIZE - z) / (HALF_SIZE * 2.0) * (GRID - 1), 0.0, GRID - 1.0)
    var x0 := int(floor(gx))
    var z0 := int(floor(gz))
    var x1 := mini(GRID - 1, x0 + 1)
    var z1 := mini(GRID - 1, z0 + 1)
    var tx := gx - x0
    var tz := gz - z0
    var a := lerpf(elevations[z0 * GRID + x0], elevations[z0 * GRID + x1], tx)
    var b := lerpf(elevations[z1 * GRID + x0], elevations[z1 * GRID + x1], tx)
    return lerpf(a, b, tz)

func _build_terrain(texture: Texture2D) -> void:
    var step := HALF_SIZE * 2.0 / float(GRID - 1)
    var st := SurfaceTool.new()
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    for z in range(GRID - 1):
        for x in range(GRID - 1):
            var p00 := _terrain_point(x, z)
            var p10 := _terrain_point(x + 1, z)
            var p01 := _terrain_point(x, z + 1)
            var p11 := _terrain_point(x + 1, z + 1)
            st.set_uv(Vector2(float(x) / (GRID - 1), float(z) / (GRID - 1)))
            st.add_vertex(p00)
            st.set_uv(Vector2(float(x + 1) / (GRID - 1), float(z) / (GRID - 1)))
            st.add_vertex(p10)
            st.set_uv(Vector2(float(x) / (GRID - 1), float(z + 1) / (GRID - 1)))
            st.add_vertex(p01)
            st.set_uv(Vector2(float(x + 1) / (GRID - 1), float(z) / (GRID - 1)))
            st.add_vertex(p10)
            st.set_uv(Vector2(float(x + 1) / (GRID - 1), float(z + 1) / (GRID - 1)))
            st.add_vertex(p11)
            st.set_uv(Vector2(float(x) / (GRID - 1), float(z + 1) / (GRID - 1)))
            st.add_vertex(p01)
    st.generate_normals()
    var mesh := st.commit()
    var material := StandardMaterial3D.new()
    if texture:
        material.albedo_texture = texture
        material.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
    else:
        material.albedo_color = Color("#75876a")
    material.roughness = 1.0
    var terrain := MeshInstance3D.new()
    terrain.mesh = mesh
    terrain.material_override = material
    world_root.add_child(terrain)
    var body := StaticBody3D.new()
    var collision := CollisionShape3D.new()
    var height_shape := HeightMapShape3D.new()
    height_shape.map_width = GRID
    height_shape.map_depth = GRID
    var height_data := PackedFloat32Array()
    for z in range(GRID):
        for x in range(GRID):
            height_data.append(_terrain_point(x, z).y)
    height_shape.map_data = height_data
    collision.shape = height_shape
    collision.scale = Vector3(step, 1.0, step)
    body.add_child(collision)
    world_root.add_child(body)

func _terrain_point(x: int, z: int) -> Vector3:
    var world_x := -HALF_SIZE + float(x) * HALF_SIZE * 2.0 / float(GRID - 1)
    var world_z := HALF_SIZE - float(z) * HALF_SIZE * 2.0 / float(GRID - 1)
    var y := 0.0
    if elevations.size() == GRID * GRID:
        y = elevations[z * GRID + x] - center_elevation
    return Vector3(world_x, y, world_z)

func _local_point(point: Dictionary) -> Vector2:
    var lat := float(point.get("lat", latitude))
    var lon := float(point.get("lon", longitude))
    return Vector2((lon - longitude) * 111320.0 * cos(deg_to_rad(latitude)), -(lat - latitude) * 111320.0)

func _add_building(element: Dictionary) -> bool:
    var geometry: Array = element.get("geometry", [])
    if geometry.size() < 3:
        return false
    var polygon := PackedVector2Array()
    var center := Vector2.ZERO
    var min_x := INF
    var max_x := -INF
    var min_z := INF
    var max_z := -INF
    for point in geometry:
        var local := _local_point(point)
        if polygon.is_empty() or polygon[polygon.size() - 1].distance_to(local) > 0.05:
            polygon.append(local)
            center += local
            min_x = minf(min_x, local.x)
            max_x = maxf(max_x, local.x)
            min_z = minf(min_z, local.y)
            max_z = maxf(max_z, local.y)
    if polygon.size() > 2 and polygon[0].distance_to(polygon[polygon.size() - 1]) < 0.05:
        center -= polygon[polygon.size() - 1]
        polygon.remove_at(polygon.size() - 1)
    if polygon.size() < 3:
        return false
    center /= float(polygon.size())
    if max_x - min_x < 2.0 or max_z - min_z < 2.0:
        return false
    var tags: Dictionary = element.get("tags", {})
    var height := float(tags.get("height", 0.0))
    if height <= 0.0:
        height = float(tags.get("building:levels", 2.0)) * 2.8
    height = clampf(height, 3.0, 38.0)
    var triangles := Geometry2D.triangulate_polygon(polygon)
    if triangles.is_empty():
        return false
    var base_y := _sample_height(center.x, center.y) - center_elevation
    var surface := SurfaceTool.new()
    surface.begin(Mesh.PRIMITIVE_TRIANGLES)
    for i in range(0, triangles.size(), 3):
        var p0 := polygon[triangles[i]]
        var p1 := polygon[triangles[i + 1]]
        var p2 := polygon[triangles[i + 2]]
        surface.add_vertex(Vector3(p0.x, base_y + height, p0.y))
        surface.add_vertex(Vector3(p2.x, base_y + height, p2.y))
        surface.add_vertex(Vector3(p1.x, base_y + height, p1.y))
    for i in range(polygon.size()):
        var p0 := polygon[i]
        var p1 := polygon[(i + 1) % polygon.size()]
        surface.add_vertex(Vector3(p0.x, base_y, p0.y))
        surface.add_vertex(Vector3(p1.x, base_y, p1.y))
        surface.add_vertex(Vector3(p1.x, base_y + height, p1.y))
        surface.add_vertex(Vector3(p0.x, base_y, p0.y))
        surface.add_vertex(Vector3(p1.x, base_y + height, p1.y))
        surface.add_vertex(Vector3(p0.x, base_y + height, p0.y))
    surface.generate_normals()
    var mesh := surface.commit()
    var material := StandardMaterial3D.new()
    var kind := str(tags.get("building", ""))
    material.albedo_color = Color("#8f9695") if kind in ["industrial", "warehouse"] else (Color("#b9a990") if kind in ["house", "residential", "apartments"] else Color("#a49d8d"))
    material.roughness = 0.93
    var body := StaticBody3D.new()
    var mesh_instance := MeshInstance3D.new()
    mesh_instance.mesh = mesh
    mesh_instance.material_override = material
    body.add_child(mesh_instance)
    var collision := CollisionShape3D.new()
    var box_shape := BoxShape3D.new()
    box_shape.size = Vector3(clampf(max_x - min_x, 3.0, 45.0), height, clampf(max_z - min_z, 3.0, 45.0))
    collision.shape = box_shape
    collision.position = Vector3(center.x, base_y + height * 0.5, center.y)
    body.add_child(collision)
    world_root.add_child(body)
    return true

func _add_forest(element: Dictionary) -> void:
    var geometry: Array = element.get("geometry", [])
    if geometry.size() < 4:
        return
    var polygon := PackedVector2Array()
    for point in geometry:
        var local := _local_point(point)
        if absf(local.x) > HALF_SIZE or absf(local.y) > HALF_SIZE:
            return
        polygon.append(local)
    if polygon.size() > 2 and polygon[0].distance_to(polygon[polygon.size() - 1]) < 0.05:
        polygon.remove_at(polygon.size() - 1)
    if polygon.size() < 3:
        return
    var triangles := Geometry2D.triangulate_polygon(polygon)
    if triangles.is_empty():
        return
    var surface := SurfaceTool.new()
    surface.begin(Mesh.PRIMITIVE_TRIANGLES)
    for i in range(0, triangles.size(), 3):
        for j in [triangles[i], triangles[i + 2], triangles[i + 1]]:
            var point := polygon[j]
            surface.add_vertex(Vector3(point.x, _sample_height(point.x, point.y) - center_elevation + 0.18, point.y))
    surface.generate_normals()
    var forest := MeshInstance3D.new()
    forest.mesh = surface.commit()
    var material := StandardMaterial3D.new()
    var forest_color := Color("#355d37")
    forest_color.a = 0.78
    material.albedo_color = forest_color
    material.roughness = 1.0
    material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
    forest.material_override = material
    world_root.add_child(forest)

func _add_road(element: Dictionary) -> bool:
    var geometry: Array = element.get("geometry", [])
    if geometry.size() < 2:
        return false
    var tags: Dictionary = element.get("tags", {})
    var width := 2.0
    if tags.get("highway") in ["primary", "secondary", "tertiary"]:
        width = 5.0
    elif tags.get("highway") == "residential":
        width = 3.0
    for i in range(geometry.size() - 1):
        var a := _local_point(geometry[i])
        var b := _local_point(geometry[i + 1])
        var delta := b - a
        if delta.length() < 2.0:
            continue
        var road := MeshInstance3D.new()
        var mesh := BoxMesh.new()
        mesh.size = Vector3(width, 0.12, delta.length())
        road.mesh = mesh
        road.position = Vector3((a.x + b.x) * 0.5, _sample_height((a.x + b.x) * 0.5, (a.y + b.y) * 0.5) - center_elevation + 0.08, (a.y + b.y) * 0.5)
        road.rotation.y = atan2(delta.x, delta.y)
        var material := StandardMaterial3D.new()
        material.albedo_color = Color("#8a8b86")
        material.roughness = 0.95
        road.material_override = material
        world_root.add_child(road)
    return true

func _add_tree(element: Dictionary) -> void:
    var point := _local_point(element)
    var y := _sample_height(point.x, point.y) - center_elevation
    var trunk := MeshInstance3D.new()
    var trunk_mesh := CylinderMesh.new()
    trunk_mesh.top_radius = 0.18
    trunk_mesh.bottom_radius = 0.28
    trunk_mesh.height = 2.8
    trunk.mesh = trunk_mesh
    trunk.position = Vector3(point.x, y + 1.4, point.y)
    var trunk_material := StandardMaterial3D.new()
    trunk_material.albedo_color = Color("#59432e")
    trunk_material.roughness = 1.0
    trunk.material_override = trunk_material
    world_root.add_child(trunk)
    var crown := MeshInstance3D.new()
    var crown_mesh := SphereMesh.new()
    crown_mesh.radius = 2.1
    crown_mesh.height = 4.2
    crown.mesh = crown_mesh
    crown.position = Vector3(point.x, y + 3.5, point.y)
    var crown_material := StandardMaterial3D.new()
    crown_material.albedo_color = Color("#315b35")
    crown_material.roughness = 1.0
    crown.material_override = crown_material
    world_root.add_child(crown)
