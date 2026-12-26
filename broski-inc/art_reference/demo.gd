extends Node2D
## Art and motion reference. 14 seconds: idle on the beat, a poke, a pigeon drop, a milestone, hype mode.
const U := "res://art/ui/"
var disp: FontFile = load("res://fonts/bowlby.woff2")
var hand: FontFile = load("res://fonts/grandstander.woff2")
const INK := Color("#1D1420")
const PAPER := Color("#FFF1D6")
var t := 0.0
var cash := 8.42e15
var shown := 8.42e15
var fuse := 0.55
var hype_until := -1.0
var floors: Array = []
var bits: Array = []       # flying coins and confetti
var tickets: Array = []
var tabs: Array = []
var world := Node2D.new()
var ui := Node2D.new()
var shake := 0.0
var money: Label
var done: Dictionary = {}
var fuse_line: Line2D
var spark := Node2D.new()
var cracker: Sprite2D
var plate: ColorRect

func spr(n: String, at: Vector2, par: Node, center := false, s := 1.0) -> Sprite2D:
	var x := Sprite2D.new()
	x.texture = load(U + n + ".svg")
	x.centered = center
	x.position = at
	x.scale = Vector2.ONE * s
	par.add_child(x)
	return x

func txt(s: String, at: Vector2, size: int, par: Node, f: Font = null, col := INK, w := 0.0, al := HORIZONTAL_ALIGNMENT_CENTER) -> Label:
	var l := Label.new()
	l.text = s
	l.add_theme_font_override("font", f if f else disp)
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.horizontal_alignment = al
	l.position = at
	if w > 0.0: l.size.x = w
	par.add_child(l)
	return l

static func short(v: float) -> String:
	var u := ["", "K", "M", "B", "T", "aa", "ab", "ac"]
	var i := 0
	while v >= 1000.0 and i < 7:
		v /= 1000.0
		i += 1
	return "$" + ("%.2f" if v < 10.0 else "%.1f" if v < 100.0 else "%.0f") % v + u[i]

func _ready() -> void:
	seed(7)
	RenderingServer.set_default_clear_color(INK)
	add_child(world)
	var data := [
		[42, "SLOTH", "Opens apps by Thursday.", "room_amazon0", "p42", ["capy", "gloria", "nina"], 48, 5.8],
		[41, "BARK MODE", "Real wood. Real splinters.", "room_amazon1", "p41", ["gary", "rafa", "intern4"], 77, 3.1],
		[40, "PENALTY", "One shot to unlock.", "room_stadium", "p40", ["bruno", "rex", "wes"], 103, 1.4]]
	var y := 560.0
	for d: Array in data:
		var f := Node2D.new()
		f.position = Vector2(0, y)
		world.add_child(f)
		spr(d[3], Vector2.ZERO, f)
		var tag := txt("%d  %s" % [d[0], d[1]], Vector2(26, 10), 34, f, disp, PAPER, 0, HORIZONTAL_ALIGNMENT_LEFT)
		tag.add_theme_constant_override("outline_size", 14)
		tag.add_theme_color_override("font_outline_color", INK)
		if d[0] == 40: txt("GOOOL?", Vector2(306, 42), 46, f, disp, Color("#FFB21A"), 470)
		var ph := Rig.make("res://art/phones/" + d[4]).place(Vector2(8, 104))
		f.add_child(ph)
		var rs: Array = []
		var x := 226.0
		for b: String in d[5]:
			var holder := Node2D.new()
			holder.position = Vector2(x, 46)
			holder.scale = Vector2.ONE * 0.94
			f.add_child(holder)
			var r := Rig.make("res://art/broskis/" + b).place(Vector2(150, 390))
			for ch in r.get_children(): (ch as Node2D).position -= Vector2(150, 390)
			for k: String in r.home:
				if r.parts[k].get_parent() == r: r.home[k] -= Vector2(150, 390)
			holder.add_child(r)
			rs.append(r)
			x += 186.0
		var p := Node2D.new()
		p.position = Vector2(858, 74)
		f.add_child(p)
		spr("panel", Vector2.ZERO, p)
		var lv := txt("LV %d" % d[6], Vector2(8, 20), 38, p, disp, INK, 196)
		var nx := txt("next x2 at %d" % [50 if d[6] < 50 else (100 if d[6] < 100 else 200)], Vector2(8, 74), 23, p, hand, INK, 196)
		txt("+%s" % short(4.1e13 * d[7]), Vector2(8, 106), 23, p, hand, Color("#1E8A4C"), 196)
		var bt := Node2D.new()
		bt.position = Vector2(108, 222)
		p.add_child(bt)
		spr("btn", Vector2(-108, -68), bt)
		txt("UPGRADE", Vector2(-98, -50), 28, bt, disp, INK, 196)
		txt(short(3.3e13 * d[7]), Vector2(-98, -8), 30, bt, hand, INK, 196)
		spr("slab", Vector2(-16, 404), f)
		var clip := Control.new()
		clip.clip_contents = true
		clip.position = Vector2(-16, 404)
		clip.size = Vector2(500, 70)
		f.add_child(clip)
		spr("fill", Vector2.ZERO, clip)
		txt(short(2.6e14 / d[7]) + " a sale", Vector2(0, 413), 27, f, disp, INK, 1080)
		floors.append({n = f, phone = ph, rigs = rs, clip = clip, dur = d[7], pr = 0.3 * d[7], lv = lv, lvn = d[6], nx = nx, btn = bt, panel = p, y = y})
		y += 480.0
	# next phone, still locked, peeking over the top
	var lk := spr("lock", Vector2(32, 470), world)
	lk.z_index = 1
	var lt := txt("43  ???      %s" % short(9.9e15), Vector2(32, 492), 36, world, disp, Color("#FFB21A"), 1010)
	lt.z_index = 1
	_make_ui()
	spr("room_stadium", Vector2(0, 2000), world).modulate = Color("#6A6FA0")
	var bb := BackBufferCopy.new()
	bb.copy_mode = BackBufferCopy.COPY_MODE_VIEWPORT
	add_child(bb)
	plate = ColorRect.new()
	plate.size = Vector2(1080, 2400)
	var sh := Shader.new()
	sh.code = "shader_type canvas_item;uniform sampler2D s:hint_screen_texture,filter_linear;uniform vec2 o=vec2(0.0);void fragment(){vec4 c=texture(s,SCREEN_UV);c.r=texture(s,SCREEN_UV+o).r;c.b=texture(s,SCREEN_UV-o).b;COLOR=vec4(c.rgb,1.0);}"
	var m := ShaderMaterial.new()
	m.shader = sh
	plate.material = m
	add_child(plate)
	add_child(ui)

