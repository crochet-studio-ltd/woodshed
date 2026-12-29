{
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* The three strands, in the order a session takes them. */
const STRANDS=[['hands','Hands',HANDS,HANDS_ORDER,'Three minutes at the start of every session, on a pad or the snare.'],
  ['kit','Round the kit',KIT,KIT_ORDER,'Liquid and powerful. Five minutes on Tuesdays, Thursdays and Saturdays. On Mondays at the studio it is the long work: one sticking round the kit for twenty minutes, then one groove held for twelve.'],
  ['jazz','Jazz',JAZZ,JAZZ_ORDER,'Time and independence. Five minutes on Wednesdays, Fridays and Sundays, and longer every Monday at the studio.']];
const DRILLS=[], byId={}, BLOCKS=[], ORDER={};
STRANDS.forEach(([s,,blocks,order])=>{ORDER[s]=order;blocks.forEach(b=>{BLOCKS.push({...b,strand:s});b.drills.forEach(d=>{const x={...d,strand:s,block:b.id,later:b.later};DRILLS.push(x);byId[x.id]=x})})});
const blockOf=d=>BLOCKS.find(b=>b.id===d.block), STRAND_NAME=Object.fromEntries(STRANDS.map(s=>[s[0],s[1]]));
/* The click plays a note value: so many clicks to a beat. Its sounds are named here and made further down. */
const NOTE={1:'Quarters',2:'Eighths',3:'Triplets',4:'Sixteenths',8:'32nds'};
const SND={wood:['Woodblock','cw',[.3,.85,1.15]],clave:['Clave','cc',[.34,1.3,1.6]],cow:['Cowbell','cb',[.29,.46,.63]],rim:['Rim click','X',[.3,.77,1]],beep:['Beep']};
const DAYN=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], MON=['January','February','March','April','May','June','July','August','September','October','November','December'];

/* ---------- dates, always local ---------- */
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>key(new Date()), toDate=k=>{const[a,b,c]=k.split('-').map(Number);return new Date(a,b-1,c)};
const add=(k,n)=>{const d=toDate(k);d.setDate(d.getDate()+n);return key(d)}, dow=k=>(toDate(k).getDay()+6)%7;
const nice=k=>{const d=toDate(k);return DAYN[dow(k)]+' '+d.getDate()+' '+MON[d.getMonth()]}, short=k=>{const d=toDate(k);return d.getDate()+' '+MON[d.getMonth()].slice(0,3)+' '+d.getFullYear()};

/* ---------- saved progress ---------- */
const STORE='woodshed.v1';
const fresh=()=>({v:1,drills:{},cur:{},log:{},goals:[],weekTarget:5,questions:'',focus:'',tunes:[],takes:[],sung:{},seen:{},bk:1,
  set:{click:1,click3:1,clickM:1,clickF:{},snd:'wood',acc:'wood',gap:0,mute:{},guide:true,band:true,auto:true,vClick:80,vKit:80,vBand:80,ride:'swing',feather:false,ramp:{on:false,step:2,every:4},dial:{code:'1111',voice:'S'}},backup:''});
const valid=o=>o&&typeof o==='object'&&o.v===1&&['drills','cur','log','set'].every(k=>o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k]))&&Array.isArray(o.goals);
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const load=o=>{const f=fresh(),s={...f,...o,set:{...f.set,...o.set}};s.set.ramp={...f.set.ramp,...(obj(s.set.ramp)?s.set.ramp:{})};s.set.dial={...f.set.dial,...(obj(s.set.dial)?s.set.dial:{})};
  if(!/^[0-7]{4}$/.test(s.set.dial.code))s.set.dial.code='1111';if(!RIDES[s.set.ride])s.set.ride='swing';if(!obj(s.set.mute))s.set.mute={};
  /* The click used to be 'all', '24', '1' or 'off'. It is now so many clicks to a beat, remembered apart for straight drills, drills counted in three, the metronome, and each of the free steps.
     Bass and keys used to share the guide sounds' volume. */
  const os=obj(o.set)?o.set:{}, div=(v,d)=>typeof v==='number'?(NOTE[v]?v:v===0?0:d):v==='off'?0:typeof v==='string'?1:d;
  s.set.click=div(os.click,1);s.set.click3=div(os.click3,s.set.click);s.set.clickM=div(os.clickM,1)||1;
  const cf=obj(os.clickF)?os.clickF:{};s.set.clickF={};for(const k of ['time'])if(NOTE[cf[k]]&&typeof cf[k]==='number'||cf[k]===0&&k!=='time')s.set.clickF[k]=cf[k];
  if(!SND[s.set.snd])s.set.snd='wood';if(s.set.acc!=='none'&&!SND[s.set.acc])s.set.acc='wood';
  for(const k of ['vClick','vKit','vBand'])if(typeof s.set[k]!=='number'||!(s.set[k]>=0&&s.set[k]<=100))s.set[k]=80;if(typeof os.vBand!=='number')s.set.vBand=s.set.vKit;
  delete s.pages; /* version 3.3 had the page pasted in on each device; it is part of the app now */
  /* The book drills used to count two notes to a beat. They now count four, as the page groups them, so a saved tempo halves and the speed stays where it was. */
  if(o.bk!==1)for(const d of DRILLS)if(d.book&&obj(s.drills[d.id])){const x=s.drills[d.id]=JSON.parse(JSON.stringify(s.drills[d.id])),h=v=>Math.max(20,Math.round(v/2));
    if(x.bpm>0)x.bpm=h(x.bpm);if(x.goal>0)x.goal=h(x.goal);if(obj(x.days))for(const k in x.days)if(obj(x.days[k])&&x.days[k].b>0)x.days[k].b=h(x.days[k].b);delete x.last;delete x.at}
  s.bk=1;
  for(const k of ['tunes','takes'])if(!Array.isArray(s[k]))s[k]=[];for(const k of ['sung','seen'])if(!obj(s[k]))s[k]={};return s};
let S=fresh(), canSave=true;
try{const r=localStorage.getItem(STORE);if(r){const o=JSON.parse(r);if(valid(o))S=load(o);else localStorage.setItem(STORE+'.unreadable',r)}localStorage.setItem(STORE+'.t','1')}catch(e){canSave=false}
const warn=m=>{const w=$('#warn');w.textContent=m;w.hidden=false};
const save=()=>{try{localStorage.setItem(STORE,JSON.stringify(S));canSave=true}catch(e){canSave=false}if(!canSave)warn('This browser is not letting the app save your progress. Try Chrome or Safari, and avoid private windows.')};
const D=id=>S.drills[id]||(S.drills[id]={bpm:byId[id].tempo[0],days:{}});
const peek=id=>S.drills[id]||{bpm:byId[id].tempo[0],days:{}};
const day=()=>{const t=today();return S.log[t]||(S.log[t]={secs:0,steps:{},note:''})};
/* Start, goal and stretch. A goal you set yourself always wins over the suggested one. */
const T=id=>{const [a,g,s]=byId[id].tempo,x=S.drills[id];return x&&x.goal?[Math.min(a,x.goal),x.goal,x.goal+(s-g)]:[a,g,s]};
/* Pages of cells: a list of bars to tick off. */
const isPage=d=>!!(d&&d.rows), codes=d=>d.rows.flatMap(r=>r[1]), skey=(voice,code)=>(voice&&voice!=='S'?voice+':':'')+code;
const sungIn=d=>codes(d).filter(c=>S.sung[skey(d.voice,c)]).length;
function cellBar(code,voice,ride,feather){
  const line=[...code].map(c=>CELLS[+c]).join(''), b={R:(RIDES[ride]||RIDES.swing)[1],H:HATS};
  if(voice==='SK'){let n=0,s='',k='';for(const c of line){if(c==='x'){s+=n%2?'.':'x';k+=n%2?'x':'.';n++}else{s+='.';k+='.'}}b.S=s;b.K=k}
  else b[voice==='K'?'K':'S']=line;
  if(feather&&voice==='S')b.K=FEATHER;
  return b;
}

/* ---------- what to practise ---------- */
const current=s=>{const pin=S.cur[s];return pin&&byId[pin]&&byId[pin].strand===s&&!peek(pin).learned?pin:ORDER[s].find(i=>!peek(i).learned)||null};
const learned=()=>DRILLS.filter(d=>peek(d.id).learned).map(d=>d.id);
/* What was played on a day: anything rated then, and anything played or marked as done without a rating. */
const yday=()=>add(today(),-1);
const logPlay=id=>{const d=day();if(!Array.isArray(d.ids))d.ids=[];if(id&&!d.ids.includes(id))d.ids.push(id)};
/* What a day's play was. Before version 4.4 a day kept no list, so a day with time on the clock counts as its plan. */
const dayIds=k=>{const d=S.log[k];if(!obj(d))return [];if(Array.isArray(d.ids)&&d.ids.length)return d.ids;
  const L=(d.secs||0)>=120&&obj(d.plan)?d.plan[d.mode||(dow(k)===0?'studio':'daily')]:null;return Array.isArray(L)?L.filter(x=>x&&x.id&&byId[x.id]).map(x=>x.id):[]};
/* When each drill was last played, before today: any day it was rated, played or marked as done. `last` is the latest of those days. */
const lastPlayed=()=>{const t=today(),m={},put=(i,k)=>{if(byId[i]&&k<t&&(!m[i]||k>m[i]))m[i]=k};
  for(const i in S.drills)if(obj(S.drills[i].days))for(const k in S.drills[i].days)put(i,k);for(const k in S.log)dayIds(k).forEach(i=>put(i,k));
  m.last=Object.values(m).sort().pop()||'';return m};
/* Today's drill in a strand. The first three unlearned drills take turns: the one played longest ago comes up, so nothing from the last session
   comes straight back. A drill chosen with "Work on this now" goes first, then takes its turn with the others. */
const TURNS=3;
const todays=(s,lp=lastPlayed())=>{const c=current(s);if(!c)return null;if(S.cur[s]===c&&lp[c]!==lp.last)return c;
  const L=[...new Set([c,...ORDER[s].filter(i=>!peek(i).learned)])].slice(0,TURNS).map((i,n)=>[lp[i]||'',n,i]).sort((a,b)=>a[0].localeCompare(b[0])||a[1]-b[1]);
  return (L.find(x=>x[0]!==lp.last||!lp.last)||L[0])[2]};
/* Lock in: whatever is most overdue. Drills finished today wait until tomorrow. */
const review=(n,skip=[],lp=lastPlayed())=>learned().filter(i=>!skip.includes(i)&&!byId[i].routes&&peek(i).learned!==today()&&!(lp.last&&lp[i]===lp.last)).sort((a,b)=>(peek(a).due||'').localeCompare(peek(b).due||'')).slice(0,n);
const mode=()=>{const t=S.log[today()];return t&&t.mode||(dow(today())===0?'studio':'daily')};
/* The plan is fixed once the day starts, so finishing a drill does not reshuffle the list. */
function plan(){
  const t=S.log[today()], m=mode();
  if(t&&t.plan&&t.plan.v===4&&t.plan[m])return t.plan[m].filter(s=>s.id?byId[s.id]:FREE[s.free]);
  const h=todays('hands'), k=todays('kit'), j=todays('jazz'), now=[h,k,j].filter(Boolean), L=[];
  if(m==='daily'){
    /* Kit and jazz take turns through the week. */
    const main=dow(today())%2===1?(k||j):(j||k), back=review(2,now);
    if(h)L.push({k:'hands',id:h,min:3,t:'Hands'});
    if(main)L.push({k:'main',id:main,min:back[0]?5:7,t:STRAND_NAME[byId[main].strand]});
    if(!h&&back[1])L.push({k:'back1',id:back[1],min:3,t:'Lock in'});
    if(back[0])L.push({k:'back0',id:back[0],min:2,t:'Lock in'});
  }else{
    /* The studio session is the long one: time on one thing, unbroken, is what gets a sticking round the kit. */
    const back=review(2,now);
    if(h)L.push({k:'hands',id:h,min:8,t:'Hands'});
    L.push({k:'run',id:'run',min:20,t:'The long run'});
    if(k&&k!=='run')L.push({k:'kit',id:k,min:12,t:'One groove, held'});
    if(j)L.push({k:'jazz',id:j,min:10,t:'Jazz'});
    back.forEach((b,i)=>L.push({k:'back'+i,id:b,min:3,t:'Lock in'}));
  }
  return L;
}
/* Steps with no drill behind them. There are none now; a plan saved by an older version may still name one, and it is dropped. */
const FREE={};
const stepName=s=>s.id?byId[s.id].name:FREE[s.free].name;
const stepNote=s=>{if(!s.id)return s.t;const d=byId[s.id],x=peek(s.id);return s.t+(d.routes?', sticking '+(x.at||d.first)+', '+ROUTES.filter((_,r)=>obj(x.got)&&x.got[(x.at||d.first)+'-'+r]).length+' of '+ROUTES.length+' routes ticked':'')+(isPage(d)?', '+sungIn(d)+' of '+codes(d).length+' bars ticked':', from '+x.bpm+' bpm')};

