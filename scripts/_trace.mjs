import { Sim } from '../src/sim/sim.ts';
import { Bot } from '../tests/bots.ts';
import { STEP } from '../src/sim/types.ts';
const bot = process.argv[2] ?? 'skilled';
const agg = {}; let n=0, fr=0, se=0, ca=0, alive=0, busy={};
for (let seed=0; seed<60; seed++){
  const s=new Sim({seed:seed*7919+13}); const b=new Bot(bot,seed);
  while(s.phase!=='dead'&&s.time<900){ s.step(b.think(s,STEP));
    for(let e=0;e<s.eventCount;e++){const ev=s.events[e]; if(ev.type==='gag'){agg[ev.s]=(agg[ev.s]??0)+1;n++;
      fr+=s.freeCount(); se+=s.teeth.filter(t=>t.food>=0).length; ca+=s.carried.length; alive+=s.teeth.filter(t=>t.alive).length;
      const k=s.phase+' '+s.active.map(f=>f.id).join('+'); busy[k]=(busy[k]??0)+1;
      if(seed<3) console.log(seed, s.time.toFixed(0), 'c'+s.course, ev.s, 'free',s.freeCount(),'seated',s.teeth.filter(t=>t.food>=0).length,'carry',s.carried.map(i=>s.foods[i].def.id).join(), s.active.map(f=>f.id).join('+'), 'tip',s.tongue.x|0,s.tongue.y|0);
    }}
  }
}
console.log(Object.entries(agg).sort((a,b)=>b[1]-a[1]).map(x=>x.join(' ')).join(', ')); console.log(n,'free',fr/n,'seated',se/n,'carried',ca/n,'teeth',alive/n); console.log(Object.entries(busy).sort((a,b)=>b[1]-a[1]).slice(0,12));
