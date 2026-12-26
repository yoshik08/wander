extends SceneTree
## Plays the whole game as a bot and checks the pacing. Run: godot --headless -s res://tests/test_economy.gd
## The bot plays 3.5 h on day one, then 10 minutes four times a day, and always buys the best payback.
const N := 100
const TARGET := {10: 4.0, 20: 7.0, 30: 17.0, 40: 48.0, 50: 108.0, 60: 450.0, 70: 1590.0, 80: 3310.0, 90: 6190.0, 100: 10800.0}  # minutes
const TOLERANCE := 0.25
var rng := RandomNumberGenerator.new()
var own := {}
var ready_at := {}
var day := -1
var xp := 0.0
var level := 1
var mins := 0.0
var clock := 0.0

func _init() -> void:
	var bad := 0
	for c: String in Economy.CRATES:
		var s := 0.0
		for o: float in Economy.CRATES[c].odds: s += o
		if absf(s - 100.0) > 1e-6: bad += _fail("odds of %s add up to %f" % [c, s])
		var seen := {}
		for i in 100000:
			var t := Economy.roll_tier(c, rng.randf() * 100.0)
			seen[t] = seen.get(t, 0) + 1
		for i in 6:
			var want: float = Economy.CRATES[c].odds[i]
			var got: float = seen.get(Economy.TIERS[i], 0) / 1000.0
			if absf(got - want) > 0.6 or (want == 0.0 and got > 0.0): bad += _fail("%s %s: %f%% wanted %f%%" % [c, Economy.TIERS[i], got, want])
	for q: Array in [[0.0, "$0"], [999.0, "$999"], [1000.0, "$1.00K"], [999999.0, "$1.00M"], [1.234e15, "$1.23aa"], [5.05e19, "$50.5ab"]]:
		if Economy.short(q[0]) != q[1]: bad += _fail("short(%s) gave %s, wanted %s" % [q[0], Economy.short(q[0]), q[1]])
	if Economy.max_affordable(1, 1, 750.0, 0) != 10: bad += _fail("the $750 gift must buy exactly 10 upgrades")
	var runs: Array = []
	for s in 5:
		_reset(s)
		runs.append(_run(0, 3.5 * 3600.0))
	for n: int in TARGET:
		var v: Array = runs.map(func(h: Dictionary) -> float: return h.get(n, 1e12) / 60.0)
		v.sort()
		var ok: bool = absf(v[2] / TARGET[n] - 1.0) <= TOLERANCE
		print("phone %3d  %8.1f min  target %8.1f  %s" % [n, v[2], TARGET[n], "ok" if ok else "FAIL"])
		if not ok: bad += 1
	_reset(1)
	var days: Array = []
	for r in 5: days.append(snappedf(_run(r, 3.5 * 3600.0 if r == 0 else 1800.0).get(N, 1e12) / 86400.0, 0.1))
	print("days per rebirth: ", days)
	if days[4] < 3.0 or days[4] > days[0]: bad += _fail("later runs must get shorter, but never under 3 days this early")
	print("ECONOMY %s" % ("PASS" if bad == 0 else "FAIL (%d)" % bad))
	quit(0 if bad == 0 else 1)

func _fail(m: String) -> int:
	print("FAIL ", m)
	return 1
func _reset(s: int) -> void:
	rng.seed = s
	own = {}
	day = -1
	xp = 0.0
	level = 1
	mins = 0.0
	clock = 0.0
	ready_at = {}
func _open(c: String) -> void:
	mins += Economy.CRATES[c].mins
	_xp(15.0)
	for i in int(Economy.CRATES[c].cards):
		var t := Economy.roll_tier(c, rng.randf() * 100.0)
		var id := "%s%d" % [t, rng.randi_range(1, Economy.TIER_COUNT[t])]
		own[id] = [t, own.get(id, [t, 0])[1] + 1]
func _xp(x: float) -> void:
	xp += x
	while xp >= Economy.xp_to_next(level):
		xp -= Economy.xp_to_next(level)
		level += 1
		mins += 2.0
		var c := Economy.level_crate(level)
		if c != "": _open(c)
