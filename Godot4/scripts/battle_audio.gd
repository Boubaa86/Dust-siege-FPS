extends Node
## Tiny generated audio cues keep the port self-contained until original sound assets are imported.

const SAMPLE_RATE := 22050
var ambience_player: AudioStreamPlayer

func _ready() -> void:
    ambience_player = AudioStreamPlayer.new()
    ambience_player.name = "BattlefieldAmbience"
    ambience_player.stream = _make_ambience()
    ambience_player.volume_db = -25.0
    add_child(ambience_player)
    ambience_player.play()

func _make_ambience() -> AudioStreamWAV:
    var stream := AudioStreamWAV.new()
    var sample_count := SAMPLE_RATE * 3
    var bytes := PackedByteArray()
    bytes.resize(sample_count * 2)
    var rng := RandomNumberGenerator.new()
    rng.randomize()
    var low_pass := 0.0
    for i in range(sample_count):
        var noise := rng.randf_range(-1.0, 1.0)
        low_pass = lerpf(low_pass, noise, 0.035)
        var time_value := float(i) / float(SAMPLE_RATE)
        var wind := sin(time_value * 1.7) * 0.08 + sin(time_value * 0.43) * 0.045
        var sample := clampf(low_pass * 0.095 + wind, -0.22, 0.22)
        bytes.encode_s16(i * 2, int(sample * 32767.0))
    stream.format = AudioStreamWAV.FORMAT_16_BITS
    stream.mix_rate = SAMPLE_RATE
    stream.stereo = false
    stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
    stream.loop_begin = 0
    stream.loop_end = sample_count
    stream.data = bytes
    return stream

func play_radio_ping() -> void:
    _play_tone(740.0, 0.09, -13.0)

func play_secret_found() -> void:
    _play_tone(1046.0, 0.22, -9.0)

func play_hit_confirm() -> void:
    _play_tone(420.0, 0.045, -18.0)

func _play_tone(frequency: float, duration: float, volume_db: float) -> void:
    var stream := AudioStreamWAV.new()
    var sample_count := maxi(1, int(SAMPLE_RATE * duration))
    var bytes := PackedByteArray()
    bytes.resize(sample_count * 2)
    for i in range(sample_count):
        var envelope := 1.0 - float(i) / float(sample_count)
        var value := sin(TAU * frequency * float(i) / float(SAMPLE_RATE)) * envelope * 0.32
        bytes.encode_s16(i * 2, int(clampf(value, -1.0, 1.0) * 32767.0))
    stream.format = AudioStreamWAV.FORMAT_16_BITS
    stream.mix_rate = SAMPLE_RATE
    stream.stereo = false
    stream.data = bytes
    var player := AudioStreamPlayer.new()
    player.stream = stream
    player.volume_db = volume_db
    add_child(player)
    player.finished.connect(player.queue_free)
    player.play()
