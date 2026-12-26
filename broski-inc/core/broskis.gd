class_name Broskis
extends RefCounted
## Section 9: who you own, their stars, who works where, and what that does.
const CHEAP := {"D": 0.03, "C": 0.05, "B": 0.08, "A": 0.12}
const XP := 0.05
const CLOCK := 0.05
const LUCK := 0.05

var s: GameState
var floors: Floors
var out: Array[Dictionary] = []
var xp_mult := 1.0         # from the two xp broskis
var clock_mult := 1.0      # free crate timers
var luck := 0.0            # chance of one extra card

func _init(state: GameState, f: Floors) -> void:
	s = state
	floors = f
	recalc()

# ---------- owning
func owns(id: String) -> bool: return s.broskis.has(id)
func copies(id: String) -> int: return s.broskis.get(id, 0)
func stars(id: String) -> int: return Economy.star(copies(id))
## 1.0 at one star, 2.0 at five. Scales the perks that are not a tier bonus
func star_mult(id: String) -> float: return 1.0 + 0.25 * (stars(id) - 1)
func bonus(id: String) -> float: return Economy.broski_bonus(Data.broski(id).tier, copies(id))
func add(id: String) -> Dictionary:
	var was := stars(id) if owns(id) else 0
	s.broskis[id] = copies(id) + 1
	var now := stars(id)
	if was > 0 and now > was and where(id) > 0: recalc()
	return {"id": id, "tier": Data.broski(id).tier, "copies": copies(id), "stars": now, "new": was == 0, "star_up": was > 0 and now > was}

# ---------- working
## the phone this broski works on, 0 if on the bench
func where(id: String) -> int:
	for i in s.floors.size():
		if id in s.floors[i].crew: return i + 1
	return 0
func bench() -> Array[String]:
	var busy := on_duty()
	var o: Array[String] = []
	for id: String in s.broskis:
		if not (id in busy): o.append(id)
	return o
func on_duty(from := 1, to := 100) -> Array[String]:
	var o: Array[String] = []
	for i in range(from - 1, mini(to, s.floors.size())):
		for id in s.floors[i].crew:
			if id != "": o.append(id)
	return o
func empty_slots() -> int:
	var c := 0
	for f in s.floors:
		for i in Economy.slots(f.lv): c += int(f.crew[i] == "")
	return c
## moves the broski here. Whoever was in the slot goes to the bench
func assign(id: String, n: int, slot: int) -> bool:
	if not owns(id) or n < 1 or n > s.floors.size() or slot < 0 or slot >= Economy.slots(floors.lv(n)): return false
	var filled := s.floors[n - 1].crew[slot] == ""
	_take_out(id)
	s.floors[n - 1].crew[slot] = id
	recalc()
	out.append({"type": "assign", "id": id, "floor": n, "slot": slot, "filled": filled})
	return true
func remove(id: String) -> void:
	_take_out(id)
	recalc()
func _take_out(id: String) -> void:
	for f in s.floors:
		for i in 3:
			if f.crew[i] == id: f.crew[i] = ""

## income a second this broski adds on floor n. Bonuses add up, so nobody's worth depends on the others
func worth(id: String, n: int) -> float:
	var b := bonus(id)
	match Data.broski(id).perk:
		"price", "speed": return b * floors.base_ips(n)
		"duo": return 0.6 * b * floors.base_ips(n) + (0.4 * b * floors.base_ips(n - 1) if n > 1 else 0.0)
		"nap": return 0.5 * b * floors.base_ips(n)
		"tower": return 0.15 * b * _base_total()
	return 0.0
func _base_total() -> float:
	var t := 0.0
	for n in range(1, s.floors.size() + 1): t += floors.base_ips(n)
	return t