/* A rating. played = the fastest tempo held in the session, base = the tempo to come back to. */
function rate(id,feel,played,base){
  const d=D(id), t=today(), [st,goal,str]=T(id), dir=Math.sign(str-goal)||1, auto=S.set.auto!==false, pg=isPage(byId[id]);
  /* Rating twice in one day replaces the first rating. */
  if(d.last&&d.last.d===t){const b=JSON.parse(d.last.was);d.bpm=b.bpm;d.days=b.days;d.learned=b.learned;d.due=b.due;d.gap=b.gap}
  const up=Math.max(4,Math.ceil(Math.abs(goal-st)/6)); /* about a week of solid days from start to goal */
  const was=JSON.stringify({bpm:d.bpm,days:d.days,learned:d.learned,due:d.due,gap:d.gap});
  d.days[t]={f:feel,b:played};
  if(d.learned){
    d.gap=feel==='solid'?Math.min(60,(d.gap||3)*2):feel==='ok'?(d.gap||3):2;
    d.due=add(t,d.gap);
    const n=feel==='solid'?base+2*dir:feel==='no'?base-4*dir:base, lo=Math.min(st,goal,str,base), hi=Math.max(st,goal,str,base);
    d.bpm=pg||!auto?base:Math.max(lo,Math.min(hi,n));
  }else{
    d.bpm=pg||!auto?base:Math.max(20,feel==='solid'&&played>=base?Math.max(base,Math.min(goal,base+up)):feel==='no'?base-6:base);
    const good=Object.values(d.days).filter(x=>x.f==='solid'&&x.b>=goal).length;
    if(!pg&&good>=3){d.learned=t;d.gap=3;d.due=add(t,3)}
  }
  d.last={d:t,was};
  save();
}

/* ---------- sound ---------- */
let ac,out,noise,bus={};
const vol=v=>Math.pow(Math.max(0,Math.min(100,v))/80,2);
const levels=()=>{bus.kit.gain.value=vol(S.set.vKit);bus.band.gain.value=vol(S.set.vBand);bus.click.gain.value=vol(S.set.vClick)};
function audio(){
  if(!ac){
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
    ac=new (window.AudioContext||window.webkitAudioContext)();
    const c=ac.createDynamicsCompressor();out=ac.createGain();out.gain.value=.62;out.connect(c);c.connect(ac.destination);
    for(const k of ['kit','click','band']){bus[k]=ac.createGain();bus[k].connect(out)}
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
  }
  levels();
  const wake=ac.state!=='running'?ac.resume():0;
  return Promise.all([wake,ready||(ready=loadSamples())]);
}
/* Recorded drums and bass. Each is trimmed to its first sound, so decoders that pad the start stay in time. */
let ready;const BUF={};
async function loadSamples(){
  const one=async b64=>{const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const b=await ac.decodeAudioData(u.buffer),d=b.getChannelData(0);let i=0;while(i<d.length&&Math.abs(d[i])<.07)i++;return {b,at:Math.max(0,i/b.sampleRate-.0008)}};
  await Promise.all(Object.entries(SAMPLES).map(async([k,l])=>{try{if(k==='bass'){BUF.bass=[];await Promise.all(Object.entries(l).map(async([n,x])=>BUF.bass.push({n:+n,...await one(x)})))}else BUF[k]=await Promise.all(l.map(one))}catch(e){}}));
}
const smp=(x,t,v,rate=1,len=0,to=bus.kit)=>{const n=ac.createBufferSource(),g=ac.createGain();n.buffer=x.b;n.playbackRate.value=rate;g.gain.setValueAtTime(v,t);if(len){g.gain.setValueAtTime(v,t+Math.max(.02,len-.06));g.gain.exponentialRampToValueAtTime(.0008,t+len+.05);}n.connect(g);g.connect(to);n.start(t,x.at);if(len)n.stop(t+len+.08);return g};
let openHat;const turn={};
/* Levels set by measured loudness, so the ride leads and the kick sits under it, as in a jazz mix. */
const GAIN={R:1,L:.9,C:1,O:.3,H:.53,S:.74,X:.77,K:.55,T:.48,F:.36,A:.32,Z:.38};
/* v is 0 to 1.2. Soft, medium and hard are separate recordings, and takes rotate so repeats never sound like a machine. */
function hit(voice,v,t,len,ch){
  const lay=v<.42?1:v<.92?2:3;
  let k=voice==='C'&&ch==='p'?'O':'HXALZ'.includes(voice)?voice:voice+lay;
  const set=BUF[k];if(!set||!set.length||!GAIN[k[0]])return (HIT[voice]||HIT.R)(t,Math.min(1,v),len);
  turn[k]=((turn[k]||0)+1)%set.length;
  if(openHat&&(voice==='C'||voice==='H')){try{openHat.gain.cancelScheduledValues(t);openHat.gain.setTargetAtTime(.0001,t,.012)}catch(e){}openHat=null}
  const g=smp(set[turn[k]],t,GAIN[k[0]]*Math.pow(v,1.15)*(.94+Math.random()*.12),1,voice==='Z'?Math.min(.6,len*1.7):0);if(k==='O')openHat=g;
}
function bass(m,t,v,len){const l=BUF.bass;if(!l||!l.length)return tone(t,.3*v,len,440*2**((m-69)/12),440*2**((m-69)/12)*.999,'triangle',bus.band);const x=l.reduce((a,b)=>Math.abs(b.n-m)<Math.abs(a.n-m)?b:a);smp(x,t,.42*v,2**((m-x.n)/12),len,bus.band)}
function keys(notes,t,v,len){notes.forEach(m=>{const f=440*2**((m-69)/12);[[f,.075],[f*2.001,.018],[f*7,.004]].forEach(([q,a],i)=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=q;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(a*v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+Math.min(len,i?.5:2.4));o.connect(g);g.connect(bus.band);o.start(t);o.stop(t+len+.05)})})}
const env=(t,v,len,at=.001,to=bus.kit)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(v,.0002),t+at);g.gain.exponentialRampToValueAtTime(.0001,t+at+len);g.connect(to);return g};
const hiss=(t,v,len,type,f,q=.7,at)=>{const n=ac.createBufferSource(),b=ac.createBiquadFilter();n.buffer=noise;n.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;n.connect(b);b.connect(env(t,v,len,at));n.start(t,Math.random()*.5);n.stop(t+len+(at||0)+.05)};
const tone=(t,v,len,f1,f2,type='sine',to)=>{const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+Math.min(len,.12));o.connect(env(t,v,len,.001,to));o.start(t);o.stop(t+len+.05);return o};
/* Stand-ins, used for brushes and if a recording fails to load. */
const HIT={
  R:(t,v)=>{hiss(t,.16*v,.42,'highpass',7000);[3170,4310,5230].forEach(f=>tone(t,.028*v,.3,f,f*.999,'triangle'))},
  H:(t,v)=>hiss(t,.3*v,.055,'highpass',6000),
  X:(t,v)=>{tone(t,.4*v,.045,1750,1500,'triangle');hiss(t,.15*v,.02,'bandpass',2500)},
  S:(t,v)=>{hiss(t,.38*v,.13,'highpass',1800);tone(t,.3*v,.09,230,170,'triangle')},
  Z:(t,v)=>hiss(t,.3*v,.2,'highpass',1800),
  T:(t,v)=>tone(t,.6*v,.28,240,150),F:(t,v)=>tone(t,.7*v,.4,140,80),
  K:(t,v)=>{tone(t,.9*v,.22,130,48);hiss(t,.08*v,.015,'lowpass',3000)},
  B:(t,v)=>hiss(t,.26*v,.07,'bandpass',3200,.6),
  W:(t,v,len)=>hiss(t,.09*v,len*.55,'bandpass',2600,.5,len*.4)};
const VOL={X:1,x:.7,o:.26,w:.8,p:.7};
/* The click has three voices: 0 is the softer note between beats, 1 the beat, 2 the accent on beat 1, which can be a sound of its own.
   A sound is one instrument recorded three ways (or one recording, played a little higher for the accent), each at the level that makes the sounds as loud as one another.
   The beep is made here, and stands in if a recording fails to load. Clicks still to come are kept, so that Stop can call them off. */
let ticks=[];
function tick(t,tier){
  if(tier===2&&S.set.acc==='none')tier=1;
  const [,key,lv]=SND[tier===2?S.set.acc:S.set.snd]||SND.wood, set=key&&BUF[key];let n;
  if(set&&set.length){const x=set[set.length>2?tier:0],g=ac.createGain();n=ac.createBufferSource();n.buffer=x.b;n.tick=1;if(set.length<3&&tier===2)n.playbackRate.value=1.2;g.gain.value=lv[tier];n.connect(g);g.connect(bus.click);n.start(t,x.at)}
  else n=tone(t,[.13,.3,.5][tier],tier?.035:.025,[900,1150,1650][tier],[880,1100,1600][tier],'square',bus.click);
  ticks.push([t,n]);if(ticks.length>96){const now=ac.currentTime-.2;ticks=ticks.filter(x=>x[0]>now)}
}
const hush=()=>{if(!ac)return;const now=ac.currentTime;ticks.forEach(([t,n])=>{if(t>now)try{n.stop()}catch(e){}});ticks=[]};
/* Choosing a sound plays it once, unless the click is already running. */
const hear=tier=>{if(P&&P.on)return;Promise.resolve(audio()).then(()=>tick(ac.currentTime+.06,tier)).catch(()=>{})};
const ping=t=>[2100,2800].forEach((f,i)=>tone(t+i*.07,.3,.12,f,f*.999,'sine',bus.click));
const chime=()=>{const t=ac.currentTime+.05;[660,880,1100].forEach((f,i)=>tone(t+i*.16,.35,.5,f,f*.999,'sine',bus.click))};

/* ---------- bass and keys ----------
   Original parts. Each bar is [bass notes as [beat, pitch, beats long], chords as [beat, notes, beats long]]. */
const walk=(...n)=>n.map((m,i)=>[i,m,.92]), Dm=[53,57,60,64], G7=[53,57,59,64], Em=[55,59,62,66], Am=[55,60,64,71], F9=[57,60,63,67], Bb=[56,60,62,67];
const BAND={
  swing:[[walk(38,40,41,45),[[0,Dm,1.4],[1.667,Dm,.3]]],[walk(43,41,40,36),[]],[walk(38,45,48,45),[[1.667,G7,1.2]]],[walk(43,41,40,39),[[3.667,Dm,.8]]],[walk(38,41,45,48),[]],[walk(50,48,45,43),[[.667,G7,.3],[2,G7,1.5]]],[walk(41,43,45,40),[[1.667,Dm,.3]]],[walk(38,36,40,37),[[3,G7,.6]]]],
  waltz:[[walk(38,45,48),[[0,Dm,2.4]]],[walk(43,47,50),[[1.5,G7,1]]],[walk(38,45,41),[[0,Dm,2.4]]],[walk(43,41,40),[[1.5,G7,1]]]],
  gospel:[[walk(41,45,48,45),[[0,F9,.5],[1.667,F9,.3]]],[walk(46,50,48,46),[[0,Bb,.5],[2.667,Bb,.3]]],[walk(41,45,48,51),[[0,F9,.5],[1.667,F9,.3]]],[walk(48,46,45,43),[[1,Bb,.5],[3,Bb,.5]]]],
  broken:[[[[0,40,.7],[1.5,47,.45],[2.5,50,.4],[3.25,52,.6]],[[0,Em,3.4]]],[[[0,45,.7],[.75,45,.3],[1.75,43,.6],[2.5,45,.4],[3.5,47,.4]],[[.5,Am,3]]],[[[0,40,.7],[1.5,47,.45],[2.5,50,.4],[3.25,52,.6]],[[0,Em,1.4],[2.75,Em,1]]],[[[0,45,1.2],[1.75,48,.6],[2.5,47,.4],[3.25,43,.6]],[[.5,Am,3]]]]
};

