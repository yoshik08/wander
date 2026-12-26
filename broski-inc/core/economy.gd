class_name Economy
## Every number in the game. Pure functions, no nodes, no state. Do not retune: tests/test_economy.gd proves the pacing.
const PHONES := 100
const MILESTONES: Array[int] = [10, 25, 50, 100, 200]
const TIERS: Array[String] = ["D", "C", "B", "A", "S", "SSS"]
const TIER_COUNT := {"D": 14, "C": 14, "B": 12, "A": 10, "S": 6, "SSS": 4}
const TIER_BONUS := {"D": 0.10, "C": 0.18, "B": 0.30, "A": 0.55, "S": 1.20, "SSS": 3.00}
const STAR_COPIES: Array[int] = [1, 3, 8, 20, 50]
const OFFLINE_CAP := 8.0 * 3600.0
## cooldown seconds (0 = no timer), cards, minutes of income, odds % in TIERS order
const CRATES := {
	"common_1h": {"cd": 3600, "cards": 1, "mins": 2, "odds": [70.0, 25.0, 4.5, 0.5, 0.0, 0.0]},
	"common_3h": {"cd": 10800, "cards": 1, "mins": 4, "odds": [60.0, 30.0, 8.5, 1.4, 0.1, 0.0]},
	"common_6h": {"cd": 21600, "cards": 2, "mins": 8, "odds": [50.0, 34.0, 13.0, 2.7, 0.3, 0.0]},
	"common_12h": {"cd": 43200, "cards": 3, "mins": 15, "odds": [40.0, 36.0, 18.0, 5.4, 0.6, 0.0]},
	"rare": {"cd": 86400, "cards": 5, "mins": 30, "odds": [25.0, 38.0, 26.0, 9.5, 1.45, 0.05]},
	"mythical": {"cd": 0, "cards": 5, "mins": 20, "odds": [10.0, 35.0, 36.0, 16.0, 2.8, 0.2]},
	"divine": {"cd": 0, "cards": 6, "mins": 30, "odds": [0.0, 25.0, 42.0, 26.0, 6.3, 0.7]},
	"ethereal": {"cd": 0, "cards": 8, "mins": 60, "odds": [0.0, 0.0, 40.0, 42.0, 15.5, 2.5]},
}
## cash price in hours of best-ever income per second
const SHOP_HOURS := {"mythical": 8.0, "divine": 16.0, "ethereal": 30.0, "hire_S": 40.0, "hire_SSS": 100.0, "battle_pass": 120.0}

static func income_mult(rebirths: int) -> float: return pow(2.0, rebirths)
static func cost_mult(rebirths: int) -> float: return pow(1.8, rebirths)
static func start_cash(rebirths: int) -> float: return 750.0 * cost_mult(rebirths)
static func unlock_cost(n: int, rebirths: int) -> float:
	return 0.0 if n <= 1 else 500.0 * pow(2.14, n - 2) * cost_mult(rebirths)
## cost of buying k levels on phone n that is now at level lv
static func upgrade_cost(n: int, lv: int, k: int, rebirths: int) -> float:
	return 50.0 * pow(2.08, n - 1) * pow(1.08, lv - 1) * (pow(1.08, k) - 1.0) / 0.08 * cost_mult(rebirths)
static func max_affordable(n: int, lv: int, cash: float, rebirths: int) -> int:
	var first := upgrade_cost(n, lv, 1, rebirths)
	return maxi(0, floori(log(cash * 0.08 / first + 1.0) / log(1.08) + 1e-9))
static func next_milestone(lv: int) -> int:
	for m in MILESTONES:
		if lv < m: return m
	return (lv / 100 + 1) * 100
static func cycle_time(n: int, lv: int) -> float:
	var t := minf(180.0, 30.0 + 1.5 * (n - 1))
	for m in MILESTONES:
		if lv >= m: t *= 0.5
	return t
static func sale_value(n: int, lv: int, rebirths: int) -> float:
	return 10.0 * pow(2.0, n - 1) * lv * pow(2.0, maxi(0, lv / 100 - 2)) * income_mult(rebirths)
static func star(copies: int) -> int:
	var s := 0
	for c in STAR_COPIES:
		if copies >= c: s += 1
	return s
static func broski_bonus(tier: String, copies: int) -> float:
	return TIER_BONUS[tier] * (1.0 + 0.25 * (star(copies) - 1))
static func slots(lv: int) -> int: return 1 + int(lv >= 25) + int(lv >= 50)
static func roll_tier(crate: String, r: float) -> String:   # r in [0, 100)
	var odds: Array = CRATES[crate].odds
	for i in TIERS.size():
		r -= odds[i]
		if r < 0.0: return TIERS[i]
	return TIERS[TIERS.size() - 1] if odds[-1] > 0.0 else TIERS[odds.rfind(odds.filter(func(o: float) -> bool: return o > 0.0)[-1])]
static func xp_to_next(level: int) -> int: return 20 + 5 * level
static func level_crate(level: int) -> String:
	if level % 50 == 0: return "ethereal"
	if level % 25 == 0: return "divine"
	return "rare" if level % 5 == 0 else ""
static func shop_price(item: String, best_income_per_sec: float, bought_today: int) -> float:
	return SHOP_HOURS[item] * 3600.0 * best_income_per_sec * pow(1.25, bought_today)
## three significant digits, then K M B T aa ab ac ... az ba
static func short(v: float) -> String:
	if v < 1000.0: return "$%d" % int(v)
	var e := 0
	while v >= 999.5:
		v /= 1000.0
		e += 1
	var u := ""
	if e <= 4: u = ["", "K", "M", "B", "T"][e]
	else: u = char(97 + (e - 5) / 26) + char(97 + (e - 5) % 26)
	return "$" + ("%.2f" if v < 9.995 else "%.1f" if v < 99.95 else "%.0f") % v + u
