extends Control
## Section 6 in grey: money banner, three tickets, the tower, the fuse, five tabs. Shows what Sim reports and passes touches back.
const TOP := 474.0
const LOW := 360.0              # fuse and tabs
const TABS: Array = [["crates", "CRATES", "crates"], ["pass", "PASS", "level"], ["play", "PLAY", ""], ["rebirth", "REBIRTH", "rebirth"], ["stuff", "STUFF", ""]]
var tower := Tower.new()
var pages := Pages.new()
var money: Label
var rate: Label
var badge: ColorRect
var badge_text: Label
var people: Button
var people_text: Label
var tickets: Array = []         # [box, text, bar]
var base: Control
var fuse: Control
var fuse_fill: ColorRect
var cracker: Button
var mode: Button
var tabs := {}
var dots := {}
var feed: Label
var feed_box: ColorRect
var event_box: ColorRect
var event_text: Label
var event_buttons: Array[Button] = []
var stage_box: ColorRect
var stage_text: Label
var pop: Button
var pop_title: Label
var pop_text: Label
var _stage_for := 0.0
var _feed_for := 0.0
var _shown := 0.0

func _ready() -> void:
	Game.begin()
	set_anchors_preset(Control.PRESET_FULL_RECT)
	RenderingServer.set_default_clear_color(UI.INK)
	add_child(tower)
	tower.pick_slot.connect(func(n: int, slot: int) -> void:
		pages.pick = [n, slot]
		go("crew"))
	_banner()
	_low()
	_over_tower()
	pages.position = Vector2(0, 300)
	add_child(pages)
	pages.popup.connect(show_pop)
	_stage()
	get_viewport().size_changed.connect(_layout)
	_layout()
	_shown = Game.sim.s.cash
	tower.pos = tower.top_pos()
	go(Game.args.get("tab", "play"))
	if Game.away.get("cash", 0.0) > 0.0 and Game.away.secs > 60.0:
		show_pop("While you were gone", "%s\n\nin %s. The broskis kept selling." % [Economy.short(Game.away.cash), UI.clock(minf(Game.away.secs, Economy.OFFLINE_CAP))])
	if Game.args.has("odds"): show_pop(Crates.NAMES[Game.args.odds], Pages.odds_text(Game.args.odds))
	if Game.args.has("event"): Game.sim.director.force_event(Game.args.event)

func _layout() -> void:
	var h := get_viewport_rect().size.y
	tower.position = Vector2(0, TOP)
	tower.size = Vector2(1080, h - TOP - LOW)
	base.position.y = h - LOW
	pages.size = Vector2(1080, h - 300.0 - 260.0)
	feed_box.position.y = h - LOW - 84.0
	stage_box.position.y = h * 0.5 - 190.0
func _banner() -> void:
	UI.box(self, Rect2(0, 0, 1080, TOP), UI.MID)
	UI.box(self, Rect2(24, 96, 1032, 190))
	money = UI.text(self, Rect2(190, 104, 680, 110), 82, "", UI.big)
	rate = UI.text(self, Rect2(190, 212, 680, 56), 34)
	badge = UI.box(self, Rect2(36, 108, 146, 166), UI.DARK)
	badge_text = UI.text(badge, Rect2(0, 0, 146, 166), 40, "", UI.big, UI.HOT)
	people = UI.button(self, Rect2(884, 108, 160, 166), 30, "", func() -> void: go("play" if pages.page == "crew" else "crew"), UI.DIM)
	people_text = UI.text(people, Rect2(0, 0, 160, 166), 27, "", UI.big)
	for i in 3:
		var b := UI.box(self, Rect2(24 + i * 350, 316, 332, 146))
		tickets.append([b, UI.text(b, Rect2(10, 6, 312, 100), 29, "", UI.big), UI.box(b, Rect2(16, 116, 0, 16), UI.INK)])