/* ---------- the player ---------- */
let P=null, timer, raf, queue=[], lock, noLock=false;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const KIT_AT={R:'R',L:'R',A:'A',C:'H',H:'H',S:'S',X:'S',Z:'S',B:'S',W:'S',T:'T',F:'F',K:'K'};
/* The kit from above, as a line drawing: a ring for each drum and cymbal, named in small capitals. One fills for an instant when it sounds. */
function kit(){
  const fl=(id,x,y,r)=>`<circle class="fl" data-k="${id}" cx="${x}" cy="${y}" r="${r}"/>`;
  const cym=(id,x,y,r,l)=>`<g><circle cx="${x}" cy="${y}" r="${r}"/><circle class="in2" cx="${x}" cy="${y}" r="${(r*.28).toFixed(1)}"/><circle class="dot" cx="${x}" cy="${y}" r="1.5"/>${fl(id,x,y,r)}<text x="${x}" y="${y+r+14}">${l}</text></g>`;
  const drum=(id,x,y,r,l)=>`<g><circle cx="${x}" cy="${y}" r="${r}"/><circle class="in2" cx="${x}" cy="${y}" r="${r-4}"/><text class="in" x="${x}" y="${y+3}">${l}</text>${fl(id,x,y,r)}</g>`;
  return `<svg class="kit" viewBox="0 -14 440 294" role="img" aria-label="Drum kit seen from above, from the player's side"><circle class="rip" cx="220" cy="338" r="76" style="opacity:0"/>
${drum('K',230,46,48,'Kick')}${cym('A',97,73,38,'Crash')}${drum('T',193,114,32,'Tom')}${cym('H',55,184,34,'Hi-hat')}${drum('S',161,198,42,'Snare')}${drum('F',296,206,46,'Floor tom')}${cym('R',362,83,56,'Ride')}</svg>`;
}
/* The mark: a page of tab. Sixteen steps, the played ones large. */
const brand=sec=>`<div class="brand"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="3.75" cy="3.75" r="2"/><circle cx="9.25" cy="3.75" r="0.8" opacity=".5"/><circle cx="14.75" cy="3.75" r="2"/><circle cx="20.25" cy="3.75" r="2"/><circle cx="3.75" cy="9.25" r="0.8" opacity=".5"/><circle cx="9.25" cy="9.25" r="2"/><circle cx="14.75" cy="9.25" r="0.8" opacity=".5"/><circle cx="20.25" cy="9.25" r="0.8" opacity=".5"/><circle cx="3.75" cy="14.75" r="2"/><circle cx="9.25" cy="14.75" r="0.8" opacity=".5"/><circle cx="14.75" cy="14.75" r="2"/><circle cx="20.25" cy="14.75" r="0.8" opacity=".5"/><circle cx="3.75" cy="20.25" r="0.8" opacity=".5"/><circle cx="9.25" cy="20.25" r="2"/><circle cx="14.75" cy="20.25" r="0.8" opacity=".5"/><circle cx="20.25" cy="20.25" r="2"/></svg>Takt<button class="link how" data-a="help" data-v="${sec}">How this page works</button></div>`;

const counts=d=>{const n=(d.beats||4),o=[];for(let b=1;b<=n;b++)o.push(...(d.sub===4?[b,'e','&amp;','a']:d.sub===2?[b,'&amp;']:d.sub===3?[b,'·','a']:[b]));return typeof d.count==='string'?[...d.count]:o};
function grid(d){
  const n=(d.beats||4)*d.sub;
  if(!Object.keys(VOICES).some(v=>d.bars.some(b=>b[v])))return '';
  return d.bars.map((b,bi)=>{
    const vs=Object.keys(VOICES).filter(v=>b[v]);
    let h=`<div class="grid" style="grid-template-columns:auto repeat(${n},minmax(0,1fr))"><span>${d.bars.length>1?'Bar '+(bi+1):'Count'}</span>`+counts(d).map((c,i)=>`<em class="${i%d.sub?'':'bt'}" data-c="${bi}-${i}">${c}</em>`).join('');
    if(b.stick)h+='<span>Hand</span>'+[...b.stick].map((c,i)=>`<em data-c="${bi}-${i}">${c==='.'?'':c}</em>`).join('');
    vs.forEach(v=>{h+=`<span data-vo="${v}">${VOICES[v]}</span>`+[...b[v]].map((c,i)=>`<b class="${c==='-'?'h':c==='.'?'':c} ${i%d.sub?'':'bt'}" data-vo="${v}" data-c="${bi}-${i}"></b>`).join('')});
    return h+'</div>'}).join('');
}
const sayGrid=d=>d.bars.map((b,i)=>(d.bars.length>1?'Bar '+(i+1)+'. ':'')+Object.keys(VOICES).filter(v=>b[v]).map(v=>VOICES[v]+' on '+[...b[v]].map((c,j)=>'xXowp'.includes(c)?(Math.floor(j/d.sub)+1)+(j%d.sub?' part '+(j%d.sub+1):''):'').filter(Boolean).join(', ')).join('. ')).join('. ');
const dots=c=>[...CELLS[+c]].map(x=>`<i class="${x==='x'?'on':''}"></i>`).join('');

const DIAL={dial:true,name:'Dial a bar',sub:3,band:'swing',tempo:[70,70,110],
  how:'Build any bar from the seven cells, one cell for each beat. Use it to follow a page of The Power of Practice bar by bar, or to try a phrase of your own.',
  watch:'One bar, slowly, for as long as it takes. Tick it when it sounds like a phrase and not an exercise.'};
function open(step,list){
  const src=step.dial?DIAL:step.id?byId[step.id]:null, f=step.free?FREE[step.free]:step.click?{name:'Metronome',tempo:S.set.metro||100,gap:0}:null, ck=step.click?'clickM':src&&src.sub===3?'click3':'click';
  const steps=S.log[today()]&&S.log[today()].steps||{}, x=src&&src.id?peek(src.id):null, lockin=/^back/.test(step.k||'');
  P={step,list,src,d:src,f,bpm:x?x.bpm:src?src.tempo[0]:f.tempo,ck,click:f&&!step.click?S.set.clickF[step.free]??f.click:S.set[ck],gap:0,beats:src?(src.beats||4):4,sub:src?src.sub:4,
    left:(step.min||0)*60,secs:0,on:false,taps:[],rated:steps[step.k],half:false,onBar:0,sungNow:0,ramp:{...S.set.ramp,on:!!S.set.ramp.on&&(!f||!!step.click)}};
  if(step.dial){P.voice=S.set.dial.voice;P.bpm=S.set.dial.bpm||70;setCode(S.set.dial.code)}
  else if(isPage(src)){
    const cs=codes(src), done=cs.filter(c=>S.sung[skey(src.voice,c)]);
    P.voice=src.voice;P.shuffle=lockin&&done.length>1;
    setCode(P.shuffle?done[Math.floor(Math.random()*done.length)]:(x.at&&cs.includes(x.at)&&!S.sung[skey(src.voice,x.at)]?x.at:cs.find(c=>!S.sung[skey(src.voice,c)])||cs[0]));
  }
  else if(src&&src.book){const ok=Number.isInteger(x.at)&&x.at>=src.first&&x.at<src.first+src.count;setEx(ok?x.at:src.first,ok?x.rt:0)}
  P.base=P.peak=P.bpm;P.ramp.to=finish();

  $('#play').hidden=false;document.body.style.overflow='hidden';try{Promise.resolve(audio()).catch(()=>{})}catch(e){}drawPlayer();$('#play').scrollTop=0;$('#pclose').focus();
}
const finish=()=>{const s=P.src,g=s&&s.id&&!isPage(s)?T(s.id)[1]:0;return g>P.bpm?g:Math.min(300,P.bpm+20)};
function setCode(c){P.code=c;P.onBar=0;P.d={...P.src,bars:[cellBar(c,P.voice,S.set.ride,S.set.feather)]};if(P.step.dial)S.set.dial.code=c;else if(P.src.id&&!P.shuffle)D(P.src.id).at=c}
/* A page of stickings from a book: the drill walks through some of its exercises, so many repeats of each.
   Each exercise is laid out under the count, and on the kit drill the right hand moves to the floor tom. */
const exStick=n=>SC5[n-1]||'';
/* Does the drill move on by itself after its repeats? Round the kit it stays where it is unless asked to move; on the pad it follows the book unless asked to stay.
   While the tempo is building nothing moves on. */
/* Round the kit there are two phases. First each route by itself, ticked when it flows. Then, with all five ticked, the five linked in a row. */
const gotKey=(n,r)=>n+'-'+r, gotOn=(n,r)=>{const g=peek(P.src.id).got;return !!(obj(g)&&g[gotKey(n,r)])}, gots=n=>ROUTES.filter((_,r)=>gotOn(n,r)).length, linkOpen=()=>gots(P.ex)===ROUTES.length;
const movesSet=()=>P.src.routes?S.set.moveRun===true&&linkOpen():S.set.moveBook!==false, moves=()=>movesSet()&&!P.ramp.on;
const exBar=(d,n,r)=>{const s=exStick(n),on=c=>[...s].map(x=>x===c?'x':'.').join('');
  if(d.routes){const rt=ROUTES[r||0],b={stick:s,K:'x.......x.......',H:'....x.......x...'};[...s].forEach((h,i)=>{const v=rt[h][i>>2],a=[...(b[v]||'.'.repeat(s.length))];a[i]='x';b[v]=a.join('')});return b}
  return d.onKit?{stick:s,F:on('R'),S:on('L'),K:'x.......x.......'}:{stick:s,S:'x'.repeat(s.length)}};
function setEx(n,r){r=P.src.routes&&ROUTES[r]?r:0;P.ex=n;P.rt=r;P.rep=0;P.d={...P.src,bars:[exBar(P.src,n,r)]};if(S.drills[P.src.id]||n!==P.src.first||r){D(P.src.id).at=n;D(P.src.id).rt=r}}
const groups=s=>[0,1,2,3].map(i=>s.slice(i*4,i*4+4));
function exChooser(){
  const s=P.src;
  return s.routes?`<div id="proutes">${routeChooser()}</div><div id="pmove">${moveChooser()}</div>`:`<fieldset><legend>Exercises ${s.first} to ${s.first+s.count-1} on page 5. Tap one to start from it</legend>${exList()}</fieldset>`+moveChooser();
}
function exList(){const s=P.src, now=P.want||P.ex;
  return `<div class="exlist">${[...Array(s.count)].map((_,i)=>{const n=s.first+i,k=exStick(n);
    return `<button class="exb" data-a="ex" data-v="${n}" aria-pressed="${n===now}" aria-label="Exercise ${n}: ${groups(k).join(', ')}"><b>${n}</b>${groups(k).map(g=>`<span>${g}</span>`).join('')}</button>`}).join('')}</div>`}
const moveChooser=()=>{const s=P.src,on=movesSet(),n=s.routes?gots(P.ex):0;
  if(s.routes)return `<fieldset><legend>Then link all five</legend>${linkOpen()?`<div class="opts"><button data-a="move" data-v="0" aria-pressed="${!on}">One route at a time</button><button data-a="move" data-v="1" aria-pressed="${on}">Link all five, ${s.reps} repeats each</button></div><small>${on&&P.ramp.on?'While the tempo is building it stays on one route.':'Linked, the five routes follow one another round and round. It never goes on to the next sticking by itself.'}</small>`:`<small>A second phase, for when each route flows by itself. Tick the routes as you get them: ${n} of ${ROUTES.length} ticked for this sticking.</small>`}</fieldset>`;
  return `<fieldset><legend>Moving on</legend><div class="opts"><button data-a="move" data-v="0" aria-pressed="${!on}">Stay until I change it</button><button data-a="move" data-v="1" aria-pressed="${on}">Move on after ${s.reps} repeats</button></div>${on&&P.ramp.on?'<small>While the tempo is building it stays where it is.</small>':''}</fieldset>`};
