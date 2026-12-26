class_name Director
extends RefCounted
## Section 8, the chaos layer. Pure logic: it reads what happened, decides what happens next, and returns messages. It never draws.
const FUSE_FULL := 100.0
const HYPE := 12.0
const HYPE_PAY := 3.0
const QUIET_NEW := 7.0          # the law is 8 s and 25 s. Act a little before
const QUIET_TAP := 23.0
const QUIET_TIME := 1800.0
const GAP := 0.4
const GOAL_PAY := 30.0
const GOAL_XP := 10
## how long each big moment owns the screen. An event owns it until it is settled
const BIG := {"slam": 1.0, "phone": 1.2, "level": 1.0, "jackpot": 0.8, "hype": 1.2}
const JACKPOT_REST := 20.0      # smaller jackpots in between stay small
## how long a walk-in needs to cross the screen, and the taps to catch it
const CROSS := {"pigeon": 5.0, "tourist": 8.0, "influencer": 8.0, "cart": 9.0, "thief": 7.0, "goldcapy": 14.0}
const EVENT_TIME := {"group_order": 10.0, "capy_nap": 10.0}      # the rest settle after 12 s
const TOYS: Array = [
	[2, "crates", "CRATES. Five are free. Start with the marked one."],
	[3, "goals", "Three jobs. Do one, get money, get another."],
	[4, "fuse", "The fuse. It wants to be lit."],
	[5, "walkins", "Strangers walk in. Tap them."],
	[7, "events", "Things happen here. None of them are your fault."],
	[10, "level", "You have a level now. And a PASS."],
	[20, "rebirth", "REBIRTH. Not yet. But look at it."],
	[30, "shop", "The cash shop opened. Bring all of it."],
]
const NEW: Array[String] = ["stage", "walkin", "chatter", "headline", "goal", "toy", "hint", "event_done"]

var s: GameState
var floors: Floors
var broskis: Broskis
var crates: Crates
var rng := RandomNumberGenerator.new()
var out: Array[Dictionary] = []
var now := 0.0                  # set by the caller, only used to see which free crates are ready
var view := Vector2i(1, 100)    # floors on screen, lowest and highest

var hype_left := 0.0
var walkin := {}                # id, left, need, floor
var event := {}                 # id, left, have, need, floor, options, right
var stage := {}                 # the big moment on screen
var queue: Array[Dictionary] = []
var since_new := 0.0
var since_tap := 0.0
var _left := 0.0
var _gap := 0.0
var _walk_in := 0.0
var _event_in := 0.0
var _chat_in := 4.0
var _head_in := 5.0
var _reply := {}
var _jackpot_rest := 0.0
var _drop := [0.0, 0.0, 0.0]
var _last_goal := ""
var _last_line := ""
var _heads: Array = []
var _events: Array = []
var _check := 0.0

func _init(state: GameState, f: Floors, b: Broskis, c: Crates) -> void:
	s = state
	floors = f
	broskis = b
	crates = c
	rng.randomize()
	_event_in = 30.0
	_walk_in = 5.0
	if s.goals.size() != 3: s.goals = [{}, {}, {}]

func has(toy: String) -> bool: return toy in s.toys
func _say(m: Dictionary) -> void:
	out.append(m)
	if m.type in NEW: since_new = 0.0
## a reward in seconds of steady income
func _pay(secs: float) -> float:
	var c := secs * floors.total_ips()
	s.cash += c
	return c

# ---------- the clock of everything
func tick(dt: float) -> void:
	s.played += dt
	since_new += dt
	since_tap += dt
	_toys()
	if has("fuse"): add_fuse(dt)
	if hype_left > 0.0:
		hype_left -= dt
		if hype_left <= 0.0:
			hype_left = 0.0
			floors.hype = 1.0
			out.append({"type": "hype_end"})
	_tick_stage(dt)
	_tick_event(dt)
	_tick_walkin(dt)
	_tick_goals(dt)
	_tick_talk(dt)
	if s.played < QUIET_TIME: _quiet()

func _toys() -> void:
	for t: Array in TOYS:
		if s.top_ever >= t[0] and not has(t[1]):
			s.toys.append(t[1])
			_say({"type": "toy", "id": t[1], "text": t[2]})
			if t[1] == "crates": since_tap = 0.0
			return

## In the first half hour something new comes every 8 s and something to tap every 25 s
func _quiet() -> void:
	if since_tap >= QUIET_TAP:
		if has("walkins") and walkin.is_empty(): _start_walkin()
		elif walkin.is_empty(): _hint()
	if since_new >= QUIET_NEW:
		if broskis.on_duty(view.x, view.y).is_empty(): _headline()
		else: _chatter()
