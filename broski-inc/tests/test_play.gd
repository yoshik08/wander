extends "res://tests/t.gd"
## Every system together: the pace to Phone 10 for all kinds of thumbs, then real clicks on the real screen.
const RUNS := 20
var main: Node
var sim: Sim

func _initialize() -> void:
	for taps: float in [0.0, 1.0, 3.0, 8.0]: _pace(taps)
	await _screen()
	finish("PLAY")

func _pace(taps: float) -> void:
	var v: Array = []
	for i in RUNS:
		var s := Sim.new(GameState.fresh(), i * 5 + 3)
		s.set_time(1.8e9)
		var bot := Bot.new(s, i)
		bot.taps = taps
		var t := 0.0
		while s.floors.top() < 10 and t < 1200.0:
			s.tick(0.1)
			bot.tick(0.1)
			s.take()
			t += 0.1
		v.append(t / 60.0)
	v.sort()
	var mid: float = v[RUNS / 2]
	print("%d taps a second: Phone 10 after %.1f min (%.1f to %.1f)" % [taps, mid, v[0], v[-1]])
	ok(mid >= 2.0 and mid <= 7.0, "Phone 10 in 2 to 7 minutes at %d taps a second, got %.2f" % [taps, mid])

func _screen() -> void:
	await process_frame
	root.size = Vector2i(1080, 2400)
	var game := root.get_node("Game")
	game.args = {"demo": "", "nobot": ""}      # never touches a real save
	main = load("res://game/main.tscn").instantiate()
	root.add_child(main)
	await _frames(3)
	sim = game.sim
	var tower: Variant = main.tower      # untyped: the Game autoload does not exist yet when this file compiles
	var floor1: float = tower.position.y + tower.size.y - 480.0
	await _click(Vector2(960, floor1 + 310))
	ok(sim.floors.lv(1) == 10, "UPGRADE buys up to the milestone")
	await _frames(3)
	ok(main.stage_box.visible and "x2 SPEED" in main.stage_text.text, "and the slam shows")
	var p := sim.s.floors[0].p
	await _click(Vector2(110, floor1 + 240))
	ok(sim.s.floors[0].p > p + 0.05, "tapping the floor pushes the sale")
	ok(not main.tabs.crates.visible and not main.tabs["pass"].visible, "no tabs before their time")
	sim.s.cash = 500.0
	await _click(Vector2(540, floor1 - 60))
	ok(sim.floors.top() == 2, "the black slab unlocks Phone 2")
	await _frames(40)
	ok(main.tabs.crates.visible and main.dots.crates.visible, "the crates tab drops in with a red dot")
	await _click(_mid(main.tabs.crates))
	ok(main.pages.visible and main.pages.page == "crates", "crates tab opens")
	await _click(Vector2(930, 300 + 76 + 14 + 66))
	ok(sim.broskis.owns("gary") and main.pop.visible and "Gary" in main.pop_text.text, "the gift is Gary")
	await _click(Vector2(540, 1200))
	ok(not main.pop.visible, "a tap anywhere closes")
	await _click(_mid(main.tabs.play))
	ok(not main.pages.visible, "back to the tower")
	await _frames(30)
	await _click(Vector2(330, tower.position.y + tower.floor_y(2) + 240))
	ok(main.pages.page == "crew", "an empty spot asks who")
	await _click(Vector2(930, 300 + 76 + 14 + 132 + 14 + 78))
	ok(sim.broskis.where("gary") == 2, "Gary works on Phone 2")
	sim.s.cash = 1e30
	for i in 28: sim.unlock()
	await _frames(20)
	for t: String in ["pass", "rebirth", "stuff", "crates", "play"]:
		ok(main.tabs[t].visible, "%s is there" % t)
		await _click(_mid(main.tabs[t]))
		ok(main.pages.page == t, "%s opens" % t)
	# scrolling: the finger moves, the tower follows, nothing is bought
	var lvs := sim.s.floors.map(func(f: GameState.Floor) -> int: return f.lv)
	tower.jump(30)
	await _frames(2)
	var was: float = tower.pos
	_mouse(Vector2(500, 900), true)
	for i in 10:
		var m := InputEventMouseMotion.new()
		m.position = Vector2(500, 900 - i * 60)
		m.relative = Vector2(0, -60)
		m.button_mask = MOUSE_BUTTON_MASK_LEFT
		root.push_input(m)
	_mouse(Vector2(500, 360), false)
	await _frames(2)
	ok(tower.pos < was - 400.0, "dragging scrolls: %.0f to %.0f" % [was, tower.pos])
	ok(sim.s.floors.map(func(f: GameState.Floor) -> int: return f.lv) == lvs, "scrolling buys nothing")
	tower.jump(1)
	await _frames(2)
	ok(sim.director.view.x == 1, "the Director knows what is on screen: %s" % sim.director.view)
	# an event, answered with its button
	sim.director.queue.clear()
	sim.director.stage = {}
	sim.director.force_event("mystery_box")
	await create_timer(1.0).timeout
	ok(main.event_box.visible, "the event shows")
	await _click(_mid(main.event_buttons[1]))
	ok(sim.director.event.is_empty(), "SHAKE IT settles it")
	sim.s.fuse = 100.0
	await _frames(2)
	await _click(_mid(main.cracker))
	ok(sim.floors.hype == 3.0, "the firecracker lights")
	var mode := sim.s.buy_mode
	await _click(_mid(main.mode))
	ok(sim.s.buy_mode != mode, "buy mode changes")

func _frames(n: int) -> void:
	for i in n: await process_frame
func _mid(c: Control) -> Vector2: return c.get_global_rect().get_center()
func _mouse(at: Vector2, down: bool) -> void:
	var e := InputEventMouseButton.new()
	e.button_index = MOUSE_BUTTON_LEFT
	e.position = at
	e.global_position = at
	e.pressed = down
	e.button_mask = MOUSE_BUTTON_MASK_LEFT if down else 0
	root.push_input(e)
func _click(at: Vector2) -> void:
	_mouse(at, true)
	await process_frame
	_mouse(at, false)
	await _frames(2)