## The best staffing there is. Bonuses add up, so this is a plain assignment problem (Hungarian method): broskis on one side,
## slots on the other, bench seats worth nothing at the end. Broskis without an income perk weigh a hair, so they fill what is left
func auto() -> void:
	var had := empty_slots()
	var who: Array = s.broskis.keys()
	var seats := _seats(who.size())
	for f in s.floors: f.crew.assign(["", "", ""])
	var h := who.size()
	var w := seats.size() + h
	var cost: Array[PackedFloat64Array] = [PackedFloat64Array()]
	for id: String in who:
		var row := PackedFloat64Array()
		row.resize(w + 1)
		for j in seats.size(): row[j + 1] = -worth(id, seats[j]) - 1e-9 * floors.base_ips(seats[j])
		cost.append(row)
	var u := PackedFloat64Array()
	u.resize(h + 1)
	var v := PackedFloat64Array()
	v.resize(w + 1)
	var at := PackedInt32Array()        # column -> row
	at.resize(w + 1)
	var way := PackedInt32Array()
	way.resize(w + 1)
	for i in range(1, h + 1):
		at[0] = i
		var j0 := 0
		var least := PackedFloat64Array()
		least.resize(w + 1)
		least.fill(INF)
		var used := PackedByteArray()
		used.resize(w + 1)
		while at[j0] != 0:
			used[j0] = 1
			var row := cost[at[j0]]
			var pot := u[at[j0]]
			var step := INF
			var j1 := 0
			for j in range(1, w + 1):
				if used[j]: continue
				var c := row[j] - pot - v[j]
				if c < least[j]:
					least[j] = c
					way[j] = j0
				if least[j] < step:
					step = least[j]
					j1 = j
			for j in w + 1:
				if used[j]:
					u[at[j]] += step
					v[j] -= step
				else: least[j] -= step
			j0 = j1
		while j0 != 0:
			at[j0] = at[way[j0]]
			j0 = way[j0]
	for j in range(1, seats.size() + 1):
		if at[j] == 0: continue
		var crew := s.floors[seats[j - 1] - 1].crew
		crew[crew.find("")] = who[at[j] - 1]
	recalc()
	out.append({"type": "assign", "auto": true, "filled": empty_slots() < had})
## one entry per slot, only floors that could matter: the best earners, and the best ones for a duo
func _seats(need: int) -> Array[int]:
	var a: Array = range(1, s.floors.size() + 1)
	var b := a.duplicate()
	a.sort_custom(func(x: int, y: int) -> bool: return floors.base_ips(x) > floors.base_ips(y))
	var duo := func(n: int) -> float: return 0.6 * floors.base_ips(n) + (0.4 * floors.base_ips(n - 1) if n > 1 else 0.0)
	b.sort_custom(func(x: int, y: int) -> bool: return duo.call(x) > duo.call(y))
	var o: Array[int] = []
	for order: Array in [a, b]:
		var room := 0
		for n: int in order:
			if room >= need: break
			var k := Economy.slots(floors.lv(n))
			room += k
			if n in o: continue
			for i in k: o.append(n)
	return o

## writes every perk into the floors
func recalc() -> void:
	floors.fit()
	xp_mult = 1.0
	clock_mult = 1.0
	luck = 0.0
	for i in s.floors.size():
		floors.perks[i] = Floors.Perk.new()
	var all := 0.0
	for i in s.floors.size():
		var k := floors.perks[i]
		for id in s.floors[i].crew:
			if id == "": continue
			var b := bonus(id)
			var d := Data.broski(id)
			match d.perk:
				"price": k.income += b
				"speed":
					k.income += b
					k.speed += b
				"duo":
					k.income += 0.6 * b
					if i > 0: floors.perks[i - 1].income += 0.4 * b
				"tower": all += 0.15 * b
				"nap":
					k.income += 0.5 * b
					k.nap += 0.5 * b
				"cheap": k.cheap = minf(0.5, k.cheap + CHEAP[d.tier] * star_mult(id))
				"tap": k.tap += star_mult(id)
				"xp": xp_mult += XP * star_mult(id)
				"clock": clock_mult -= CLOCK * star_mult(id)
				"luck": luck += LUCK * star_mult(id)
	for k in floors.perks: k.income += all
	floors.refresh()