func _poll() -> void:
	for c: String in Economy.CRATES:
		var cd: int = Economy.CRATES[c].cd
		if cd > 0 and clock >= ready_at.get(c, 0.0):
			_open(c)
			ready_at[c] = clock + cd
	var d := int(clock / 86400.0)
	if d != day:
		day = d
		for i in 3: _open("mythical")
func _active(top: int) -> float:   # hype, walk-ins, goals, events, jackpots and taps, as one multiplier
	return 1.3 if top < 3 else 1.7 if top < 6 else 2.2 if top < 10 else 2.5
func _rate(n: int, lv: int, r: int) -> float:
	return 0.0 if lv < 1 else Economy.sale_value(n, lv, r) / Economy.cycle_time(n, lv)
func _run(r: int, first: float) -> Dictionary:
	var start := clock
	var lv := PackedInt32Array()
	lv.resize(N + 2)
	lv[1] = 1
	var rate := PackedFloat64Array()
	rate.resize(N + 2)
	rate[1] = _rate(1, 1, r)
	var mul := PackedFloat64Array()
	mul.resize(N + 2)
	mul.fill(1.0)
	var top := 1
	var cash := Economy.start_cash(r)
	var hit := {}
	var t := 0.0
	var dur := first
	var visit := 0
	while t < 40.0 * 86400.0:
		var total := _assign(top, lv, rate, mul)
		if visit > 0: cash += total * minf(4.0 * 3600.0 if visit % 4 != 0 else 12.0 * 3600.0, Economy.OFFLINE_CAP)
		var end := t + dur
		var last := -1e9
		var began := t
		while true:
			if t - last > 120.0:
				clock = start + t
				_poll()
				if last > 0.0: _xp(10.0 * (t - last) / 75.0)
				total = _assign(top, lv, rate, mul)
				last = t
				cash += mins * 60.0 * total
				mins = 0.0
			var act := _active(top)
			var inc := total * act
			var best := INF
			var bc := 0.0
			var bn := 0
			var bk := 0
			if top < N:
				var u := Economy.unlock_cost(top + 1, r)
				best = maxf(0.0, u - cash) / inc + (u + Economy.upgrade_cost(top + 1, 1, 9, r)) / (_rate(top + 1, 10, r) * act)
				bc = u
				bn = top + 1
				bk = -1
			for n in range(maxi(1, top - 12), top + 1):
				for k: int in [1, Economy.next_milestone(lv[n]) - lv[n]]:
					var c := Economy.upgrade_cost(n, lv[n], k, r)
					var s := maxf(0.0, c - cash) / inc + c / ((_rate(n, lv[n] + k, r) - rate[n]) * mul[n] * act)
					if s < best:
						best = s
						bc = c
						bn = n
						bk = k
			if bk > 1 and bc > cash:
				bk = 1
				bc = Economy.upgrade_cost(bn, lv[bn], 1, r)
			var w := maxf(0.0, (bc - cash) / inc)
			if t + w > end:
				cash += inc * (end - t)
				break
			t += w
			cash += inc * w - bc
			if bk == -1:
				top = bn
				lv[bn] = 1
				hit[bn] = t
				_xp(25.0)
			else:
				lv[bn] += bk
				_xp(bk)
			total -= rate[bn] * mul[bn]
			rate[bn] = _rate(bn, lv[bn], r)
			total += rate[bn] * mul[bn]
			if bk == -1: total = _assign(top, lv, rate, mul)
			if top >= N:
				clock = start + t
				_xp(200.0)
				return hit
		visit += 1
		t = (end if visit == 1 else began) + (4.0 * 3600.0 if visit % 4 != 0 else 12.0 * 3600.0)
		dur = 600.0
	return hit
func _assign(top: int, lv: PackedInt32Array, rate: PackedFloat64Array, mul: PackedFloat64Array) -> float:
	var v: Array = []
	for id: String in own: v.append(0.8 * Economy.broski_bonus(own[id][0], own[id][1]))
	v.sort()
	v.reverse()
	var order: Array = range(maxi(1, top - 8), top + 1)
	order.sort_custom(func(a: int, b: int) -> bool: return rate[a] > rate[b])
	mul.fill(1.0)
	var i := 0
	for n: int in order:
		for s in Economy.slots(lv[n]):
			if i < v.size(): mul[n] += v[i]
			i += 1
	var sum := 0.0
	for n in range(1, top + 1): sum += rate[n] * mul[n]
	return sum
