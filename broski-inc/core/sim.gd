class_name Sim
extends RefCounted
## Wires the systems together. The Game autoload, the tests and the demo bot all play the game through these calls.
## Each tick returns what happened as messages, in order, for the screen to show.
var s: GameState
var floors: Floors
var broskis: Broskis
var crates: Crates
var director: Director
var now := 0.0             # trusted time, seconds since 1970
var day := 0               # changes at local midnight
var out: Array[Dictionary] = []

func _init(state: GameState, seed_ := -1) -> void:
	s = state
	floors = Floors.new(s)
	broskis = Broskis.new(s, floors)
	crates = Crates.new(s, floors, broskis)
	director = Director.new(s, floors, broskis, crates)
	for r: RandomNumberGenerator in [floors.rng, crates.rng, director.rng]:
		if seed_ < 0: r.randomize()
		else:
			r.seed = seed_ * 1000 + 17
			seed_ += 1

func tick(dt: float) -> void:
	director.now = now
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
		for sys: RefCounted in [floors, broskis, crates, director]:
			batch.append_array(sys.out)
			sys.out.clear()
		if batch.is_empty(): return
		for m in batch: director.note(m)
		out.append_array(batch)

# ---------- what a finger can do
func tap(n: int) -> void:
	floors.tap(n)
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
