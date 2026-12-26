extends "res://tests/t.gd"
const P := "user://test_save.json"
func _init() -> void:
	Save.wipe(P)
	ok(Save.read(P) == null, "no file, no save")
	var s := GameState.fresh()
	s.cash = 1.23456789012345e57
	s.best_ips = 0.1 + 0.2
	s.rebirths = 2
	s.level = 31
	s.xp = 12.35
	s.broskis = {"gary": 3, "steve": 1}
	s.ready_at = {"rare": 1798000000.25}
	s.floors[0].lv = 137
	s.floors[0].p = 1.0 / 3.0
	s.floors[0].crew = ["gary", "", "steve"]
	s.floors.append(GameState.Floor.new())
	s.goals = [{"id": "tap", "need": 40, "have": 7.5}]
	s.battle.points = 340
	s.battle.free = [1, 2, 3]
	ok(Save.write(s, P), "writes")
	var r := Save.read(P)
	ok(r != null and _same(r.to_dict(), s.to_dict()), "round trip is identical")
	ok(r.floors[0].crew is Array[String] and typeof(r.broskis.gary) == TYPE_INT and typeof(r.battle.free[0]) == TYPE_INT, "types survive")
	ok(typeof(r.clock.now) == TYPE_FLOAT, "whole floats stay floats")
	s.cash = 5.0
	ok(Save.write(s, P), "writes again")
	for junk: String in ["", "{\"version\":1,\"cash\":", "[]", "{\"version\":1}", "{\"version\":99,\"cash\":1,\"floors\":[{\"lv\":1}]}", "{\"version\":1,\"cash\":\"lots\",\"floors\":[{\"lv\":1}]}"]:
		var f := FileAccess.open(P, FileAccess.WRITE)
		f.store_string(junk)
		f.close()
		var b := Save.read(P)
		ok(b != null and b.cash == 1.23456789012345e57, "broken save falls back to the backup: %s" % junk)
	ok(Save.write(s, P) and Save.read(P).cash == 5.0, "writing over a broken save works")
	DirAccess.remove_absolute(P)
	ok(Save.read(P).cash == 1.23456789012345e57, "a broken save did not eat the backup")
	Save.wipe(P)
	finish("SAVE")

## the file has sorted keys, so compare sorted text. It has every digit and tells 3 from 3.0
func _same(a: Dictionary, b: Dictionary) -> bool: return _text(a) == _text(b)
func _text(v: Variant) -> String:
	if v is Dictionary:
		var k: Array = v.keys()
		k.sort()
		return "{%s}" % ",".join(k.map(func(q: Variant) -> String: return "%s:%s" % [q, _text(v[q])]))
	if v is Array: return "[%s]" % ",".join(v.map(_text))
	return var_to_str(v)