func _hint() -> void:          # before walk-ins exist, the hand points at the best thing to press
	var m := {"type": "hint", "at": "floor", "floor": floors.top()}
	if floors.unlock_cost() <= s.cash: m.at = "unlock"
	elif has("crates") and crates.available(now) > 0: m.at = "crates"
	elif floors.can_buy(floors.top(), 1): m.at = "upgrade"
	since_tap = 0.0
	_say(m)

# ---------- one big moment at a time
## A newer moment of the same kind replaces one still waiting, so nothing arrives stale
func big(id: String, data := {}) -> void:
	var m := data.duplicate()
	m.type = "stage"
	m.id = id
	for i in queue.size():
		if queue[i].id == id:
			queue[i] = m
			return
	queue.append(m)
func _tick_stage(dt: float) -> void:
	_jackpot_rest -= dt
	if not stage.is_empty():
		if stage.id == "event": return            # _settle() ends it
		_left -= dt
		if _left > 0.0: return
		_clear_stage()
		return
	_gap -= dt
	if _gap > 0.0 or queue.is_empty(): return
	stage = queue.pop_front()
	if stage.id == "event":
		_start_event(stage.get("event", ""))
	else:
		_left = BIG[stage.id]
		stage.dur = _left
		_say(stage)
func _clear_stage() -> void:
	stage = {}
	_gap = GAP

# ---------- fuse and hype
func add_fuse(v: float) -> void:
	if not has("fuse") or hype_left > 0.0 or s.fuse >= FUSE_FULL: return
	s.fuse = minf(FUSE_FULL, s.fuse + v)
	if s.fuse >= FUSE_FULL:
		since_tap = 0.0
		out.append({"type": "fuse_ready"})
## the tap on the shaking firecracker
func light() -> bool:
	if s.fuse < FUSE_FULL or hype_left > 0.0: return false
	s.fuse = 0.0
	_goal("hype", 1)
	_hype("fuse")
	return true
func _hype(why: String) -> void:
	hype_left = HYPE
	floors.hype = HYPE_PAY
	out.append({"type": "hype", "secs": HYPE, "why": why})
	big("hype")

# ---------- what the player's finger does
func tap_floor(n: int) -> void:
	add_fuse(1.0)
	_goal("tap", 1)
	if event.get("floor", 0) != n: return
	if event.id == "group_order":
		event.have += 1
		if event.have >= event.need: _settle(75.0, "done")
	elif event.id == "capy_nap": _settle(30.0, "woken")
## one finger down on an upgrade button. Holding it is still one press
func press() -> void: add_fuse(3.0)
func poke(id: String) -> void: _goal("poke", 1, id)

# ---------- walk-ins
func _tick_walkin(dt: float) -> void:
	if not has("walkins"): return
	if not walkin.is_empty():
		walkin.left -= dt
		if walkin.left <= 0.0:
			out.append({"type": "walkin_gone", "id": walkin.id, "note": "bro the door was open" if walkin.id == "thief" else ""})
			walkin = {}
		return
	_walk_in -= dt
	if _walk_in <= 0.0: _start_walkin()
func _start_walkin(id := "") -> void:
	if id == "":
		var r := rng.randf() * 100.0
		for w: Dictionary in Data.list("walkins"):
			id = w.id
			r -= w.weight
			if r < 0.0: break
	walkin = {"id": id, "left": CROSS[id], "need": 3 if id == "thief" else 1, "floor": rng.randi_range(maxi(1, floors.top() - 2), floors.top())}
	_walk_in = rng.randf_range(25.0, 45.0)
	since_tap = 0.0
	_say({"type": "walkin", "id": id, "dur": CROSS[id], "floor": walkin.floor, "taps": walkin.need})
func catch_walkin() -> bool:
	if walkin.is_empty(): return false
	walkin.need -= 1
	if walkin.need > 0: return true
	var w := Data.entry("walkins", walkin.id)
	var m := {"type": "walkin_caught", "id": w.id, "secs": w.income_s, "cash": _pay(w.income_s), "floor": walkin.floor}
	match w.id:
		"influencer": floors.add_boost(walkin.floor, 2.0, 20.0)
		"cart": add_fuse(25.0)
		"goldcapy": crates.give("common_1h")
	add_fuse(10.0)
	_goal("catch", 1)
	walkin = {}
	out.append(m)
	return true

