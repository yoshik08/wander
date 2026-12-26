class_name Tower
extends Control
## The PLAY tab: Phone 1 at the bottom, newest on top, next one locked. Seven rows are reused while scrolling.
const FLOOR := 480.0
const SLAB := 130.0
class Row:
	var n := 0
	var root: Control
	var title: Label
	var phone: Label
	var crew: Array[Label] = []
	var boxes: Array[ColorRect] = []
	var lv: Label
	var next: Label
	var plus: Label
	var button: ColorRect
	var cost: Label
	var fill: ColorRect
	var sale: Label
	var bubble: Label
	var bubble_box: ColorRect
	var say_until := 0.0
	var mark: Label

signal pick_slot(n: int, slot: int)
var pos := 0.0
var rows: Array[Row] = []
var lock: ColorRect
var lock_text: Label
var strip: Label
var stranger: ColorRect
var stranger_text: Label
var hint := {}
var _strip_for := 0.0
var _down := Vector2.INF
var _drag := false
var _follow := true
var _t := 0.0

func _ready() -> void:
	clip_contents = true
	for i in 7: rows.append(_row())
	lock = UI.box(self, Rect2(0, 0, 1080, SLAB), Color("#0c0c0c"))
	lock_text = UI.text(lock, Rect2(20, 0, 1040, SLAB), 40, "", UI.big, UI.HOT)
	strip = UI.text(lock, Rect2(20, 78, 1040, 48), 28, "", null, UI.BOX)
	stranger = UI.box(self, Rect2(0, 0, 230, 200), UI.HOT)
	stranger_text = UI.text(stranger, Rect2(6, 6, 218, 188), 30)
func _row() -> Row:
	var r := Row.new()
	r.root = Control.new()
	r.root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(r.root)
	UI.box(r.root, Rect2(0, 0, 1080, 404), UI.MID)
	r.title = UI.text(r.root, Rect2(24, 8, 830, 56), 34, "", UI.big, UI.HOT, HORIZONTAL_ALIGNMENT_LEFT)
	UI.box(r.root, Rect2(16, 84, 200, 306), UI.DIM)
	r.phone = UI.text(r.root, Rect2(20, 90, 192, 294), 26)
	for i in 3:
		r.boxes.append(UI.box(r.root, Rect2(232 + i * 206, 84, 194, 306)))
		r.crew.append(UI.text(r.root, Rect2(236 + i * 206, 90, 186, 294), 27))
	UI.box(r.root, Rect2(858, 74, 208, 156))
	r.lv = UI.text(r.root, Rect2(862, 80, 200, 56), 38, "", UI.big)
	r.next = UI.text(r.root, Rect2(862, 134, 200, 44), 24)
	r.plus = UI.text(r.root, Rect2(862, 178, 200, 44), 24)
	r.button = UI.box(r.root, Rect2(858, 238, 208, 152))
	UI.text(r.button, Rect2(4, 8, 200, 48), 30, "UPGRADE", UI.big)
	r.cost = UI.text(r.button, Rect2(4, 58, 200, 86), 30)
	UI.box(r.root, Rect2(0, 404, 1080, 76), UI.DARK)
	r.fill = UI.box(r.root, Rect2(0, 408, 0, 62), UI.DIM)
	r.sale = UI.text(r.root, Rect2(0, 408, 1080, 62), 28, "", UI.big, UI.HOT)
	r.bubble_box = UI.box(r.root, Rect2(232, 16, 610, 88), UI.HOT)
	r.bubble = UI.text(r.root, Rect2(244, 18, 586, 84), 28)
	r.mark = UI.text(r.root, Rect2(16, 84, 826, 306), 60, "", UI.big, UI.HOT)
	return r

func top_pos() -> float: return maxf(0.0, Game.sim.floors.top() * FLOOR + SLAB - size.y)
func floor_y(n: int) -> float: return size.y - n * FLOOR + pos
func jump(n: int) -> void:
	_follow = n >= Game.sim.floors.top()
	pos = clampf((n + 1) * FLOOR - size.y, 0.0, top_pos())

func refresh(dt: float) -> void:
	var sim := Game.sim
	var f := sim.floors
	_t += dt
	if _follow: pos = move_toward(pos, top_pos(), dt * 3000.0)
	pos = clampf(pos, 0.0, top_pos())
	var low := maxi(1, floori(pos / FLOOR) + 1)
	sim.director.view = Vector2i(low, mini(f.top(), ceili((pos + size.y) / FLOOR)))
	for i in rows.size():
		var n := low + i
		var r := rows[n % rows.size()]
		r.root.visible = n <= f.top()
		if r.root.visible: _show(r, n)
	var y := floor_y(f.top()) - SLAB
	lock.visible = f.top() < Economy.PHONES
	lock.position.y = y
	lock.color = Color("#0c0c0c") if f.unlock_cost() > sim.s.cash else Color("#5e5e5e")
	if hint.get("at", "") == "unlock" and _blink(): lock.color = UI.DIM
	lock_text.text = "%d  ???   %s" % [f.top() + 1, Economy.short(f.unlock_cost()) if lock.visible else ""]
	_strip_for -= dt
	strip.visible = _strip_for > 0.0
	lock_text.size.y = 84.0 if strip.visible else SLAB
	var w := sim.director.walkin
	stranger.visible = not w.is_empty()
	if stranger.visible:
		var d: float = Director.CROSS[w.id]
		stranger.position = Vector2(lerpf(-200.0, 1050.0, 1.0 - w.left / d), clampf(floor_y(w.floor) + 190.0, 60.0, size.y - 210.0))
		stranger_text.text = "%s\n%s" % [Data.entry("walkins", w.id).name, "TAP x%d" % w.need if w.need > 1 else "TAP"]
	if not hint.is_empty():
		hint.left -= dt
		if hint.left <= 0.0: hint = {}
