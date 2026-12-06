extends Node
## Local daily challenges. Online match rewards still go through the existing server save.

const DAILY_KILL_GOAL := 10
const DAILY_MATCH_GOAL := 2
const DAILY_OPS_GOAL := 1

func _ready() -> void:
    _ensure_today()

func _today_key() -> String:
    return Time.get_date_string_from_system()

func _ensure_today() -> Dictionary:
    var state: Dictionary = ProfileStore.profile.get("daily_progress", {})
    var today := _today_key()
    if str(state.get("day", "")) != today:
        state = {
            "day":today,
            "kills":0,
            "matches":0,
            "operations":0,
            "claimed":[],
            "bonus_xp":0,
            "bonus_credits":0
        }
        ProfileStore.profile["daily_progress"] = state
        ProfileStore.save_profile()
    return state

func record_match(mode_id: String, kills: int) -> Dictionary:
    var state := _ensure_today()
    state["kills"] = int(state.get("kills", 0)) + maxi(0, kills)
    state["matches"] = int(state.get("matches", 0)) + 1
    if mode_id in ["special_ops", "total_war", "extraction", "campaign"]:
        state["operations"] = int(state.get("operations", 0)) + 1
    var claimed: Array = state.get("claimed", [])
    var reward := {"xp":0, "credits":0}
    var challenge_rewards := {
        "kills":{"goal":DAILY_KILL_GOAL, "xp":150, "credits":100, "current":int(state["kills"])},
        "matches":{"goal":DAILY_MATCH_GOAL, "xp":100, "credits":75, "current":int(state["matches"])},
        "operations":{"goal":DAILY_OPS_GOAL, "xp":200, "credits":125, "current":int(state["operations"])}
    }
    for challenge_id in challenge_rewards:
        var challenge: Dictionary = challenge_rewards[challenge_id]
        if int(challenge.current) >= int(challenge.goal) and not claimed.has(challenge_id):
            claimed.append(challenge_id)
            reward["xp"] = int(reward["xp"]) + int(challenge.xp)
            reward["credits"] = int(reward["credits"]) + int(challenge.credits)
    state["claimed"] = claimed
    state["bonus_xp"] = int(state.get("bonus_xp", 0)) + int(reward.xp)
    state["bonus_credits"] = int(state.get("bonus_credits", 0)) + int(reward.credits)
    ProfileStore.profile["daily_progress"] = state
    ProfileStore.save_profile()
    return reward

func get_daily_progress() -> Dictionary:
    return _ensure_today()
