/** What the codex says once a thing has been found, and the nudge a wise tooth may give while it has not. */
import { registerSecret, type SecretDef } from '../secrets.ts';

type Row = [id: string, tier: SecretDef['tier'], name: string, line: string, hint: string];

const SECRET: Row[] = [
  ['S01', 1, 'Revenge', 'Served cold. Then warm. Then swallowed.', 'IT COMES BACK'],
  ['S02', 1, 'Punchbag', 'It dangles. You hit it. He regrets lunch.', 'HIT THE DANGLY'],
  ['S03', 1, 'It’s for him', 'He took it. He is still on it. Mind the consonants.', 'KEEP CHEWING'],
  ['S04', 2, 'Hiccups', 'Cured by doing nothing, which is your best trick.', 'GULP GULP GULP'],
  ['S05', 2, 'Tooth fairy', 'Pays in gold. Asks no questions about the flicking.', 'POST A TOOTH'],
  ['S06', 2, 'The orchard', 'They told him not to swallow the stone.', 'SWALLOW A SEED'],
  ['S07', 2, 'Check-up', 'Everything is back. A quarter of everything is gone.', 'LOSE FOUR'],
  ['S08', 2, 'Good boy', 'He was under the table the whole time.', 'WASTE FOOD'],
  ['S09', 2, 'Return to sender', 'Lovely timing. He had eyebrows.', 'WAIT FOR IT'],
  ['S10', 3, 'Her Majesty', 'You ate the staff. She came to complain. You ate that too.', 'EAT THE STAFF'],
  ['S11', 1, 'Boring', 'You put a man to sleep with his own dinner.', 'BORE HIM'],
  ['S12', 2, 'Hello?', 'He checked whether you still work. Sorry about the spoon.', 'DO NOT MOVE'],
  ['S13', 3, 'Mambo', 'Nobody can see you. Dance anyway.', 'REFUSE. DANCE.'],
  ['S14', 3, 'Wisdom', 'Arrives late, hurts, gives advice.', 'FEED THE LAST'],
  ['S15', 2, 'It is written', 'By a man called Kevin, in a factory.', 'READ PUDDING'],
  ['S16', 3, 'Pearl', 'Cheaper than a crown. Rounder, too.', 'FILL THE GAP'],
  ['S17', 2, 'Can you touch your nose', 'Three times? Show-off. Bless you.', 'NOSE. 3 TIMES.'],
  ['S18', 3, 'Midnight snack', 'The fridge light saw nothing.', 'AFTER MIDNIGHT'],
  ['S19', 3, 'Seasonal', 'Available for one month only, thank goodness.', 'EAT THE SEASON'],
  ['S20', 3, 'Alphabet soup', 'Finally, something he can read.', 'SPELL IT OUT'],
  ['S21', 4, 'The wanderer', 'Took nothing, left a flower. He used to live here.', 'LET HIM PASS'],
  ['S22', 2, 'Hamster', 'For the winter, or for the next burp.', 'MIND THE GAP'],
  ['S23', 3, 'Full house', 'Eight at once. The teeth know a chord.', 'LOAD EIGHT'],
  ['S24', 3, 'Pet', 'She was never angry. She was shy.', 'BE NICE TO IT'],
  ['S25', 4, 'The other one', 'Fresh breath, open mouth, no further questions.', 'FRESH. WAIT.'],
  ['S26', 3, 'Nerves of meat', 'Five near misses. Even the clock held its breath.', 'STAY TOO LONG'],
  ['S27', 4, 'One last mint', 'He could not possibly. He did.', 'COURSE NINE'],
  ['S28', 4, 'Gums', 'He does not need them. He never needed them.', 'LOSE THEM ALL'],
  ['S29', 4, 'Nemesis', 'Third time lucky. For it. Then the fourth time.', 'IT WILL RETURN'],
  ['S30', 4, 'Supertaster', 'Everything, forever, at once. He says it is a bit salty.', 'TASTE EIGHT'],
  ['S31', 1, 'Perfect service', 'Ding on the dot. The kitchen wept.', 'RING ON BEAT'],
  ['S32', 2, 'Jackpot', 'Three cherries in a row. The house always chews.', 'THREE CHERRIES'],
  ['S33', 2, 'What.', 'Stop poking him.', 'POKE THE PAUSE'],
  ['S34', 2, 'Asleep', 'You let him nod off with his mouth open.', 'LEAVE HIM BE'],
  ['S35', 2, 'Spotless', 'Two minutes, twice a day. He did it in six seconds.', 'LICK THEM ALL'],
  ['S36', 3, 'Party trick', 'No hands. He has been practising since 1994.', 'WIGGLE A STEM'],
  ['S37', 3, 'Compliments', 'There is a thing in his food. He would like it noted.', 'SEND IT BACK'],
  ['S38', 4, 'Keepy-uppy', 'Do not play with your food. Unless you are this good.', 'DO NOT DROP'],
  ['S39', 2, 'Gargle', 'Nobody invited the duck.', 'MIND THE DUCK'],
  ['S40', 3, 'Hands off', 'Somebody at the table thought you had finished.', 'SLAP THE FORK'],
  ['S41', 3, 'The high note', 'He holds it beautifully. Also a sausage.', 'LOAD AND WAIT'],
  ['S42', 4, 'One small bite', 'In space, everyone can hear you chew.', 'DINE ALOFT'],
];
const RECIPE: Row[] = [
  ['R01', 2, 'Geyser', 'Every schoolboy knows this one.', 'FIZZ AND MINT'],
  ['R02', 1, 'Thermal shock', 'That is why the dish says no.', 'HOT THEN COLD'],
  ['R03', 2, 'Mala', 'He cannot feel his face. You can use that.', 'HOT AND NUMB'],
  ['R04', 2, 'Sweet and sour', 'Number 42, with rice.', 'SWEET AND SOUR'],
  ['R05', 2, 'Wide awake', 'His jaw left without the rest of the evening.', 'RUM IN COFFEE'],
  ['R06', 2, 'Cheese dream', 'One. Two. Three. You are getting sleepy.', 'RUM AND CHEESE'],
  ['R07', 2, 'Big bubble', 'It was going to pop. That was the point of it.', 'FIZZY GUM'],
  ['R08', 1, 'Presentable', 'You could meet somebody’s mother.', 'HIDE GARLIC'],
  ['R09', 2, 'Lamp post', 'Everyone does it once.', 'LICK COLD FOIL'],
  ['R10', 1, 'Fuse box', 'A filling, some foil, and a good idea.', 'HOT WIRES'],
  ['R11', 2, 'Balanced', 'Milk, two sugars, no hurry at all.', 'SUGAR COFFEE'],
  ['R12', 1, 'Sherbet storm', 'Weather, but it dissolves.', 'SOUR AND FIZZ'],
  ['R13', 2, '3 a.m.', 'Chilli sauce? Garlic sauce? Yes.', 'BOTH SAUCES'],
  ['R14', 3, 'Social distance', 'Even the wasp has standards.', 'STINK TWICE'],
];
const PAIRING: Row[] = [
  ['P01', 3, 'Full English', 'Missing only the regret. That comes later.', 'BREAKFAST'],
  ['P02', 3, 'Surf and turf', 'Neither of them wanted to meet.', 'SEA MEETS LAND'],
  ['P03', 1, 'Bangers and mash', 'He did the mash.', 'PUB DINNER'],
  ['P04', 1, 'Black Forest', 'There is a wolf in it somewhere.', 'CAKE AND FRUIT'],
  ['P05', 3, 'After dinner', 'And that was only the after.', 'CHEESE BISCUIT'],
  ['P06', 2, 'Meat and two veg', 'His father would have wept. Quietly. Into a napkin.', 'SUNDAY PLATE'],
  ['P07', 2, 'Bedtime', 'Teeth! You forgot to do your teeth.', 'MILK BISCUIT'],
  ['P08', 1, 'Ploughman’s', 'Nobody has ever seen the ploughman eat it.', 'BREAD CHEESE +'],
];

/** At most 14 characters each, so that they fit on a stamp. */
export const HINTS: Record<string, string> = {};
function take(rows: Row[], group: SecretDef['group']): void {
  for (const [id, tier, name, line, hint] of rows) {
    registerSecret({ id, name, line, tier, group });
    HINTS[id] = hint;
  }
}
take(SECRET, 'secret');
take(RECIPE, 'recipe');
take(PAIRING, 'pairing');
