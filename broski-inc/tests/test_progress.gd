extends "res://tests/t.gd"
const H := 3600.0
func unix(date: String) -> float: return float(Time.get_unix_time_from_datetime_string(date))
func types(sim: Sim, t: String) -> Array: return sim.take().filter(func(m: Dictionary) -> bool: return m.type == t)

func _init() -> void:
	_clock()
	_level()
	_pass_dates()
	_pass_rewards()
	_rebirth()
	finish("PROGRESS")

func _clock() -> void:
	var t0 := unix("2027-03-10T12:00:00")
	var sim := Sim.new(GameState.fresh(), 1)
	sim.set_time(t0)
	near(sim.now, t0, "starts at the phone's time")
	sim.set_time(t0 + 60.0)
	near(sim.now, t0 + 60.0, "runs")
	# back in time
	for back: float in [H, 24.0 * H, 4000.0 * H]:
		var r := sim.welcome_back(t0 - back)
		ok(r.secs == 0.0 and r.cash == 0.0 and sim.now == t0 + 60.0, "moving the clock back gives nothing")
	# back and forth, again and again, offline
	for i in 50:
		sim.welcome_back(t0)
		sim.welcome_back(t0 + 5.0 * H)
	ok(sim.now <= t0 + 60.0 + 8.0 * H + 1.0, "at most 8 h forward without a check, got %.1f h" % ((sim.now - t0) / H))
	# the world answers
	sim.set_server_time(t0 + 2.0 * H, t0 + 999.0 * H)
	ok(sim.now >= t0 + 8.0 * H and sim.now <= t0 + 8.1 * H, "never backward, even when the server says so")
	for i in 20:
		sim.set_time(t0 + 2.0 * H)
		sim.set_time(t0 + 80.0 * H)
		sim.set_server_time(t0 + 2.0 * H, t0)
	ok(sim.now <= t0 + 10.0 * H + 1.0, "a cheater is never more than 8 h ahead of the world")
	sim.set_server_time(t0 + 30.0 * H, t0 + 30.0 * H)
	near(sim.now, t0 + 30.0 * H, "honest again")
	# an honest day offline, then online
	sim = Sim.new(GameState.fresh(), 1)
	sim.set_time(t0)
	var one := sim.floors.total_ips()
	var r := sim.welcome_back(t0 + 20.0 * H)
	near(r.cash, one * 8.0 * H, "20 h away pays 8 h")
	near(sim.set_server_time(t0 + 20.0 * H, t0 + 20.0 * H), 12.0 * H, "the check brings the rest for the timers")
	near(sim.now, t0 + 20.0 * H, "right time")
	# the 8 h are used up, then a real 5 h away: nothing until the server vouches for it, then all of it, once
	sim = Sim.new(GameState.fresh(), 1)
	sim.set_time(t0)
	sim.set_time(t0 + 8.0 * H)
	r = sim.welcome_back(t0 + 13.0 * H)
	ok(r.cash == 0.0, "no credit left without a check")
	var had := sim.s.cash
	sim.set_server_time(t0 + 13.0 * H, t0 + 13.0 * H)
	near(sim.s.cash - had, one * 5.0 * H, "the server vouches for 5 h away")
	sim.set_server_time(t0 + 15.0 * H, t0 + 15.0 * H)
	near(sim.s.cash - had, one * 5.0 * H, "time in the app is not time away")
	sim.welcome_back(t0 + 17.0 * H)
	sim.set_server_time(t0 + 90.0 * H, t0 + 90.0 * H)
	near(sim.s.cash - had, one * 13.0 * H, "never more than 8 h for one time away")
	near(Progress.parse_date("Wed, 10 Mar 2027 12:00:00 GMT"), t0, "Date header")
	for junk: String in ["", "yesterday", "Wed, 10 Mar 2027 12:00:00 CET", "Wed, 10 Foo 2027 12:00:00 GMT", "<html>"]: ok(Progress.parse_date(junk) == 0.0, "not a date: %s" % junk)

