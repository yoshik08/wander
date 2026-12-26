extends Node
## The one autoload. Owns the systems, the save, the trusted clock and the demo bot. It draws nothing.
const DATE_URL := "https://www.google.com/generate_204"      # any HTTPS answer carries a Date header
var sim: Sim
var bot: Bot
var away := {}                 # {secs, cash} from the last time the player came back
var args := {}
var _save_in := 10.0
var _clock_in := 0.0
var _check_in := 0.0
var _http: HTTPRequest

## called by the main scene, so tests that never open it touch no save
func begin() -> void:
	for a in OS.get_cmdline_user_args(): args[a.get_slice("=", 0)] = a.get_slice("=", 1) if "=" in a else ""
	var s: GameState = null if demo() else Save.read()
	sim = Sim.new(s if s != null else GameState.fresh(), 5 if demo() else -1)
	sim.zone = Time.get_time_zone_from_system().bias * 60.0
	if s != null: away = sim.welcome_back(device())
	else: sim.set_time(device())
	if demo():
		bot = Bot.new(sim)
		for i in int(args.get("skip", "0")) * 10:          # play this many seconds before the first frame
			sim.tick(0.1)
			bot.tick(0.1)
			sim.take()
		if args.has("nobot"): bot = null
		return
	_http = HTTPRequest.new()
	_http.timeout = 8.0
	add_child(_http)
	_http.request_completed.connect(_answer)
func demo() -> bool: return args.has("demo")
func device() -> float: return Time.get_unix_time_from_system()

func step(dt: float) -> Array[Dictionary]:
	dt = minf(dt, 0.5)
	_clock_in -= dt
	if _clock_in <= 0.0:
		_clock_in = 0.5
		sim.set_time(device())
	if bot != null: bot.tick(dt)
	sim.tick(dt)
	_save_in -= dt
	if _save_in <= 0.0: save()
	_check_in -= dt
	if _check_in <= 0.0 and _http != null:
		_check_in = 600.0
		_http.request(DATE_URL, [], HTTPClient.METHOD_HEAD)
	return sim.take()
func save() -> void:
	_save_in = 10.0
	if sim == null or demo(): return
	sim.floors.flush()
	Save.write(sim.s)
func reset() -> void:
	Save.wipe()
	var zone := sim.zone
	sim = Sim.new(GameState.fresh())
	sim.zone = zone
	sim.set_time(device())
func _answer(_result: int, _code: int, headers: PackedStringArray, _body: PackedByteArray) -> void:
	for h in headers:
		if h.to_lower().begins_with("date:"):
			var t := Progress.parse_date(h.substr(5))
			if t > 0.0: sim.set_server_time(t, device())
func _notification(what: int) -> void:
	if sim == null: return
	if what in [NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_CLOSE_REQUEST, NOTIFICATION_WM_GO_BACK_REQUEST]: save()
	elif what == NOTIFICATION_APPLICATION_RESUMED:
		away = sim.welcome_back(device())
		_check_in = 0.0
