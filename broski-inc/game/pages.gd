class_name Pages
extends Control
## The four tabs that are not the tower, plus the broski list. Each page is a scrolling column of rows.
const W := 1032.0
var page := ""
var pick := []                       # [floor, slot] while choosing a broski for an empty spot
var _scroll := ScrollContainer.new()
var _col: VBoxContainer
var _live: Array = []                # [control, callable] pairs, asked for fresh text four times a second
var _in := 0.0
signal popup(title: String, body: String)

func _ready() -> void:
	UI.box(self, Rect2(Vector2.ZERO, size), UI.DARK).set_anchors_preset(Control.PRESET_FULL_RECT)
	_scroll.set_anchors_preset(Control.PRESET_FULL_RECT)
	_scroll.offset_left = 24.0
	_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	add_child(_scroll)
func open(p: String) -> void:
	page = p
	visible = p != "play"
	if visible: build()
func build(keep := false) -> void:
	var at := _scroll.scroll_vertical if keep else 0
	if _col != null:
		_scroll.remove_child(_col)
		_col.queue_free()
	_col = VBoxContainer.new()
	_col.add_theme_constant_override("separation", 14)
	_scroll.add_child(_col)
	_live.clear()
	call("_" + page)
	_refresh()
	if keep: _scroll.set_deferred("scroll_vertical", at)
func refresh(dt: float) -> void:
	if not visible: return
	_in -= dt
	if _in > 0.0: return
	_in = 0.25
	_refresh()
func _refresh() -> void:
	for q: Array in _live:
		var v: Variant = q[1].call()
		if v is bool: q[0].disabled = not v
		elif q[0].text != v: q[0].text = v

# ---------- pieces
func _head(t: String, size := 46) -> void:
	UI.text(_bare(76.0), Rect2(8, 0, W - 16, 76), size, t, UI.big, UI.HOT, HORIZONTAL_ALIGNMENT_LEFT)
func _bare(h: float) -> Control:
	var c := Control.new()
	c.custom_minimum_size = Vector2(W, h)
	c.mouse_filter = Control.MOUSE_FILTER_PASS
	_col.add_child(c)
	return c
## a grey row: a title and a line under it on the left, buttons [text or callable, action, enabled] on the right
func _row(title: Variant, under: Variant, buttons: Array = [], h := 132.0) -> void:
	var c := _bare(h)
	UI.box(c, Rect2(0, 0, W, h))
	var w := W - 40.0 - 232.0 * buttons.size()
	_text(c, Rect2(20, 8, w, 58), 34, title, UI.big)
	_text(c, Rect2(20, 64, w, h - 72), 27, under, UI.small)
	for i in buttons.size():
		var q: Array = buttons[i]
		var b := UI.button(c, Rect2(W - 226.0 * (buttons.size() - i), 14, 212, h - 28), 28, q[0] if q[0] is String else q[0].call(), _then(q[1]), UI.HOT)
		b.mouse_filter = Control.MOUSE_FILTER_PASS
		if q[0] is Callable: _live.append([b, q[0]])
		if q.size() > 2: _live.append([b, q[2]])
func _text(par: Control, r: Rect2, size: int, t: Variant, font: FontFile) -> void:
	var l := UI.text(par, r, size, t if t is String else t.call(), font, UI.INK, HORIZONTAL_ALIGNMENT_LEFT)
	if t is Callable: _live.append([l, t])
func _then(f: Callable) -> Callable:
	return func() -> void:
		f.call()
		build(true)

# ---------- CRATES
func _crates() -> void:
	var sim := Game.sim
	_head("CRATES")
	if sim.s.gift: _row("Gift crate", "Marked: OPEN ME FIRST", [["OPEN", _open.bind("gift")]])
	for k in Crates.ORDER:
		if not (k in Crates.FREE) and sim.s.crates.get(k, 0) == 0 and k != "mythical" and not sim.director.has("shop"): continue
		var under := func() -> String:
			var n: int = sim.s.crates.get(k, 0)
			var t := count(Economy.CRATES[k].cards, "card")
			if n > 0: t += "   %d waiting" % n
			if k in Crates.FREE: t += "   free now" if sim.crates.ready(k, sim.now) else "   free in %s" % UI.clock(sim.crates.wait_left(k, sim.now))
			return t
		var can := func() -> bool: return not sim.s.gift and (sim.s.crates.get(k, 0) > 0 or sim.crates.ready(k, sim.now))
		var buttons := [["ODDS", func() -> void: popup.emit(Crates.NAMES[k], odds_text(k))], ["OPEN", _open.bind(k), can]]
		_row(Crates.NAMES[k], under, buttons)
		if k == "ethereal": _row("Ethereal odds", odds_line(k))
	_row("Mythical for one ad", func() -> String: return "%d left today" % sim.crates.ads_left(sim.day),
		[["WATCH", func() -> void: sim.crates.ad_watched(sim.day), func() -> bool: return sim.crates.ads_left(sim.day) > 0]])
	if not sim.director.has("shop"): return
	_head("CASH SHOP")
	for q: Array in [["mythical", "Mythical crate"], ["divine", "Divine crate"], ["ethereal", "Ethereal crate"], ["hire_S", "Pick an S broski"], ["hire_SSS", "Pick an SSS broski"], ["battle_pass", "Battle pass, this month"]]:
		var item: String = q[0]
		var afford := func() -> bool: return sim.crates.price(item, sim.day) <= sim.s.cash and not (item == "battle_pass" and sim.s.battle.premium)
		_row(q[1], func() -> String: return "%s, up 25%% per buy until midnight" % Economy.short(sim.crates.price(item, sim.day)), [["BUY", _buy.bind(item), afford]])
