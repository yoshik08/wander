extends "res://tests/t.gd"
## 100 half-hour sessions with a tapping bot. Section 8 is the law, this is the judge. It reads only the messages, not the Director's own timers.
const DT := 0.2
const SESSIONS := 100
const NEWS: Array[String] = ["stage", "walkin", "chatter", "headline", "goal", "toy", "hint", "event_done"]
const PARTS := 4
var worst_new := 0.0
var worst_tap := 0.0
var events := {}
var walkins := {}
var count := {}

func _init() -> void:
	var me := OS.get_cmdline_user_args()
	if me.size() == 2 and me[0] == "part":            # a helper process: play a quarter of the sessions, print the findings
		for i in range(int(me[1]), SESSIONS, PARTS): _session(i)
		print("RESULT " + JSON.stringify([good, fails, worst_new, worst_tap, events, walkins, count]))
		quit()
		return
	var team: Array[Thread] = []
	for i in PARTS:
		team.append(Thread.new())
		team[i].start(_helper.bind(i))
	for th in team: _merge(th.wait_to_finish())
	_order()
	_events_by_hand()
	_fuse()
	_calm_after()
	print("longest wait: %.1f s without news, %.1f s without something to tap" % [worst_new, worst_tap])
	print("a session has: ", ", ".join(count.keys().map(func(k: String) -> String: return "%s %.1f" % [k, count[k] / float(SESSIONS)])))
	ok(events.size() == 12 and walkins.size() == 6, "every event and walk-in shows up: %s %s" % [events, walkins])
	finish("DIRECTOR")

func _helper(i: int) -> String:
	var said: Array = []
	OS.execute(OS.get_executable_path(), ["--headless", "-s", "res://tests/test_director.gd", "--", "part", str(i)], said, true)
	return said[0]
func _merge(said: String) -> void:
	var at := said.find("RESULT ")
	ok(at >= 0 and not ("SCRIPT ERROR" in said), "a helper broke: %s" % said.right(600))
	if at < 0: return
	var r: Array = JSON.parse_string(said.substr(at + 7).get_slice("\n", 0))
	good += int(r[0])
	for f: String in r[1]: ok(false, f)
	worst_new = maxf(worst_new, r[2])
	worst_tap = maxf(worst_tap, r[3])
	for q: Array in [[events, r[4]], [walkins, r[5]], [count, r[6]]]:
		for k: String in q[1]: q[0][k] = q[0].get(k, 0) + int(q[1][k])

func _session(seed_: int) -> void:
	var sim := Sim.new(GameState.fresh(), seed_ * 7 + 1)
	sim.now = 1.8e9
	var bot := Bot.new(sim, seed_)
	bot.taps = [0.0, 1.0, 3.0, 8.0][seed_ % 4]         # from a lazy thumb to a mad one
	var t := 0.0
	var news := 0.0
	var tap := 0.0
	var stage_end := -1.0
	var in_event := false
	var last_goal := ""
	var drop := [-1.0, -1.0, -1.0]
	var last_event := -1.0
	var event_began := 0.0
	while t < 1800.0:
		sim.tick(DT)
		sim.now += DT
		t += DT
		bot.tick(DT)
		for m in sim.take():
			count[m.type] = count.get(m.type, 0) + 1
			if m.type in NEWS:
				worst_new = maxf(worst_new, t - news)
				ok(t - news <= 8.0, "session %d: %.1f s of nothing at %.0f s" % [seed_, t - news, t])
				news = t
			var tappable: bool = m.type in ["walkin", "hint", "fuse_ready"] or (m.type == "stage" and m.id == "event") or (m.type == "toy" and m.id == "crates")
			if tappable:
				worst_tap = maxf(worst_tap, t - tap)
				ok(t - tap <= 25.0, "session %d: %.1f s with nothing extra to tap at %.0f s" % [seed_, t - tap, t])
				tap = t
			match m.type:
				"stage":
					ok(not in_event and t >= stage_end - 0.001, "session %d: %s overlaps another big moment at %.1f" % [seed_, m.id, t])
					if m.id == "event":
						in_event = true
						event_began = t
						events[m.event] = events.get(m.event, 0) + 1
						ok(last_event < 0.0 or t - last_event >= 179.0, "events are at least 180 s apart")
						last_event = t
					else: stage_end = t + m.dur + 0.4
				"event_done":
					in_event = false
					stage_end = t + 0.4
					ok(m.cash >= 0.0, "%s took money" % m.id)
					ok(t - event_began <= 12.0 + 2 * DT, "%s settles in 12 s" % m.id)
				"walkin": walkins[m.id] = walkins.get(m.id, 0) + 1
				"goal":
					ok(m.id != last_goal, "session %d: goal %s twice in a row" % [seed_, m.id])
					last_goal = m.id
					ok(drop[m.slot] < 0.0 or t - drop[m.slot] <= 0.4 + DT, "a new ticket within 0.4 s")
					drop[m.slot] = -1.0
					ok(not ("{" in m.text), "ticket text is filled in: %s" % m.text)
				"goal_done": drop[m.slot] = t
		if sim.director.has("goals") and drop.max() < 0.0 and not sim.s.goals.any(func(g: Dictionary) -> bool: return g.is_empty()):
			var ids := sim.s.goals.map(func(g: Dictionary) -> String: return g.id)
			ok(ids.any(func(x: String) -> bool: return x in Director.QUICK), "one ticket is always quick: %s" % [ids])
			ok(ids[0] != ids[1] and ids[1] != ids[2] and ids[0] != ids[2], "three different tickets")