func _make_ui() -> void:
	ui.draw.connect(_draw_strings)
	var top := ColorRect.new()
	top.color = Color("#FF4F6D")
	top.size = Vector2(1080, 474)
	ui.add_child(top)
	spr("top", Vector2(24, 96), ui)
	money = txt("", Vector2(170, 112), 82, ui, disp, INK, 720)
	txt("$182T a second", Vector2(170, 214), 32, ui, hand, Color("#1E8A4C"), 720)
	var av := spr("badge", Vector2(100, 150), ui, true, 1.12)
	av.rotation = -0.12
	txt("LV", Vector2(30, 96), 24, ui, disp, PAPER, 140)
	txt("36", Vector2(30, 120), 52, ui, disp, PAPER, 140)
	spr("people", Vector2(888, 118), ui)
	txt("9/60", Vector2(892, 144), 36, ui, disp, INK, 150)
	txt("broskis", Vector2(892, 190), 24, ui, hand, INK, 150)
	var cord := Line2D.new()
	cord.width = 7
	cord.default_color = INK
	for i in 21: cord.add_point(Vector2(i * 54.0, 300.0 + 16.0 * sin(i / 20.0 * PI)))
	ui.add_child(cord)
	var g := [["Upgrade 42", "to LV 50", 0.92], ["Sell 25", "sloths", 0.4], ["Annoy Gary", "3 times", 0.66]]
	for i in 3:
		var n := Node2D.new()
		n.position = Vector2(186 + i * 354, 306)
		ui.add_child(n)
		var tk := spr("t%d" % i, Vector2(-167, 6), n)
		tk.scale = Vector2(1, 0.86)
		txt(g[i][0], Vector2(-150, 42), 30, n, disp, INK, 300)
		txt(g[i][1], Vector2(-150, 82), 28, n, hand, INK, 300)
		var bar := Line2D.new()
		bar.width = 16
		bar.default_color = INK
		bar.points = PackedVector2Array([Vector2(-120, 130), Vector2(120, 130)])
		n.add_child(bar)
		var b2 := Line2D.new()
		b2.width = 8
		b2.default_color = Color("#FF4F6D") if i != 0 else PAPER
		b2.points = PackedVector2Array([Vector2(-117, 130), Vector2(-117 + 234 * g[i][2], 130)])
		n.add_child(b2)
		spr("pin", Vector2(-90, -26), n)
		spr("pin", Vector2(66, -26), n)
		tickets.append({n = n, v = 0.0, a = 0.0})
	var base := ColorRect.new()
	base.color = Color("#FFB21A")
	base.position = Vector2(0, 2040)
	base.size = Vector2(1080, 360)
	ui.add_child(base)
	var rope := Line2D.new()
	rope.width = 20
	rope.default_color = INK
	ui.add_child(rope)
	fuse_line = Line2D.new()
	fuse_line.width = 11
	fuse_line.default_color = PAPER
	ui.add_child(fuse_line)
	var pts := PackedVector2Array()
	for i in 41: pts.append(Vector2(24 + i * 21.8, 2068 + 9 * sin(i * 0.8)))
	rope.points = pts
	fuse_line.points = pts
	cracker = spr("cracker", Vector2(974, 2050), ui, true, 1.05)
	ui.add_child(spark)
	for i in 5:
		var n := Node2D.new()
		n.position = Vector2([108, 300, 540, 780, 972][i], 2150 if i != 2 else 2112)
		ui.add_child(n)
		if i == 2:
			spr("tab_play", Vector2(-119, 0), n)
			spr("i_play", Vector2(0, 104), n, true, 1.0)
			txt("PLAY", Vector2(-110, 190), 36, n, disp, PAPER, 220)
		else:
			spr("tab", Vector2(-92, 0), n)
			spr(["i_crate", "i_pass", "", "i_rebirth", "i_gear"][i], Vector2(0, 84), n, true, 0.92)
			txt(["CRATES", "PASS", "", "REBIRTH", "STUFF"][i], Vector2(-90, 150), 25, n, disp, INK, 180)
		spr("pin", Vector2(-15, -28), n)
		tabs.append({n = n, a = 0.0, v = 0.0})
	spark.z_index = 5

