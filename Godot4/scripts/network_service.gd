extends Node
## Adapter for the production Render API, Supabase Auth and WebSocket protocol.
## The server remains authoritative for online inventory, currency and match results.

signal connection_changed(online: bool, message: String)
signal auth_changed(signed_in: bool, user_id: String)
signal server_event(payload: Variant)

const API_BASE := "https://dust-siege-server-1.onrender.com"
const WS_BASE := "wss://dust-siege-server-1.onrender.com"
const SUPABASE_URL := "https://bkafwwkfosdqrhgummff.supabase.co"
const SUPABASE_ANON_KEY := "sb_publishable_mxKzpUpR1k1EaNK4ow47lQ_xfe-BUaB"

var access_token := ""
var user_id := ""
var peer_id := ""
var socket := WebSocketPeer.new()
var socket_active := false
var _http_busy := false
var _join_pending := false
var _room := "salon"
var _display_name := "Soldat"
var _require_arena_authority := false
var _device_id := ""
var presence_timer := 0.0

func _ready() -> void:
    _device_id = str(ProfileStore.profile.get("device_id", ""))
    if _device_id.is_empty():
        _device_id = str(Time.get_unix_time_from_system()).replace(".", "") + "-" + str(randi())
        ProfileStore.profile["device_id"] = _device_id
        ProfileStore.save_profile()
    _display_name = str(ProfileStore.profile.get("display_name", "Soldat"))
    set_process(true)

func _process(delta: float) -> void:
    if not access_token.is_empty():
        presence_timer += delta
        if presence_timer >= 45.0:
            presence_timer = 0.0
            call_deferred("_send_presence")
    if not socket_active:
        return
    socket.poll()
    var state := socket.get_ready_state()
    if state == WebSocketPeer.STATE_OPEN:
        if _join_pending:
            var join_message := {
                "t": "join",
                "room": _room,
                "name": _display_name,
                "uid": _device_id,
                "token": access_token,
                "auth": _require_arena_authority
            }
            socket.send_text(JSON.stringify(join_message))
            _join_pending = false
        while socket.get_available_packet_count() > 0:
            var packet := socket.get_packet()
            var parsed: Variant = JSON.parse_string(packet.get_string_from_utf8())
            if parsed != null:
                if parsed is Dictionary and parsed.get("t") == "welcome":
                    peer_id = str(parsed.get("id", ""))
                    connection_changed.emit(true, "Connecté à la salle " + _room)
                server_event.emit(parsed)
    elif state == WebSocketPeer.STATE_CLOSED:
        socket_active = false
        _join_pending = false
        peer_id = ""
        connection_changed.emit(false, "WebSocket déconnecté")

func sign_in(email: String, password: String) -> Dictionary:
    return await _authenticate("/auth/v1/token?grant_type=password", email, password)

func sign_up(email: String, password: String) -> Dictionary:
    return await _authenticate("/auth/v1/signup", email, password)

func _authenticate(path: String, email: String, password: String) -> Dictionary:
    var result := await _http_json(
        SUPABASE_URL + path,
        HTTPClient.METHOD_POST,
        {"apikey": SUPABASE_ANON_KEY, "Content-Type": "application/json"},
        {"email": email, "password": password}
    )
    if result.ok and result.data is Dictionary:
        access_token = str(result.data.get("access_token", ""))
        user_id = str(result.data.get("user", {}).get("id", ""))
        auth_changed.emit(not access_token.is_empty(), user_id)
    return result

func sign_out() -> void:
    access_token = ""
    user_id = ""
    auth_changed.emit(false, "")

func api_get(path: String) -> Dictionary:
    return await _http_json(API_BASE + path, HTTPClient.METHOD_GET, _auth_headers(), null)

func api_post(path: String, body: Dictionary) -> Dictionary:
    var headers := _auth_headers()
    headers["Content-Type"] = "application/json"
    return await _http_json(API_BASE + path, HTTPClient.METHOD_POST, headers, body)

func api_put(path: String, body: Dictionary) -> Dictionary:
    var headers := _auth_headers()
    headers["Content-Type"] = "application/json"
    return await _http_json(API_BASE + path, HTTPClient.METHOD_PUT, headers, body)

func load_cloud_save() -> Dictionary:
    if access_token.is_empty():
        return {"ok": false, "error": "Connexion requise"}
    return await api_get("/api/sauvegarde")

func save_cloud_save(data: Dictionary) -> Dictionary:
    if access_token.is_empty():
        return {"ok": false, "error": "Connexion requise"}
    return await api_put("/api/sauvegarde", {"data": data})

func check_server() -> Dictionary:
    var result := await api_get("/api/profil")
    connection_changed.emit(result.ok, "Serveur accessible" if result.ok else "Serveur indisponible")
    return result

func connect_multiplayer(room: String = "salon", require_arena_authority: bool = false) -> bool:
    if socket_active:
        socket.close()
    _room = room
    peer_id = ""
    _require_arena_authority = require_arena_authority
    _join_pending = true
    var err := socket.connect_to_url(WS_BASE)
    if err != OK:
        socket_active = false
        connection_changed.emit(false, "Connexion WebSocket impossible")
        return false
    socket_active = true
    return true

func send_multiplayer_event(event_type: String, payload: Dictionary) -> bool:
    if not socket_active or socket.get_ready_state() != WebSocketPeer.STATE_OPEN:
        return false
    var message := payload.duplicate(true)
    message["t"] = event_type
    return socket.send_text(JSON.stringify(message)) == OK


func _send_presence() -> void:
    if access_token.is_empty() or _http_busy:
        return
    var headers := _auth_headers()
    headers["Content-Type"] = "application/json"
    await _http_json(API_BASE + "/api/social/presence", HTTPClient.METHOD_POST, headers, {})

func _auth_headers() -> Dictionary:
    var headers := {"Accept": "application/json"}
    if not access_token.is_empty():
        headers["Authorization"] = "Bearer " + access_token
    return headers

func _http_json(url: String, method: int, headers: Dictionary, body: Variant) -> Dictionary:
    if _http_busy:
        return {"ok": false, "status": 0, "data": null, "error": "Une requête est déjà en cours."}
    _http_busy = true
    var request := HTTPRequest.new()
    add_child(request)
    var header_list := PackedStringArray()
    for key in headers:
        header_list.append(str(key) + ": " + str(headers[key]))
    var body_text := "" if body == null else JSON.stringify(body)
    var err := request.request(url, header_list, method, body_text)
    if err != OK:
        request.queue_free()
        _http_busy = false
        return {"ok": false, "status": 0, "data": null, "error": "Échec de démarrage HTTP: " + str(err)}
    var response: Array = await request.request_completed
    request.queue_free()
    _http_busy = false
    var response_code := int(response[1])
    var raw := (response[3] as PackedByteArray).get_string_from_utf8()
    var data: Variant = JSON.parse_string(raw)
    var ok: bool = int(response[0]) == HTTPRequest.RESULT_SUCCESS and response_code >= 200 and response_code < 300
    return {"ok": ok, "status": response_code, "data": data if data != null else raw, "error": "" if ok else raw}