func _order() -> void:
	var sim := Sim.new(GameState.fresh(), 4)
	var got: Array = []
	sim.s.cash = 1e30
	for n in 32:
		for i in 10: sim.tick(0.1)
		for m in sim.take():
			if m.type == "toy": got.append([m.id, sim.floors.top()])
		if n + 1 < 32: sim.unlock()
	ok(got == [["crates", 2], ["goals", 3], ["fuse", 4], ["walkins", 5], ["events", 7], ["level", 10], ["rebirth", 20], ["shop", 30]], "toys arrive in order: %s" % [got])
	ok(Sim.new(GameState.fresh(), 1).next_crate() == "" and not sim.director.has("nothing"), "no crates before Phone 2")

func _town(seed_ := 9) -> Sim:           # a tower with everything open and nine broskis on duty
	var sim := Sim.new(GameState.fresh(), seed_)
	sim.s.cash = 1e30
	for i in 11: sim.unlock()
	for f in sim.s.floors: f.lv = 50
	sim.broskis.recalc()
	for id: String in ["gary", "duda", "nina", "wes", "kai", "gloria", "rex", "rafa", "capy"]: sim.broskis.add(id)
	sim.broskis.auto()
	sim.floors.jackpots = false
	for i in 100: sim.tick(0.1)
	sim.director.queue.clear()
	sim.director.stage = {}
	sim.take()
	return sim
func _play(id: String, act: Callable) -> Dictionary:
	var sim := _town()
	sim.director.s.goals = [{}, {}, {}]
	sim.director.force_event(id)
	var t := 0.0
	while sim.director.event.is_empty() and t < 5.0:
		sim.tick(0.1)
		t += 0.1
	ok(sim.director.event.get("id", "") == id, "%s starts" % id)
	var fuse := sim.s.fuse
	act.call(sim)
	t = 0.0
	while t < 12.2:
		for m in sim.take():
			if m.type == "event_done":
				m.sim = sim
				m.ips = sim.floors.total_ips()
				m.fuse = fuse
				m.t = t
				return m
		sim.tick(0.1)
		t += 0.1
	ok(false, "%s never settled" % id)
	return {}
