class_name Floors
extends RefCounted
## Section 7: selling, taps, buying, milestones, jackpots, offline. Phone n is s.floors[n - 1].
const FAST := 0.5            # under this many seconds a sale, pay in batches
const BATCH := 0.25
const JACKPOT := 0.02
const JACKPOT_PAY := 10.0
const MODES: Array[String] = ["x1", "x10", "next", "max"]

## what the broskis on duty do to one floor. Written by Broskis.recalc()
class Perk:
	var income := 0.0        # all income bonuses added up, speed included
	var speed := 0.0         # the part that shortens the sale
	var nap := 0.0           # extra bonus, offline only
	var cheap := 0.0
	var tap := 1.0           # seconds one tap skips
## things that only matter while the game runs
class Live:
	var pot := 0.0           # money of a fast floor waiting for the next batch
	var sold := 0
	var wait := 0.0          # seconds until the next jackpot roll is allowed
	var boosts: Array = []   # [multiplier, seconds left]
	var cycle := 1.0         # kept numbers, see refresh()
	var sale := 0.0
	var ips := 0.0

var s: GameState
var rng := RandomNumberGenerator.new()
var perks: Array[Perk] = []
var live: Array[Live] = []
var hype := 1.0
var jackpots := true
var out: Array[Dictionary] = []
var _batch := 0.0
var _total := 0.0

func _init(state: GameState) -> void:
	s = state
	fit()
func fit() -> void:
	perks.resize(s.floors.size())
	live.resize(s.floors.size())
	for i in s.floors.size():
		if perks[i] == null: perks[i] = Perk.new()
		if live[i] == null: live[i] = Live.new()
	refresh()
## levels, perks or rebirths changed: work the kept numbers out again. They are read many times a frame
func refresh() -> void:
	_total = 0.0
	for i in s.floors.size(): _refresh(i + 1)
func _refresh(n: int) -> void:
	var l := live[n - 1]
	var k := perks[n - 1]
	l.cycle = Economy.cycle_time(n, lv(n)) / (1.0 + k.speed)
	# speed already shortened the sale, so the value makes up the rest of the added bonuses
	l.sale = Economy.sale_value(n, lv(n), s.rebirths) * (1.0 + k.income) / (1.0 + k.speed)
	l.ips = l.sale / l.cycle
	_total += l.ips
func top() -> int: return s.floors.size()
func lv(n: int) -> int: return s.floors[n - 1].lv

# ---------- numbers for one floor
func cycle(n: int) -> float: return live[n - 1].cycle
func is_fast(n: int) -> bool: return live[n - 1].cycle < FAST
func sale(n: int) -> float: return live[n - 1].sale
func base_ips(n: int) -> float: return Economy.sale_value(n, lv(n), s.rebirths) / Economy.cycle_time(n, lv(n))
func ips(n: int) -> float: return live[n - 1].ips
## steady income: no hype, boosts or jackpots. Rewards "in seconds of income" and shop prices use this
func total_ips() -> float: return _total
func boost(n: int) -> float:
	var m := hype
	for b: Array in live[n - 1].boosts: m *= b[0]
	return m
func add_boost(n: int, mult: float, secs: float) -> void: live[n - 1].boosts.append([mult, secs])

# ---------- selling
func tick(dt: float) -> void:
	_batch += dt
	var pay := _batch >= BATCH - 1e-9
	if pay: _batch = maxf(0.0, fmod(_batch + 1e-9, BATCH) - 1e-9)
	for n in range(1, top() + 1):
		var f := s.floors[n - 1]
		var l := live[n - 1]
		l.wait = maxf(0.0, l.wait - dt)
		f.p += dt / cycle(n)
		if f.p >= 1.0 - 1e-9: _sell(n)
		for i in range(l.boosts.size() - 1, -1, -1):
			l.boosts[i][1] -= dt
			if l.boosts[i][1] <= 0.0: l.boosts.remove_at(i)
		if pay and l.sold > 0: _pay(n)
	s.best_ips = maxf(s.best_ips, _total)