func _level() -> void:
	var sim := Sim.new(GameState.fresh(), 1)
	var was := sim.s.cash
	sim.progress.add_xp(24.0)
	ok(sim.s.level == 1, "24 XP is not enough")
	sim.progress.add_xp(1.0)
	ok(sim.s.level == 2 and sim.s.xp == 0.0, "25 XP is level 2")
	near(sim.s.cash - was, 120.0 * sim.floors.total_ips(), "a level pays 2 minutes")
	while sim.s.level < 100: sim.progress.add_xp(100.0)
	var c := sim.s.crates
	ok(c == {"rare": 16, "divine": 2, "ethereal": 2}, "every 5th Rare, 25th Divine, 50th Ethereal, best one only: %s" % c)
	# where XP comes from
	sim = Sim.new(GameState.fresh(), 1)
	sim.s.buy_mode = "x1"
	sim.upgrade(1)
	sim.take()
	ok(sim.s.xp == 0.0, "no XP before the badge arrives at Phone 10")
	sim.s.toys.append("level")
	sim.s.level = 1000
	sim.s.buy_mode = "x10"
	sim.s.cash = 1e6
	sim.upgrade(1)
	sim.take()
	near(sim.s.xp, 10.0, "1 a level")
	sim.s.cash = 1e6
	sim.unlock()
	sim.take()
	near(sim.s.xp, 35.0, "25 a phone")
	sim.open("gift")
	sim.take()
	near(sim.s.xp, 50.0, "15 a crate")
	sim.broskis.add("manny")
	sim.broskis.assign("manny", 1, 0)
	sim.progress.add_xp(100.0)
	near(sim.s.xp, 155.0, "Manual Manny +5%")

func _pass_dates() -> void:
	for q: Array in [["2027-02-28T10:00:00", true, 28], ["2028-02-28T10:00:00", true, 29], ["2028-02-29T10:00:00", true, 29], ["2027-04-30T23:59:59", true, 30],
			["2027-05-30T10:00:00", true, 30], ["2027-05-31T00:00:00", false, 30], ["2027-12-31T10:00:00", false, 30], ["2027-05-01T00:00:00", true, 30]]:
		var p := Progress.season(unix(q[0]))
		ok(p.active == q[1] and p.last == q[2], "%s: %s" % [q[0], p])
	ok(Progress.season(unix("2027-05-31T09:00:00")).next == "Festa Junina Drop", "day 31 shows June")
	ok(Progress.season(unix("2027-12-31T09:00:00")).next == "New Phone Who Dis 2028", "the year is added from the second year")
	ok(Progress.season(unix("2027-01-05T09:00:00")).name == "New Phone Who Dis", "but not in the first")
	# playing through a February, a 30-day and a 31-day month
	for q: Array in [["2027-02-01T08:00:00", 28], ["2027-04-01T08:00:00", 30], ["2027-05-01T08:00:00", 31]]:
		var sim := Sim.new(GameState.fresh(), 1)
		var t := unix(q[0])
		var logins := 0
		for d: int in q[1]:
			sim.set_server_time(t + d * 86400.0, t + d * 86400.0)
			sim.set_server_time(t + d * 86400.0 + 5.0 * H, t + d * 86400.0 + 5.0 * H)
			logins += types(sim, "pass_points").size()
		ok(logins == mini(q[1], 30), "%s: one login a day until the 30th, got %d" % [q[0], logins])
		ok(sim.s.battle.points == logins * 30, "30 points a login")
		if q[1] == 31:
			var had: int = sim.s.battle.points
			sim.progress.mission(sim.s.battle.missions[0].id, 999, sim.now)
			ok(sim.s.battle.points == had, "no points on day 31")
			ok(sim.progress.can_claim(1, false), "but tickets can still be claimed")
		sim.s.battle.premium = true
		sim.set_server_time(t + q[1] * 86400.0, t + q[1] * 86400.0)
		ok(sim.s.battle.points == 30 and not sim.s.battle.premium and sim.s.battle.free.is_empty(), "the 1st starts a new pass")
	# midnight is the player's own
	var s2 := Sim.new(GameState.fresh(), 1)
	s2.zone = -3.0 * H
	s2.set_time(unix("2027-06-01T02:00:00"))
	ok(s2.s.battle.season == "2027-05", "2 a.m. in London is still May in Sao Paulo")