# ---------- the 12 events
func _tick_event(dt: float) -> void:
	if not has("events"): return
	if not event.is_empty():
		event.left -= dt
		if event.left <= 0.0: _ignored()
		return
	_event_in -= dt
	if _event_in <= 0.0: big("event")            # may wait for the stage. The next one is timed from its start
func force_event(id: String) -> void: big("event", {"event": id})
func _fits(id: String) -> bool:
	var crew := broskis.on_duty().size()
	return crew >= 3 if id in ["inspector", "viral"] else crew >= 1 if id == "resign" else true
func _start_event(id: String) -> void:
	if id == "" or not _fits(id):
		if _events.is_empty() or not _events.any(_fits):
			_events = Data.list("events").map(func(e: Dictionary) -> String: return e.id)
			_shuffle(_events)
		id = _events.filter(_fits)[0]
		_events.erase(id)
	var d := Data.entry("events", id)
	event = {"id": id, "left": EVENT_TIME.get(id, 12.0), "have": 0, "need": 1, "floor": 0, "options": []}
	match id:
		"power_cut": event.need = 10
		"spill":
			event.need = 3
			event.options = ["p0", "p1", "p2"]
		"resign":
			event.need = 5
			event.options = [_pick(broskis.on_duty())]
		"group_order":
			event.need = 20
			event.floor = rng.randi_range(maxi(1, floors.top() - 2), floors.top())
		"capy_nap": event.floor = rng.randi_range(maxi(1, floors.top() - 2), floors.top())
		"steve_call": event.options = ["yes", "no"]
		"mystery_box": event.options = ["open", "shake"]
		"rival": event.options = ["prank", "coxinha"]
		"coconuts": event.options = ["sell", "keep"]
		"viral", "inspector":
			var crew: Array = broskis.on_duty()
			_shuffle(crew)
			event.options = crew.slice(0, 3)
			event.right = _pick(event.options)
		"parade": _hype("parade")
	_event_in = rng.randf_range(180.0, 260.0)
	since_tap = 0.0
	_say({"type": "stage", "id": "event", "event": id, "title": d.title, "rule": d.rule, "dur": event.left, "floor": event.floor,
		"need": event.need, "options": event.options.duplicate()})
## a tap inside the event: a button's name, a puddle, a broski, or anything for the plain tapping ones
func answer(what := "") -> bool:
	if event.is_empty(): return false
	match event.id:
		"power_cut", "resign":
			event.have += 1
			if event.have >= event.need: _settle(45.0 if event.id == "power_cut" else 60.0, "done")
			return true
		"spill":
			if not (what in event.options): return false
			event.options.erase(what)
			event.have += 1
			if event.have >= event.need: _settle(50.0, "done")
			return true
	if not (what in event.options): return false
	match what:
		"yes":
			floors.add_boost(floors.top(), 2.0, 45.0)
			_settle(0.0, "yes", {"floor": floors.top(), "boost": 2.0})
		"no": _settle(40.0, "no")
		"open": _settle(rng.randf_range(20.0, 120.0), "open")
		"shake": _settle(60.0, "shake")
		"prank": _settle(100.0 if rng.randf() < 0.6 else 20.0, "prank")
		"coxinha": _settle(55.0, "coxinha")
		"sell": _settle(60.0, "sell")
		"keep":
			s.extra_cards += 1
			_settle(0.0, "keep", {"extra_cards": 1})
		_:
			if event.id == "inspector": _settle(70.0 if what == event.right else 25.0, "right" if what == event.right else "wrong")
			else:
				var n := broskis.where(what)
				if n > 0: floors.add_boost(n, 3.0, 30.0)
				_settle(0.0, "viral", {"floor": n, "boost": 3.0, "who": what})
	return true
func _ignored() -> void:
	match event.id:
		"power_cut", "spill", "resign": _settle(15.0, "ignored")
		"group_order": _settle(75.0 * event.have / event.need, "partly")
		"parade": _settle(0.0, "parade")
		"capy_nap": _settle(90.0, "asleep")
		"inspector": _settle(25.0, "ignored")
		"steve_call": answer("no")
		"mystery_box": answer("shake")
		"rival": answer("coxinha")
		"coconuts": answer("sell")
		"viral": answer(event.right)
func _settle(secs: float, how: String, more := {}) -> void:
	var m := {"type": "event_done", "id": event.id, "how": how, "secs": secs, "cash": _pay(secs)}
	m.merge(more)
	event = {}
	_clear_stage()
	_say(m)