func _sell(n: int) -> void:
	var f := s.floors[n - 1]
	var l := live[n - 1]
	var k := floori(f.p + 1e-9)
	f.p = maxf(0.0, f.p - k)
	f.skip = 0.0
	var each := sale(n) * boost(n)
	l.pot += each * k
	l.sold += k
	if jackpots and l.wait <= 0.0:
		l.wait = 1.0
		if rng.randf() < JACKPOT:
			l.pot += each * (JACKPOT_PAY - 1.0)
			out.append({"type": "jackpot", "floor": n, "cash": each * JACKPOT_PAY})
	if not is_fast(n): _pay(n)
func _pay(n: int) -> void:
	var l := live[n - 1]
	s.cash += l.pot
	out.append({"type": "sale", "floor": n, "cash": l.pot, "count": l.sold})
	l.pot = 0.0
	l.sold = 0
## before a save or a rebirth, so nothing sits in a pot
func flush() -> void:
	for n in range(1, top() + 1):
		if live[n - 1].sold > 0: _pay(n)

## skips a second of this sale, at most half of any sale. Returns the seconds skipped
func tap(n: int) -> float:
	var f := s.floors[n - 1]
	var c := cycle(n)
	var d := minf(minf(perks[n - 1].tap / c, 0.5 - f.skip), 1.0 - f.p)
	if d <= 0.0: return 0.0
	f.p += d
	f.skip += d
	if f.p >= 1.0 - 1e-9: _sell(n)
	return d * c

# ---------- buying
func upgrade_cost(n: int, k: int) -> float: return Economy.upgrade_cost(n, lv(n), k, s.rebirths) * (1.0 - perks[n - 1].cheap)
func affordable(n: int) -> int: return Economy.max_affordable(n, lv(n), s.cash / (1.0 - perks[n - 1].cheap), s.rebirths)
## how many levels the button buys now. Never 0: with no money it shows the smallest thing to save for
func amount(n: int, mode := s.buy_mode) -> int:
	match mode:
		"x1": return 1
		"x10": return 10
		"max": return maxi(1, affordable(n))
	return clampi(affordable(n), 1, Economy.next_milestone(lv(n)) - lv(n))
func can_buy(n: int, k: int) -> bool: return k > 0 and upgrade_cost(n, k) <= s.cash * (1.0 + 1e-9)
## returns the levels bought, 0 if there is not enough money
func buy(n: int, mode := s.buy_mode) -> int:
	var k := amount(n, mode)
	if not can_buy(n, k): return 0
	s.cash = maxf(0.0, s.cash - upgrade_cost(n, k))
	var f := s.floors[n - 1]
	var m := Economy.next_milestone(f.lv)
	f.lv += k
	refresh()
	var hit := 0
	while m <= f.lv:
		hit = m
		m = Economy.next_milestone(m)
	out.append({"type": "upgrade", "floor": n, "levels": k, "lv": f.lv, "xp": k})
	if hit > 0: out.append({"type": "milestone", "floor": n, "lv": hit, "what": "speed" if hit < 300 else "money"})
	return k
func unlock_cost() -> float: return INF if top() >= Economy.PHONES else Economy.unlock_cost(top() + 1, s.rebirths)
func unlock() -> bool:
	var c := unlock_cost()
	if c > s.cash: return false
	s.cash -= c
	s.floors.append(GameState.Floor.new())
	fit()
	s.top_ever = maxi(s.top_ever, top())
	out.append({"type": "unlock", "floor": top(), "xp": 25})
	return true

# ---------- away
func offline_ips() -> float:
	var t := 0.0
	for n in range(1, top() + 1): t += base_ips(n) * (1.0 + perks[n - 1].income + perks[n - 1].nap)
	return t
func offline(secs: float) -> float:
	var c := offline_ips() * clampf(secs, 0.0, Economy.OFFLINE_CAP)
	s.cash += c
	return c
