class_name Data
## Read-only game content from data/*.json, loaded once.
static var _files := {}
static var _broskis := {}

static func list(file: String) -> Array:
	if not _files.has(file):
		var v: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://data/%s.json" % file))
		assert(v is Array, "data/%s.json is missing or broken" % file)
		_files[file] = v
	return _files[file]
static func phone(n: int) -> Dictionary: return list("phones")[n - 1]
static func broski(id: String) -> Dictionary:
	if _broskis.is_empty():
		for b: Dictionary in list("broskis"): _broskis[b.id] = b
	return _broskis[id]
static func tier_ids(tier: String) -> Array[String]:
	var out: Array[String] = []
	for b: Dictionary in list("broskis"):
		if b.tier == tier: out.append(b.id)
	return out
static func entry(file: String, id: String) -> Dictionary:
	for e: Dictionary in list(file):
		if e.id == id: return e
	return {}
