// Checks the practice plan: pattern lengths, stickings, ids, order lists and video keys. Run: node tests/check-plan.js
// Set BANNED to words that must never appear in the plan, separated by |.
const fs=require('fs');const src=fs.readFileSync(__dirname+'/../src/plan.js','utf8');
const P=new Function(src+';return {VOICES,VIDEOS,SHELF,HANDS,KIT,JAZZ,HANDS_ORDER,KIT_ORDER,JAZZ_ORDER,CELLS,PAIRS,SC5,ROUTES}')();
let bad=0;const err=m=>{bad++;console.log('  ! '+m)};
const all=[];const seen={};
for(const [name,blocks,order] of [['hands',P.HANDS,P.HANDS_ORDER],['kit',P.KIT,P.KIT_ORDER],['jazz',P.JAZZ,P.JAZZ_ORDER]]){
  const ids=[];
  for(const b of blocks)for(const d of b.drills){
    if(seen[d.id])err('duplicate id '+d.id);seen[d.id]=1;all.push(d);if(!b.later&&!d.routes)ids.push(d.id);/* the long run belongs to the studio session, not to the daily order */
    for(const k of ['name','how','watch','tempo','sub'])if(d[k]==null)err(d.id+' missing '+k);
    if(d.tempo&&d.tempo.length!==3)err(d.id+' tempo');
    const n=(d.beats||4)*d.sub;
    if(d.rows){const cs=d.rows.flatMap(r=>r[1]);if(new Set(cs).size!==cs.length)err(d.id+' repeated code');cs.forEach(c=>{if(!/^[0-7]{4}$/.test(c))err(d.id+' code '+c)});if(d.page>1&&cs.length!==14)err(d.id+' has '+cs.length+' bars')}
    else if(!d.bars)err(d.id+' no bars');
    else d.bars.forEach((bar,i)=>{for(const v in bar){if(v!=='stick'&&!P.VOICES[v])err(d.id+' unknown voice '+v);if(bar[v].length!==n)err(`${d.id} bar ${i+1} ${v}: ${bar[v].length} not ${n}`);if(v!=='stick'&&/[^Xxopw.\-]/.test(bar[v]))err(d.id+' odd char in '+v)}
      if(bar.stick){for(let j=0;j<n;j++){const hit=Object.keys(bar).some(v=>v!=='stick'&&'RLCSTFAXZBW'.includes(v)&&bar[v][j]!=='.'&&!'KH'.includes(v));const hand=bar.stick[j]!=='.';if(hit!==hand)err(`${d.id} bar ${i+1} slot ${j}: hand ${bar.stick[j]} vs notes`)}}
      // one hand cannot be in two places
      for(let j=0;j<n;j++){const hands=Object.keys(bar).filter(v=>'RLCSTFAXZ'.includes(v)&&bar[v][j]!=='.');if(hands.length>2)err(`${d.id} bar ${i+1} slot ${j}: three hands ${hands}`)}});
    (d.video||[]).forEach(v=>{if(!P.VIDEOS[v])err(d.id+' video '+v)});
    if(d.track&&(!d.on||!d.listen))err(d.id+' track without on/listen');
    if(d.book&&(!d.reps||!d.first||!d.count))err(d.id+' book fields');
    if(d.book&&(d.sub!==4||(d.beats||4)!==4||d.first<1||d.first+d.count-1>24))err(d.id+' a book exercise is sixteen notes, four to a beat, and the page has 24');
  }
  order.forEach(i=>{if(!ids.includes(i))err(name+' order has unknown '+i)});ids.forEach(i=>{if(!order.includes(i))err(name+' order misses '+i)});
  if(new Set(order).size!==order.length)err(name+' order repeats');
  console.log(name+': '+ids.length+' drills in '+blocks.length+' blocks');
}
const shelved=P.SHELF.flatMap(s=>s[1]);shelved.forEach(k=>{if(!P.VIDEOS[k])err('shelf '+k)});Object.keys(P.VIDEOS).forEach(k=>{if(!shelved.includes(k))err('not shelved '+k)});
if(new Set(shelved).size!==shelved.length)err('shelf repeats');
const used=new Set(all.flatMap(d=>d.video||[]));console.log('videos: '+Object.keys(P.VIDEOS).length+', used by drills: '+used.size+', only in library: '+Object.keys(P.VIDEOS).filter(k=>!used.has(k)).join(' '));
console.log('pairs: '+P.PAIRS.length+' pages 2 to '+(P.PAIRS.length+1));
// every text: no em-dashes, no names that must stay out
const txt=JSON.stringify(P);for(const w of ['\u2014',...(process.env.BANNED||'').split('|').filter(Boolean)])if(txt.includes(w))err('text contains '+w);
// Routes round the kit: a drum for each hand on each of the four beats.
for(const r of P.ROUTES)if(!r.n||!r.say||!/^[SCTFR]{4}$/.test(r.R)||!/^[SCTFR]{4}$/.test(r.L))err('route '+r.n);
console.log('routes: '+P.ROUTES.map(r=>r.n).join(', '));
// The page the book drills walk through: 24 different exercises, sixteen stickings each, and every drill's exercises are on it.
if(!Array.isArray(P.SC5)||P.SC5.length!==24||!P.SC5.every(x=>/^[RL]{16}$/.test(x))||new Set(P.SC5).size!==24)err('page 5 should be 24 different exercises of sixteen stickings');
console.log('page 5: '+P.SC5.length+' exercises, used by '+all.filter(d=>d.book).map(d=>d.id+' '+d.first+' to '+(d.first+d.count-1)).join(', '));
console.log(bad?bad+' problems':'plan ok');process.exit(bad?1:0);