# ---------- goals
func _tick_goals(dt: float) -> void:
	if not has("goals"): return
	_check -= dt
	for i in 3:
		if s.goals[i].is_empty():
			_drop[i] -= dt
			if _drop[i] <= 0.0: _new_goal(i)
		elif _check <= 0.0 and not _possible(s.goals[i]): _new_goal(i)      # its broski left, or its floor is gone
	if _check <= 0.0: _check = 1.0
func _possible(g: Dictionary) -> bool:
	match g.id:
		"poke": return broskis.where(g.who) > 0
		"staff": return broskis.empty_slots() > 0 and not broskis.bench().is_empty()
		"crate": return crates.available(now) > 0
	return true
## what could go on a ticket now: id -> {need, args, secs (a guess at how long it takes)}
func _offers() -> Dictionary:
	var o := {}
	var inc := maxf(floors.total_ips(), 1e-9) * 2.0
	var n := rng.randi_range(maxi(1, floors.top() - 2), floors.top())
	var next := Economy.next_milestone(floors.lv(n))
	var wait := maxf(0.0, floors.upgrade_cost(n, next - floors.lv(n)) - s.cash) / inc
	if wait < 400.0: o.upgrade_to = {"need": next, "have": floors.lv(n), "floor": n, "args": [n, next], "secs": wait + 5.0}
	var k := rng.randi_range(10, 30)
	wait = maxf(0.0, floors.upgrade_cost(n, k) - s.cash) / inc
	if wait < 400.0: o.buy_levels = {"need": k, "args": [k], "secs": wait + 5.0}
	var sells: Array = range(maxi(1, floors.top() - 4), floors.top() + 1).filter(func(x: int) -> bool: return floors.cycle(x) <= 45.0)
	if not sells.is_empty():
		var x: int = _pick(sells)
		var c := maxi(1, roundi(45.0 / floors.cycle(x)))
		o.sell = {"need": c, "floor": x, "args": [c, x], "secs": 45.0}
	o.tap = {"need": 40, "args": [], "secs": 20.0}
	if has("fuse"): o.hype = {"need": 1, "args": [], "secs": (FUSE_FULL - s.fuse) + hype_left}
	wait = maxf(0.0, floors.unlock_cost() - s.cash) / inc
	if wait < 400.0: o.unlock = {"need": 1, "args": [floors.top() + 1], "secs": wait + 1.0}
	var crew := broskis.on_duty(maxi(1, floors.top() - 2))
	if not crew.is_empty():
		var w: String = _pick(crew)
		o.poke = {"need": 3, "who": w, "args": [Data.broski(w).name], "secs": 5.0}
	if has("walkins"):
		var c := rng.randi_range(1, 2)
		o["catch"] = {"need": c, "args": [c], "secs": 35.0 * c}
	if crates.available(now) > 0: o.crate = {"need": 1, "args": [], "secs": 5.0}
	if broskis.empty_slots() > 0 and not broskis.bench().is_empty(): o.staff = {"need": 1, "args": [], "secs": 5.0}
	var sales := 0.0
	for x in range(1, floors.top() + 1): sales += minf(1.0, 1.0 / floors.cycle(x))
	if sales > 0.2: o.jackpot = {"need": 1, "args": [], "secs": 1.0 / (Floors.JACKPOT * sales)}
	o.earn = {"need": floors.total_ips() * 60.0, "args": [Economy.short(floors.total_ips() * 60.0)], "secs": 60.0}
	return o
## jobs that can always be done in a minute, whatever the player spends money on
const QUICK: Array[String] = ["tap", "sell", "poke", "crate", "staff"]
func _new_goal(slot: int) -> void:
	var o := _offers()
	var quick := false
	for i in 3:
		if i == slot or s.goals[i].is_empty(): continue
		o.erase(s.goals[i].id)
		if s.goals[i].id in QUICK: quick = true
	o.erase(_last_goal)
	var ids: Array = o.keys()
	if not quick: ids = ids.filter(func(x: String) -> bool: return x in QUICK)
	var id := _longer(ids, o)
	var g: Dictionary = o[id]
	g.id = id
	g.have = g.get("have", 0)
	g.text = _fill(Data.entry("goals", id).text, g.args)
	g.erase("args")
	g.erase("secs")
	s.goals[slot] = g
	_last_goal = id
	_say({"type": "goal", "slot": slot, "id": id, "text": g.text, "need": g.need})