const exAll=()=>`<details class="exall"><summary>All ${P.src.count} stickings on page 5</summary><p class="key">One is plenty for a session. Tap another to change.</p>${exList()}</details>`;
const routeNow=()=>P.wantRt!=null?P.wantRt:P.rt;
const routeChooser=()=>`<fieldset><legend>Five routes for this sticking. Stay on one until it flows, then tick it and tap the next</legend><div class="opts">${ROUTES.map((r,i)=>`<button class="rtb" data-a="route" data-v="${i}" aria-pressed="${i===routeNow()}">${i+1} ${r.n}${gotOn(P.want||P.ex,i)?' ✓':''}</button>`).join('')}</div></fieldset>`;
const handsNow=()=>(P.src.routes?`<div class="row stk"><button data-a="ex" data-v="${P.src.first+(P.ex-P.src.first+P.src.count-1)%P.src.count}" aria-label="Previous sticking">Previous</button><b>Sticking ${P.ex} of ${P.src.count}</b><button data-a="ex" data-v="${P.src.first+(P.ex-P.src.first+1)%P.src.count}" aria-label="Next sticking">Next</button></div><p class="route"><b>Route ${P.rt+1} of ${ROUTES.length}: ${ROUTES[P.rt].n}.</b> ${ROUTES[P.rt].say}${moves()?` <b>Next: ${ROUTES[(P.rt+1)%ROUTES.length].n}.</b>`:''}</p><div class="row" style="margin-bottom:14px"><button data-a="got" aria-pressed="${gotOn(P.ex,P.rt)}">${gotOn(P.ex,P.rt)?'✓ Ticked. Tap to untick':'This route flows. Tick it'}</button></div>`:'')+`<div class="cells hands" aria-label="Exercise ${P.ex}, beat by beat">${groups(exStick(P.ex)).map((g,i)=>`<div><small>Beat ${i+1}</small><b class="big">${g}</b></div>`).join('')}</div>`;
/* Redraw what a change of bar or exercise touches, and leave the rest of the player alone. */
function reshow(){const g=$('#pgrid'),t=$('#ptick');if(g)g.innerHTML=gridBox();if(t)t.innerHTML=tickBox();$$('.code').forEach(e=>e.setAttribute('aria-pressed',e.dataset.v===P.code));$$('.exb').forEach(e=>e.setAttribute('aria-pressed',+e.dataset.v===(P.want||P.ex)));const pr=$('#proutes'),pm=$('#pmove');if(pr)pr.innerHTML=routeChooser();if(pm)pm.innerHTML=moveChooser()}
const vidRow=k=>{const v=VIDEOS[k];return v?`<li class="vid"><div><a href="https://youtu.be/${v.id}" target="_blank" rel="noopener">${esc(v.t)}</a><small>${esc(v.by)}, ${v.min} min. Needs internet.</small></div><button data-a="seen" data-v="${k}" aria-pressed="${!!S.seen[k]}">${S.seen[k]?'Seen':'Mark as seen'}</button></li>`:''};
function chooser(){
  const s=P.src;
  if(s.dial)return `<fieldset><legend>The bar: one cell for each beat</legend>${[0,1,2,3].map(b=>`<div class="crow"><small>Beat ${b+1}</small>${[0,1,2,3,4,5,6,7].map(c=>`<button class="cell" data-a="cell" data-v="${b}-${c}" aria-pressed="${+P.code[b]===c}" aria-label="Beat ${b+1}: ${c?'cell '+c+', '+CELL_NAMES[c]:'rest'}"><b>${c||'–'}</b><span class="dots">${dots(c)}</span></button>`).join('')}</div>`).join('')}</fieldset>
  <fieldset><legend>Play the cells on</legend><div class="opts">${[['S','Snare'],['K','Kick'],['SK','Snare then kick']].map(v=>`<button data-a="voice" data-v="${v[0]}" aria-pressed="${P.voice===v[0]}">${v[1]}</button>`).join('')}</div></fieldset>`;
  return `<fieldset><legend>${s.page>1?'The bars on page '+s.page:'The bars'}. Tap one to work on it</legend>${s.rows.map(r=>`<div class="crow"><small>${esc(r[0])}</small>${r[1].map(c=>{const k=S.sung[skey(s.voice,c)];return `<button class="code${k?' sung':''}" data-a="code" data-v="${c}" aria-pressed="${c===P.code}" aria-label="Bar ${c.split('').join(' ')}${k?', ticked':''}">${c}${k?' ✓':''}</button>`}).join('')}</div>`).join('')}</fieldset>`;
}
const cellsNow=()=>`<div class="cells" aria-label="Cells in this bar">${[...P.code].map((c,i)=>`<div><small>Beat ${i+1}</small><b class="big">${+c||'–'}</b><span class="dots">${dots(c)}</span><small>${CELL_NAMES[+c]}</small></div>`).join('')}</div>`;
const tickBox=c=>{c=c||P.code;const k=S.sung[skey(P.voice,c)];return `<div class="row tickbox">${k?`<b>Ticked on ${nice(k)}.</b><button data-a="unsing">Untick</button>`:c===P.code?`<button class="main" data-a="sing">It sings. Tick and date it</button>`:`<b>Bar ${c} comes in on the next bar line.</b>`}<small id="pbar"></small></div>`};
const gridBox=()=>`${P.code?cellsNow():P.ex?handsNow():''}<div role="img" aria-label="${esc(sayGrid(P.d))}">${grid(P.d)}</div>`;
function drawPlayer(){
  const {step,d,f,src}=P, vs=d?Object.keys(VOICES).filter(v=>src&&src.routes?'RCHSTFK'.includes(v):d.bars.some(b=>b[v])):[], pg=!!P.code, R=P.ramp;
  const opt=(act,v,cur,l)=>`<button data-a="${act}" data-v="${v}" aria-pressed="${String(cur)===String(v)}">${l}</button>`;
  const tg=src&&src.id&&!pg?T(src.id):null, own=src&&src.id&&peek(src.id).goal, vids=(src&&src.video||f&&f.video||[]);
  $('#play').innerHTML=`<div class="split"><section class="stage"><div class="top"><div class="row"><button id="pclose" data-a="close">Close</button><button data-a="phelp">Help</button></div><span class="big time" id="ptime"></span></div>${kit()}
  <div class="lights" id="plights" aria-hidden="true">${[...Array(P.beats)].map(()=>'<i></i>').join('')}</div><div class="say big" id="psay" role="status"></div>
  <div class="tempo"><button data-a="bpm" data-v="-5" aria-label="5 slower">−5</button><button data-a="bpm" data-v="-1" aria-label="1 slower">−1</button><div class="big"><span id="pbpm" aria-live="polite"></span><small>beats a minute</small></div><button data-a="bpm" data-v="1" aria-label="1 faster">+1</button><button data-a="bpm" data-v="5" aria-label="5 faster">+5</button></div>
  <input type="range" id="pslide" min="20" max="300" step="1" aria-label="Tempo, from 20 to 300">
  <button class="go" data-a="go" id="pgo">Start</button>
  <div class="row under"><button data-a="tap">Tap tempo</button><button data-a="half" aria-pressed="${P.half}">Half speed</button>${tg?`<button data-a="mygoal">Make this my goal</button>`:''}</div>
  ${tg?`<p class="tl">Start ${tg[0]}, goal ${tg[1]}, stretch ${tg[2]}. Three solid days at the goal and it counts as learned.${own?' The goal is yours. <button class="link" data-a="cleargoal">Use the suggested one</button>':''}</p>`:pg?`<p class="tl">The book starts at 70. Any tempo you set is remembered.</p>`:''}</section>
  <section class="side"><h2 id="ptitle">${esc(src?src.name:f.name)}</h2>
  ${src&&src.page?`<p class="tag">The Power of Practice, page ${src.page}</p>`:''}
  ${step.min>=10&&src&&!src.routes?`<p class="route"><b>${step.min} minutes without stopping.</b> Pick a tempo you can hold and change nothing. The flow comes late, so stay for it.</p>`:''}
  <p>${esc(src?src.how:step.click?'Pick a tempo or tap one in. Everything below works here too: a gradual build, and any number of beats.':f.how)}</p>
  ${d&&vs.length?`<div class="row" style="margin-bottom:16px"><button class="main" data-a="demo" id="pdemo">Listen first</button><small>Hear it with everything on before you play.</small></div>`:''}
  ${pg?chooser()+`<div id="ptick">${tickBox()}</div>`:''}${P.ex?exChooser():''}
  ${d&&vs.length?`<div id="pgrid">${gridBox()}</div><p class="key">Laid out like drum tab, read left to right. Big dot: accent. Hollow dot: soft.${d.bars.some(b=>(b.C||'').includes('p'))?' Ring: open hi-hat.':''}${d.bars.some(b=>b.W)?' Bar: brush sweep.':''}${pg?' Three dots show where a cell\'s notes fall inside the beat.':''}</p>`:''}
  ${src&&src.routes?exAll():''}
  ${step.click?'':`<p><b>Watch for:</b> ${esc(src?src.watch:f.watch)}</p>`}
  ${src&&src.track?`<p><b>Have this in your ear:</b> ${esc(src.track)}, ${esc(src.on)}. ${esc(src.listen)}</p>`:''}
  ${vids.length?`<h3>Watch at home</h3><ul class="vids">${vids.map(vidRow).join('')}</ul>`:''}
  ${pg?`<fieldset><legend>Ride cymbal</legend><div class="opts">${Object.entries(RIDES).map(([k,v])=>opt('ride',k,S.set.ride,v[0])).join('')}</div></fieldset>${P.voice==='S'?`<fieldset><legend>Kick</legend><div class="opts">${opt('feather',0,S.set.feather?1:0,'Leave it out')}${opt('feather',1,S.set.feather?1:0,'Feather every beat')}</div></fieldset>`:''}`:''}
  ${d&&d.band?`<fieldset><legend>Play with</legend><div class="opts"><button data-a="band" data-v="1" aria-pressed="${!!S.set.band}">Bass and keys</button></div></fieldset>`:''}
  ${d&&vs.length?`<fieldset><legend>Guide sounds. Turn off the part you are playing</legend><div class="opts">${opt('guide','all',S.set.guide?'all':'','All')}${S.set.guide?vs.map(v=>`<button data-a="mute" data-v="${v}" aria-pressed="${!S.set.mute[v]}">${VOICES[v]}</button>`).join(''):''}</div></fieldset>`:''}
  ${step.click?`<fieldset><legend>Beats in a bar</legend><div class="opts">${[2,3,4,5,6,7].map(n=>opt('beats',n,P.beats,n)).join('')}</div></fieldset>`:''}
  <fieldset><legend>Click</legend><div class="opts">${Object.entries(NOTE).map(x=>opt('click',x[0],P.click,x[1])).join('')}${step.click?'':opt('click',0,P.click,'Off')}</div>
  <div class="rampset"><div class="pick"><small>Sound</small><div class="opts">${Object.entries(SND).map(([k,v])=>opt('snd',k,S.set.snd,v[0])).join('')}</div></div><div class="pick"><small>Accent</small><div class="opts">${Object.entries(SND).map(([k,v])=>opt('acc',k,S.set.acc,v[0])).join('')}${opt('acc','none',S.set.acc,'None')}</div></div></div></fieldset>
  <fieldset><legend>Volume</legend><div class="vols"><label for="vClick">Click</label><input type="range" id="vClick" min="0" max="100" value="${S.set.vClick}">${d&&vs.length?`<label for="vKit">Guide sounds</label><input type="range" id="vKit" min="0" max="100" value="${S.set.vKit}">`:''}${d&&d.band?`<label for="vBand">Bass and keys</label><input type="range" id="vBand" min="0" max="100" value="${S.set.vBand}">`:''}</div></fieldset>
  ${f&&!step.click?'':`<fieldset><legend>Build the tempo as you play</legend><div class="opts">${opt('ramp',0,R.on?1:0,'Off')}${opt('ramp',1,R.on?1:0,'On')}</div>
  ${R.on?`<div class="rampset"><div class="opts"><small>Add</small>${[1,2,3,5].map(n=>opt('rstep',n,R.step,n)).join('')}<small>to the tempo</small></div><div class="opts"><small>every</small>${[1,2,4,8].map(n=>opt('revery',n,R.every,n)).join('')}<small>${R.every===1?'bar':'bars'}</small></div><div class="opts"><small>until it reaches</small><button data-a="rto" data-v="-5" aria-label="Finish 5 lower">−5</button><b class="big" id="prto">${R.to}</b><button data-a="rto" data-v="5" aria-label="Finish 5 higher">+5</button></div><small>Set the tempo you want to start from, then press Start. To wind down instead, set the finish below the start.</small></div>`:''}</fieldset>`}
  ${src&&src.id&&!pg?`<fieldset><legend>After a solid day</legend><div class="opts">${opt('auto',1,S.set.auto!==false?1:0,'Suggest the next tempo')}${opt('auto',0,S.set.auto!==false?1:0,'Leave the tempo to me')}</div></fieldset>`:''}
  ${noLock?'<p class="key">If the screen dims while you play, set Auto-Lock to Never in Settings, under Display and Brightness.</p>':''}
  ${step.k||src&&src.id?`<div class="feel" id="pfeel">${feelHtml()}</div>`:''}</section></div>`;
  paint();
}
function feelHtml(){
  const {src,rated}=P, nx=nextStep(), pg=isPage(src)&&!P.shuffle;
  if(P.easyNext)return `<p class="stepdone" role="status"><b>✓ Marked as learned.</b> Next in line: ${esc(byId[P.easyNext].name)}.</p><div class="row"><button class="main" data-a="easynext">Play it now</button><button data-a="feel" data-v="done">Leave it for another day</button></div>`;
  const all=P.list&&P.step.k?P.list.length:0, n=all?P.list.filter(x=>(S.log[today()]||{steps:{}}).steps[x.k]).length:0;
  const done=rated?`<p class="stepdone" role="status"><b>✓ ${all?`Step done, ${n} of ${all}.`:'Done.'}</b> ${esc(doneText())}</p><div class="row">${nx?`<button class="main" data-a="next">Next: ${esc(stepName(nx))}</button>`:`<button class="main" data-a="close">Finish</button>`}</div>`:'';
  if(pg)return rated?done:`<div class="row"><button class="main" data-a="feel" data-v="done">Done for today</button><small>Ticks are saved as you make them.</small></div>`;
  if(src&&src.id)return `<h3 style="margin-bottom:10px">How did that feel?</h3><div class="opts">${[['no','Not yet'],['ok','Getting there'],['solid','Solid'],...(isPage(src)||src.routes?[]:[['easy','Too easy']])].map(x=>`<button data-a="feel" data-v="${x[0]}" aria-pressed="${rated===x[0]}">${x[1]}</button>`).join('')}</div>${done}`;
  return rated?done:`<div class="row"><button class="main" data-a="feel" data-v="done">Done</button></div>`;
}
function doneText(){
  const {src}=P;if(!src||!src.id)return 'Saved.';const x=peek(src.id), pg=isPage(src);
  if(pg&&!P.shuffle){const n=sungIn(src),all=codes(src).length;return n>=all?'Every bar on this page is ticked. It comes back now and then so it stays with you.':`Saved. ${P.sungNow?P.sungNow+(P.sungNow===1?' bar':' bars')+' ticked today. ':''}${n} of ${all} so far.`}
  if(P.rated==='easy')return `Noted. It comes back in ${x.gap} days.`;
  if(x.learned===today())return `That one is learned. It comes back in ${x.gap} days so it stays with you.`;
  if(x.learned)return `Saved. You will see this again on ${nice(x.due)}${pg?'':', at '+x.bpm}.`;
  return `Saved. Next time starts at ${x.bpm}.`;
}
const nextStep=()=>{const s=S.log[today()]&&S.log[today()].steps||{};return P.list&&P.list.find(x=>x!==P.step&&x.k!==P.step.k&&!s[x.k])};
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function paint(){
  if(!P)return;$('#pbpm').textContent=P.bpm;$('#pslide').value=P.bpm;const g=$('#pgo');g.textContent=P.on?'Stop':P.secs?'Carry on':'Start';
  const tm=$('#ptime'), tx=P.left>0?mmss(P.left):P.step.min?'Time':mmss(P.secs);tm.textContent=tx;tm.classList.toggle('word',tx==='Time');
  const b=$('#pbar');if(b)b.textContent=P.onBar?'On this bar '+mmss(P.onBar)+(P.onBar>=300?'. Five minutes done.':''):'';
}
const level=()=>{const s=P.d&&P.d.shape;return s&&P.bar>=0?s[Math.floor(P.bar/P.d.shapeBars)%s.length]:null};
const slotTime=()=>60/P.bpm/P.sub;
/* Things that change on a bar line: the next bar of a page, a step of the tempo build, the next exercise in the book. */
function barStart(ev){
  const d=P.d, R=P.ramp;
  if(P.code&&!P.demo){
    if(P.shuffle&&P.bar>0&&P.bar%4===0){const l=codes(P.src).filter(c=>S.sung[skey(P.voice,c)]&&c!==P.code);if(l.length)P.want=l[Math.floor(Math.random()*l.length)]}
    if(P.want&&P.want!==P.code){setCode(P.want);ev.swap=true}P.want=null;
  }
  if(R.on&&!P.demo&&P.bar>0&&P.bar%R.every===0&&P.bpm!==R.to){P.bpm+=Math.sign(R.to-P.bpm)*Math.min(R.step,Math.abs(R.to-P.bpm));P.peak=Math.max(P.peak,P.bpm);ev.bpm=true}
  if(P.ex&&!P.demo&&P.bar>0){const s=P.src;P.rep++;
    if(P.want&&P.want!==P.ex){setEx(P.want);ev.swap=true}else if(P.wantRt!=null&&P.wantRt!==P.rt){setEx(P.ex,P.wantRt);ev.swap=true}
    else if(moves()&&P.rep>=s.reps){ping(ev.t);if(s.routes)setEx(P.ex,(P.rt+1)%ROUTES.length);else setEx(s.first+(P.ex-s.first+1)%s.count);ev.swap=true}
    P.want=P.wantRt=null}
}
/* The click's notes that fall inside one slot of the grid being played. n is how many there are to a beat: the first is the beat itself, and beat 1 takes the accent. */
function clicks(t,i,beat,n){const s=i%P.sub,from=s/P.sub-1e-4,to=(s+1)/P.sub-1e-4,bs=60/P.bpm;for(let j=0;j<n;j++){const p=j/n;if(p>=from&&p<to)tick(t+(p-s/P.sub)*bs,j?0:beat?1:2)}}
function schedule(){
  while(P&&P.on&&!P.end&&P.nt<ac.currentTime+.16){
    const t=P.nt, n=P.beats*P.sub, i=P.pos, beat=Math.floor(i/P.sub), onBeat=i%P.sub===0, show=P.d||P.click, ev={t,beat:onBeat&&show?beat:-1,hits:[],c:'',say:''};
    if(P.bar<0){clicks(t,i,beat,P.click||1);ev.say='Count in'}
    else{
      if(i===0)barStart(ev);
      const d=P.d, tr=d&&d.trade, solo=tr&&Math.floor(P.bar/tr)%2===1, demo=P.demo, quiet=!demo&&P.gap&&Math.floor(P.bar/P.gap)%2===1, lv=level(), k=lv?lv[0]:1;
      ev.say=demo?'Listen':solo?'Your four bars':quiet?'Sound off. Hold it':lv?lv[1]:P.ex?(P.src.routes?'Sticking '+P.ex+', route '+(P.rt+1):'Exercise '+P.ex)+', repeat '+(P.rep+1)+(moves()?' of '+P.src.reps:''):P.shuffle?'Bar '+P.code:'';
      if(!quiet){
        if(!demo&&P.click)clicks(t,i,beat,P.click);
        if(d&&d.band&&(S.set.band||demo)){
          const bs=60/P.bpm, m=BAND[d.band][P.bar%BAND[d.band].length], from=i/P.sub-1e-3, to=(i+1)/P.sub-1e-3, bv=.55+.4*Math.min(1,k);
          m[0].forEach(([b,nn,l])=>{if(b>=from&&b<to)bass(nn,t+(b-i/P.sub)*bs,bv,l*bs)});m[1].forEach(([b,nn,l])=>{if(b>=from&&b<to)keys(nn,t+(b-i/P.sub)*bs,bv,l*bs)});
        }
      }
      if(d&&!solo){
        const b=d.bars[P.bar%d.bars.length];
        /* Feel: skip notes sit a touch straighter as the tempo rises, and the broken-beat snare sits just behind. */
        const push=P.sub===3&&d.band==='swing'&&i%3===2?-Math.max(0,Math.min(P.bpm,260)-160)/100*.08*60/P.bpm:0;
        for(const v in b)if(v!=='stick'&&VOL[b[v][i]]){ev.hits.push(v);if(!quiet&&(demo||S.set.guide&&!S.set.mute[v])){let len=1;if(v==='W')while(len<n&&b.W[(i+len)%n]==='-')len++;const skip=v==='R'&&P.sub===3&&i%3===2?.82:1;hit(v,VOL[b[v][i]]*k*skip,t+push+(v==='S'&&d.band==='broken'?.009:0),len*slotTime(),b[v][i])}}
        ev.c=(P.bar%d.bars.length)+'-'+i;
      }else if(!d&&onBeat&&show)ev.hits.push('S');
      /* A silent bar is dark too, so the eyes can't keep the time for you. */
      if(quiet){ev.beat=-1;ev.hits=[];ev.c=''}
    }
    queue.push(ev);
    P.nt+=slotTime();if(++P.pos>=n){P.pos=0;P.bar++;if(P.demo&&P.bar>=P.demoBars){P.end=P.nt;break}}
  }
}
function frame(){
  if(!P||!P.on)return;
  const now=ac.currentTime-Math.min(.3,ac.outputLatency||0);let q,last;
  while(queue.length&&queue[0].t<=now){q=queue.shift();
    if(q.swap)reshow();
    if(q.bpm)paint();
    q.hits.forEach(v=>{const el=$(`#play .fl[data-k="${KIT_AT[v]}"]`);if(el)el.style.opacity=.9,el._t=performance.now()});
    if(q.beat>=0){$$('#plights i').forEach((e,i)=>e.classList.toggle('on',i===q.beat));$$('#pgrid .cells>div').forEach((e,i)=>e.classList.toggle('on',i===q.beat));if(!calm)P.rip=performance.now(),P.rip1=q.beat===0}
    last=q}
  if(last){$$('.at').forEach(e=>e.classList.remove('at'));if(last.c)$$(`[data-c="${last.c}"]`).forEach(e=>e.classList.add('at'));const s=$('#psay');if(s.textContent!==last.say)s.textContent=last.say}
  const n=performance.now(), rp=$('#play .rip');
  $$('#play .fl').forEach(e=>{if(e._t){const a=1-(n-e._t)/220;e.style.opacity=a>0?(.9*a).toFixed(2):0;if(a<=0)e._t=0}});
  if(rp&&P.rip){const k=(n-P.rip)/Math.min(620,54000/P.bpm);if(k<1){rp.setAttribute('r',(76+224*k).toFixed(1));rp.style.opacity=((1-k)*(P.rip1?.75:.4)).toFixed(2)}else{rp.style.opacity=0;P.rip=0}}
  raf=requestAnimationFrame(frame);
}
async function start(demo){
  const p=P;p.demo=!!demo;p.end=0;try{await audio()}catch(e){}if(P!==p||P.on)return;
  P.on=true;P.pos=0;P.bar=demo||!P.click&&!P.d?0:-1;P.nt=ac.currentTime+.12;queue=[];P.tickAt=performance.now();P.want=null;P.rep=0;
  if(!demo){P.base=P.bpm;P.peak=Math.max(P.peak,P.bpm)}
  P.demoBars=P.d?(P.d.shape?P.d.shape.length*P.d.shapeBars:Math.max(4,P.d.bars.length)):0;
  timer=setInterval(beat,25);frame();paint();
  try{lock=await navigator.wakeLock.request('screen')}catch(e){if(ios)noLock=true}
}
function beat(){
  if(!P||!P.on)return;
  if(P.end){if(ac.currentTime>P.end+.8)stop();return}
  if(P.nt<ac.currentTime-.3)P.nt=ac.currentTime+.05;
  schedule();
  if(P.demo)return;
  while(performance.now()-P.tickAt>=1000){P.tickAt+=1000;P.secs++;P.onBar++;day().secs++;if(P.code&&P.onBar===300)ping(ac.currentTime+.05);if(P.left>0&&--P.left===0)chime();if(P.secs===30)logNow();if(P.secs%10===0)save();paint()}
}
function stop(){
  if(!P)return;const was=P.on&&!P.demo;P.on=false;P.demo=false;P.end=0;clearInterval(timer);cancelAnimationFrame(raf);queue=[];hush();
  $$('.at').forEach(e=>e.classList.remove('at'));$$('#play .fl,#play .rip').forEach(e=>e.style.opacity=0);P.rip=0;$$('#plights i,#pgrid .cells>div').forEach(e=>e.classList.remove('on'));const s=$('#psay');if(s)s.textContent='';
  /* After a build, go back to where it started, ready for the next run. */
  if(was&&P.ramp.on&&P.bpm!==P.base)P.bpm=P.base;
  if(P.want&&P.code&&P.want!==P.code){setCode(P.want);P.want=null;const g=$('#pgrid');if(g){g.innerHTML=gridBox();$('#ptick').innerHTML=tickBox()}}
  if(P.ex){if(P.want&&P.want!==P.ex)setEx(P.want);else if(P.wantRt!=null&&P.wantRt!==P.rt)setEx(P.ex,P.wantRt);P.want=P.wantRt=null;P.rep=0;reshow()}
  if(lock){lock.release().catch(()=>{});lock=null}save();paint();
}
/* Whatever tempo you leave a drill at is where it opens next time. */
function keepTempo(){const s=P.step,src=P.src;if(s.click)S.set.metro=P.bpm;else if(s.dial)S.set.dial.bpm=P.bpm;else if(src&&src.id&&(isPage(src)||!P.rated))D(src.id).bpm=P.ramp.on?P.base:P.bpm}
/* Thirty seconds of playing counts, there and then, so leaving the app without pressing Close loses nothing. */
function logNow(){if(!P||P.secs<30||P.demoOnly)return;if(P.src&&P.src.id)logPlay(P.src.id);const st=day().steps;if(P.step.k&&!P.rated&&!st[P.step.k])st[P.step.k]='played'}
function close(){stop();keepTempo();if(P.easyNext){day().steps[P.step.k]='easy';P.easyNext=null}else if(P.secs>=30&&!P.demoOnly){if(P.src&&P.src.id)logPlay(P.src.id);if(P.step.k&&!P.rated)day().steps[P.step.k]='played'}save();P=null;$('#play').hidden=true;$('#phelp').hidden=true;$('#play').innerHTML='';document.body.style.overflow='';render()}
const setBpm=n=>{const o=P.bpm,R=P.ramp;P.bpm=Math.max(20,Math.min(300,Math.round(n)));if(!P.on&&R.on&&R.to!==o&&Math.sign(R.to-P.bpm)!==Math.sign(R.to-o)){R.to=Math.max(20,Math.min(300,R.to+P.bpm-o));const e=$('#prto');if(e)e.textContent=R.to}if(P.on){P.base=P.bpm;P.peak=Math.max(P.peak,P.bpm)}else P.base=P.peak=P.bpm;paint()};

