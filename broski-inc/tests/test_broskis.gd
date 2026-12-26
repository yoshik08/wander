extends "res://tests/t.gd"
var s: GameState
var f: Floors
var b: Broskis
var c: Crates
func make(lvs: Array) -> void:
	s = GameState.fresh()
	s.cash = 0.0
	s.floors.clear()
	for l: int in lvs:
		var x := GameState.Floor.new()
		x.lv = l
		s.floors.append(x)
	f = Floors.new(s)
	f.jackpots = false
	b = Broskis.new(s, f)
	c = Crates.new(s, f, b)
func own(id: String, n := 1) -> void:
	for i in n: b.add(id)
func measured(n: int) -> float:      # real money per second from selling, not the formula
	for x in s.floors: x.p = 0.0
	s.cash = 0.0
	f.out.clear()
	var t := f.cycle(n) * 40.0
	f.tick(t)
	return f.out.reduce(func(a: float, m: Dictionary) -> float: return a + (m.cash if m.type == "sale" and m.floor == n else 0.0), 0.0) / t

func _init() -> void:
	_perks()
	_places()
	_auto()
	_crates()
	finish("BROSKIS")

func _perks() -> void:
	# price: Gary, D, 10%
	make([20, 20])
	own("gary")
	var base := f.base_ips(2)
	b.assign("gary", 2, 0)
	near(measured(2), base * 1.1, "price +B")
	near(f.ips(1), f.base_ips(1), "price stays on its floor")
	# speed: Beto, D
	make([20])
	own("beto")
	base = f.base_ips(1)
	var cyc := f.cycle(1)
	b.assign("beto", 1, 0)
	near(f.cycle(1), cyc / 1.1, "speed sells B faster")
	near(measured(1), base * 1.1, "speed is B more income")
	# price and speed add up, they do not multiply
	make([60])
	own("gary")
	own("beto")
	own("rafa")
	b.assign("gary", 1, 0)
	b.assign("beto", 1, 1)
	b.assign("rafa", 1, 2)
	near(measured(1), f.base_ips(1) * (1.0 + 0.1 + 0.1 + 1.2), "bonuses on a floor add up")
	# duo: Edu, D
	make([20, 20, 20])
	own("edu")
	b.assign("edu", 2, 0)
	near(measured(2), f.base_ips(2) * 1.06, "duo 0.6B here")
	near(measured(1), f.base_ips(1) * 1.04, "duo 0.4B below")
	near(f.ips(3), f.base_ips(3), "duo nothing above")
	b.assign("edu", 1, 0)
	near(f.ips(1), f.base_ips(1) * 1.06, "duo on Phone 1 has nothing below")
	# tower: Capybara CEO, S
	make([20, 20, 20])
	own("capy")
	b.assign("capy", 1, 0)
	for n in [1, 2, 3]: near(f.ips(n), f.base_ips(n) * (1.0 + 0.15 * 1.2), "tower on floor %d" % n)
	# nap: Duda, D
	make([20])
	own("duda")
	b.assign("duda", 1, 0)
	near(measured(1), f.base_ips(1) * 1.05, "nap 0.5B awake")
	near(f.offline(100.0), f.base_ips(1) * 1.10 * 100.0, "nap 0.5B more offline")
	# cheap: one per tier that has one
	for q: Array in [["paula", 0.03], ["sven", 0.08], ["judge", 0.12]]:
		make([20])
		var was := f.upgrade_cost(1, 5)
		own(q[0])
		b.assign(q[0], 1, 0)
		near(f.upgrade_cost(1, 5), was * (1.0 - q[1]), "cheap %s" % q[0])
		s.cash = f.upgrade_cost(1, 5)
		ok(f.amount(1, "max") == 5 and f.can_buy(1, 5), "cheap counts for MAX")
	# tap: Gym Bruno
	make([1])
	own("bruno")
	b.assign("bruno", 1, 0)
	near(f.tap(1), 2.0, "taps count double")
	# xp, clock, luck, and stars on them
	make([60, 60])
	own("manny")
	ok(b.xp_mult == 1.0, "xp needs a floor to work on")
	b.assign("manny", 1, 0)
	near(b.xp_mult, 1.05, "xp +5%")
	own("quinn")
	b.assign("quinn", 1, 1)
	near(b.clock_mult, 0.95, "clock -5%")
	c.open_free("common_1h", 1000.0)
	near(s.ready_at.common_1h, 1000.0 + 3420.0, "timer is 5% shorter")
	own("lucas", 50)
	b.assign("lucas", 1, 2)
	near(b.luck, 0.10, "luck 5%, doubled at five stars")
	near(c.odds("rare").extra, 0.10, "luck is on the odds page")
	var cards := 0
	for i in 20000: cards += c._open("common_1h").cards.size()
	near(cards / 20000.0, 1.1, "luck deals the extra card", 0.012)
	# stars
	make([20])
	for q: Array in [[1, 1.0], [3, 1.25], [8, 1.5], [20, 1.75], [50, 2.0], [80, 2.0]]:
		s.broskis.clear()
		own("gary", q[0])
		b.assign("gary", 1, 0)
		near(f.ips(1), f.base_ips(1) * (1.0 + 0.1 * q[1]), "%d copies" % q[0])
	s.broskis.clear()
	own("gary", 2)
	b.assign("gary", 1, 0)
	own("gary")
	near(f.ips(1), f.base_ips(1) * 1.125, "a star while on duty counts at once")