func _open(k: String) -> void:
	var r := Game.sim.open(k)
	if r.is_empty(): return
	var t := ""
	for c: Dictionary in r.cards:
		t += "%s  %s  %s\n" % [c.tier, Data.broski(c.id).name, "NEW" if c.new else "%d stars!" % c.stars if c.star_up else "x%d" % c.copies]
	popup.emit(Crates.NAMES.get(k, "Gift crate"), t + "\n+%s" % Economy.short(r.cash))
func _buy(item: String) -> void:
	var sim := Game.sim
	if item == "battle_pass": sim.buy_pass()
	elif item.begins_with("hire_"):
		page = "hire_s" if item == "hire_S" else "hire_sss"
	else: sim.crates.buy_crate(item, sim.day)
func _hire_s() -> void: _hire("S")
func _hire_sss() -> void: _hire("SSS")
func _hire(tier: String) -> void:
	var sim := Game.sim
	_row("Pick one", "Tier %s" % tier, [["BACK", func() -> void: page = "crates"]])
	for id in Data.tier_ids(tier):
		var b := Data.broski(id)
		_row(b.name, "%s   you have %d" % [perk_text(id, 1), sim.broskis.copies(id)], [["HIRE", func() -> void:
			if not sim.crates.hire(id, sim.day).is_empty(): page = "crates"]])
static func count(n: int, what: String) -> String: return "%d %s%s" % [n, what, "" if n == 1 else "s"]
static func odds_line(k: String) -> String:
	var o := Game.sim.crates.odds(k)
	var t: Array = []
	for i in 6:
		if o.odds[i] > 0.0: t.append("%s %s%%" % [Economy.TIERS[i], String.num(o.odds[i], 2).trim_suffix(".0")])
	return "   ".join(t)
static func odds_text(k: String) -> String:
	var o := Game.sim.crates.odds(k)
	return "%s. Each card:\n\n%s\n\n%s" % [count(o.cards, "card"), odds_line(k).replace("   ", "\n"), "%s%% chance of one extra card" % String.num(o.extra * 100.0, 2).trim_suffix(".0") if o.extra > 0.0 else ""]

# ---------- PASS
func _pass() -> void:
	var sim := Game.sim
	var p := sim.progress
	var d := Progress.season(sim.now + sim.zone)
	_head(d.name.to_upper())
	if not d.active: _row("Next up in %s" % d.next_month, d.next)
	_row(func() -> String: return "Tier %d of 30" % p.tier(), func() -> String: return "%d / 100 points    day %d of %d    %s" % [sim.s.battle.points % 100, d.day, d.last, "premium" if sim.s.battle.premium else "free pass"])
	for m: Dictionary in sim.s.battle.missions:
		_row(m.text, func() -> String: return "%d / %d    +40 points%s" % [m.have, m.need, "    done" if m.have >= m.need else ""], [], 112.0)
	for t in range(1, 31):
		var c := _bare(110.0)
		UI.text(c, Rect2(0, 0, 90, 110), 38, str(t), UI.big, UI.HOT)
		for i in 2:
			var prem := i == 1
			var got: bool = t in sim.s.battle["paid" if prem else "free"]
			var b := UI.button(c, Rect2(100 + i * 470, 0, 456, 110), 27, "%s%s%s" % ["PREMIUM  " if prem else "", reward_text(Progress.reward(t, prem)), "\nTAKEN" if got else ""],
				_then(func() -> void: p.claim(t, prem)), UI.HOT if p.can_claim(t, prem) else UI.BOX)
			b.mouse_filter = Control.MOUSE_FILTER_PASS
			b.disabled = not p.can_claim(t, prem)
static func reward_text(r: Dictionary) -> String:
	if r.has("crate"): return "%s crate" % Crates.NAMES[r.crate]
	return "10 minutes of cash" if r.has("minutes") else "Season outfit"

