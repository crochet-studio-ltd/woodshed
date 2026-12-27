/* Timing and loudness: every sound must start on the grid, the click must keep its note value, and the mix must stay clear of clipping.
   Run: node tests/check-sound.js, or name drills to run only those: node tests/check-sound.js y5 d2. Needs Playwright with Chromium.
   Small offsets are the feel, on purpose: the broken-beat snare sits 9 ms behind, and above 160 the swing skip note moves a little towards straight.
   Each run is [drill, tempo, all volume sliders (optional), clicks to a beat (optional, quarters if left out)]. */
let pw;try{pw=require('playwright')}catch(e){pw=require('/opt/node22/lib/node_modules/playwright')}const {chromium}=pw;const fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..'),U='file://'+(process.env.APP||ROOT+'/docs/')+'index.html';
const PL=new Function(fs.readFileSync(ROOT+'/src/plan.js','utf8')+';return [...HANDS,...KIT,...JAZZ].flatMap(b=>b.drills)')(),sub=Object.fromEntries(PL.map(d=>[d.id,d.sub]));
const RUNS=[['d2',130],['y2',92],['y5',130],['d11',105],['d13',175],['h9',150],['d10',130],['p2',70],['k7',110],['d21',100],['k2',100],['y4',78],['y5',160,100],['c3',110,100],
  ['h9',150,100,2],['h14',120,100,4],['h14',90,100,8],['y5',160,100,3],['y5',120,100,8],['c3',110,100,3],['k2',100,100,4],['d2',200,100,8]].filter(r=>process.argv.length<3||process.argv.includes(r[0]));
const bad=[];
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
for(let at=0;at<RUNS.length;at+=6)await Promise.all(RUNS.slice(at,at+6).map(async([id,bpm,vol,click])=>{
 const p=await b.newPage({viewport:{width:1024,height:1366}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{window.__t=[];window.__s=[];window.__n=0;const C=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...r){if(d===this.context.destination){const a=this.context.createAnalyser();a.fftSize=32768;C.call(this,a);window.__a=a}return C.call(this,d,...r)};const s=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(t){if(this.type==='square')__t.push(t);return s.call(this,t)};const z=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t,o){if(this.tick)__t.push(t);else if(this.buffer.duration<10)__s.push(t);return z.call(this,t,o)};const D=AudioContext.prototype.decodeAudioData;AudioContext.prototype.decodeAudioData=function(x){return D.call(this,x).then(r=>{__n++;return r})}});
 await p.goto(U);await p.click('nav [data-v=path]');await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));await p.click(`[data-a=drill][data-v=${id}]`);
 const set=(s,n)=>p.evaluate(([s,n])=>{const e=document.querySelector(s);if(!e)return;e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}))},[s,n]);await set('#pslide',bpm);if(vol)for(const s of ['#vKit','#vClick','#vBand'])await set(s,vol);
 if(click)await p.click(`[data-a=click][data-v="${click}"]`);const per=click||1;
 await p.waitForFunction(()=>window.__n>40);await p.click('#pgo');let pk=0;const says=new Set();for(let i=0;i<26;i++){await p.waitForTimeout(500);pk=Math.max(pk,await p.evaluate(()=>{const f=new Float32Array(__a.fftSize);__a.getFloatTimeDomainData(f);let m=0;for(const x of f)m=Math.max(m,Math.abs(x));return m}));says.add((await p.textContent('#psay')).replace(/ \d+ of/,' n of'))}
 const {t,s,n}=await p.evaluate(()=>({t:__t,s:__s,n:__n})),g=t.slice(1).map((x,i)=>x-t[i]),slot=60/bpm/sub[id],want=60/bpm/per;
 const off=s.map(x=>{const k=(x-t[0])/slot;return Math.abs(k-Math.round(k))*slot*1000}),worst=Math.max(0,...off),lo=Math.min(...g),hi=Math.max(...g),name=id+' at '+bpm+(click?' x'+click:'');
 if(errs.length)bad.push(name+': '+errs[0]);
 if(t.length<Math.floor(11*bpm/60*per))bad.push(name+': only '+t.length+' clicks');
 if(Math.abs(lo-want)>.001)bad.push(name+': shortest gap between clicks '+(lo*1000).toFixed(1)+' ms, want '+(want*1000).toFixed(1));
 if(click&&Math.abs(hi-want)>.001)bad.push(name+': longest gap between clicks '+(hi*1000).toFixed(1)+' ms, want '+(want*1000).toFixed(1));
 if(worst>Math.max(9.1,Math.max(0,Math.min(bpm,260)-160)/100*.08*60/bpm*1000+.1))bad.push(name+': a sound is '+worst.toFixed(1)+' ms off the grid');
 if(!(pk>.02))bad.push(name+': silence');if(pk>=.99)bad.push(name+': peak '+pk.toFixed(2)+', clipping');
 console.log(id.padEnd(4),'at',String(bpm).padEnd(3),vol?'vol '+vol:'       ',click?'x'+click:'  ','| decoded',n,'| clicks',String(t.length).padEnd(3),'gap',(lo*1000).toFixed(1)+'-'+(hi*1000).toFixed(1),'want',(want*1000).toFixed(1),'| hits',String(s.length).padEnd(3),'worst off-grid ms',worst.toFixed(1),'| peak',pk.toFixed(2),'|',[...says].filter(Boolean).join(' / '),errs.length?errs:'');await p.close()}));
await b.close();console.log('failed checks',bad);if(bad.length)process.exit(1)})()
