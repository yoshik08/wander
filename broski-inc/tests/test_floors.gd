extends "res://tests/t.gd"
func make(lvs: Array, cash := 0.0) -> Floors:
	var s := GameState.fresh()
	s.cash = cash
	s.floors.clear()
	for l: int in lvs:
		var f := GameState.Floor.new()
		f.lv = l
		s.floors.append(f)
	var fl := Floors.new(s)
	fl.jackpots = false
	return fl

func _init() -> void:
	# one level-1 sale takes 30 s
	var f := make([1])
	for i in 299: f.tick(0.1)
	ok(f.s.cash == 0.0, "nothing sold after 29.9 s")
	f.tick(0.1)
	near(f.s.cash, 10.0, "first sale at 30 s")
	f.tick(45.0)
	near(f.s.floors[0].p, 0.5, "extra time carries over")
	# the gift
	f = make([1], 750.0)
	ok(f.amount(1, "max") == 10, "$750 is 10 upgrades")
	f.s.buy_mode = "next"
	ok(f.buy(1) == 9 and f.lv(1) == 10, "NEXT stops at the milestone")
	ok(f.out.any(func(m: Dictionary) -> bool: return m.type == "milestone" and m.lv == 10), "first slam")
	near(f.cycle(1), 15.0, "milestone halves the sale")
	ok(f.buy(1) == 1 and f.buy(1) == 0 and f.s.cash >= 0.0, "tenth upgrade fits, eleventh does not")
	f = make([1], 1e9)
	ok(f.buy(1, "x1") == 1 and f.buy(1, "x10") == 10, "x1 and x10")
	f = make([5], 1.0)
	ok(f.buy(1, "x10") == 0 and f.s.cash == 1.0 and f.amount(1, "max") == 1, "no money, no upgrade")
	f = make([9], 1e12)
	f.buy(1, "max")
	ok(f.out.filter(func(m: Dictionary) -> bool: return m.type == "milestone").size() == 1, "a big buy is one slam")
	# slow and fast ticks agree, for slow floors, fast floors and boosted ones
	for lvs: Array in [[1], [10, 25, 3], [250, 120, 60, 1], [400, 210, 199]]:
		var a := make(lvs)
		var b := make(lvs)
		a.perks[0].speed = 0.3
		a.refresh()
		a.perks[0].income = 0.5
		a.refresh()
		b.perks[0].speed = 0.3
		b.refresh()
		b.perks[0].income = 0.5
		b.refresh()
		for r in 7:
			for i in 10: a.tick(0.1)
			b.tick(1.0)
		near(a.s.cash, b.s.cash, "ten 0.1 s ticks equal one 1 s tick %s" % [lvs])
		for i in lvs.size(): near(a.s.floors[i].p, b.s.floors[i].p, "progress %s" % [lvs], 1e-5)
	# fast floors pay four times a second and lose nothing
	f = make([250])
	for i in 100: f.tick(0.1)
	var pays := f.out.filter(func(m: Dictionary) -> bool: return m.type == "sale").size()
	ok(f.is_fast(1) == false or pays <= 41, "batches, got %d pays in 10 s" % pays)
	f.perks[0].speed = 9.0      # ten sales a second
	f.refresh()
	f.perks[0].income = 9.0
	f.refresh()
	ok(f.is_fast(1), "fast floor")
	f.out.clear()
	f.s.cash = 0.0
	for i in 600: f.tick(1.0 / 60.0)
	pays = f.out.filter(func(m: Dictionary) -> bool: return m.type == "sale").size()
	ok(pays == 40, "40 batches in 10 s, got %d" % pays)
	near(f.s.cash, f.total_ips() * 10.0, "batched money is right", 0.05)
	# unlocking
	f = make([1], 499.0)
	ok(not f.unlock(), "$499 is not enough")
	f.s.cash = 500.0
	ok(f.unlock() and f.top() == 2 and f.s.cash == 0.0 and f.s.top_ever == 2, "Phone 2 costs $500")
	var all: Array = []
	all.resize(100)
	all.fill(1)
	f = make(all, 1e300)
	ok(not f.unlock(), "nothing after Phone 100")
	# taps
	f = make([1])
	near(f.tap(1), 1.0, "a tap skips 1 s")
	f.perks[0].tap = 2.0
	f.refresh()
	near(f.tap(1), 2.0, "Bruno skips 2 s")
	f.perks[0].tap = 1.0
	f.refresh()
	for l: int in [1, 10, 25, 60, 200]:
		f = make([l])
		var t := 0.0
		var sales := 0
		while sales < 20:
			for i in 50: f.tap(1)
			f.tick(0.01)
			t += 0.01
			sales = f.out.reduce(func(c: int, m: Dictionary) -> int: return c + (m.count if m.type == "sale" else 0), 0)
		ok(t >= 20 * f.cycle(1) * 0.5 - 0.02 - f.cycle(1) * 0.5, "LV %d: taps skip at most half, 20 sales in %.2f s of %.2f" % [l, t, 20 * f.cycle(1)])
	# jackpots
	f = make([1])
	f.jackpots = true
	f.rng.seed = 3
	for i in 20000: f.tick(30.0)
	var jp := f.out.filter(func(m: Dictionary) -> bool: return m.type == "jackpot").size()
	ok(jp > 330 and jp < 470, "about 2%% of 20000 sales, got %d" % jp)
	near(f.s.cash, 10.0 * (20000 + 9 * jp), "jackpots pay x10")
	f = make([400])
	f.perks[0].speed = 3.0
	f.refresh()
	f.jackpots = true
	for i in 60000: f.tick(1.0 / 60.0)
	jp = f.out.filter(func(m: Dictionary) -> bool: return m.type == "jackpot").size()
	ok(jp > 4 and jp < 45, "one roll a second on a fast floor: about 20 in 1000 s, got %d" % jp)
	# hype and boosts, which never count as steady income
	f = make([10])
	f.hype = 3.0
	f.add_boost(1, 2.0, 20.0)
	f.tick(15.0)
	near(f.s.cash, 100.0 * 6.0, "hype x3 and a x2 boost")
	near(f.total_ips(), 100.0 / 15.0, "steady income ignores both")
	f.tick(15.0)
	f.tick(15.0)
	near(f.s.cash, 100.0 * (6.0 + 6.0 + 3.0), "the boost ran out")
	# offline
	f = make([30, 12])
	var one := f.total_ips()
	near(f.offline(3600.0), one * 3600.0, "one hour away is full income")
	near(f.offline(20.0 * 3600.0), one * 8.0 * 3600.0, "20 h away pays 8 h")
	ok(f.offline(-50.0) == 0.0, "negative time pays nothing")
	finish("FLOORS")
