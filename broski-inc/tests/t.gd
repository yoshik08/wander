extends SceneTree
## Shared by the tests: ok() counts, finish() prints PASS or FAIL and sets the exit code.
var bad := 0
var good := 0
var fails: Array[String] = []
func ok(c: bool, what: String) -> void:
	if c: good += 1
	else:
		bad += 1
		if fails.size() < 50: fails.append(what)
		print("FAIL ", what)
func near(a: float, b: float, what: String, rel := 1e-6) -> void:
	ok(absf(a - b) <= maxf(1e-9, absf(b) * rel), "%s: got %s, wanted %s" % [what, a, b])
func finish(what: String) -> void:
	print("%s %s" % [what, "PASS (%d checks)" % good if bad == 0 else "FAIL (%d)" % bad])
	quit(0 if bad == 0 else 1)