/* ---------- views ---------- */
let tab='today';
const web=location.protocol.startsWith('http'), app=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true, ios=/iPad|iPhone/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent);
let offline=false, fresher=false;const offText=()=>offline?'Ready to use with no internet.':'Saving a copy for offline use. Stay online for a moment.';
const TABS=[['today','Today'],['path','Path'],['library','Library'],['log','Progress'],['help','Help']];
const mins=k=>S.log[k]?Math.round(S.log[k].secs/60):0, did=k=>S.log[k]&&(S.log[k].secs>=60||Object.keys(S.log[k].steps).length>0);
const pct=(a,b)=>b?Math.round(a/b*100):0;
const nextVideo=L=>{for(const s of L){const v=(s.id?byId[s.id].video:s.free&&FREE[s.free].video)||[];const k=v.find(x=>!S.seen[x]);if(k)return k}return null};
/* Help: a short account of each part of the app, in the order you meet them. The same sections open from the top of each page and from the player. */
const HELP=[
['today','Today',['Today lays out one session. Most days it is ten minutes: three for the hands and seven round the kit or on jazz (they take turns). Once you have learned a drill, the last two minutes go back to one, so it stays with you.','Choose <b>Studio session</b> for the long one, about fifty minutes. Its heart is <b>The long run</b>: twenty minutes on one sticking round the kit, slowly and then faster, then one groove held for twelve. Long, unbroken time is what builds dexterity and flow.','Press <b>Start</b> and the app takes you through the steps in order, or open any step on its own. A step is logged as done when you say how it felt, when you close it after playing, or when you press <b>Mark as done</b>. When every step is done the page says <b>Session done</b>.','What you play is logged as you play it, thirty seconds in. Whatever you played last time rests today: three drills in each strand take turns, and the one you played longest ago comes up. Under the steps are a lesson to watch at home, your week so far, and a line for what you noticed.']],
['player','The player',['Every drill opens in the player. On the left are the kit, the timer, the tempo and <b>Start</b>. On the right is what to play, laid out like drum tab and read left to right. A big dot is an accent and a hollow dot is soft.','<b>Listen first</b> plays a new drill with everything on. <b>Start</b> gives one bar of count-in, then the guide plays with you. A marker runs along the tab and each drum fills as it sounds.','<b>Guide sounds</b> turns off the part you are playing and keeps the rest.','When you stop, say how it felt. Be honest, as that answer sets the next tempo. <b>Too easy</b> marks the drill as learned and offers the next one in line there and then.']],
['tempo','Tempo',['Every tempo is yours, from 20 to 300. Drag the slider, use the buttons either side of the number, or tap it in with <b>Tap tempo</b>. <b>Half speed</b> halves it for a hard bar.','<b>Build the tempo as you play</b> raises it a little every few bars. <b>Make this my goal</b> sets your own goal for a drill in place of the suggested one.','A drill counts as learned after three solid days at its goal tempo. After that it comes back every so often so it stays with you.']],
['click','The click',['The click plays a note value: quarters, eighths, triplets, sixteenths or 32nds. It can also be off.','<b>Sound</b> and <b>Accent</b> are chosen apart, so beat 1 can stand out or not. Tapping one plays it.','Under <b>Volume</b>, three sliders set the click, the guide sounds, and the bass and keys apart. The app remembers your click for straight drills, triplet drills and the metronome separately.']],
['pages','The Power of Practice',['The jazz strand follows the book. Its seven chunks are the app\'s cells 1 to 7, with the same numbers, played against the ride and the hi-hat on 2 and 4.','Each page drill is one page of the book: tap a bar to work on it, and the four beats show which cell falls where. Stay on one bar, slowly, until it stops sounding like an exercise.','When a bar sings, press <b>It sings. Tick and date it</b>. A page is complete when every bar is ticked. <b>Dial a bar</b>, on Path, builds any bar from four cells.']],
['stick','Stick Control',['The hands strand works through page 5, a few exercises at a sitting. The drill lists them with their stickings. Tap one to start from it.','The exercise you are on is laid out beat by beat and again under the count. After twenty repeats a high ping sounds and the next exercise comes up. Under <b>Moving on</b> you can tell it to stay until you change it, and while the tempo is building it always stays. The drill reopens where you left it.','<b>Stick Control on the kit</b> takes the same page round the drums: right hand on the floor tom, left on the snare, kick on 1 and 3.','<b>Stickings round the kit</b> is the studio version, and it is slow work. One sticking has five routes: hands apart, two toms, right hand travelling, left hand travelling, both travelling. It stays on one route until you tap another. Start very slowly, then use <b>Build the tempo as you play</b>, and tick the route when it flows.','With all five routes of a sticking ticked, a second phase opens: <b>Link all five</b> plays them one after another, ten repeats each, and shows which comes next. It never goes on to the next sticking by itself. One sticking is plenty for a session, and the other 23 wait under <b>All 24 stickings</b>.']],
['path','Path',['Path is the whole plan: three strands, Hands, Round the kit and Jazz, each a run of drills in order. You work on one drill from each strand at a time.','<b>I have this already</b> skips a drill. <b>Work on this now</b> moves one to the front, where it takes turns with the next two. The bar under a drill shows your tempo against its goal.','<b>Open the metronome</b> is a plain click with nothing else.']],
['library','Library',['Lessons to watch at home, from Rick Dior and Keith Carlock. They need internet, so they are for home and not for the studio. Mark each as seen when you have watched it.','Then the records behind the drills, with what to listen for and carry into your playing, and the two books on the stand.']],
['log','Progress',['Four measures: days played against your weekly target, the tempo of each drill against its goal, drills learned, and bars ticked.','Below them are your focus for now, your own goals and tunes to play one day.','<b>Keep a copy</b> saves all your progress to a file, and loads one back. The version of the app is shown there too.']],
['studio','At the studio',['The app runs with no internet once it is on the device. On the iPad, open it in Safari, tap Share, then <b>Add to Home Screen</b>, and open it once from the new icon while you are online.','Always practise from the icon, as progress made in Safari stays in Safari. When a newer version is published, the app picks it up the next time it is opened with internet.']]];
const helpPart=([id,t,ps])=>`<section class="hrow" id="h-${id}"><h2>${t}</h2><div>${ps.map(x=>`<p>${x}</p>`).join('')}</div></section>`;
const VIEW={
help(){
  return `<section class="band hero">${brand('today').replace(/<button class="link how".*?<\/button>/,'')}<h1>How it works</h1><p style="margin-top:12px">Each part of the app in a few lines. It is all here with no internet.</p><div class="opts hnav">${HELP.map(([id,t])=>`<button data-a="help" data-v="${id}">${t}</button>`).join('')}</div></section><div class="band help">${HELP.map(helpPart).join('')}</div>`;
},
today(){
  const L=plan(), t=S.log[today()]||{steps:{},note:''}, m=mode(), nx=L.find(s=>!t.steps[s.k]), ms=L.find(s=>s.k==='run')||L.find(s=>s.k==='main'||s.k==='kit')||L.find(s=>s.id), main=ms&&byId[ms.id], tot=L.reduce((a,s)=>a+s.min,0), mon=add(today(),-dow(today()));
  const wk=DAYN.map((n,i)=>add(mon,i)), cnt=wk.filter(did).length, b=main&&blockOf(main), vid=nextVideo(L);
  const inst=fresher?`<section class="warn">A newer version of the app is ready. <button data-a="reload">Load it</button></section>`:web&&ios&&!app?`<section class="warn"><b>Put this on your iPad:</b> tap the Share button, then Add to Home Screen. Open it once from the new icon while you are still online. Practise from the icon, as progress made here in Safari stays in Safari.</section>`:web&&!S.set.seenOff?`<section class="warn" id="offbar"><span id="offt">${offText()}</span> ${offline?'<button data-a="okoff">Got it</button>':''}</section>`:'';
  return inst+`<section class="band hero"><div class="two"><div>${brand('today')}<p class="eyebrow">${nice(today())}</p>${nx?`<h1 style="margin:4px 0 12px">${esc(main?main.name:'Lock in')}</h1>${main?`<p>${esc(main.how)}</p>`:''}${b?`<p>${esc(b.name)}: ${esc(b.player)}.</p>`:''}`:`<h1 style="margin:4px 0 12px">Session done</h1><p>${L.length} of ${L.length} steps${mins(today())?', '+mins(today())+(mins(today())===1?' minute':' minutes')+' played':''}. That is ${cnt} of ${S.weekTarget} days this week.</p>`}
  <div class="row" style="margin:16px 0">${nx?`<button class="main" data-a="step" data-v="${nx.k}">${Object.keys(t.steps).length?'Carry on':'Start'}: ${tot} minutes</button>`:`<b class="tag">✓ Logged for ${nice(today())}</b>`}</div>
  <div class="row" role="group" aria-label="Session length"><button data-a="mode" data-v="daily" aria-pressed="${m==='daily'}">10 minutes</button><button data-a="mode" data-v="studio" aria-pressed="${m==='studio'}">Studio session</button></div></div>${kit('t')}</div></section>
  <section class="band"><h2>${m==='studio'?'Tonight\'s session':'Your ten minutes'}</h2><ol class="steps">${L.map(s=>`<li class="${t.steps[s.k]?'done':''}"><span class="big">${t.steps[s.k]?'✓':s.min}<small>${t.steps[s.k]?'done':'min'}</small></span><div><h3>${esc(stepName(s))}</h3><small>${t.steps[s.k]?'Done today'+({solid:': solid',ok:': getting there',no:': not yet',easy:': too easy'}[t.steps[s.k]]||''):esc(stepNote(s))}</small></div><div class="row">${t.steps[s.k]?'':`<button class="link" data-a="did" data-v="${s.k}" aria-label="Mark ${esc(stepName(s))} as done">Mark as done</button>`}<button data-a="step" data-v="${s.k}" aria-label="Open ${esc(stepName(s))}">${t.steps[s.k]?'Again':'Open'}</button></div></li>`).join('')}</ol>
  <p class="key" style="margin-top:14px">A step counts as done when you say how it felt, or close it after playing. Say <b>Too easy</b> and the next drill comes straight in. It is logged while you play, with nothing to press. What you played last time rests today.</p>${did(yday())?'':`<p class="key">Played yesterday and it did not log? <button class="link" data-a="yday">Mark yesterday as done</button> and today moves on to the next drills.</p>`}</section>
  ${vid?`<section class="band panel"><h2>To watch at home</h2><p>Goes with today's practice. Before or after, whenever suits.</p><ul class="vids">${vidRow(vid)}</ul></section>`:''}
  <section class="band ${vid?'':'panel'}"><div class="two top"><div><h2>${cnt} of ${S.weekTarget} days this week</h2><div class="week">${wk.map((k,i)=>`<div class="${did(k)?'on':''} ${k===today()?'now':''}"><i></i>${DAYN[i][0]}<span hidden>${did(k)?'played':''}</span></div>`).join('')}</div></div>
  <div><label for="note">What did you notice today?</label><textarea id="note" placeholder="Ride felt heavy until I loosened my grip">${esc(t.note)}</textarea></div></div></section>`;
},
path(){
  const lp=lastPlayed(), cu=STRANDS.map(s=>todays(s[0],lp));
  const row=d=>{const x=peek(d.id), pg=isPage(d), tag=x.learned?'Learned':cu.includes(d.id)?'Up today':'';
    const btn=`<div class="row"><button data-a="drill" data-v="${d.id}">${pg?'Open':'Play it'}</button>${x.learned?`<button data-a="unlearn" data-v="${d.id}">Put back on the list</button>`:(cu.includes(d.id)?'':`<button data-a="pin" data-v="${d.id}">Work on this now</button>`)+`<button data-a="know" data-v="${d.id}">I have this already</button>`}</div>`;
    if(pg){const n=sungIn(d),all=codes(d).length;return `<div class="drill"><div class="tag">${tag}</div><h3>${esc(d.name)}</h3>${/^p\d\d?$/.test(d.id)&&d.page>1?'':`<p>${esc(d.how)}</p>`}<div class="bar" role="img" aria-label="${n} of ${all} bars ticked"><i style="width:${pct(n,all)}%"></i></div><small>Page ${d.page} of the book. ${n} of ${all} bars ticked.</small>${btn}</div>`}
    const [a,g,s]=T(d.id),lo=Math.min(a,s)-10,hi=Math.max(a,g,s),pc=v=>Math.max(3,Math.min(100,(v-lo)/(hi-lo)*100)),n=Object.keys(x.days).length;
    return `<div class="drill"><div class="tag">${tag}</div><h3>${esc(d.name)}</h3><p>${esc(d.how)}</p><div class="bar" role="img" aria-label="Now ${x.bpm}, goal ${g}"><i style="width:${pc(x.bpm)}%"></i><b style="left:calc(${pc(g)}% - 3px)"></b></div><small>Now ${x.bpm}. Goal ${g}${x.goal?' (yours)':''}. Stretch ${s}.${n?' '+n+(n===1?' day':' days')+' on it.':''}</small>${btn}</div>`};
  const block=b=>{const k=b.drills.filter(d=>peek(d.id).learned).length,op=b.drills.some(d=>cu.includes(d.id));return `<details ${op?'open':''}><summary><span><span class="big" style="font-size:25px">${esc(b.name)}</span><br><small>${esc(b.player)}. ${k} of ${b.drills.length} learned</small></span></summary><p>${esc(b.why)}</p>${b.drills.map(d=>row(byId[d.id])).join('')}</details>`};
  return `<section class="band hero rings teal">${brand('path')}<h1>Your path</h1><p style="margin-top:12px">Three strands, one drill from each in a session. The first three in each strand take turns, so a session never repeats the one before. A drill counts as learned after three solid days at its goal tempo, and a page of cells when every bar is ticked. After that it comes back every so often so it stays with you. Every tempo is yours to change, and so is the order.</p><div class="row"><button class="main" data-a="metro">Open the metronome</button><button data-a="dial">Dial a bar</button></div></section>
  ${STRANDS.map(([s,name,blocks,,sub],i)=>`<section class="band ${i%2?'panel':''}"><h2>${name}</h2><p>${sub}</p>${blocks.map(block).join('')}</section>`).join('')}`;
},
library(){
  const recs=[...new Map(DRILLS.filter(d=>d.track&&!d.later).map(d=>[d.track+d.on,d])).values()], seen=Object.keys(VIDEOS).filter(k=>S.seen[k]).length;
  return `<section class="band hero rings rose">${brand('library')}<h1>Library</h1><p style="margin-top:12px">Lessons to watch at home, the records behind the drills, and how the two books fit in.</p></section>
  <section class="band"><h2>Watch at home</h2><p>${Object.keys(VIDEOS).length} lessons, picked to match the drills. Most are from Rick Dior's channel, with a few from Keith Carlock. They open in YouTube, so they need internet. ${seen} seen so far.</p>
  ${SHELF.map(([n,ks])=>`<details><summary><span><span class="big" style="font-size:25px">${esc(n)}</span><br><small>${ks.filter(k=>S.seen[k]).length} of ${ks.length} seen</small></span></summary><ul class="vids">${ks.map(vidRow).join('')}</ul></details>`).join('')}</section>
  <section class="band panel"><h2>Records behind the drills</h2><p>For listening, not for playing along. Each drill borrows one idea from one of these. Get the sound in your ear at home, then put it into the drill.</p><ul class="recs">${recs.map(d=>`<li><b>${esc(d.track)}</b>, ${esc(d.on)}<br><small>${esc(d.listen)}</small></li>`).join('')}</ul></section>
  <section class="band"><h2>The books on the stand</h2><div class="two top"><div><h3>Stick Control</h3><p>George Lawrence Stone. The hands strand works through page 5 in five sittings, twenty repeats of each exercise, then takes the same page onto the kit. Each exercise is laid out under the count, with the sticking beneath. The app counts the repeats and tells you when to move on.</p></div>
  <div><h3>The Power of Practice</h3><p>Andy Sturges. The jazz strand follows it. Page 1 gives the seven cells, which the book calls chunks, and the numbers here match the book's. System One, pages 2 to 22, pairs them off: one page for each pair, fourteen bars a page. Open the book at the page shown, and the app plays each bar, times you and keeps the ticks and dates.</p><p>From his checklist: slow tempo, five minutes or more on a bar, feather the kick, breathe, listen.</p></div></div></section>
  <section class="band panel"><h2>Setting up</h2><ul class="recs"><li><b>At home.</b> Run a cable from the iPad to the mix-in socket on your e-kit, so the click and the guide sounds arrive in your headphones with the drums. The iPad has no headphone socket, so this needs a USB-C to 3.5 mm adapter.</li><li><b>Not Bluetooth.</b> Wireless headphones and speakers delay the sound, which puts the click late. Use a cable.</li><li><b>At the studio.</b> Use headphones, or a speaker loud enough to hear over the kit. Open the app once at home first, so it is ready without internet.</li><li><b>Screen.</b> The app asks the iPad to stay awake while it plays. If it still dims, set Auto-Lock to Never while you practise.</li></ul></section>`;
},
log(){
  const ks=Object.keys(S.log).filter(did).sort().reverse(), mon=add(today(),-dow(today())), W=[...Array(8)].map((_,i)=>add(mon,-7*(7-i))).map(w=>({w,m:[...Array(7)].reduce((a,_,i)=>a+mins(add(w,i)),0)})), mx=Math.max(60,...W.map(x=>x.m)), l=learned();
  const live=DRILLS.filter(d=>!d.later), wk=DAYN.map((n,i)=>add(mon,i)), cnt=wk.filter(did).length, bars=Object.keys(S.sung).length, pages=DRILLS.filter(d=>isPage(d)&&sungIn(d)===codes(d).length).length;
  const mile=([s,name,blocks])=>`<div><h3>${name}</h3>${blocks.filter(b=>!b.later).map(b=>{const ds=b.drills,k=ds.filter(d=>peek(d.id).learned).length;return `<div class="mile"><small>${esc(b.name)}</small><div class="bar" role="img" aria-label="${k} of ${ds.length} learned"><i style="width:${pct(k,ds.length)}%"></i></div><small>${k} of ${ds.length}</small></div>`}).join('')}</div>`;
  const tempo=STRANDS.map(s=>current(s[0])).filter(i=>i&&!isPage(byId[i])).map(i=>{const x=peek(i),[a,g]=T(i);return `<li><b>${esc(byId[i].name)}</b><br><small>Started at ${a}. Now ${x.bpm}. Goal ${g}.</small></li>`}).join('');
  return `<section class="band hero rings">${brand('log')}<h1>${cnt} of ${S.weekTarget} days this week</h1><p style="margin-top:12px">Four measures: days played against your target, the tempo of each drill against its goal, drills learned, and bars ticked.</p>
  <div class="stats"><div><b class="big">${W[7].m}</b><small>minutes this week</small></div><div><b class="big">${l.filter(i=>!byId[i].later).length}</b><small>of ${live.length} drills learned</small></div><div><b class="big">${bars}</b><small>bars ticked</small></div><div><b class="big">${pages}</b><small>pages complete</small></div></div></section>
  <section class="band"><h2>Where you are</h2><div class="three">${STRANDS.map(mile).join('')}</div>${tempo?`<h3 style="margin-top:22px">Tempo on the drills you are working on</h3><ul class="recs">${tempo}</ul>`:''}</section>
  <section class="band panel"><div class="two top"><div><h2>Goals</h2><label for="wt">Days a week</label><select id="wt">${[2,3,4,5,6,7].map(n=>`<option ${n===S.weekTarget?'selected':''}>${n}</option>`).join('')}</select>
  <label for="focus" style="margin-top:14px">Your focus for now</label><textarea id="focus" placeholder="Technique first: even doubles, the seven cells, and getting round the kit without tension.">${esc(S.focus)}</textarea>
  <div style="margin:14px 0">${S.goals.map((g,i)=>`<div class="row" style="flex-wrap:nowrap"><label class="check" style="flex:1"><input type="checkbox" id="g${i}" data-goal="${i}" ${g.done?'checked':''}><span>${esc(g.t)}</span></label><button data-a="ungoal" data-v="${i}" aria-label="Remove ${esc(g.t)}">Remove</button></div>`).join('')}</div>
  <form id="gform" class="row" style="flex-wrap:nowrap"><input id="gnew" aria-label="New goal" placeholder="Doubles at 120 that sound like singles" style="flex:1"><button>Add</button></form></div>
  <div><h2>Tunes to play one day</h2><p>Heard something you would love to play? Note it here, and it can become the next goal.</p>
  <div style="margin:0 0 14px">${S.tunes.map((g,i)=>`<div class="row" style="flex-wrap:nowrap;padding:6px 0"><span style="flex:1">${esc(g.t)}<br><small>Added ${short(g.d)}</small></span><button data-a="untune" data-v="${i}" aria-label="Remove ${esc(g.t)}">Remove</button></div>`).join('')}</div>
  <form id="tform" class="row" style="flex-wrap:nowrap"><input id="tnew" aria-label="A tune to play one day" placeholder="Vitamin C, Can" style="flex:1"><button>Add</button></form></div></div></section>
  <section class="band"><div class="two top"><div><h2>Minutes each week</h2>${W.map(x=>`<div style="display:grid;grid-template-columns:62px 1fr 44px;gap:10px;align-items:center"><small>${toDate(x.w).getDate()} ${MON[toDate(x.w).getMonth()].slice(0,3)}</small><div class="bar"><i style="width:${x.m/mx*100}%"></i></div><b>${x.m}</b></div>`).join('')}</div>
  <div><h2>Questions for your teacher</h2><p>Jot things down as they come up, so a lesson starts with the right one.</p><textarea id="questions" aria-label="Questions for your teacher">${esc(S.questions)}</textarea></div></div></section>
  <section class="band"><h2>Practice diary</h2>${ks.slice(0,60).map(k=>`<div class="drill"><b>${nice(k)}</b> <small>${mins(k)} minutes${S.log[k].sung?', '+S.log[k].sung+(S.log[k].sung===1?' bar':' bars')+' ticked':''}</small>${S.log[k].note?`<p>${esc(S.log[k].note)}</p>`:''}</div>`).join('')||'<p>Your notes will collect here after your first session.</p>'}</section>
  <section class="band panel"><h2>Keep a copy</h2>${web?`<p id="off"><b>${offText()}</b></p>`:''}<p>Everything is saved in this browser on this device only. Save a copy now and then, and use it to move to another device.${S.backup?' Last copy: '+nice(S.backup)+'.':''}</p><div class="row"><button data-a="export">Save a copy</button><button data-a="import">Load a copy</button></div><input type="file" id="file" accept=".json,application/json" hidden><div id="confirm" role="status" style="margin-top:12px"></div><p class="key" style="margin-top:18px">Takt, version ${esc(BUILD)}. Time stretching by Signalsmith Stretch. Drum and bass sounds from two public-domain sample libraries: Virtuosity Drums by Versilian Studios and Meatbass by Karoryfer.</p></section>`;
}};
/* Drawing a tab again keeps the sections you had opened, so a tap inside one does not fold it away. */
let drawn='';
function render(){
  const keep=drawn===tab?[...$$('#view details')].map(d=>d.open):[];
  $('#view').innerHTML=VIEW[tab]();
  $$('#view details').forEach((d,i)=>{if(keep[i])d.open=true});drawn=tab;
  $('nav').innerHTML=TABS.map(t=>`<button data-a="tab" data-v="${t[0]}" aria-pressed="${t[0]===tab}">${t[1]}</button>`).join('');
}
let incoming=null;
const ACT={
  tab(v){tab=v;render();scrollTo(0,0)}, mode(v){day().mode=v;save();render()},
  step(v){const L=plan(),d=day();if(!d.plan||d.plan.v!==4)d.plan={v:4};d.plan[mode()]=L;save();open(L.find(s=>s.k===v),L)},
  drill(v){open({id:v})}, metro(){open({click:true})}, dial(){open({dial:true})},
  close, go(){P.on?stop():start()}, demo(){if(P.on)stop();start(true)}, band(){S.set.band=!S.set.band;save();redraw()}, bpm(v){setBpm(P.bpm+ +v)},
  tap(){const n=performance.now();if(P.taps.length&&n-P.taps[P.taps.length-1]>2600)P.taps=[];P.taps.push(n);P.taps=P.taps.slice(-6);if(P.taps.length>2)setBpm(60000*(P.taps.length-1)/(n-P.taps[0]))},
  half(){P.half=!P.half;setBpm(P.half?P.bpm/2:P.bpm*2);redraw()},
  mygoal(){D(P.src.id).goal=P.bpm;P.ramp.to=finish();save();redraw()}, cleargoal(){delete D(P.src.id).goal;P.ramp.to=finish();save();redraw()},
  click(v){P.click=+v;if(P.f&&!P.step.click)S.set.clickF[P.step.free]=+v;else S.set[P.ck]=+v;save();redraw()}, snd(v){S.set.snd=v;save();redraw();hear(1)}, acc(v){S.set.acc=v;save();redraw();hear(2)},
  beats(v){P.beats=+v;P.pos=0;redraw()},
  guide(){S.set.guide=!S.set.guide;save();redraw()}, mute(v){S.set.mute[v]=!S.set.mute[v];save();redraw()},
  got(){const x=D(P.src.id),k=gotKey(P.ex,P.rt);if(!obj(x.got))x.got={};if(x.got[k])delete x.got[k];else x.got[k]=today();save();reshow()},
  move(v){S.set[P.src.routes?'moveRun':'moveBook']=!!+v;save();redraw()},
  ramp(v){P.ramp.on=S.set.ramp.on=!!+v;if(P.ramp.on&&P.ramp.to<=P.bpm)P.ramp.to=finish();save();redraw()}, rstep(v){P.ramp.step=S.set.ramp.step=+v;save();redraw()}, revery(v){P.ramp.every=S.set.ramp.every=+v;save();redraw()},
  rto(v){P.ramp.to=Math.max(20,Math.min(300,P.ramp.to+ +v));$('#prto').textContent=P.ramp.to},
  auto(v){S.set.auto=!!+v;save();redraw()},
  ride(v){S.set.ride=v;save();swap(P.code,true)}, feather(v){S.set.feather=!!+v;save();swap(P.code,true)}, voice(v){P.voice=S.set.dial.voice=v;save();swap(P.code,true)},
  route(v){const n=+v;if(P.on&&!P.demo){P.wantRt=n===P.rt?null:n;$$('.rtb').forEach(e=>e.setAttribute('aria-pressed',+e.dataset.v===n))}else{if(P.on)stop();setEx(P.ex,n);save();redraw()}},
  code(v){swap(v)}, ex(v){const n=+v;if(P.on&&!P.demo){P.want=n===P.ex?null:n;$$('.exb').forEach(e=>e.setAttribute('aria-pressed',+e.dataset.v===n))}else{if(P.on)stop();setEx(n);save();redraw()}},
   cell(v){const [b,c]=v.split('-');swap(P.code.slice(0,+b)+c+P.code.slice(+b+1))},
  sing(){const src=P.src;S.sung[skey(P.voice,P.code)]=today();P.sungNow++;const d=day();d.sung=(d.sung||0)+1;let nx=P.code;
    if(src.id){const cs=codes(src),i=cs.indexOf(P.code),to=[...cs.slice(i+1),...cs.slice(0,i)].find(c=>!S.sung[skey(P.voice,c)]);if(to)nx=to;else{const x=D(src.id);if(!x.learned){x.learned=today();x.gap=7;x.due=add(today(),7)}}}
    save();swap(nx,true)},
  unsing(){const c=P.want||P.code;if(c!==P.code){delete S.sung[skey(P.voice,c)];save();return swap(c)}delete S.sung[skey(P.voice,P.code)];P.sungNow=Math.max(0,P.sungNow-1);save();swap(P.code,true)},
  feel(v){stop();const src=P.src;
    /* Too easy: the drill counts as learned from today, and the next one in its strand is offered there and then. */
    if(v==='easy'&&src&&src.id){const x=D(src.id),t=today(),was=x.learned;delete x.last;x.days[t]={f:'solid',b:P.bpm};
      if(was){x.gap=Math.min(60,(x.gap||3)*4);x.due=add(t,x.gap)}else{x.learned=t;x.gap=7;x.due=add(t,7);x.bpm=Math.max(P.bpm,T(src.id)[1]);if(S.cur[src.strand]===src.id)delete S.cur[src.strand];
        const nx=ORDER[src.strand].find(i=>!peek(i).learned&&!(P.list||[]).some(q=>q.id===i));if(nx&&P.step.k&&!/^back/.test(P.step.k)){P.easyNext=nx;logPlay(src.id);save();$('#pfeel').innerHTML=feelHtml();$('#pfeel').scrollIntoView({block:'nearest'});return}}
      day().steps[P.step.k||'x'+src.id]=v;P.rated=v;logPlay(src.id);save();$('#pfeel').innerHTML=feelHtml();$('#pfeel').scrollIntoView({block:'nearest'});return}
    P.easyNext=null;if(src&&src.id)logPlay(src.id);
    if(src&&src.id&&(!isPage(src)||P.shuffle)&&v!=='done')rate(src.id,v,P.peak,P.ramp.on?P.base:P.bpm);else{keepTempo();const x=src&&src.id&&D(src.id);if(x&&x.learned&&x.learned!==today()&&P.step.k){x.gap=Math.min(60,(x.gap||7)*2);x.due=add(today(),x.gap)}}const d=day();if(P.step.k)d.steps[P.step.k]=v;else if(src&&src.id)d.steps['x'+src.id]=v;P.rated=v;save();$('#pfeel').innerHTML=feelHtml();$('#pfeel').scrollIntoView({block:'nearest'})},
  next(){const n=nextStep(),l=P.list;stop();keepTempo();open(n,l)},
  easynext(){const st=P.step,l=P.list;st.id=P.easyNext;P.easyNext=null;P.rated=1;save();open(st,l)},
  /* Mark a step as done without playing it here, and mark yesterday as done when it was played but did not log. */
  did(v){const L=plan(),d=day(),st=L.find(x=>x.k===v);if(!st)return;if(!d.plan||d.plan.v!==4)d.plan={v:4};d.plan[mode()]=L;d.steps[v]='played';if(st.id)logPlay(st.id);save();render()},
  yday(){const k=yday(),d=S.log[k]||(S.log[k]={secs:0,steps:{},note:''}),m=d.mode||(dow(k)===0?'studio':'daily'),was=d.plan&&d.plan[m];
    const ids=(was?was.map(x=>x.id):['hands','kit','jazz'].map(x=>todays(x))).filter(i=>i&&byId[i]);d.ids=[...new Set([...(Array.isArray(d.ids)?d.ids:[]),...ids])];if(!Object.keys(d.steps).length)d.steps.said='played';d.secs=Math.max(d.secs||0,600);replan();render()},
  pin(v){S.cur[byId[v].strand]=v;replan();render()},
  know(v){const d=D(v),t=today();d.learned=add(t,-1);d.gap=7;d.due=add(t,7);if(!isPage(byId[v]))d.bpm=Math.max(d.bpm,T(v)[1]);delete d.last;replan();render()},
  unlearn(v){const d=D(v);d.learned=null;d.days={};delete d.last;if(!isPage(byId[v]))d.bpm=T(v)[0];S.cur[byId[v].strand]=v;replan();render()},
  seen(v){if(S.seen[v])delete S.seen[v];else S.seen[v]=today();save();if(P){const b=$(`#play [data-a="seen"][data-v="${v}"]`);if(b){b.setAttribute('aria-pressed',!!S.seen[v]);b.textContent=S.seen[v]?'Seen':'Mark as seen'}}else{const y=scrollY;render();scrollTo(0,y)}},
  okoff(){S.set.seenOff=true;save();render()}, reload(){location.reload()},
  help(v){tab='help';render();const e=$('#h-'+v);scrollTo(0,e?e.getBoundingClientRect().top+scrollY-12:0)},
  phelp(){const h=$('#phelp');if(!h.hidden){h.hidden=true;return}const d=P&&(P.src||P.d)||{},ids=['player','tempo','click'].concat(d.book?['stick']:d.rows?['pages']:[]);h.innerHTML=`<div class="top"><p class="eyebrow">Help</p><button data-a="phelp">Close help</button></div>`+HELP.filter(x=>ids.includes(x[0])).map(helpPart).join('');h.hidden=false;h.scrollTop=0},
  ungoal(v){S.goals.splice(+v,1);save();render()}, untune(v){S.tunes.splice(+v,1);save();render()},
  async export(){S.backup=today();save();const name='takt-'+today()+'.json', blob=new Blob([JSON.stringify(S,null,1)],{type:'application/json'});
    /* On an iPad the share sheet is the reliable way to save a file. */
    try{const f=new File([blob],name,{type:'application/json'});if(ios&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return render()}}catch(e){if(e&&e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);render()},
  import(){$('#file').click()},
  replace(){S=load(incoming);incoming=null;save();render();scrollTo(0,0)}, keep(){incoming=null;$('#confirm').innerHTML=''}
};
/* Change the bar on a page. While playing, a new bar comes in on the next bar line; the same bar with a new ride or voice changes at once. */
function swap(c,now){
  if(P.on&&!P.demo){
    if(c===P.code){const t=P.onBar;setCode(c);if(now)P.onBar=t;P.want=null;$('#pgrid').innerHTML=gridBox()}else P.want=c;
    $('#ptick').innerHTML=tickBox(c);
    $$('.code').forEach(e=>{e.setAttribute('aria-pressed',e.dataset.v===c);const k=S.sung[skey(P.voice,e.dataset.v)];e.classList.toggle('sung',!!k);e.textContent=e.dataset.v+(k?' ✓':'')});
    $$('.cell').forEach(e=>{const [b,x]=e.dataset.v.split('-');e.setAttribute('aria-pressed',c[+b]===x)});
    $$('[data-a="ride"],[data-a="feather"],[data-a="voice"]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.a==='ride'?e.dataset.v===S.set.ride:e.dataset.a==='voice'?e.dataset.v===P.voice:!!+e.dataset.v===!!S.set.feather));
  }else{if(P.on)stop();setCode(c);redraw()}
}
/* Changing the path mid-day only reshuffles steps not yet done. */
function replan(){const d=S.log[today()];if(d&&d.plan&&!Object.keys(d.steps).length)delete d.plan;save()}
function redraw(){const y=$('#play').scrollTop,sd=$('#play .side'),y2=sd?sd.scrollTop:0,a=document.activeElement&&document.activeElement.dataset;const s=a&&a.a?`#play [data-a="${a.a}"][data-v="${a.v}"]`:'';drawPlayer();$('#play').scrollTop=y;const n=$('#play .side');if(n)n.scrollTop=y2;const e=s&&$(s);if(e)e.focus({preventScroll:true})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&ACT[b.dataset.a])ACT[b.dataset.a](b.dataset.v)});
document.addEventListener('input',e=>{const x=e.target;if(x.id==='note'){day().note=x.value;save()}if(x.id==='questions'){S.questions=x.value;save()}if(x.id==='focus'){S.focus=x.value;save()}
  if(x.id==='pslide'&&P)setBpm(+x.value);
  if(/^v(Click|Kit|Band)$/.test(x.id)&&P){S.set[x.id]=+x.value;if(ac)levels()}});
document.addEventListener('change',e=>{const x=e.target;
  if(x.dataset.goal){S.goals[+x.dataset.goal].done=x.checked;save()}
  if(x.id==='wt'){S.weekTarget=+x.value;save();render()}
  if(/^v(Click|Kit|Band)$/.test(x.id))save();
  if(x.id==='file'&&x.files[0]){x.files[0].text().then(t=>{let o;try{o=JSON.parse(t)}catch(e){}if(!valid(o)){$('#confirm').textContent='That file is not a copy from this app. Nothing has changed.';return}incoming=o;$('#confirm').innerHTML=`<p>This replaces what is on this device with a copy holding ${Object.keys(o.log).length} days.</p><div class="row"><button class="main" data-a="replace">Replace</button><button data-a="keep">Keep what I have</button></div>`});x.value=''}});
document.addEventListener('submit',e=>{e.preventDefault();const id=e.target.id;
  if(id==='gform'){const v=$('#gnew').value.trim();if(v){S.goals.push({t:v});save();render();$('#gnew').focus()}}
  if(id==='tform'){const v=$('#tnew').value.trim();if(v){S.tunes.push({t:v,d:today()});save();render();$('#tnew').focus()}}
});
document.addEventListener('keydown',e=>{if(!P||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)ACT.go()}else if(e.key==='Escape')close();else if(e.key==='ArrowUp'){e.preventDefault();setBpm(P.bpm+1)}else if(e.key==='ArrowDown'){e.preventDefault();setBpm(P.bpm-1)}});
document.addEventListener('keyup',e=>{if(P&&e.code==='Space'&&e.target.tagName==='BUTTON')e.preventDefault()});
let shown=today(), reg;
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(P){stop();keepTempo()}save()}else{if(reg)reg.update().catch(()=>{});if(!P&&shown!==today()){shown=today();render()}}});
addEventListener('error',e=>warn('Something went wrong: '+(e.message||'unknown')+'. Your progress is saved. Close the app and open it again.'));
addEventListener('unhandledrejection',e=>{const m=e.reason&&(e.reason.message||e.reason.name)||'';if(!/NotAllowed|Abort/.test(m))warn('Something went wrong: '+m+'. Your progress is saved. Close the app and open it again.')});
if(!canSave)warn('This browser is not letting the app save your progress. Try Chrome or Safari, and avoid private windows.');
render();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
/* When served from a web address, keep a full copy on the device and offer Add to Home Screen. */
if(web&&'serviceWorker' in navigator){
  const l=document.createElement('link');l.rel='manifest';l.href='manifest.webmanifest';document.head.append(l);
  const had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(r=>{reg=r}).catch(()=>{});
  navigator.serviceWorker.ready.then(()=>caches.match('index.html')).then(r=>{if(r){offline=true;if(!P&&!/TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName))render()}}).catch(()=>{});
  /* A newer copy has arrived. Load it at once if nothing is in use, otherwise offer it. */
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had)return;if(!P&&!/TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName))location.reload();else fresher=true});
}
}