func _draw_strings() -> void: pass

func coins(at: Vector2, n: int, pow := 1.0) -> void:
	for i in n:
		var s := spr("coin", at, self, true, randf_range(0.7, 1.05))
		bits.append({s = s, v = Vector2(randf_range(-420, 420), randf_range(-1050, -520)) * pow, t = 0.0, home = randf_range(0.35, 0.6), spin = randf_range(5, 13), coin = true, from = at})

func paper(at: Vector2, n: int) -> void:
	for i in n:
		var s := spr("c%d" % (i % 5), at, self, true, randf_range(0.9, 1.6))
		bits.append({s = s, v = Vector2(randf_range(-900, 900), randf_range(-1500, -300)), t = 0.0, home = 9.0, spin = randf_range(3, 11), coin = false, from = at})

func pop(s: String, at: Vector2, size: int, col := PAPER) -> void:
	var l := txt(s, at - Vector2(300, 40), size, self, disp, col, 600)
	l.add_theme_constant_override("outline_size", 20)
	l.add_theme_color_override("font_outline_color", INK)
	l.pivot_offset = Vector2(300, 40)
	l.scale = Vector2.ONE * 0.2
	var tw := create_tween()
	tw.tween_property(l, "scale", Vector2.ONE * 1.15, 0.09)
	tw.tween_property(l, "scale", Vector2.ONE, 0.07)
	tw.tween_property(l, "position:y", l.position.y - 120, 0.5).set_ease(Tween.EASE_OUT)
	tw.parallel().tween_property(l, "modulate:a", 0.0, 0.18).set_delay(0.34)
	tw.tween_callback(l.queue_free)

func slam(a: String, b: String, at: Vector2, hold: float) -> void:
	var n := Node2D.new()
	n.position = at
	n.z_index = 8
	add_child(n)
	spr("boom", Vector2.ZERO, n, true).scale = Vector2(1.75, 1.35)
	txt(a, Vector2(-400, -84), 88, n, disp, PAPER, 800).add_theme_constant_override("outline_size", 0)
	txt(b, Vector2(-400, 24), 36, n, disp, INK, 800)
	n.scale = Vector2.ONE * 3.2
	n.rotation = 0.5
	var tw := create_tween()
	tw.tween_property(n, "scale", Vector2(1.12, 0.88), 0.11).set_ease(Tween.EASE_IN)
	tw.parallel().tween_property(n, "rotation", -0.09, 0.11)
	tw.tween_callback(func() -> void: shake = 34.0)
	tw.tween_property(n, "scale", Vector2(0.96, 1.05), 0.08)
	tw.tween_property(n, "scale", Vector2.ONE, 0.08)
	tw.tween_interval(hold)
	tw.tween_property(n, "scale", Vector2(1.3, 0.0), 0.10)
	tw.tween_callback(n.queue_free)

