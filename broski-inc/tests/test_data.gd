extends "res://tests/t.gd"
func _init() -> void:
	var phones := Data.list("phones")
	var crew := Data.list("broskis")
	ok(phones.size() == Economy.PHONES, "100 phones")
	ok(crew.size() == 60, "60 broskis")
	var seen := {}
	for i in phones.size():
		var p: Dictionary = phones[i]
		ok(int(p.n) == i + 1, "phone %d in order" % (i + 1))
		ok(not seen.has(p.name), "phone name twice: %s" % p.name)
		seen[p.name] = true
		for k: String in ["name", "tag", "draw", "move", "c1", "c2"]: ok(str(p.get(k, "")) != "", "phone %d has %s" % [i + 1, k])
		ok(int(p.era) == i / 10 + 1, "phone %d era" % (i + 1))
	var ids := {}
	var tiers := {}
	var perks := ["price", "speed", "duo", "tower", "nap", "cheap", "tap", "xp", "clock", "luck"]
	for b: Dictionary in crew:
		ok(not ids.has(b.id) and not seen.has(b.name), "broski twice: %s" % b.name)
		ids[b.id] = true
		seen[b.name] = true
		tiers[b.tier] = tiers.get(b.tier, 0) + 1
		ok(b.perk in perks, "%s has a known perk" % b.id)
		ok(b.lines.size() >= 2, "%s can talk" % b.id)
	for t in Economy.TIERS: ok(tiers.get(t, 0) == Economy.TIER_COUNT[t] and Data.tier_ids(t).size() == Economy.TIER_COUNT[t], "tier %s count" % t)
	var w := 0
	for x: Dictionary in Data.list("walkins"): w += int(x.weight)
	ok(w == 100, "walk-in weights add to 100, got %d" % w)
	ok(Data.list("events").size() == 12 and Data.list("goals").size() == 12, "12 events, 12 goals")
	ok(Data.list("eras").size() == 10 and Data.list("seasons").size() == 12 and Data.list("headlines").size() >= 20, "eras, seasons, headlines")
	finish("DATA")
