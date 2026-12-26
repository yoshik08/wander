class_name Crates
extends RefCounted
## Section 9: free timers, crates won elsewhere, the cash shop, and the rolls. Odds live in Economy.CRATES and nowhere else.
const FREE: Array[String] = ["common_1h", "common_3h", "common_6h", "common_12h", "rare"]
const ORDER: Array[String] = ["common_1h", "common_3h", "common_6h", "common_12h", "rare", "mythical", "divine", "ethereal"]
const NAMES := {"common_1h": "Common 1h", "common_3h": "Common 3h", "common_6h": "Common 6h", "common_12h": "Common 12h",
	"rare": "Rare", "mythical": "Mythical", "divine": "Divine", "ethereal": "Ethereal"}
const ADS_A_DAY := 3
const CRATE_XP := 15.0

var s: GameState
var floors: Floors
var broskis: Broskis
var rng := RandomNumberGenerator.new()
var out: Array[Dictionary] = []

func _init(state: GameState, f: Floors, b: Broskis) -> void:
	s = state
	floors = f
	broskis = b

# ---------- free timers. One crate waits, more never pile up
func wait_left(kind: String, now: float) -> float: return maxf(0.0, s.ready_at.get(kind, 0.0) - now)
func ready(kind: String, now: float) -> bool: return kind in FREE and wait_left(kind, now) <= 0.0
func open_free(kind: String, now: float) -> Dictionary:
	if not ready(kind, now): return {}
	s.ready_at[kind] = now + Economy.CRATES[kind].cd * broskis.clock_mult
	return _open(kind)
## the marked crate that comes before all others
func open_gift() -> Dictionary:
	if not s.gift: return {}
	s.gift = false
	return _open("common_1h", ["gary"])

# ---------- crates won from levels, the pass, the capybara, ads or Google Play
func give(kind: String, count := 1) -> void:
	s.crates[kind] = s.crates.get(kind, 0) + count
	out.append({"type": "crate_won", "crate": kind, "count": count})
func open_box(kind: String) -> Dictionary:
	if s.crates.get(kind, 0) < 1: return {}
	s.crates[kind] -= 1
	return _open(kind)
func available(now: float) -> int:
	var c := int(s.gift)
	for k in FREE: c += int(ready(k, now))
	for k: String in s.crates: c += s.crates[k]
	return c

# ---------- the cash shop and ads. day is any number that changes at midnight
func _today(day: int) -> void:
	if s.shop.day != day: s.shop = {"day": day, "bought": {}, "ads": 0}
func price(item: String, day: int) -> float:
	_today(day)
	return Economy.shop_price(item, s.best_ips, s.shop.bought.get(item, 0))
## takes the money. The caller hands over what was bought
func pay(item: String, day: int) -> bool:
	var c := price(item, day)
	if c > s.cash or c <= 0.0: return false
	s.cash -= c
	s.shop.bought[item] = s.shop.bought.get(item, 0) + 1
	return true
func buy_crate(kind: String, day: int) -> bool:
	if not (kind in ["mythical", "divine", "ethereal"]) or not pay(kind, day): return false
	give(kind)
	return true
func hire(id: String, day: int) -> Dictionary:
	var t: String = Data.broski(id).tier
	if not (t in ["S", "SSS"]) or not pay("hire_" + t, day): return {}
	return broskis.add(id)
func ads_left(day: int) -> int:
	_today(day)
	return ADS_A_DAY - s.shop.ads
func ad_watched(day: int) -> bool:
	if ads_left(day) <= 0: return false
	s.shop.ads += 1
	give("mythical")
	return true

# ---------- odds and rolls
## what the odds page shows: the table the roll reads, plus the chance of an extra card
func odds(kind: String) -> Dictionary:
	return {"cards": Economy.CRATES[kind].cards, "odds": Economy.CRATES[kind].odds, "extra": broskis.luck}
func _open(kind: String, fixed: Array = []) -> Dictionary:
	var cards: Array = []
	var n: int = Economy.CRATES[kind].cards
	if fixed.is_empty():
		if rng.randf() < broskis.luck: n += 1
		n += s.extra_cards
		s.extra_cards = 0
	for i in n:
		var id: String = fixed[i] if i < fixed.size() else roll(kind)
		cards.append(broskis.add(id))
	var cash: float = Economy.CRATES[kind].mins * 60.0 * floors.total_ips()
	s.cash += cash
	var r := {"type": "crate_open", "crate": kind, "cards": cards, "cash": cash, "xp": CRATE_XP}
	out.append(r)
	return r
func roll(kind: String) -> String:
	var ids := Data.tier_ids(Economy.roll_tier(kind, rng.randf() * 100.0))
	return ids[rng.randi_range(0, ids.size() - 1)]