func _low() -> void:
	base = Control.new()
	base.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(base)
	UI.box(base, Rect2(0, 0, 1080, LOW), UI.MID)
	fuse = Control.new()
	fuse.mouse_filter = Control.MOUSE_FILTER_IGNORE
	base.add_child(fuse)
	UI.box(fuse, Rect2(258, 28, 620, 40), UI.INK)
	fuse_fill = UI.box(fuse, Rect2(262, 32, 0, 32), UI.HOT)
	cracker = UI.button(fuse, Rect2(890, 8, 166, 80), 30, "FUSE", func() -> void: Game.sim.director.light(), UI.HOT)
	for i in 5:
		var q: Array = TABS[i]
		var r := Rect2(16 + i * 212, 130, 200, 200) if i != 2 else Rect2(436, 104, 208, 236)
		tabs[q[0]] = UI.button(base, r, 30 if i != 2 else 40, q[1], go.bind(q[0]))
		dots[q[0]] = UI.box(tabs[q[0]], Rect2(r.size.x - 40, 8, 32, 32), Color("#d02030"))
func _over_tower() -> void:
	mode = UI.button(base, Rect2(16, 8, 226, 80), 32, "", func() -> void:
		var s := Game.sim.s
		s.buy_mode = Floors.MODES[(Floors.MODES.find(s.buy_mode) + 1) % 4])
	feed_box = UI.box(self, Rect2(0, 0, 1080, 76), UI.INK)
	feed = UI.text(feed_box, Rect2(16, 0, 1048, 76), 32, "", null, UI.HOT)
	event_box = UI.box(self, Rect2(40, TOP + 24, 1000, 400), UI.INK)
	event_text = UI.text(event_box, Rect2(20, 10, 960, 230), 36, "", null, UI.HOT)
	for i in 3:
		event_buttons.append(UI.button(event_box, Rect2(20 + i * 324, 250, 312, 130), 30, "", _answer.bind(i), UI.HOT))
func _stage() -> void:
	stage_box = UI.box(self, Rect2(60, 0, 960, 380), UI.HOT)
	stage_text = UI.text(stage_box, Rect2(20, 10, 920, 360), 66, "", UI.big)
	pop = UI.button(self, Rect2(60, 520, 960, 1300), 10, "", func() -> void: pop.visible = false, UI.HOT)
	pop_title = UI.text(pop, Rect2(30, 30, 900, 120), 58, "", UI.big)
	pop_text = UI.text(pop, Rect2(40, 160, 880, 1040), 38)
	UI.text(pop, Rect2(30, 1210, 900, 70), 28, "tap to close")
	pop.visible = false

func go(tab: String) -> void:
	if tab != "crew": pages.pick = []
	pages._sure = false
	pages._reset = 0
	pages.open(tab)
func show_pop(title: String, body: String) -> void:
	pop_title.text = title
	pop_text.text = body
	pop.visible = true
func _answer(i: int) -> void:
	var e := Game.sim.director.event
	if e.is_empty(): return
	Game.sim.director.answer(event_buttons[i].get_meta("what", ""))