# ---------- REBIRTH
var _sure := false
func _rebirth() -> void:
	var sim := Game.sim
	var r := sim.s.rebirths
	_head("REBIRTH")
	_row("Rebirths: %d" % r, "Income x%d now, x%d after the next one. Prices rise x1.8." % [Economy.income_mult(r), Economy.income_mult(r + 1)])
	_row(func() -> String: return "Phone %d of 100" % sim.floors.top(), "Sell all 100 phones, then do it again.")
	_row("You keep", "Broskis, stars, crates, timers, level, pass, profile.")
	_row("You lose", "Cash, floors, upgrades.")
	var warn := sim.progress.rebirth_warning(sim.day)
	if sim.progress.can_rebirth() and not warn.is_empty(): _row("Wait, you can still buy", ", ".join(warn).replace("_", " "))
	_row("Do it again", "The board is waiting." if sim.progress.can_rebirth() else "Not before Phone 100.",
		[["SURE?" if _sure else "REBIRTH", func() -> void:
			if _sure: sim.rebirth()
			_sure = not _sure, func() -> bool: return sim.progress.can_rebirth()]])

# ---------- STUFF
var _reset := 0
func _stuff() -> void:
	var sim := Game.sim
	_head("STUFF")
	_row(sim.s.profile.name, "Level %d   Phone %d   %d broskis   %d rebirths" % [sim.s.level, sim.s.top_ever, sim.s.broskis.size(), sim.s.rebirths])
	for k: String in ["sound", "music", "haptics"]:
		_row(k.capitalize(), "", [["ON" if sim.s.settings[k] else "OFF", func() -> void: sim.s.settings[k] = not sim.s.settings[k]]], 100.0)
	_row("Odds", "Every crate, every number", [["SHOW", func() -> void:
		popup.emit("Odds", "\n".join(Crates.ORDER.map(func(k: String) -> String: return "%s\n%s" % [Crates.NAMES[k], odds_line(k)])))]])
	_row("Start over", ["Deletes everything.", "Really everything?", "Last chance. Gary will forget you."][_reset],
		[["RESET", func() -> void:
			_reset += 1
			if _reset > 2:
				_reset = 0
				Game.reset()]])

# ---------- the broski list
func _crew() -> void:
	var sim := Game.sim
	var b := sim.broskis
	_head("BROSKIS  %d / 60" % sim.s.broskis.size())
	if pick.is_empty(): _row("AUTO", "Best broskis on the top earners", [["AUTO", func() -> void: b.auto()]])
	else: _row("Phone %d, spot %d" % [pick[0], pick[1] + 1], "Who works here?", [["CANCEL", func() -> void: pick = []]])
	var ids: Array = sim.s.broskis.keys()
	ids.sort_custom(func(x: String, y: String) -> bool: return b.bonus(x) > b.bonus(y))
	for id: String in ids:
		var at := b.where(id)
		var under := "%s  x%d  %s\n%s" % [count(b.stars(id), "star"), b.copies(id), "works on Phone %d" % at if at > 0 else "on the bench", perk_text(id, b.copies(id))]
		var button := ["OUT", func() -> void: b.remove(id), func() -> bool: return b.where(id) > 0]
		if not pick.is_empty(): button = ["HERE", func() -> void:
			b.assign(id, pick[0], pick[1])
			pick = []]
		_row("%s  %s" % [Data.broski(id).tier, Data.broski(id).name], under, [button], 156.0)
static func perk_text(id: String, copies: int) -> String:
	var d := Data.broski(id)
	var v := Economy.broski_bonus(d.tier, copies) * 100.0
	var m := 1.0 + 0.25 * (Economy.star(maxi(1, copies)) - 1)
	var n := func(x: float) -> String: return String.num(x, 1).trim_suffix(".0")
	match d.perk:
		"price": return "floor earns +%s%%" % n.call(v)
		"speed": return "floor sells %s%% faster" % n.call(v)
		"duo": return "+%s%% here, +%s%% below" % [n.call(0.6 * v), n.call(0.4 * v)]
		"tower": return "+%s%% on every floor" % n.call(0.15 * v)
		"nap": return "+%s%% here, twice that offline" % n.call(0.5 * v)
		"cheap": return "upgrades here cost %s%% less" % n.call(100.0 * Broskis.CHEAP[d.tier] * m)
		"tap": return "taps here skip %s s" % n.call(1.0 + m)
		"xp": return "+%s%% level XP" % n.call(5.0 * m)
		"clock": return "free crates %s%% sooner" % n.call(5.0 * m)
	return "%s%% chance of an extra card per crate" % n.call(5.0 * m)