## Longer jobs come up more often. The economy counts on a goal every minute or so, and a five-second job pays the same as a long one
func _longer(ids: Array, o: Dictionary) -> String:
	var sum := 0.0
	for x: String in ids: sum += clampf(o[x].secs, 3.0, 60.0)
	var r := rng.randf() * sum
	for x: String in ids:
		r -= clampf(o[x].secs, 3.0, 60.0)
		if r < 0.0: return x
	return ids[-1]
static func _fill(text: String, args: Array) -> String:
	for a: Variant in args:
		var i := text.find("{")
		text = text.substr(0, i) + str(a) + text.substr(text.find("}") + 1)
	return text.replace("Catch 1 walk-ins", "Catch 1 walk-in")
func _goal(id: String, count: float, who: Variant = null) -> void:
	for i in 3:
		var g: Dictionary = s.goals[i]
		if g.is_empty() or g.id != id: continue
		if who != null and g.get("who", g.get("floor")) != who: continue
		g.have = count if id == "upgrade_to" else g.have + count
		if g.have < g.need: continue
		out.append({"type": "goal_done", "slot": i, "id": id, "secs": GOAL_PAY, "cash": _pay(GOAL_PAY), "xp": GOAL_XP})
		s.goals[i] = {}
		_drop[i] = 0.3

# ---------- talk
func _tick_talk(dt: float) -> void:
	if not _reply.is_empty():
		_reply.wait -= dt
		if _reply.wait <= 0.0:
			if broskis.where(_reply.id) == _reply.floor: _line(_reply.id, _reply.floor, true)
			_reply = {}
	_chat_in -= dt
	if _chat_in <= 0.0: _chatter()
	_head_in -= dt
	if _head_in <= 0.0 and floors.top() < Economy.PHONES: _headline()
func _chatter() -> void:
	_chat_in = rng.randf_range(6.0, 7.5 if s.played < QUIET_TIME else 10.0)
	var crew := broskis.on_duty(view.x, view.y)
	if crew.is_empty(): return
	var id: String = _pick(crew)
	var n := broskis.where(id)
	_line(id, n, false)
	var mates := broskis.on_duty(n, n).filter(func(x: String) -> bool: return x != id)
	if not mates.is_empty() and rng.randf() < 0.35: _reply = {"id": _pick(mates), "floor": n, "wait": 1.8}
func _line(id: String, n: int, reply: bool) -> void:
	var lines: Array = Data.broski(id).lines.filter(func(x: String) -> bool: return x != _last_line)
	_last_line = _pick(lines)
	_say({"type": "chatter", "id": id, "line": _last_line, "floor": n, "reply": reply})
func _headline() -> void:
	_head_in = 40.0
	if _heads.is_empty():
		_heads = Data.list("headlines").duplicate()
		_shuffle(_heads)
	_say({"type": "headline", "text": _heads.pop_back()})

# ---------- what the other systems report
func note(m: Dictionary) -> void:
	match m.type:
		"upgrade":
			_goal("buy_levels", m.levels)
			_goal("upgrade_to", m.lv, m.floor)
		"milestone": big("slam", {"floor": m.floor, "lv": m.lv, "what": m.what})
		"sale":
			_goal("sell", m.count, m.floor)
			_goal("earn", m.cash)
		"jackpot":
			_goal("jackpot", 1)
			if _jackpot_rest <= 0.0:
				_jackpot_rest = JACKPOT_REST
				big("jackpot", {"floor": m.floor, "cash": m.cash})
		"unlock":
			_goal("unlock", 1)
			big("phone", {"floor": m.floor, "name": Data.phone(m.floor).name, "tag": Data.phone(m.floor).tag})
		"crate_open": _goal("crate", 1)
		"assign":
			if m.filled: _goal("staff", 1)
		"level_up":
			big("level", {"level": m.level, "crate": m.crate})

## a rebirth: the tower is new, so everything that pointed at it goes
func reset_run() -> void:
	hype_left = 0.0
	floors.hype = 1.0
	walkin = {}
	event = {}
	stage = {}
	queue.clear()
	_reply = {}
	s.goals = [{}, {}, {}]
	view = Vector2i(1, 100)

func _pick(a: Array) -> Variant: return a[rng.randi_range(0, a.size() - 1)]
func _shuffle(a: Array) -> void:       # Array.shuffle() ignores our seed
	for i in range(a.size() - 1, 0, -1):
		var j := rng.randi_range(0, i)
		var x: Variant = a[i]
		a[i] = a[j]
		a[j] = x
