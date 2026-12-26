class_name UI
## Plain grey boxes and text for Phase 1. Phase 2 replaces the look, the layout stays.
const DARK := Color("#232323")
const MID := Color("#4a4a4a")
const BOX := Color("#d6d6d6")
const DIM := Color("#8c8c8c")
const HOT := Color("#ffffff")
const INK := Color("#141414")
static var big: FontFile = load("res://fonts/bowlby.woff2")
static var small: FontFile = load("res://fonts/grandstander.woff2")

static func box(par: Node, r: Rect2, col := BOX) -> ColorRect:
	var b := ColorRect.new()
	b.color = col
	b.position = r.position
	b.size = r.size
	b.mouse_filter = Control.MOUSE_FILTER_IGNORE
	par.add_child(b)
	return b
static func text(par: Node, r: Rect2, size: int, s := "", font: FontFile = null, col := INK, align := HORIZONTAL_ALIGNMENT_CENTER) -> Label:
	var l := Label.new()
	l.text = s
	l.add_theme_font_override("font", font if font else small)
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.horizontal_alignment = align
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	if r.size.y > size * 2.2: l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART      # else one line, never dropped for being a bit tall
	l.add_theme_constant_override("line_spacing", -size / 5 if font == big else 0)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	l.position = r.position
	l.size = r.size
	par.add_child(l)
	return l
## a box that calls f the moment it is touched
static func button(par: Node, r: Rect2, size: int, s: String, f: Callable, col := BOX) -> Button:
	var b := Button.new()
	b.text = s
	b.position = r.position
	b.size = r.size
	b.custom_minimum_size = r.size
	b.clip_text = true
	b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	b.focus_mode = Control.FOCUS_NONE
	b.add_theme_font_override("font", big)
	b.add_theme_font_size_override("font_size", size)
	for q: Array in [["normal", col], ["hover", col], ["pressed", HOT], ["disabled", DIM]]:
		var st := StyleBoxFlat.new()
		st.bg_color = q[1]
		st.set_corner_radius_all(6)
		b.add_theme_stylebox_override(q[0], st)
	for c: String in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]: b.add_theme_color_override(c, INK)
	b.add_theme_color_override("font_disabled_color", MID)
	b.pressed.connect(f)
	par.add_child(b)
	return b
static func clock(secs: float) -> String:
	var s := ceili(secs)
	if s >= 3600: return "%dh %02dm" % [s / 3600, s / 60 % 60]
	return "%d:%02d" % [s / 60, s % 60]
