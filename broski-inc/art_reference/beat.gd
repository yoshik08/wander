class_name Beat
## One clock for the whole game. Everything that moves, moves on this beat.
static var bpm := 100.0
static var pos := 0.0          # beats since start
static var hype := 0.0         # 0 calm .. 1 hype, eased
static func tick(dt: float, hype_on: bool) -> void:
	hype = move_toward(hype, 1.0 if hype_on else 0.0, dt * 4.0)
	bpm = lerpf(100.0, 150.0, hype)
	pos += dt * bpm / 60.0
## 1 on the beat, falls to 0 before the next one
static func hit(every := 1.0, power := 3.0) -> float:
	return pow(1.0 - fposmod(pos / every, 1.0), power)
static func wave(beats := 1.0, lag := 0.0) -> float:
	return sin((pos / beats - lag) * TAU)