func _events_by_hand() -> void:
	var idle := func(_s: Sim) -> void: pass
	for q: Array in [["power_cut", 15.0], ["steve_call", 40.0], ["group_order", 0.0], ["spill", 15.0], ["mystery_box", 60.0], ["parade", 0.0], ["rival", 55.0],
			["capy_nap", 90.0], ["viral", 0.0], ["inspector", 25.0], ["coconuts", 60.0], ["resign", 15.0]]:
		var r := _play(q[0], idle)
		near(r.secs, q[1], "%s left alone" % q[0])
		near(r.cash, q[1] * r.ips, "%s pays seconds of income" % q[0])
	var press := func(what: String, times: int) -> Callable: return func(x: Sim) -> void:
		for i in times: x.director.answer(what)
	near(_play("power_cut", press.call("", 10)).secs, 45.0, "power cut fixed")
	near(_play("resign", press.call("", 5)).secs, 60.0, "stays")
	near(_play("mystery_box", press.call("shake", 1)).secs, 60.0, "shake")
	var o: float = _play("mystery_box", press.call("open", 1)).secs
	ok(o >= 20.0 and o <= 120.0, "open pays 20 to 120 s")
	ok(_play("rival", press.call("prank", 1)).secs in [100.0, 20.0], "prank")
	var r := _play("steve_call", press.call("yes", 1))
	near(r.sim.floors.boost(r.sim.floors.top()), 2.0, "thinner: newest floor x2")
	r = _play("coconuts", press.call("keep", 1))
	ok(r.sim.s.extra_cards == 1, "coconuts kept")
	r = _play("parade", idle)
	ok(r.sim.s.fuse >= r.fuse - 0.001 and r.t > 11.0, "the parade does not use the fuse")
	r = _play("viral", func(x: Sim) -> void: x.director.answer(x.director.event.options[1]))
	near(r.sim.floors.boost(r.floor), 3.0, "viral floor x3")
	near(_play("spill", func(x: Sim) -> void:
		for p: String in ["p0", "p0", "p1", "p2"]: x.director.answer(p)).secs, 50.0, "three puddles")
	near(_play("inspector", func(x: Sim) -> void: x.director.answer(x.director.event.right)).secs, 70.0, "no shoes, found")
	near(_play("inspector", func(x: Sim) -> void: x.director.answer(x.director.event.options.filter(func(b: String) -> bool: return b != x.director.event.right)[0])).secs, 25.0, "wrong shoes")
	near(_play("group_order", func(x: Sim) -> void:
		for i in 8: x.tap(x.director.event.floor)).secs, 30.0, "8 of 20 taps pay in proportion")
	near(_play("group_order", func(x: Sim) -> void:
		for i in 20: x.tap(x.director.event.floor)).secs, 75.0, "20 taps")
	near(_play("capy_nap", func(x: Sim) -> void: x.tap(x.director.event.floor)).secs, 30.0, "it looks at you")

func _fuse() -> void:
	var sim := _town(3)
	var d := sim.director
	sim.s.fuse = 0.0
	ok(not d.light(), "an empty fuse does not light")
	sim.tick(1.0)
	near(sim.s.fuse, 1.0, "+1 a second")
	sim.tap(1)
	near(sim.s.fuse, 2.0, "+1 a tap")
	sim.s.buy_mode = "x1"
	sim.upgrade(1)
	for i in 30: sim.upgrade(1, false)
	near(sim.s.fuse, 5.0, "+3 a press, a hold is one press")
	d.walkin = {}
	d._start_walkin("pigeon")
	sim.s.cash = 0.0
	d.catch_walkin()
	near(sim.s.fuse, 15.0, "+10 a catch")
	near(sim.s.cash, 10.0 * sim.floors.total_ips(), "pigeon pays 10 s")
	d._start_walkin("cart")
	d.catch_walkin()
	near(sim.s.fuse, 50.0, "the coxinha cart adds 25")
	d._start_walkin("thief")
	d.catch_walkin()
	d.catch_walkin()
	ok(not d.walkin.is_empty(), "the thief needs three taps")
	d.catch_walkin()
	ok(d.walkin.is_empty(), "caught")
	d._start_walkin("goldcapy")
	d.catch_walkin()
	ok(sim.s.crates.get("common_1h", 0) == 1, "the golden capybara leaves a crate")
	sim.s.fuse = 100.0
	for i in 300: sim.tick(0.1)
	ok(sim.s.fuse == 100.0, "the fuse never drains")
	ok(d.light() and sim.floors.hype == 3.0 and sim.s.fuse == 0.0, "hype is x3")
	for i in 119: sim.tick(0.1)
	ok(sim.floors.hype == 3.0, "still hype at 11.9 s")
	for i in 3: sim.tick(0.1)
	ok(sim.floors.hype == 1.0, "over after 12 s")

func _calm_after() -> void:               # past the first half hour the plain rhythm holds, with no rescue
	var sim := _town(5)
	sim.s.played = 4000.0
	var at := {"walkin": [], "headline": [], "chatter": [], "event": []}
	for i in 36000:
		sim.tick(0.1)
		for m in sim.take():
			var k: String = "event" if m.type == "stage" and m.id == "event" else m.type
			if at.has(k) and not m.get("reply", false): at[k].append(i * 0.1)
	for q: Array in [["walkin", 25.0, 45.0 + 14.0], ["headline", 40.0, 40.2], ["chatter", 6.0, 10.2], ["event", 180.0, 260.0 + 15.0]]:
		var a: Array = at[q[0]]
		for i in range(1, a.size()): ok(a[i] - a[i - 1] >= q[1] - 0.2 and a[i] - a[i - 1] <= q[2], "%s after %.1f s" % [q[0], a[i] - a[i - 1]])
		ok(a.size() > 10, "%s keeps coming" % q[0])
