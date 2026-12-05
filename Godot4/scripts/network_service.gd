extends Node
## Thin adapter to the existing WARWORLD services.
## Never treats local client values as authoritative competitive results.

signal connection_changed(online: bool, message: String)
signal auth_changed(signed_in: bool, user_id: String)
signal request_finished(tag: String, ok: bool, payload: Variant)

const API_BASE := "https://dust-siege-server-1.onrender.com"
const SUPABASE_URL := "https://bkafwwkfosdqrhgummff.supabase.co"
const SUPABASE_ANON_KEY := "sb_publishable_mxKzpUpR1k1EaNK4ow47lQ_xfe-BUaB"

var access_token := ""
var user_id := ""
var socket := WebSocketPeer.new()
var socket_active := false
var _http_busy := false

func _ready() -> void:
    set_process(true)

func _process(_delta: float) -> void:
    if socket_active:
        socket.poll()
        var state := socket.get_ready_state()
        if state == WebSocketPeer.STATE_OPEN:
            while socket.get_available_packet_count() > 0:
                var packet := socket.get_packet()
                var parsed: Variant = JSON.parse_string(packet.get_string_from_utf8())
                if parsed != null:
                    request_finished.emit("websocket_message", true, parsed)
        elif state == WebSocketPeer.STATE_CLOSED:
            socket_active = false
            connection_changed.emit(false, "WebSocket déconnecté")

func sign_in(email: String, password: String) -> Dictionary:
    var result := await _http_json(
        SUPABASE_URL + "/auth/v1/token?grant_type=password",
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
    var headers := _auth_headers()
    return await _http_json(API_BASE + path, HTTPClient.METHOD_GET, headers, null)

func api_post(path: String, body: Dictionary) -> Dictionary:
    var headers := _auth_headers()
    headers["Content-Type"] = "application/json"
    return await _http_json(API_BASE + path, HTTPClient.METHOD_POST, headers, body)

func check_server() -> Dictionary:
    var result := await api_get("/api/profil")
    connection_changed.emit(result.ok, "Serveur accessible" if result.ok else "Serveur indisponible")
    return result

func connect_multiplayer(room: String = "salon") -> bool:
    if socket_active:
        socket.close()
    var url := API_BASE.replace("https://", "wss://").replace("http://", "ws://")
    var err := socket.connect_to_url(url)
    if err != OK:
        connection_changed.emit(false, "Connexion WebSocket impossible")
        return false
    socket_active = true
    request_finished.emit("room_requested", true, {"room": room})
    return true

func send_multiplayer_event(event_name: String, payload: Dictionary) -> bool:
    if not socket_active or socket.get_ready_state() != WebSocketPeer.STATE_OPEN:
        return false
    return socket.send_text(JSON.stringify({"type": event_name, "payload": payload})) == OK

func _auth_headers() -> PackedStringArray:
    var headers := PackedStringArray(["Accept: application/json"])
    if not access_token.is_empty():
        headers.append("Authorization: Bearer " + access_token)
    return headers

func _http_json(url: String, method: int, headers: Variant, body: Variant) -> Dictionary:
    if _http_busy:
        return {"ok": false, "status": 0, "data": null, "error": "Une requête est déjà en cours."}
    _http_busy = true
    var request := HTTPRequest.new()
    add_child(request)
    var header_list := PackedStringArray()
    if headers is Dictionary:
        for key in headers:
            header_list.append(str(key) + ": " + str(headers[key]))
    elif headers is PackedStringArray:
        header_list = headers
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
    var ok := response[0] == HTTPRequest.RESULT_SUCCESS and response_code >= 200 and response_code < 300
    return {"ok": ok, "status": response_code, "data": data if data != null else raw, "error": "" if ok else raw}
