class_name Bot
extends RefCounted
## A stand-in player for the tests and the demo. Taps, buys the best payback, opens crates, chases strangers, answers events.
## It has one thumb: every press takes a moment, a crate takes its reel. An instant bot would prove nothing about the pacing.
const T_BUY := 0.6           # find the floor, press
const T_CRATE := 3.0         # the tab, the reel, the way back
const T_TAP := 0.4
var sim: Sim
var rng := RandomNumberGenerator.new()
var taps := 3.0              # floor taps a second
var _tap := 0.0
var _buy := 0.0
var _busy := 0.0
var _see := 0.0
var _slow := 0.0
var _saving := 0.0
var _saving_for := 0
var _rates := {}

func _init(s: Sim, seed_ := 1) -> void:
	sim = s
	rng.seed = seed_
func tick(dt: float) -> void:
	_busy -= dt
	if _busy > 0.0: return
	_tap += dt * taps
	while _tap >= 1.0:
		_tap -= 1.0
		var top := sim.floors.top()
		var n := rng.randi_range(maxi(1, top - 2), top)
		var e := sim.director.event
		if e.get("id", "") == "group_order": n = e.floor
		elif e.get("id", "") == "capy_nap" and n == e.floor: continue
		sim.tap(n)
	_see -= dt
	if _see <= 0.0:
		_see = rng.randf_range(0.5, 2.0)
		if sim.s.fuse >= Director.FUSE_FULL and sim.director.light(): _busy = T_TAP
		elif not sim.director.event.is_empty(): _event()
		elif not sim.director.walkin.is_empty() and sim.director.catch_walkin(): _busy = T_TAP
		if _busy > 0.0: return
	_buy -= dt
	if _buy <= 0.0:
		_buy = 0.2
		if _shop():
			_busy = T_BUY
			return
	_slow -= dt
	if _slow <= 0.0:
		_slow = 5.0
		var k := sim.next_crate()
		if k != "" and not sim.open(k).is_empty(): _busy = T_CRATE
		if sim.broskis.empty_slots() > 0 and not sim.broskis.bench().is_empty() or rng.randf() < 0.05: sim.broskis.auto()
		var crew := sim.broskis.on_duty()
		if not crew.is_empty() and rng.randf() < 0.3: sim.poke(crew[rng.randi_range(0, crew.size() - 1)])
func _event() -> void:
	var e := sim.director.event
	if e.is_empty() or rng.randf() < 0.15: return
	_busy = T_TAP
	if e.id in ["power_cut", "resign"]:
		for i in 3: sim.director.answer()
	elif not e.options.is_empty(): sim.director.answer(e.options[rng.randi_range(0, e.options.size() - 1)])
## saves for whatever pays back first, like the bot in test_economy.gd. True if it bought something
func _shop() -> bool:
	var f := sim.floors
	var s := sim.s
	if _saving > s.cash and _saving_for == f.top(): return false     # still saving for the same thing
	var inc := f.total_ips()
	var best := INF
	var what := 0
	var k := 0
	var u := f.unlock_cost()
	_saving = u
	if u < INF:
		var n := f.top() + 1
		best = maxf(0.0, u - s.cash) / inc + (u + Economy.upgrade_cost(n, 1, 9, s.rebirths)) / _rate(n, 10)
	for n in range(maxi(1, f.top() - 12), f.top() + 1):
		var lv := f.lv(n)
		var was := _rate(n, lv)
		for j: int in [1, Economy.next_milestone(lv) - lv]:
			var c := f.upgrade_cost(n, j)
			var t := maxf(0.0, c - s.cash) / inc + c / ((_rate(n, lv + j) / was - 1.0) * f.ips(n))
			if t < best:
				best = t
				what = n
				k = j
				_saving = f.upgrade_cost(n, 1)
	_saving_for = f.top()
	if what == 0: return sim.unlock()
	if k > 1 and not f.can_buy(what, k): k = 1
	if not f.can_buy(what, k): return false
	s.buy_mode = "next" if k > 1 else "x1"
	return sim.upgrade(what) > 0
## income of a floor at a level. Asked for thousands of times, so remembered
func _rate(n: int, lv: int) -> float:
	var key := n * 100000 + lv
	if _rates.has(key): return _rates[key]
	_rates[key] = Economy.sale_value(n, lv, sim.s.rebirths) / Economy.cycle_time(n, lv)
	return _rates[key]