func _places() -> void:
	make([1, 25, 50])
	own("gary")
	own("nina")
	ok(not b.assign("wes", 1, 0), "can't place who you don't own")
	ok(not b.assign("gary", 1, 1) and not b.assign("gary", 2, 2) and not b.assign("gary", 4, 0), "slots open at 1, 25, 50")
	ok(b.empty_slots() == 6, "1 + 2 + 3 slots")
	ok(b.assign("gary", 3, 2) and b.assign("gary", 1, 0), "move")
	ok(b.on_duty() == ["gary"] and b.where("gary") == 1, "a broski is never on two floors")
	near(f.ips(3), f.base_ips(3), "the old floor lost the bonus")
	b.assign("nina", 1, 0)
	ok(b.bench() == ["gary"] and b.where("nina") == 1, "the replaced one goes to the bench")
	b.remove("nina")
	ok(b.on_duty().is_empty() and is_equal_approx(f.ips(1), f.base_ips(1)), "remove")

func _auto() -> void:
	var r := RandomNumberGenerator.new()
	r.seed = 11
	var ids: Array = Data.list("broskis").map(func(x: Dictionary) -> String: return x.id)
	for round in 12:
		var lvs: Array = []
		for i in r.randi_range(1, 30): lvs.append(r.randi_range(1, 120))
		make(lvs)
		for i in r.randi_range(1, 90): own(ids[r.randi_range(0, 59)])
		b.auto()
		var best := f.total_ips()
		var on := b.on_duty()
		var once := {}
		for id in on: once[id] = true
		ok(once.size() == on.size(), "AUTO puts nobody on two floors")
		ok(on.size() == mini(s.broskis.size(), b.empty_slots() + on.size()), "AUTO fills every slot it can")
		for i in 50:
			for x in s.floors: x.crew.assign(["", "", ""])
			var who: Array = s.broskis.keys()
			for id: String in who:
				var n := r.randi_range(1, s.floors.size())
				b.assign(id, n, r.randi_range(0, Economy.slots(f.lv(n)) - 1))
			ok(f.total_ips() <= best * (1.0 + 1e-9), "round %d: AUTO beats random %d" % [round, i])
	var full: Array = []
	full.resize(100)
	full.fill(60)
	make(full)
	for id: String in ids: own(id, 5)
	var t := Time.get_ticks_msec()
	b.auto()
	t = Time.get_ticks_msec() - t
	print("AUTO with 60 broskis on 100 floors: %d ms" % t)
	ok(t < 1000 and b.on_duty().size() == 60, "AUTO is quick on a full tower")
	# small towers: every possible staffing, AUTO must find the very best
	for round in 25:
		make([r.randi_range(1, 24), r.randi_range(1, 24), r.randi_range(1, 24)])
		for i in 5: own(["edu", "tony", "gabi", "tina", "maya", "gary", "capy", "duda", "rex"][r.randi_range(0, 8)], r.randi_range(1, 9))
		b.auto()
		var got := f.total_ips()
		var top := 0.0
		var who: Array = s.broskis.keys() + ["", "", ""]
		for x: int in who.size():
			for y: int in who.size():
				for z: int in who.size():
					if x == y or y == z or x == z: continue
					s.floors[0].crew[0] = who[x]
					s.floors[1].crew[0] = who[y]
					s.floors[2].crew[0] = who[z]
					b.recalc()
					top = maxf(top, f.total_ips())
		near(got, top, "AUTO is the best of all, round %d" % round, 1e-6)

