class_name GameState
extends RefCounted
## Everything that is saved, and nothing else. No rules live here.
const VERSION := 1

class Floor:
	var lv := 1
	var p := 0.0            # how far the current sale is, 0..1
	var skip := 0.0         # how much of the current sale taps have skipped, 0..0.5
	var crew: Array[String] = ["", "", ""]

var cash := 0.0
var best_ips := 0.0                # best income per second ever, without hype and boosts. Survives rebirth
var rebirths := 0
var top_ever := 1                  # highest phone ever unlocked, opens the toys
var floors: Array[Floor] = []      # index 0 is Phone 1
var broskis := {}                  # id -> copies
var crates := {}                   # crate -> unopened boxes waiting in the tab
var ready_at := {}                 # free crate -> time it is ready again
var gift := true                   # the marked first crate with Gary, not opened yet
var extra_cards := 0               # from the coconuts, used by the next crate
var level := 1
var xp := 0.0
var played := 0.0                  # seconds of play, for the quiet rule
var buy_mode := "next"
var fuse := 0.0
var goals: Array = []
var toys: Array = []               # toys that already dropped in
var shop := {"day": 0, "bought": {}, "ads": 0}
var clock := {"now": 0.0, "device": 0.0, "unverified": 0.0}
var battle := {"season": "", "points": 0, "premium": false, "free": [], "paid": [], "day": 0, "missions": []}
var outfits: Array = []
var profile := {"name": "Boss"}
var stats := {}
var settings := {"sound": true, "music": true, "haptics": true, "lang": "en"}

static func fresh() -> GameState:
	var s := GameState.new()
	s.cash = Economy.start_cash(0)
	s.floors.append(Floor.new())
	return s

const PLAIN: Array[String] = ["cash", "best_ips", "rebirths", "top_ever", "broskis", "crates", "ready_at", "gift", "extra_cards", "level", "xp",
	"played", "buy_mode", "fuse", "goals", "toys", "shop", "clock", "battle", "outfits", "profile", "stats", "settings"]

func to_dict() -> Dictionary:
	var d := {"version": VERSION}
	for k in PLAIN: d[k] = get(k)
	d.floors = floors.map(func(f: Floor) -> Dictionary: return {"lv": f.lv, "p": f.p, "skip": f.skip, "crew": f.crew})
	return d.duplicate(true)

## null if this is not a usable save. JSON has no whole numbers, so they are put back here.
static func from_dict(d: Dictionary) -> GameState:
	if int(d.get("version", 0)) != VERSION: return null
	if not (d.get("floors") is Array) or (d.floors as Array).is_empty() or not d.has("cash"): return null
	var s := GameState.new()
	for k in PLAIN:
		if not d.has(k): continue
		var was: Variant = s.get(k)
		var v: Variant = _whole(d[k])
		if was is float and v is int: v = float(v)
		if typeof(was) != typeof(v): return null
		if was is Dictionary:                    # keep defaults for keys an older save lacks
			for q: Variant in was:
				if not v.has(q): v[q] = was[q]
				elif was[q] is float: v[q] = float(v[q])
		s.set(k, v)
	for f: Variant in d.floors:
		if not (f is Dictionary) or not f.has("lv"): return null
		var n := Floor.new()
		n.lv = int(f.lv)
		n.p = float(f.get("p", 0.0))
		n.skip = float(f.get("skip", 0.0))
		n.crew.assign(f.get("crew", ["", "", ""]))
		s.floors.append(n)
	return s

static func _whole(v: Variant) -> Variant:
	if v is float and v == floorf(v) and absf(v) < 9e15: return int(v)
	if v is Array: return v.map(_whole)
	if v is Dictionary:
		var o := {}
		for k: Variant in v: o[k] = _whole(v[k])
		return o
	return v