func say(s: String, at: Vector2) -> void:
	var n := Node2D.new()
	n.position = at
	n.z_index = 6
	add_child(n)
	spr("bubble", Vector2(-150, -170), n)
	txt(s, Vector2(-120, -156), 40, n, hand, INK, 540).add_theme_constant_override("line_spacing", -6)
	n.scale = Vector2(0.1, 0.1)
	n.rotation = -0.2
	var tw := create_tween()
	tw.tween_property(n, "scale", Vector2(1.08, 1.12), 0.10)
	tw.parallel().tween_property(n, "rotation", 0.03, 0.10)
	tw.tween_property(n, "scale", Vector2.ONE, 0.08)
	tw.tween_interval(1.5)
	tw.tween_property(n, "scale", Vector2(1.1, 0.0), 0.08)
	tw.tween_callback(n.queue_free)

func press(n: Node2D) -> void:
	var tw := create_tween()
	tw.tween_property(n, "scale", Vector2(1.10, 0.80), 0.04)
	tw.tween_property(n, "scale", Vector2(0.95, 1.10), 0.06)
	tw.tween_property(n, "scale", Vector2.ONE, 0.06)

func finger(at: Vector2) -> void:
	var h := spr("hand", at + Vector2(90, 160), self, false, 1.25)
	h.z_index = 9
	var tw := create_tween()
	tw.tween_property(h, "position", at + Vector2(-50, -10), 0.16).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK)
	tw.tween_property(h, "scale", Vector2(1.1, 1.05), 0.05)
	tw.tween_property(h, "scale", Vector2(1.25, 1.25), 0.06)
	tw.tween_interval(0.25)
	tw.tween_property(h, "position", at + Vector2(160, 420), 0.2)
	tw.tween_callback(h.queue_free)

func _ev(k: String) -> void: print("EV %.3f %s" % [t, k])

func once(at: float, f: Callable) -> void:
	if t >= at and not done.has(at):
		done[at] = true
		f.call()

func _process(dt: float) -> void:
	t += dt
	var hy := t < hype_until
	var b0 := floori(Beat.pos * 4.0)
	Beat.tick(dt, hy)
	if floori(Beat.pos * 4.0) != b0: print("BT %.3f %d %.2f" % [t, floori(Beat.pos * 4.0), Beat.hype])
	_script()
	for f: Dictionary in floors:
		f.pr += dt * (3.0 if hy else 1.0)
		if f.pr >= f.dur:
			f.pr = 0.0
			var amt: float = 2.6e14 / 3.0 * (3.0 if hy else 1.0)
			cash += amt
			_ev("sale")
			var at := Vector2(150, f.y + 230)
			coins(at, 5 if not hy else 9)
			f.phone.poke()
			pop("+" + short(amt), at + Vector2(90, -40), 52, Color("#FFB21A"))
		f.clip.size.x = 1112.0 * f.pr / f.dur
		for r: Rig in f.rigs: r.cheer = Beat.hype
		f.n.scale = Vector2.ONE * (1.0 + 0.012 * Beat.hit() * Beat.hype)
	for i in range(bits.size() - 1, -1, -1):
		var b: Dictionary = bits[i]
		b.t += dt
		var s: Sprite2D = b.s
		s.z_index = 7
		if b.coin and b.t > b.home:       # coins get sucked into the balance
			var to := Vector2(540, 160)
			b.v = b.v.lerp((to - s.position) * 9.0, 0.22)
			if s.position.distance_to(to) < 90.0:
				money.set_meta("k", 1.0)
				s.queue_free()
				bits.remove_at(i)
				continue
		else:
			b.v.y += 2600.0 * dt
			if not b.coin: b.v *= 0.975
		s.position += b.v * dt
		s.rotation += b.spin * dt * 0.4
		s.scale.x = absf(s.scale.y) * cos(b.t * b.spin)
		if s.position.y > 2500.0:
			s.queue_free()
			bits.remove_at(i)
	shown = lerpf(shown, cash, 0.16)
	money.text = short(shown)
	var k: float = maxf(0.0, money.get_meta("k", 0.0) - dt * 7.0)
	money.set_meta("k", k)
	money.pivot_offset = Vector2(360, 50)
	money.scale = Vector2.ONE * (1.0 + 0.10 * k)
	fuse += dt * (0.075 if not hy else -0.19)
	fuse = clampf(fuse, 0.0, 1.0)
	var keep := int(40.0 * fuse)
	var all := (ui.get_child(ui.get_children().find(fuse_line) - 1) as Line2D).points
	fuse_line.points = all.slice(mini(keep, 39), 41)
	spark.position = all[mini(keep, 40)]
	spark.queue_redraw()
	if not spark.draw.is_connected(_spark): spark.draw.connect(_spark)
	cracker.rotation = 0.10 * sin(t * 34.0) * smoothstep(0.75, 1.0, fuse) + 0.04 * Beat.wave(2.0)
	cracker.scale = Vector2.ONE * (1.05 + 0.14 * Beat.hit() * fuse)
	for i in tickets.size() + tabs.size():     # everything on a string swings
		var q: Dictionary = tickets[i] if i < 3 else tabs[i - 3]
		var target := 0.018 * Beat.wave(4.0, i * 0.13) + 0.05 * Beat.hype * Beat.wave(1.0, i * 0.5)
		q.v += ((target - q.a) * 160.0 - q.v * 7.0) * dt
		q.a += q.v * dt
		q.n.rotation = q.a
	shake = maxf(0.0, shake - dt * 130.0)
	world.position = Vector2(randf_range(-1, 1), randf_range(-1, 1)) * shake
	var o := 0.0012 * Beat.hype + 0.0055 * Beat.hit(1.0, 2.0) * Beat.hype + shake * 0.0001
	(plate.material as ShaderMaterial).set_shader_parameter("o", Vector2(o, o * 0.35))