func _pass_rewards() -> void:
	var sim := Sim.new(GameState.fresh(), 1)
	sim.set_time(unix("2027-06-05T12:00:00"))
	ok(sim.s.battle.missions.size() == 3, "three missions")
	var ids: Array = sim.s.battle.missions.map(func(m: Dictionary) -> String: return m.id)
	ok(ids[0] != ids[1] and ids[1] != ids[2] and ids[0] != ids[2], "all different")
	for m: Dictionary in sim.s.battle.missions:
		sim.progress.mission(m.id, m.need - 1, sim.now)
		sim.progress.mission(m.id, 1, sim.now)
		sim.progress.mission(m.id, 50, sim.now)
	ok(sim.s.battle.points == 30 + 3 * 40, "login 30, missions 40 each, once: %d" % sim.s.battle.points)
	ok(sim.progress.claimable() == 1 and sim.progress.claim(2, false).is_empty() and sim.progress.claim(1, true).is_empty(), "only what is earned")
	var was := sim.s.cash
	sim.progress.claim(1, false)
	near(sim.s.cash - was, 600.0 * sim.floors.total_ips(), "tier 1 is 10 minutes of income")
	ok(sim.progress.claim(1, false).is_empty(), "once")
	sim.s.battle.points = 3000
	sim.s.best_ips = 1.0
	sim.s.cash = 120.0 * H
	ok(sim.buy_pass() and sim.s.cash == 0.0 and not sim.buy_pass(), "premium for 120 h of income, once")
	ok(sim.progress.claimable() == 59, "tiers 1 to 30 twice, less one")
	for t in range(1, 31):
		sim.progress.claim(t, false)
		sim.progress.claim(t, true)
	# free: 14 even tiers that are not a 5th... 2 4 6 8 12 14 16 18 22 24 26 28 = 12, rares 5 10 15 20 25 = 5. premium: odd rares 12, mythical 12, divine 5 10 20 25
	ok(sim.s.crates == {"common_6h": 12, "rare": 5 + 12, "mythical": 1 + 12, "divine": 4, "ethereal": 1}, "all 30 tickets: %s" % sim.s.crates)
	ok(sim.s.outfits == ["2027-06"] and sim.progress.claimable() == 0, "the outfit, and nothing left")

func _rebirth() -> void:
	var sim := Sim.new(GameState.fresh(), 2)
	sim.set_time(unix("2027-06-05T12:00:00"))
	ok(not sim.rebirth(), "not before Phone 100")
	sim.open("gift")
	for id: String in ["rafa", "rafa", "rafa", "quinn"]: sim.broskis.add(id)
	sim.s.profile.name = "Yara"
	for r in range(1, 4):
		sim.s.cash = 1e60
		while sim.floors.top() < 100: sim.unlock()
		for i in 30: sim.upgrade(i + 1)
		sim.broskis.auto()
		for i in 50: sim.tick(0.2)
		sim.director.light()
		sim.take()
		sim.crates.open_free("rare", sim.now)
		sim.crates.give("mythical")
		sim.take()
		ok(not sim.progress.rebirth_warning(sim.day).is_empty(), "warns while the shop is affordable")
		sim.s.cash = 5.0
		ok(sim.progress.rebirth_warning(sim.day).is_empty(), "no warning without money")
		var keep := {}
		for k: String in ["broskis", "crates", "ready_at", "battle", "profile", "outfits", "best_ips", "top_ever", "toys", "clock", "gift", "settings", "shop"]: keep[k] = var_to_str(sim.s.get(k))
		var level := sim.s.level
		var xp := sim.s.xp
		ok(sim.rebirth(), "rebirth %d" % r)
		for k: String in keep: ok(var_to_str(sim.s.get(k)) == keep[k], "rebirth keeps %s" % k)
		ok(sim.s.rebirths == r and sim.floors.top() == 1 and sim.floors.lv(1) == 1 and sim.s.floors[0].crew == ["", "", ""], "the tower is gone")
		near(sim.s.cash, 750.0 * pow(1.8, r), "the gift grows with the prices")
		ok(sim.floors.hype == 1.0 and sim.director.event.is_empty() and sim.director.stage.is_empty(), "nothing hangs over from the old tower")
		near(sim.floors.sale(1), 10.0 * pow(2.0, r), "income x%d" % pow(2, r))
		ok(sim.floors.amount(1, "max") == 10, "still 10 upgrades")
		sim.take()
		ok(sim.s.level >= level and (sim.s.level > level or is_equal_approx(sim.s.xp, xp + 200.0 * sim.broskis.xp_mult)), "200 XP, level kept")
		var back := GameState.from_dict(JSON.parse_string(JSON.stringify(sim.s.to_dict(), "", true, true)))
		ok(back != null and back.rebirths == r and back.level == sim.s.level, "saves")
		for i in 50: sim.tick(0.2)
	finish_check(sim)
func finish_check(sim: Sim) -> void: ok(sim.s.goals.size() == 3 and sim.director.has("rebirth"), "the toys stay open")
