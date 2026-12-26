class_name Progress
extends RefCounted
## Section 10: level, battle pass, rebirth, and the clock nobody can cheat.
const MONTHS: Array[String] = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const FIRST_YEAR := 2027        # season names get their year from the year after this one
const TIERS := 30
const TIER_POINTS := 100
const LOGIN := 30
const MISSION := 40
const FORWARD := 8.0 * 3600.0   # how far an unchecked phone clock may run ahead
## daily missions: goal types at a day's size
const MISSIONS: Array = [["tap", 300, "Tap floors 300 times"], ["buy_levels", 150, "Buy 150 upgrades"], ["crate", 3, "Open 3 crates"],
	["catch", 8, "Catch 8 walk-ins"], ["goals", 12, "Finish 12 goals"], ["hype", 3, "Light the fuse 3 times"], ["event", 2, "Survive 2 events"]]

var s: GameState
var floors: Floors
var broskis: Broskis
var crates: Crates
var out: Array[Dictionary] = []

func _init(state: GameState, f: Floors, b: Broskis, c: Crates) -> void:
	s = state
	floors = f
	broskis = b
	crates = c

# ---------- the clock. now() only moves forward, and without an online check at most 8 h in total
func now() -> float: return s.clock.now
## device is the phone's own time. Returns how many seconds really counted
func advance(device: float) -> float:
	if s.clock.now <= 0.0:                       # first start ever
		s.clock = {"now": device, "device": device, "unverified": 0.0}
		return 0.0
	var d := clampf(device - s.clock.device, 0.0, maxf(0.0, FORWARD - s.clock.unverified))
	s.clock.device = device
	s.clock.unverified += d
	s.clock.now += d
	return d
## server is the Date header of any HTTPS answer. Game time never goes back, so a phone that ran ahead keeps its lead, which is 8 h at the very most, ever
func verify(server: float, device: float) -> float:
	var d := maxf(0.0, server - s.clock.now)
	s.clock = {"now": s.clock.now + d, "device": device, "unverified": maxf(0.0, s.clock.now - server)}
	return d
static func parse_date(header: String) -> float:     # "Tue, 15 Nov 1994 08:12:31 GMT", 0 if it is not one
	var p := header.strip_edges().split(" ", false)
	if p.size() != 6 or p[5] != "GMT" or p[4].count(":") != 2: return 0.0
	var m := ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].find(p[2]) + 1
	if m == 0 or not p[1].is_valid_int() or not p[3].is_valid_int(): return 0.0
	return float(Time.get_unix_time_from_datetime_string("%04d-%02d-%02dT%s" % [int(p[3]), m, int(p[1]), p[4]]))
static func day_of(local: float) -> int: return floori(local / 86400.0)

# ---------- level
func add_xp(x: float) -> void:
	s.xp += x * broskis.xp_mult
	while s.xp >= Economy.xp_to_next(s.level):
		s.xp -= Economy.xp_to_next(s.level)
		s.level += 1
		var c := Economy.level_crate(s.level)
		var cash := 120.0 * floors.total_ips()
		s.cash += cash
		if c != "": crates.give(c)
		out.append({"type": "level_up", "level": s.level, "crate": c, "cash": cash})

# ---------- battle pass. local is now() plus the time zone
static func last_day(year: int, month: int) -> int:      # of the pass: the 30th, or the last of February
	if month != 2: return 30
	return 29 if year % 4 == 0 and (year % 100 != 0 or year % 400 == 0) else 28
static func season_name(year: int, month: int) -> String:
	return str(Data.list("seasons")[month - 1]) + (" %d" % year if year > FIRST_YEAR else "")