func _blink() -> bool: return fmod(_t, 0.4) < 0.2
func _show(r: Row, n: int) -> void:
	var sim := Game.sim
	var f := sim.floors
	var st := sim.s.floors[n - 1]
	r.root.position.y = floor_y(n)
	if r.n != n:
		r.n = n
		r.say_until = 0.0
		var p := Data.phone(n)
		r.title.text = "%d  %s" % [n, p.name.to_upper()]
		r.phone.text = p.tag
	var open := Economy.slots(st.lv)
	for i in 3:
		r.boxes[i].color = UI.BOX if i < open else UI.DARK
		r.crew[i].add_theme_color_override("font_color", UI.INK if i < open else UI.DIM)
		var id := st.crew[i]
		if id != "":
			var b := Data.broski(id)
			r.crew[i].text = "%s\n\n%s %d*\n%s" % [b.name, b.tier, sim.broskis.stars(id), b.perk]
		else: r.crew[i].text = "+" if i < open else "LV %d" % [25, 25, 50][i]
	r.lv.text = "LV %d" % st.lv
	r.next.text = "next x2 at %d" % Economy.next_milestone(st.lv)
	var k := f.amount(n)
	r.plus.text = "+%d levels" % k if k > 1 else "+1 level"
	r.cost.text = Economy.short(f.upgrade_cost(n, k))
	r.button.color = UI.HOT if f.can_buy(n, k) else UI.DIM
	if hint.get("at", "") == "upgrade" and hint.floor == n and _blink(): r.button.color = UI.MID
	r.fill.size.x = 1080.0 if f.is_fast(n) else 1080.0 * st.p
	var m := f.boost(n)
	r.sale.text = "%s a sale%s" % [Economy.short(f.sale(n) * m), "   x%d" % roundi(m) if m > 1.0 else ""]
	r.bubble.visible = r.say_until > _t
	r.bubble_box.visible = r.bubble.visible
	var e := sim.director.event
	r.mark.text = ""
	if e.get("floor", 0) == n: r.mark.text = "TAP HERE\n%d / %d" % [e.have, e.need] if e.id == "group_order" else "capybara asleep\nzzz"
	elif hint.get("at", "") == "floor" and hint.floor == n and _blink(): r.mark.text = "TAP"

func say(n: int, who: String, line: String) -> void:
	for r in rows:
		if r.n == n and r.root.visible:
			r.bubble.text = "%s: %s" % [who, line]
			r.say_until = _t + 2.6
func headline(t: String) -> void:
	strip.text = t
	_strip_for = 7.0

## Buying happens on the way down, the same frame. Everything else waits to see if the finger scrolls
func _gui_input(ev: InputEvent) -> void:
	if ev is InputEventMouseButton:
		if ev.button_index == MOUSE_BUTTON_WHEEL_UP and ev.pressed: _scroll(120.0)
		elif ev.button_index == MOUSE_BUTTON_WHEEL_DOWN and ev.pressed: _scroll(-120.0)
		elif ev.button_index == MOUSE_BUTTON_LEFT:
			if ev.pressed:
				_down = ev.position
				_drag = false
				if _press(ev.position): _down = Vector2.INF
			elif _down != Vector2.INF:
				if not _drag: _release(_down)
				_down = Vector2.INF
	elif ev is InputEventMouseMotion and _down != Vector2.INF:
		if _drag or absf(ev.position.y - _down.y) > 24.0:
			_drag = true
			_scroll(ev.relative.y)
func _scroll(d: float) -> void:
	pos = clampf(pos + d, 0.0, top_pos())
	_follow = pos >= top_pos() - 60.0
func _at(p: Vector2) -> int:
	var n := ceili((size.y + pos - p.y) / FLOOR)
	return n if n >= 1 and n <= Game.sim.floors.top() else 0
func _press(p: Vector2) -> bool:
	var sim := Game.sim
	if stranger.visible and Rect2(stranger.position, stranger.size).grow(30.0).has_point(p):
		sim.director.catch_walkin()
		return true
	var n := _at(p)
	if n > 0 and p.x > 850.0 and p.y - floor_y(n) > 230.0 and p.y - floor_y(n) < 400.0:
		sim.upgrade(n)
		return true
	return false
func _release(p: Vector2) -> void:
	var sim := Game.sim
	if lock.visible and Rect2(lock.position, lock.size).has_point(p):
		sim.unlock()
		return
	var n := _at(p)
	if n == 0: return
	var slot := floori((p.x - 232.0) / 206.0)
	if slot >= 0 and slot < Economy.slots(sim.floors.lv(n)) and p.x < 850.0 and p.y - floor_y(n) > 84.0 and p.y - floor_y(n) < 390.0:
		var id := sim.s.floors[n - 1].crew[slot]
		if id == "":
			pick_slot.emit(n, slot)
			return
		sim.poke(id)
	sim.tap(n)