func _crates() -> void:
	make([30])
	c.rng.seed = 5
	var now := 5000.0
	ok(c.available(now) == 6, "gift and five free crates are ready")
	ok(c.open_gift().cards[0].id == "gary" and c.open_gift().is_empty(), "the gift is Gary, once")
	for k in Crates.FREE:
		var was := s.cash
		var got := c.open_free(k, now)
		ok(got.cards.size() == Economy.CRATES[k].cards, "%s cards" % k)
		near(s.cash - was, Economy.CRATES[k].mins * 60.0 * f.total_ips(), "%s cash" % k)
		ok(c.open_free(k, now + Economy.CRATES[k].cd - 1.0).is_empty(), "%s is not ready early" % k)
	ok(c.available(now) == 0, "all used")
	var late := now + 40.0 * 86400.0
	for k in Crates.FREE:
		ok(not c.open_free(k, late).is_empty() and c.open_free(k, late).is_empty(), "%s does not stack" % k)
	ok(c.open_free("mythical", late).is_empty() and c.open_box("mythical").is_empty(), "no free Mythical")
	c.give("mythical")
	ok(c.open_box("mythical").cards.size() == 5 and c.open_box("mythical").is_empty(), "won crates open once")
	s.extra_cards = 1
	ok(c._open("common_1h").cards.size() == 2 and c._open("common_1h").cards.size() == 1, "coconuts give one extra card, once")
	# the shop
	s.best_ips = 7.0
	near(c.price("mythical", 1), 8.0 * 3600.0 * 7.0, "Mythical is 8 h")
	s.cash = 1e9
	ok(c.buy_crate("mythical", 1) and s.crates.mythical == 1, "buying")
	near(c.price("mythical", 1), 10.0 * 3600.0 * 7.0, "+25% for the next one")
	near(c.price("divine", 1), 16.0 * 3600.0 * 7.0, "each item has its own count")
	near(c.price("mythical", 2), 8.0 * 3600.0 * 7.0, "back to normal after midnight")
	ok(c.hire("steve", 2).id == "steve" and c.hire("gary", 2).is_empty(), "hire an SSS, never a D")
	near(s.cash, 1e9 - 8.0 * 3600.0 * 7.0 - 100.0 * 3600.0 * 7.0, "the right money left")
	s.cash = 10.0
	ok(not c.buy_crate("ethereal", 2) and s.cash == 10.0, "no money, no crate")
	ok(c.ad_watched(2) and c.ad_watched(2) and c.ad_watched(2) and not c.ad_watched(2) and c.ad_watched(3), "three ads a day")
	# rolled cards follow the shown odds
	var seen := {}
	for i in 60000:
		var t: String = Data.broski(c.roll("divine")).tier
		seen[t] = seen.get(t, 0) + 1
	for i in 6: near(seen.get(Economy.TIERS[i], 0) / 600.0, c.odds("divine").odds[i], "divine %s" % Economy.TIERS[i], 0.0) if absf(seen.get(Economy.TIERS[i], 0) / 600.0 - c.odds("divine").odds[i]) > 0.7 else ok(true, "")