func _process(dt: float) -> void:
	for m in Game.step(dt): _hear(m)
	var sim := Game.sim
	var s := sim.s
	_shown = s.cash if absf(s.cash - _shown) < s.cash * 0.001 else lerpf(_shown, s.cash, minf(1.0, dt * 12.0))
	money.text = Economy.short(_shown)
	rate.text = "%s a second" % Economy.short(sim.floors.total_ips())
	badge.visible = sim.director.has("level")
	badge_text.text = "LV\n%d" % s.level
	people.visible = sim.director.has("crates")
	people_text.text = "%d/60\nbroskis" % s.broskis.size()
	for i in 3:
		var g: Dictionary = s.goals[i]
		tickets[i][0].visible = not g.is_empty()
		if g.is_empty(): continue
		tickets[i][1].text = g.text
		tickets[i][2].size.x = 300.0 * clampf(g.have / float(g.need), 0.0, 1.0)
	fuse.visible = sim.director.has("fuse")
	var hype := sim.director.hype_left
	fuse_fill.size.x = 612.0 * (hype / Director.HYPE if hype > 0.0 else s.fuse / Director.FUSE_FULL)
	cracker.text = "x3 %d" % ceili(hype) if hype > 0.0 else "LIGHT IT" if s.fuse >= Director.FUSE_FULL else "FUSE"
	cracker.disabled = s.fuse < Director.FUSE_FULL or hype > 0.0
	mode.text = "BUY %s" % s.buy_mode.to_upper()
	for q: Array in TABS:
		tabs[q[0]].visible = q[2] == "" or sim.director.has(q[2])
		tabs[q[0]].modulate = Color.WHITE if pages.page == q[0] else Color(0.8, 0.8, 0.8)
	dots.crates.visible = sim.next_crate() != ""
	dots.pass.visible = sim.progress.claimable() > 0
	dots.play.visible = false
	dots.rebirth.visible = sim.progress.can_rebirth()
	dots.stuff.visible = false
	tower.refresh(dt)
	pages.refresh(dt)
	_event()
	_stage_for -= dt
	stage_box.visible = _stage_for > 0.0
	_feed_for -= dt
	feed_box.visible = _feed_for > 0.0 and not pages.visible

func _event() -> void:
	var e := Game.sim.director.event
	event_box.visible = not e.is_empty() and not pages.visible
	if not event_box.visible: return
	var d := Data.entry("events", e.id)
	event_text.text = "%s   %d\n%s" % [d.title, ceili(e.left), d.rule]
	var tapping: bool = e.id in ["power_cut", "resign"]
	for i in 3:
		var b := event_buttons[i]
		var what := ""
		if tapping and i == 0: b.text = "TAP  %d / %d" % [e.have, e.need]
		elif not tapping and i < e.options.size():
			what = e.options[i]
			b.text = Data.broski(what).name if e.id in ["viral", "inspector"] else "PUDDLE" if e.id == "spill" else what.to_upper()
		b.visible = tapping and i == 0 or what != ""
		b.set_meta("what", what)

func _say(t: String) -> void:
	feed.text = t
	_feed_for = 2.5
func _hear(m: Dictionary) -> void:
	match m.type:
		"stage":
			var t := ""
			match m.id:
				"slam": t = "x2 %s\n%s LV %d" % ["SPEED" if m.what == "speed" else "MONEY", Data.phone(m.floor).name, m.lv]
				"phone": t = "PHONE %d\n%s\n%s" % [m.floor, m.name, m.tag]
				"level": t = "LEVEL %d%s" % [m.level, "\n+%s crate" % Crates.NAMES[m.crate] if m.crate != "" else ""]
				"jackpot": t = "JACKPOT x10\n%s" % Economy.short(m.cash)
				"hype": t = "HYPE\nEVERYTHING x3"
			if t != "":
				stage_text.text = t
				_stage_for = m.dur
		"toy": _say(m.text)
		"away_more":
			if m.secs > 60.0: _say("More from while you were gone: +%s" % Economy.short(m.cash))
		"headline": tower.headline(m.text)
		"chatter": tower.say(m.floor, Data.broski(m.id).name.get_slice(" ", 0), m.line)
		"hint": tower.hint = {"at": m.at, "floor": m.floor, "left": 4.0}
		"goal_done": _say("Done. +%s" % Economy.short(m.cash))
		"walkin_caught": _say("%s  %s" % [Data.entry("walkins", m.id).name, "+" + Economy.short(m.cash) if m.cash > 0.0 else {"influencer": "Phone %d x2 for 20 s" % m.floor, "cart": "+25 on the fuse"}.get(m.id, "")])
		"walkin_gone":
			if m.note != "": _say(m.note)
		"event_done":
			if m.cash > 0.0: _say("%s  +%s" % [Data.entry("events", m.id).title, Economy.short(m.cash)])
			elif m.has("boost"): _say("Phone %d x%d" % [m.floor, m.boost])
