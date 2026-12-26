class_name Save
## Versioned JSON. Written to a temp file, then swapped in. The previous save stays as a backup.
static func write(s: GameState, path := "user://save.json") -> bool:
	var f := FileAccess.open(path + ".tmp", FileAccess.WRITE)
	if f == null: return false
	f.store_string(JSON.stringify(s.to_dict(), "", true, true))
	f.close()
	if _read(path + ".tmp") == null: return false
	if _read(path) != null: DirAccess.rename_absolute(path, path + ".bak")   # a broken save never replaces a good backup
	return DirAccess.rename_absolute(path + ".tmp", path) == OK

## null when there is no usable save at all
static func read(path := "user://save.json") -> GameState:
	var s := _read(path)
	return s if s != null else _read(path + ".bak")

static func wipe(path := "user://save.json") -> void:
	for e: String in ["", ".bak", ".tmp"]:
		if FileAccess.file_exists(path + e): DirAccess.remove_absolute(path + e)

static func _read(path: String) -> GameState:
	if not FileAccess.file_exists(path): return null
	var j := JSON.new()
	if j.parse(FileAccess.get_file_as_string(path)) != OK or not (j.data is Dictionary): return null
	return GameState.from_dict(j.data)
