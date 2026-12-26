class_name Sim
extends RefCounted
## Wires the systems together. The Game autoload, the tests and the demo bot all play the game through these calls.
## Each tick returns what happened as messages, in order, for the screen to show.
var s: GameState
var floors: Floors
var broskis: Broskis
var crates: Crates
var director: Director
var progress: Progress
var now := 0.0             # trusted time, seconds since 1970
var zone := 0.0            # seconds to add for the player's own midnight
var day := 0
var out: Array[Dictionary] = []
var _owed := 0.0           # seconds of time away that may still be paid when the server answers

func _init(state: GameState, seed_ := -1) -> void:
	s = state
	floors = Floors.new(s)
	broskis = Broskis.new(s, floors)
	crates = Crates.new(s, floors, broskis)
	director = Director.new(s, floors, broskis, crates)
	progress = Progress.new(s, floors, broskis, crates)
	for r: RandomNumberGenerator in [floors.rng, crates.rng, director.rng]:
		if seed_ < 0: r.randomize()
		else:
			r.seed = seed_ * 1000 + 17
			seed_ += 1

## device is the phone's clock. The game trusts it only as far as Progress lets it
func set_time(device: float) -> float:
	var d := progress.advance(device)
	_date()
	return d
func set_server_time(server: float, device: float) -> float:
	var d := progress.verify(server, device)
	var late := floors.offline(minf(d, _owed))       # the phone could not prove this time away, the server just did
	if late > 0.0: out.append({"type": "away_more", "secs": minf(d, _owed), "cash": late})
	_owed = 0.0
	_date()
	return d
func _date() -> void:
	now = progress.now()
	director.now = now
	var today := Progress.day_of(now + zone)
	if today == day: return
	day = today
	progress.new_day(now + zone)
## coming back: pays the time away, at most 8 h. Returns {secs, cash}
func welcome_back(device: float) -> Dictionary:
	var secs := set_time(device)
	_owed = maxf(0.0, Economy.OFFLINE_CAP - secs)
	return {"secs": secs, "cash": floors.offline(secs)}

func tick(dt: float) -> void:
	floors.tick(dt)
	director.tick(dt)
	_pump()
func take() -> Array[Dictionary]:
	_pump()
	var o := out
	out = []
	return o
## hands every message to the systems that care, until nobody has anything to add
func _pump() -> void:
	while true:
		var batch: Array[Dictionary] = []
		for sys: RefCounted in [floors, broskis, crates, director, progress]:
			batch.append_array(sys.out)
			sys.out.clear()
		if batch.is_empty(): return
		for m in batch:
			if m.has("xp") and director.has("level"): progress.add_xp(m.xp)      # the level starts when its badge arrives, at Phone 10
			director.note(m)
			_missions(m)
		out.append_array(batch)

func _missions(m: Dictionary) -> void:
	match m.type:
		"upgrade": progress.mission("buy_levels", m.levels, now + zone)
		"crate_open": progress.mission("crate", 1, now + zone)
		"walkin_caught": progress.mission("catch", 1, now + zone)
		"goal_done": progress.mission("goals", 1, now + zone)
		"event_done": progress.mission("event", 1, now + zone)
		"hype":
			if m.why == "fuse": progress.mission("hype", 1, now + zone)

# ---------- what a finger can do
func tap(n: int) -> void:
	floors.tap(n)
	progress.mission("tap", 1, now + zone)
	director.tap_floor(n)
func poke(id: String) -> void: director.poke(id)
## first is true when the finger lands, false for the repeats while it holds
func upgrade(n: int, first := true) -> int:
	if first: director.press()
	return floors.buy(n)
func unlock() -> bool:
	if not floors.unlock(): return false
	broskis.recalc()
	return true
func open(kind: String) -> Dictionary:
	if kind == "gift": return crates.open_gift()
	if s.crates.get(kind, 0) > 0: return crates.open_box(kind)
	return crates.open_free(kind, now)
## the best thing on the crates tab right now, "" if none
func next_crate() -> String:
	if not director.has("crates"): return ""
	if s.gift: return "gift"
	for i in range(Crates.ORDER.size() - 1, -1, -1):
		var k := Crates.ORDER[i]
		if s.crates.get(k, 0) > 0 or crates.ready(k, now): return k
	return ""
func buy_pass() -> bool:
	if s.battle.premium or not Progress.season(now + zone).active or not crates.pay("battle_pass", day): return false
	s.battle.premium = true
	return true
func rebirth() -> bool:
	if not progress.rebirth(): return false
	director.reset_run()
	return true
## something bought on Google Play: "ethereal_crate" or "battle_pass"
func grant(product: String) -> void:
	if product == "ethereal_crate": crates.give("ethereal")
	elif product == "battle_pass": s.battle.premium = true
