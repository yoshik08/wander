class_name Rig
extends Node2D
## Puppet built from cut-out parts. Loads any folder that cut.py's save_rig() wrote.
## Layers: signature idle (per character) + shared poke spring + shared cheer. Never keyframed, never frozen.
var parts: Dictionary = {}
var home: Dictionary = {}
var id := ""
var cheer := 0.0           # 0..1, set by hype mode
var _poke := 99.0          # seconds since poked
var _blink := 0.0
var _next_blink := 1.0
var _shout := 0.0
var _off := randf() * 0.12 # tiny timing offset so a crowd never looks copy-pasted

static func make(folder: String) -> Rig:
	var r := Rig.new()
	var m: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(folder + "/rig.json"))
	r.id = m.name
	var order: Dictionary = {}
	var i := 0
	for p: Dictionary in m.parts:
		order[p.id] = i
		i += 1
		var n := Node2D.new()
		n.name = p.id
		var s := Sprite2D.new()
		s.texture = load("%s/%s.svg" % [folder, p.id])
		s.centered = false
		s.position = Vector2(p.x - p.px, p.y - p.py)
		n.add_child(s)
		r.parts[p.id] = n
	for p: Dictionary in m.parts:
		var n: Node2D = r.parts[p.id]
		var pos := Vector2(p.px, p.py)
		if p.parent == null:
			r.add_child(n)
		else:
			var q: Dictionary = m.parts[order[p.parent]]
			r.parts[p.parent].add_child(n)
			pos -= Vector2(q.px, q.py)
			n.show_behind_parent = order[p.id] < order[p.parent]
		n.position = pos
		r.home[p.id] = pos
	for h in ["shut", "shout", "lids"]:
		if r.parts.has(h): r.parts[h].visible = false
	return r

func poke() -> void:
	_poke = 0.0
	_shout = 0.9

func part(n: String) -> Node2D: return parts.get(n)

func pose(n: String, rot := 0.0, off := Vector2.ZERO, scl := Vector2.ONE, sk := 0.0) -> void:
	var p: Node2D = parts.get(n)
	if p == null: return
	p.rotation = rot
	p.position = home[n] + off
	p.scale = scl
	p.skew = sk

func _process(dt: float) -> void:
	_poke += dt
	_shout = maxf(0.0, _shout - dt)
	_next_blink -= dt
	if _next_blink <= 0.0:
		_blink = 0.55 if id in ["capy", "p42"] else 0.11
		_next_blink = randf_range(1.6, 4.2)
	_blink = maxf(0.0, _blink - dt)
	_signature()
	# poke: fast squash, tall stretch, wobble to rest
	var sq := exp(-7.0 * _poke) * sin(_poke * 26.0) * 0.32
	var hop := -46.0 * exp(-5.0 * _poke) * absf(sin(_poke * 13.0))
	# cheer: a real jump arc with a landing squash, on the beat
	var j := fposmod(Beat.pos + _off, 1.0)
	var arc := 4.0 * j * (1.0 - j)
	var land := maxf(0.0, 1.0 - j * 6.0) + maxf(0.0, (j - 0.86) * 6.0)
	hop -= 62.0 * arc * cheer
	sq += (land * 0.16 - arc * 0.05) * cheer
	scale = Vector2(1.0 + sq, 1.0 - sq)
	position.y = _base.y + hop
	var shut := _blink > 0.0
	var loud := _shout > 0.0 or cheer > 0.6
	if parts.has("shut"):
		parts.shut.visible = shut
		parts.eyes.visible = not shut
	if parts.has("lids"): parts.lids.visible = shut
	if parts.has("shout"):
		parts.shout.visible = loud
		parts.mouth.visible = not loud
	if parts.has("eyes") and _poke < 0.5: parts.eyes.scale = Vector2.ONE * (1.0 + 0.35 * exp(-6.0 * _poke))

var _base := Vector2.ZERO
func place(at: Vector2) -> Rig:
	_base = at
	position = at
	return self