## {active, season, name, day, last, next}. On day 31 active is false and next is the teaser
static func season(local: float) -> Dictionary:
	var d := Time.get_date_dict_from_unix_time(int(local))
	var last := last_day(d.year, d.month)
	var ny: int = d.year + int(d.month == 12)
	var nm: int = d.month % 12 + 1
	return {"active": d.day <= last, "season": "%04d-%02d" % [d.year, d.month], "name": season_name(d.year, d.month), "day": d.day, "last": last,
		"next": season_name(ny, nm), "next_month": MONTHS[nm - 1]}
## call when the app opens and at midnight
func new_day(local: float) -> void:
	var p := season(local)
	var day := day_of(local)
	if s.battle.season != p.season:
		s.battle = {"season": p.season, "points": 0, "premium": false, "free": [], "paid": [], "day": 0, "missions": []}
	if not p.active or s.battle.day >= day: return
	s.battle.day = day
	var pool := MISSIONS.duplicate()
	var r := RandomNumberGenerator.new()
	r.seed = hash(day)
	s.battle.missions = []
	for i in 3:
		var m: Array = pool.pop_at(r.randi_range(0, pool.size() - 1))
		s.battle.missions.append({"id": m[0], "need": m[1], "have": 0, "text": m[2]})
	_points(LOGIN, "login")
func _points(n: int, why: String) -> void:
	s.battle.points = mini(TIERS * TIER_POINTS, s.battle.points + n)
	out.append({"type": "pass_points", "points": n, "why": why})
func mission(id: String, count: int, local: float) -> void:
	if not season(local).active: return
	for m: Dictionary in s.battle.missions:
		if m.id != id or m.have >= m.need: continue
		m.have = mini(m.need, m.have + count)
		if m.have >= m.need: _points(MISSION, id)
func tier() -> int: return s.battle.points / TIER_POINTS
## what a ticket holds. A tier that fits two rules follows the first that matches
static func reward(t: int, premium: bool) -> Dictionary:
	if premium:
		if t == 30: return {"crate": "ethereal"}
		if t == 15: return {"outfit": true}
		if t % 5 == 0: return {"crate": "divine"}
		return {"crate": "rare" if t % 2 == 1 else "mythical"}
	if t == 30: return {"crate": "mythical"}
	if t % 5 == 0: return {"crate": "rare"}
	return {"minutes": 10} if t % 2 == 1 else {"crate": "common_6h"}
func can_claim(t: int, premium: bool) -> bool:
	return t >= 1 and t <= tier() and (s.battle.premium or not premium) and not (t in s.battle["paid" if premium else "free"])
func claimable() -> int:
	var c := 0
	for t in range(1, tier() + 1): c += int(can_claim(t, false)) + int(can_claim(t, true))
	return c
func claim(t: int, premium: bool) -> Dictionary:
	if not can_claim(t, premium): return {}
	s.battle["paid" if premium else "free"].append(t)
	var r := reward(t, premium)
	if r.has("crate"): crates.give(r.crate)
	if r.has("minutes"): s.cash += r.minutes * 60.0 * floors.total_ips()
	if r.has("outfit") and not (s.battle.season in s.outfits): s.outfits.append(s.battle.season)
	out.append({"type": "pass_claim", "tier": t, "premium": premium, "reward": r})
	return r

# ---------- rebirth
func can_rebirth() -> bool: return s.floors.size() >= Economy.PHONES
## cash shop items the money could still buy. If there are any, warn first
func rebirth_warning(day: int) -> Array[String]:
	var o: Array[String] = []
	for k: String in Economy.SHOP_HOURS:
		if k == "battle_pass" and s.battle.premium: continue
		if s.cash >= crates.price(k, day) and s.best_ips > 0.0: o.append(k)
	return o
func rebirth() -> bool:
	if not can_rebirth(): return false
	s.rebirths += 1
	s.cash = Economy.start_cash(s.rebirths)
	s.floors.clear()
	s.floors.append(GameState.Floor.new())
	floors.live.clear()
	broskis.recalc()
	out.append({"type": "rebirth", "rebirths": s.rebirths, "xp": 200})
	return true
