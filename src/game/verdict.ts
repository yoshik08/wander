import type { Sim } from '../sim/sim.ts';
import { FOODS } from '../sim/foods.ts';

const TOOTH = ['a front tooth', 'a canine', 'a premolar', 'a molar'];
const aAn = (n: string): string => (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n.toLowerCase();

/** Big word, plain reason. Reading one line must be enough to know what to do differently. */
export function verdictFor(s: Sim): { verdict: string; because: string; icon: string } {
  const d = s.death;
  if (!d) return { verdict: 'FULL', because: 'He stopped.', icon: 'jaw' };
  const f = FOODS[d.by];
  const name = f ? f.name.toLowerCase() : d.by;
  switch (d.cause) {
    case 'bite': {
      const t = s.teeth[Number(d.by)];
      if (s.tongue.outside) return { verdict: 'BITTEN OFF', because: 'You were hanging out of his mouth when it shut.', icon: 'jaw' };
      return { verdict: 'BITTEN OFF', because: `You were still on ${TOOTH[t?.kind ?? 3]} when it came down.`, icon: 'jaw' };
    }
    case 'choke':
      if (d.by === 'stone') return { verdict: 'CHOKED', because: 'A stone slipped down. There is always a stone.', icon: 'stone' };
      return { verdict: 'CHOKED', because: `${f ? aAn(name).replace(/^./, (c) => c.toUpperCase()) : 'Something'} went down whole. That made ${s.mods.lumps}.`, icon: d.by };
    case 'sting':
      return { verdict: 'STUNG', because: 'You held on to a wasp.', icon: 'wasp' };
    case 'prick':
      if (d.by === 'tooth') return { verdict: 'PERFORATED', because: 'He swallowed his own tooth. Past you.', icon: 'tooth' };
      return { verdict: 'PRICKED', because: `You held ${aAn(name)} too long. Flick it out.`, icon: d.by };
    case 'burn':
      if (d.by === 'coal') return { verdict: 'WELL DONE', because: 'That was a hot coal. Flick it, do not hold it.', icon: 'coal' };
      return { verdict: 'WELL DONE', because: 'Too much heat, nothing to cool it.', icon: 'chilli' };
    case 'blast':
      return { verdict: 'BLOWN UP', because: 'The cherry bomb was not a cherry.', icon: 'banger' };
    default:
      return { verdict: 'FINISHED', because: name || 'It is hard to say.', icon: d.by || 'jaw' };
  }
}