func _signature() -> void:
	var w := Beat.wave(2.0, _off)          # slow sway, one cycle every 2 beats
	var h := Beat.hit(1.0)                 # beat kick
	var c := cheer
	var up := -2.3 * c                     # arms thrown up while cheering
	match id:
		"gary":      # sighs, slumps, sips every 8 beats like it is keeping him alive
			var b := Beat.wave(4.0, _off)
			var sip := smoothstep(0.0, 0.12, fposmod(Beat.pos / 8.0, 1.0)) * (1.0 - smoothstep(0.24, 0.34, fposmod(Beat.pos / 8.0, 1.0))) * (1.0 - c)
			pose("body", 0.02 * b, Vector2.ZERO, Vector2(1.0 - 0.02 * b, 1.0 + 0.03 * b))
			pose("head", 0.10 * Beat.wave(4.0, 0.12) - 0.16 * sip, Vector2(0, 3.0 * Beat.wave(4.0, 0.2)))
			pose("armR", -0.5 * sip + up, Vector2(0, -34.0 * sip))
			pose("mug", -0.35 * sip - up * 0.7 + 0.1 * w)
			pose("armL", 0.06 * b - up)
		"intern4":   # types at nothing, very fast. the bag is always a bit late
			var t := sin(Beat.pos * TAU * 4.0)
			pose("body", 0.02 * w, Vector2.ZERO, Vector2(1.0 + 0.03 * h, 1.0 - 0.04 * h))
			pose("head", 0.05 * Beat.wave(2.0, _off + 0.18) + 0.012 * t, Vector2(0, 5.0 * Beat.hit(1.0, 2.0)))
			pose("armL", (-0.75 - 0.16 * t) * (1.0 - c) - up)
			pose("armR", (0.75 - 0.16 * t) * (1.0 - c) + up)
		"gloria":    # hits every beat with the head, chain follows, phone never leaves the ear
			pose("body", 0.05 * w, Vector2.ZERO, Vector2(1.0 + 0.04 * h, 1.0 - 0.05 * h))
			pose("head", 0.11 * w, Vector2(0, 11.0 * h))
			pose("chain", -0.12 * Beat.wave(2.0, _off + 0.2), Vector2(0, 5.0 * Beat.hit(1.0, 1.5)))
			pose("armR", -0.09 * w, Vector2(0, 8.0 * h))
			pose("handset", 0.08 * w)
			pose("armL", 0.18 * w - up)
		"nina":      # hunts for one bar of signal, on tiptoes
			var s := Beat.wave(6.0, _off)
			var tip := maxf(0.0, Beat.wave(2.0))
			pose("body", 0.10 * s, Vector2(0, -12.0 * tip), Vector2(1.0 - 0.03 * tip, 1.0 + 0.05 * tip))
			pose("legL", 0.05 * s, Vector2.ZERO, Vector2(1, 1.0 + 0.12 * tip))
			pose("legR", 0.05 * s, Vector2.ZERO, Vector2(1, 1.0 + 0.12 * tip))
			pose("head", 0.08 * s, Vector2(3.0 * s, 0))
			pose("armR", 0.38 * s)
			pose("phone", 0.25 * Beat.wave(1.0))
			pose("armL", 0.25 * s - up)
			pose("antenna", -0.10 * Beat.wave(6.0, 0.08) + 0.05 * Beat.wave(0.5))
			pose("eyes", 0.0, Vector2(5.0 * s, 0))
		"capy":      # does nothing. the orange is doing its best
			pose("body", 0.0, Vector2.ZERO, Vector2(1.0 + 0.012 * w, 1.0 - 0.012 * w))
			pose("head", 0.0, Vector2(0, 2.0 * w))
			pose("orange", 0.30 * Beat.wave(1.5) * (0.4 + 0.6 * h), Vector2(7.0 * Beat.wave(1.5), -2.0 * h - 40.0 * c * absf(Beat.wave(2.0))))
			pose("armL", 0.04 * w)
			pose("armR", -0.04 * w)
		"rafa":      # hips lead, crown follows, every feather is later than the last
			pose("body", 0.05 * w, Vector2(9.0 * w, 0), Vector2(1.0 + 0.03 * h, 1.0 - 0.03 * h), 0.10 * w)
			pose("legL", 0.10 * w)
			pose("legR", 0.10 * w)
			pose("head", -0.13 * w, Vector2(0, 4.0 * h))
			pose("crown", 0.07 * Beat.wave(2.0, _off + 0.2), Vector2(0, -4.0 * h))
			pose("armL", 0.35 * Beat.wave(1.0, 0.1) + 0.35 * c)
			pose("armR", 0.10 * w)
			for i in 7:
				var k := float(i - 3)
				pose("feather%d" % i, 0.05 * k * (0.5 + 0.5 * Beat.wave(2.0, absf(k) * 0.09)) + 0.05 * Beat.wave(2.0, 0.1 + absf(k) * 0.07))
		"bruno":     # flexes left, flexes right, kisses neither. tiny legs are doing the real work
			var fx := Beat.wave(4.0, _off)
			var l := maxf(0.0, fx)
			var r2 := maxf(0.0, -fx)
			pose("body", 0.03 * fx, Vector2.ZERO, Vector2(1.0 + 0.05 * h, 1.0 - 0.04 * h))
			pose("head", 0.22 * fx, Vector2(6.0 * fx, 3.0 * h))
			pose("armL", 0.75 * l + 0.5 * c, Vector2.ZERO, Vector2.ONE * (1.0 + 0.12 * l * (0.6 + 0.4 * h)))
			pose("armR", -0.75 * r2 - 0.5 * c, Vector2.ZERO, Vector2.ONE * (1.0 + 0.12 * r2 * (0.6 + 0.4 * h)))
		"rex":       # arms folded in spirit. one slow shake of the head per bar: no.
			var no := sin(Beat.pos * TAU) * (1.0 if fposmod(Beat.pos / 4.0, 1.0) > 0.5 else 0.0) * (1.0 - c)
			pose("body", 0.02 * w, Vector2.ZERO, Vector2(1.0 + 0.03 * h, 1.0 - 0.04 * h))
			pose("head", 0.05 * no, Vector2(9.0 * no, 3.0 * h), Vector2(1.0 - 0.05 * absf(no), 1.0))
			pose("spikes", -0.10 * no + 0.04 * Beat.wave(2.0, 0.2))
			pose("armL", 0.25 * Beat.wave(1.0) - 0.8 * c)
			pose("armR", -0.25 * Beat.wave(1.0) + 0.8 * c)
			pose("tail", 0.22 * Beat.wave(2.0, 0.22))
		"wes":       # stuck in the bag. hops. sinks a bit. the rice shifts late
			var b3 := absf(Beat.wave(4.0, _off))
			pose("body", 0.05 * Beat.wave(4.0, _off), Vector2(0, -16.0 * b3), Vector2(1.0 + 0.05 * (1.0 - b3), 1.0 - 0.06 * (1.0 - b3)))
			pose("head", -0.09 * Beat.wave(4.0, _off + 0.12), Vector2(0, 14.0 * (1.0 - b3)))
			pose("rice", 0.03 * Beat.wave(4.0, _off + 0.2), Vector2(0, 5.0 * (1.0 - b3)))
			pose("armR", 0.18 * Beat.wave(1.0) + 0.1 * c)
			pose("drops", 0.0, Vector2(0, 46.0 * fposmod(Beat.pos / 2.0, 1.0)), Vector2.ONE * (1.0 - 0.8 * maxf(0.0, fposmod(Beat.pos / 2.0, 1.0) * 5.0 - 4.0)))
		"p40":       # keeper: reads the shot, dives, saves, celebrates
			var t := fposmod(Beat.pos / 4.0, 1.0)
			var side := -1.0 if int(floor(Beat.pos / 4.0)) % 2 == 0 else 1.0
			var dive := smoothstep(0.30, 0.46, t) * (1.0 - smoothstep(0.62, 0.80, t))
			var crouch := smoothstep(0.12, 0.26, t) * (1.0 - smoothstep(0.30, 0.38, t))
			pose("body", side * 0.62 * dive, Vector2(side * 22.0 * dive, 10.0 * crouch - 18.0 * dive), Vector2(1.0 + 0.10 * crouch, 1.0 - 0.13 * crouch))
			pose("legs", side * 0.35 * dive, Vector2(side * 10.0 * dive, 0), Vector2(1.0, 1.0 - 0.2 * crouch))
			pose("armL", -0.5 * dive + 0.22 * w * (1.0 - dive))
			pose("armR", 0.5 * dive + 0.22 * w * (1.0 - dive))
			var fly := clampf((t - 0.26) / 0.20, 0.0, 1.0)
			var back := clampf((t - 0.50) / 0.42, 0.0, 1.0)
			var hand := Vector2(122.0 + side * 108.0, 92.0)
			var from := Vector2(122.0, 262.0)
			var bp := from.lerp(hand, fly) if t < 0.5 else hand.lerp(from, back) + Vector2(0, -90.0 * 4.0 * back * (1.0 - back))
			pose("ball", Beat.pos * 5.0, bp, Vector2.ONE * lerpf(1.15, 0.95, fly))
		"p41":       # something in the log checks left, right, then you
			var t2 := fposmod(Beat.pos / 6.0, 1.0)
			var look := -1.0 if t2 < 0.3 else (1.0 if t2 < 0.6 else 0.0)
			_look = lerpf(_look, look, 0.22)
			pose("eyes", 0.0, Vector2(10.0 * _look, -4.0 * h))
			pose("lids", 0.0, Vector2(10.0 * _look, -4.0 * h))
			pose("body", 0.025 * w, Vector2.ZERO, Vector2(1.0 + 0.035 * h, 1.0 - 0.045 * h))
			pose("leaf", 0.32 * Beat.wave(1.0, 0.1))
			pose("shroom", 0.12 * w, Vector2.ZERO, Vector2(1.0 - 0.10 * h, 1.0 + 0.16 * h))
		"p42":       # a pendulum that opens apps by thursday
			var s2 := Beat.wave(8.0)
			pose("body", 0.20 * s2)
			pose("armL", 0.10 * s2, Vector2.ZERO, Vector2(1, 1.0 + 0.03 * s2))
			pose("armR", 0.10 * s2, Vector2.ZERO, Vector2(1, 1.0 - 0.03 * s2))
			pose("head", -0.26 * Beat.wave(8.0, 0.09))
			pose("branch", 0.015 * Beat.wave(8.0, 0.2), Vector2(0, 2.0 * absf(s2)))
		"p63":       # flaps hard, head stays level like a real bird
			var f := Beat.pos * TAU * 2.5
			pose("wing", -0.9 * sin(f) - 0.3, Vector2.ZERO, Vector2(1.0, 1.0 - 0.35 * cos(f)))
			pose("body", 0.05 * sin(f), Vector2(0, 14.0 * cos(f)))
			pose("head", -0.05 * sin(f), Vector2(0, -10.0 * cos(f)))
			pose("tail", 0.2 * cos(f))
			pose("legs", 0.6, Vector2(14, 14.0 * cos(f) - 10.0))
var _look := 0.0