func _spark() -> void:
	for i in 9:
		var a := randf() * TAU
		var r := randf_range(12, 40)
		spark.draw_line(Vector2.ZERO, Vector2(cos(a), sin(a)) * r, Color("#FF4F6D") if i % 2 else INK, 7)
	spark.draw_circle(Vector2.ZERO, 11, PAPER)

func _script() -> void:
	once(1.6, func() -> void: finger(Vector2(380, 1240)))
	once(1.8, func() -> void:
		floors[1].rigs[0].poke()
		_ev("poke")
		tickets[2].v += 2.2
		say("oh my Tim Cooked,\nleave me alone", Vector2(395, 1150)))
	once(3.6, func() -> void:
		var p := Rig.make("res://art/phones/p63").place(Vector2(1080, 700))
		p.z_index = 7
		p.name = "Pigeon"
		add_child(p)
		var tw := create_tween()
		tw.tween_method(func(v: float) -> void:
			p.position.x = lerpf(1120, -320, v)
			p._base.y = 760 + 90 * sin(v * 7.0), 0.0, 1.0, 1.9)
		tw.tween_callback(p.queue_free))
	once(4.3, func() -> void: finger(Vector2(560, 860)))
	once(4.5, func() -> void:
		coins(Vector2(560, 860), 16, 1.1)
		_ev("tip")
		paper(Vector2(560, 860), 14)
		pop("PIGEON TIP!", Vector2(560, 780), 76, Color("#B7DB3B"))
		cash += 6e14)
	once(6.0, func() -> void: finger(Vector2(960, 860)))
	for i in 2:
		once(6.2 + i * 0.22, func() -> void:
			press(floors[0].btn)
			floors[0].lvn += 1
			floors[0].lv.text = "LV %d" % floors[0].lvn
			tickets[0].v += 1.5
			_ev("up")
			if floors[0].lvn == 50:
				_ev("slam")
				floors[0].nx.text = "next x2 at 100"
				slam("x2 SPEED", "SLOTH: LESS LATE", Vector2(540, 800), 0.75)
				paper(Vector2(540, 800), 46)
				for r: Rig in floors[0].rigs: r.poke())
	once(8.6, func() -> void: fuse = 0.985)
	once(8.9, func() -> void:
		hype_until = t + 4.4
		_ev("hype")
		slam("HYPE", "EVERYTHING x3", Vector2(540, 1270), 0.6)
		paper(Vector2(300, 1900), 40)
		paper(Vector2(800, 1900), 40))
	for i in 4:
		once(10.2 + i * 0.8, func() -> void: paper(Vector2(200 + i * 220, 2000), 26))
