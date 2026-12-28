/* Checks for the practice app: sessions, book pages, the click, a page of stickings, tempo, saved progress, every drill, offline use and updates.
   Run: node tests/check-app.js [test names]. Needs Playwright with Chromium. Screenshots go to SHOTS, or the temp folder.
   Set BANNED to words that must never appear in the app, separated by |. */
let pw;try{pw=require('playwright')}catch(e){pw=require('/opt/node22/lib/node_modules/playwright')}const {chromium}=pw;const http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const A=process.env.APP||path.resolve(__dirname,'..','docs')+'/',O=(process.env.SHOTS||os.tmpdir()+'/woodshed-shots')+'/';fs.mkdirSync(O,{recursive:true});const U='file://'+A+'index.html';
const BANNED=new RegExp('\u2014'+(process.env.BANNED?'|'+process.env.BANNED:''));
const errs=[],bad=[];const ok=(c,m)=>{if(!c)bad.push(m)};
const page=async(b,o={})=>{const c=await b.newContext({viewport:{width:1024,height:1366},offline:true,...o}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));return p};
const over=async(p,n)=>{const w=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.querySelector('#play').scrollWidth,...[...document.querySelectorAll('#play .side,#play .stage')].map(e=>e.scrollWidth-e.clientWidth)]);if(w[0]>w[1]||w[2]>w[1]||w.slice(3).some(x=>x>1))bad.push('OVERFLOW '+n+' '+w)};
const st=p=>p.evaluate(()=>JSON.parse(localStorage['woodshed.v1']));
const bpm=(p,n)=>p.evaluate(n=>{const s=document.querySelector('#pslide');s.value=n;s.dispatchEvent(new Event('input',{bubbles:true}))},n);
const openAll=p=>p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
const drill=async(p,id)=>{await p.click('nav [data-v=path]');await openAll(p);await p.click(`[data-a=drill][data-v=${id}]`)};
const txt=(p,s)=>p.textContent(s).then(t=>t.replace(/\s+/g,' ').trim());
const T={
async flow(b){const p=await page(b,{viewport:{width:390,height:844}});await p.clock.install({time:new Date(2026,11,28,18,0)});await p.goto(U);
 const studio=await p.locator('.steps h3').allTextContents();console.log('monday:',studio.join(' | '),'|',await txt(p,'.hero .main'));ok(studio.length>=6,'studio plan short');await p.screenshot({path:O+'studio.png',fullPage:true});
 await p.click('[data-a=mode][data-v=daily]');const daily=await p.locator('.steps h3').allTextContents();console.log('daily on a monday:',daily.join(' | '),'|',await txt(p,'.hero .main'));ok(/10 minutes/.test(await txt(p,'.hero .main')),'daily is not 10 minutes');await over(p,'today');
 await p.click('.hero [data-a=step]');console.log('step 1:',await txt(p,'#ptitle'));await p.click('#pgo');await p.clock.runFor(4000);const tm=await txt(p,'#ptime');ok(tm==='2:56','timer '+tm);
 await p.click('[data-a=feel][data-v=ok]');console.log(' ',await txt(p,'#pfeel [role=status]'));await p.click('[data-a=next]');console.log('step 2:',await txt(p,'#ptitle'));
 await p.click('[data-v=solid]');const m1=await txt(p,'#pfeel [role=status]');await p.click('[data-v=no]');console.log('  solid:',m1,'| re-rated not yet:',await txt(p,'#pfeel [role=status]'));
 await p.click('[data-a=next]');console.log('step 3:',await txt(p,'#ptitle'));await p.click('[data-a=feel]');await p.click('#pfeel [data-a=close]');const done=await txt(p,'.hero h1');console.log('after:',done);ok(/Session done/.test(done),'not all done');
 await p.fill('#note','<b>x</b> & fine');await p.reload();ok(await p.inputValue('#note')==='<b>x</b> & fine','note lost');
 for(const t of ['path','library','log']){await p.click(`nav [data-v=${t}]`);await over(p,t);await p.screenshot({path:O+'m-'+t+'.png',fullPage:true})}
 await p.fill('#gnew','Doubles at 120');await p.press('#gnew','Enter');await p.fill('#tnew','Vitamin C <i>');await p.press('#tnew','Enter');await p.fill('#focus','Technique first');
 await p.fill('#kwhat','Swing at 120');await p.selectOption('#km0','4');await p.fill('#knote','Rushed the fours');await p.click('#kform button');await p.selectOption('#wt','4');
 let s=await st(p);ok(s.goals.length===1&&s.tunes.length===1&&s.takes.length===1&&s.takes[0].m[0]===4&&s.focus==='Technique first'&&s.weekTarget===4,'progress forms '+JSON.stringify([s.goals,s.tunes,s.takes,s.focus,s.weekTarget]));
 await p.check('#g0');await over(p,'log filled');await p.screenshot({path:O+'m-log2.png',fullPage:true});
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-a=export]')]);await dl.saveAs('/tmp/b.json');const before=JSON.stringify(await st(p));
 await p.evaluate(()=>localStorage.clear());await p.reload();await p.click('nav [data-v=log]');await p.setInputFiles('#file',{name:'x.json',mimeType:'application/json',buffer:Buffer.from('{}')});await p.waitForTimeout(200);console.log('bad file:',await txt(p,'#confirm'));
 await p.setInputFiles('#file','/tmp/b.json');await p.click('[data-a=replace]');ok(JSON.stringify(await st(p))===before,'restore differs');
 await p.click('nav [data-v=log]');await p.click('[data-a=untune]');await p.click('[data-a=ungoal]');await p.click('[data-a=untake]');s=await st(p);ok(!s.goals.length&&!s.tunes.length&&!s.takes.length,'remove buttons')},
async old(b){/* A copy saved by version 1 must still open, with its progress. */
 const old={v:1,drills:{h1:{bpm:88,days:{'2026-12-20':{f:'ok',b:88}}},d2:{bpm:124,days:{'2026-12-01':{f:'solid',b:130}},learned:'2026-12-03',due:'2026-12-09',gap:6},d17:{bpm:90,days:{}}},cur:{h:'h1',d:'d3'},
  log:{'2026-12-20':{secs:660,steps:{warm:'ok',drill:'solid'},note:'older note',mode:'daily',plan:{daily:[{k:'warm',id:'h1',min:3,t:'Hands'}]}},'2026-12-29':{secs:0,steps:{},note:'',plan:{daily:[{k:'warm',id:'h1',min:3,t:'Hands'},{k:'drill',id:'d17',min:5,t:'Jazz'}]}}},
  goals:[{t:'An old goal',done:true}],weekTarget:4,questions:'Ask about grip',kids:[{name:'a',done:{}}],set:{click:'24',gap:1,mute:{S:true},guide:true},backup:''};
 const p=await page(b);await p.clock.install({time:new Date(2026,11,29,18,0)});await p.addInitScript(o=>{if(!localStorage['woodshed.v1'])localStorage['woodshed.v1']=JSON.stringify(o)},old);await p.goto(U);
 const steps=await p.locator('.steps h3').allTextContents();console.log('version 1 copy, today:',steps.join(' | '));ok(steps.length===3,'v1 plan');
 await p.click('nav [data-v=path]');const body=await txt(p,'body');ok(body.includes('Now 88'),'v1 tempo lost');ok(/Learned/.test(body),'v1 learned lost');
 await p.click('nav [data-v=log]');const lg=await txt(p,'body');ok(lg.includes('older note')&&lg.includes('An old goal')&&lg.includes('Ask about grip'),'v1 notes lost');
 await p.click('nav [data-v=today]');await p.click('.hero [data-a=step]');await p.click('#pgo');await p.clock.runFor(1500);await p.click('[data-v=solid]');await p.click('#pclose');const s=await st(p);ok(s.set.click===1&&s.set.click3===1&&s.set.clickM===1&&s.set.snd==='wood'&&s.set.acc==='wood'&&s.set.ramp&&s.set.vKit===80&&s.set.vBand===80&&s.log['2026-12-29'].plan.v===2,'v1 settings '+JSON.stringify(s.set))},
async pages(b){const p=await page(b);await p.goto(U);await drill(p,'p1');
 console.log('page drill:',await txt(p,'#ptitle'),'|',await txt(p,'.side .tag'),'| bars',await p.locator('.code').count(),'| rows',(await p.locator('#pgrid .grid span').allTextContents()).join(','));
 await over(p,'p1');await p.screenshot({path:O+'page.png'});
 await p.click('[data-a=sing]');ok(await txt(p,'.code[aria-pressed=true]')==='2222','sing did not move on');ok((await txt(p,'.code >> nth=0')).includes('✓'),'no tick shown');
 await bpm(p,220);await p.click('#pgo');await p.waitForTimeout(700);await p.click('.code[data-v="4444"]');const w=await txt(p,'#ptick');ok(/4444 comes in/.test(w),'no pending note: '+w);
 await p.waitForTimeout(2600);ok((await p.locator('.cells .big').allTextContents()).join('')==='4444','bar did not change on the bar line');
 await p.click('[data-a=sing]');await p.waitForTimeout(1500);ok((await p.locator('.cells .big').allTextContents()).join('')==='5555','after a tick the next bar did not arrive');
 await p.click('[data-a=ride][data-v=four]');ok(await p.locator('#pgrid .grid b.x').count()>0,'grid gone');const ride=await p.evaluate(()=>{const g=document.querySelector('#pgrid .grid'),n=[...g.children],i=n.findIndex(e=>e.textContent==='Ride');return n.slice(i+1,i+13).map(e=>e.className.includes('x')?'x':'.').join('')});ok(ride==='x..x..x..x..','ride row '+ride);
 await p.click('[data-a=feather][data-v="1"]');ok((await p.locator('#pgrid .grid span').allTextContents()).includes('Kick'),'no feathered kick');await p.screenshot({path:O+'page2.png'});
 await p.click('#pgo');await p.click('[data-a=feel][data-v=done]');console.log(' ',await txt(p,'#pfeel [role=status]'));await p.click('#pclose');
 let s=await st(p);ok(s.sung['1111']&&s.sung['4444']&&Object.keys(s.sung).length===2&&s.drills.p1.bpm===220&&s.drills.p1.at==='5555','page state '+JSON.stringify([s.sung,s.drills.p1]));
 await drill(p,'p1');ok(await txt(p,'.code[aria-pressed=true]')==='5555','did not reopen on the bar left');for(let i=0;i<5;i++)await p.click('[data-a=sing]');ok(/Ticked on/.test(await txt(p,'#ptick')),'last tick');
 await p.click('[data-a=feel][data-v=done]');console.log(' ',await txt(p,'#pfeel [role=status]'));await p.click('#pclose');s=await st(p);ok(s.drills.p1.learned,'page not learned');
 await drill(p,'p2');const rows=await p.locator('.crow').evaluateAll(r=>r.map(e=>e.querySelector('small').textContent+':'+e.querySelectorAll('.code').length));console.log('page 2 rows:',rows.join(' '),'|',await txt(p,'.side .tag'));ok(rows.join(' ')==='1112:4 1212:6 2221:4','page 2 layout');await p.click('#pclose');
 await drill(p,'c3');const g=await p.locator('#pgrid .grid span').allTextContents();ok(g.includes('Snare')&&g.includes('Kick'),'snare then kick '+g);await p.click('[data-a=code][data-v="7777"]');await p.click('#pclose')},
async dial(b){const p=await page(b);await p.goto(U);await p.click('nav [data-v=path]');await p.click('[data-a=dial]');await over(p,'dial');
 await p.click('[data-a=cell][data-v="1-5"]');await p.click('[data-a=cell][data-v="3-0"]');await p.click('[data-a=voice][data-v=K]');ok((await p.locator('.cells .big').allTextContents()).join('')==='151–','dial code');
 const kick=await p.evaluate(()=>{const n=[...document.querySelector('#pgrid .grid').children],i=n.findIndex(e=>e.textContent==='Kick');return n.slice(i+1,i+13).map(e=>e.className.includes('x')?'x':'.').join('')});ok(kick==='x...xxx.....','dial kick '+kick);
 await bpm(p,200);await p.click('#pgo');await p.waitForTimeout(1500);await p.click('[data-a=cell][data-v="3-7"]');await p.waitForTimeout(1500);ok((await p.locator('.cells .big').allTextContents()).join('')==='1517','dial change while playing');
 await p.click('[data-a=sing]');await p.screenshot({path:O+'dial.png'});await p.click('#pclose');const s=await st(p);ok(s.sung['K:1517']&&s.set.dial.code==='1517'&&s.set.dial.voice==='K'&&s.set.dial.bpm===200,'dial state '+JSON.stringify([s.sung,s.set.dial]));
 await p.click('[data-a=metro]');await p.click('[data-a=beats][data-v="7"]');await p.click('[data-a=click][data-v="3"]');await p.click('#pgo');await p.waitForTimeout(900);ok(await p.locator('#plights i').count()===7,'metronome lights');await p.click('#pclose')},
async book(b){/* Stick Control's page 5: each drill lists its exercises, shows the one being played beat by beat and under the count, and moves on after twenty repeats. */
 const SC5=new Function(fs.readFileSync(path.resolve(__dirname,'..','src','plan.js'),'utf8')+';return SC5')();ok(SC5.length===24&&SC5.every(x=>/^[RL]{16}$/.test(x)),'the page is not 24 exercises of sixteen');
 const say=(q,re,ms=3000)=>q.waitForFunction(r=>new RegExp(r).test(document.querySelector('#psay').textContent),re,{timeout:ms}).then(()=>true,()=>false);
 const p=await page(b,{viewport:{width:1366,height:1024}});await p.addInitScript(()=>{window.__sine=0;window.__hit=0;const s=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(t){if(this.type==='sine')__sine++;return s.call(this,t)};const z=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t,o){if(!this.tick)__hit++;return z.call(this,t,o)}});
 await p.goto(U);
 /* The list, the big letters and the line under the count all show the same exercise. */
 const shown=async()=>[(await p.locator('.cells.hands .big').allTextContents()).join(''),(await p.locator('#pgrid .grid em[data-c]').allTextContents()).slice(16).join(''),(await p.locator('#pgrid .grid span').allTextContents()).join(',')];
 await drill(p,'h9');ok(await p.locator('.exlist .exb').count()===4&&await txt(p,'.exlist .exb >> nth=0')==='1'+SC5[0]&&await txt(p,'.exb[aria-pressed=true]')==='1'+SC5[0],'the list: '+await txt(p,'.exlist .exb >> nth=0'));
 let v=await shown();ok(v[0]===SC5[0]&&v[1]===SC5[0]&&v[2]==='Count,Hand,Snare','exercise 1 laid out: '+v);ok(await p.locator('#pdemo').count()===1&&await p.locator('#pgrid .grid b.x').count()===16,'no guide notes for the exercise');
 await bpm(p,300);await p.click('#pgo');ok(await say(p,'Exercise 1, repeat 1 of 20'),'the count does not start on exercise 1');await p.waitForTimeout(300);ok(await p.locator('.cells>div.on').count()===1&&await p.locator('#pgrid em.at').count()===2&&await p.locator('#pgrid b.at').count()===1,'the place in the bar is not lit');
 await p.click('.exb[data-v="4"]');ok(await say(p,'Exercise 4, repeat 1 of 20'),'a tapped exercise did not come in on the bar line');await p.waitForTimeout(250);v=await shown();ok(v[0]===SC5[3]&&v[1]===SC5[3],'exercise 4 laid out: '+v);await over(p,'book drill');await p.screenshot({path:O+'book-page.png'});
 /* Twenty repeats of sixteen notes, then the ping, then round to the first exercise again. */
 const t0=Date.now();ok(await say(p,'Exercise 1, repeat 1 of 20',26000),'after twenty repeats of the last exercise the first did not follow');const took=(Date.now()-t0)/1000;ok(took>13&&took<19,'twenty repeats at 300 took '+took.toFixed(1)+' s, not about 16');
 ok(await p.evaluate(()=>__sine)===2,'pings: '+await p.evaluate(()=>__sine));ok(await txt(p,'.exb[aria-pressed=true]')==='1'+SC5[0],'the list did not follow the exercise');ok(await p.evaluate(()=>__hit)>16,'the guide snare did not play');
 await p.click('#pgo');ok(await p.locator('.cells>div.on').count()===0,'a beat stayed lit after Stop');await p.click('.exb[data-v="2"]');ok(await txt(p,'.exb[aria-pressed=true]')==='2'+SC5[1],'choosing while stopped');await p.click('#pclose');
 await drill(p,'h9');ok(await txt(p,'.exb[aria-pressed=true]')==='2'+SC5[1]&&(await shown())[0]===SC5[1],'the drill did not reopen on the exercise left');await p.click('#pclose');let s=await st(p);ok(s.drills.h9.at===2&&s.bk===1&&!('pages' in s),'saved '+JSON.stringify([s.drills.h9,s.bk,s.pages]));
 /* On the kit: the right hand goes to the floor tom, the left stays on the snare, and the kick marks 1 and 3. */
 await drill(p,'h13');v=await shown();const f1=SC5[0],dots=k=>p.locator(`#pgrid .grid b[data-vo=${k}]`).evaluateAll(e=>e.map(x=>x.classList.contains('x')?'x':'.').join(''));
 ok(v[2]==='Count,Hand,Snare,Floor tom,Kick'&&await dots('F')===f1.replace(/R/g,'x').replace(/L/g,'.')&&await dots('S')===f1.replace(/L/g,'x').replace(/R/g,'.')&&await dots('K')==='x.......x.......','on the kit: '+v+' '+await dots('F')+' '+await dots('S'));
 ok(await p.locator('.exlist .exb').count()===8,'eight exercises on the kit');await over(p,'book on the kit');await p.screenshot({path:O+'book-kit.png'});await p.click('#pclose');
 await p.click('nav [data-v=library]');ok(await p.locator('#scform,[data-a=rmpage]').count()===0&&/laid out under the count/.test(await txt(p,'body')),'the Library still asks for the page');
 /* A phone. A copy saved by version 3.3, which kept the page on the device, opens as usual and the stray page is dropped. */
 const ph=await page(b,{viewport:{width:390,height:844}});await ph.addInitScript(()=>{if(!localStorage['woodshed.v1'])localStorage['woodshed.v1']=JSON.stringify({v:1,bk:1,drills:{h13:{bpm:66,days:{},at:6}},cur:{},log:{},goals:[],set:{},pages:{sc5:['RLRL','<b>x</b>']}})});await ph.goto(U);await drill(ph,'h13');
 ok(await ph.locator('.exlist .exb').count()===8&&await txt(ph,'.exb[aria-pressed=true]')==='6'+SC5[5]&&await txt(ph,'#pbpm')==='66','a copy from 3.3: '+await txt(ph,'.exb[aria-pressed=true]')+' '+await txt(ph,'#pbpm'));await over(ph,'book on a phone');await ph.click('.exb[data-v="7"]');await ph.click('#pclose');s=await st(ph);ok(!('pages' in s)&&s.drills.h13.at===7&&s.drills.h13.bpm===66,'a copy from 3.3, saved again: '+JSON.stringify(s));
 /* Older copies counted these drills two notes to a beat. The tempo halves, the speed stays, and it happens once. */
 const q=await page(b);await q.addInitScript(()=>{if(!localStorage['woodshed.v1'])localStorage['woodshed.v1']=JSON.stringify({v:1,drills:{h9:{bpm:120,goal:150,days:{'2026-12-20':{f:'solid',b:150}},last:{d:'2026-12-20',was:'{}'}},h13:{bpm:101,days:{}},d2:{bpm:120,days:{}}},cur:{},log:{},goals:[],set:{}})});await q.goto(U);
 await drill(q,'h9');ok(await txt(q,'#pbpm')==='60'&&/goal 75/.test(await txt(q,'.tl')),'an older tempo was not halved: '+await txt(q,'#pbpm')+' '+await txt(q,'.tl'));await q.click('#pclose');s=await st(q);
 ok(s.bk===1&&s.drills.h9.bpm===60&&s.drills.h9.goal===75&&s.drills.h9.days['2026-12-20'].b===75&&!s.drills.h9.last&&s.drills.h13.bpm===51&&s.drills.d2.bpm===120,'older tempos '+JSON.stringify(s.drills));
 await q.reload();await drill(q,'h9');ok(await txt(q,'#pbpm')==='60','the tempo was halved twice: '+await txt(q,'#pbpm'));await q.click('#pclose')},
async session(b){/* A step logs as done however it ends, the session says when it is done, too easy brings the next drill in, and yesterday's drills rest today. */
 const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),now=new Date(),t=iso(now),y=iso(new Date(now.getFullYear(),now.getMonth(),now.getDate()-1));
 const names=q=>q.locator('.steps h3').allTextContents(),daily=async q=>{await q.click('nav [data-v=today]');await q.click('[data-a=mode][data-v=daily]')};
 const p=await page(b,{viewport:{width:1366,height:1024}});await p.clock.install();await p.goto(U);await daily(p);const first=await names(p);ok(first.length===3,'three steps on a short day: '+first);
 /* Play a step and close it without answering: it still counts. */
 await p.click('.steps li:nth-child(1) [data-a=step]');await p.click('#pgo');await p.clock.runFor(40000);await p.click('#pclose');
 ok(await p.locator('.steps li.done').count()===1&&/Done today/.test(await txt(p,'.steps li:nth-child(1)')),'a step played and closed did not log: '+await txt(p,'.steps li:nth-child(1)'));let s=await st(p);ok(s.log[t].steps.hands==='played'&&s.log[t].ids.length===1&&s.log[t].secs>=30,'the day after one step '+JSON.stringify(s.log[t]));
 /* A few seconds of a step is not a step. */
 await p.click('.steps li:nth-child(2) [data-a=step]');await p.click('#pgo');await p.clock.runFor(5000);await p.click('#pclose');ok(await p.locator('.steps li.done').count()===1,'five seconds counted as a step');
 await p.click('.steps li:nth-child(2) [data-a=did]');ok(await p.locator('.steps li.done').count()===2,'Mark as done');ok(/Carry on/.test(await txt(p,'.hero .main')),'the session does not offer to carry on');
 /* The last step, rated: the player says so, and Today says the session is done. */
 await p.click('.steps li:nth-child(3) [data-a=step]');await p.click('#pgo');await p.clock.runFor(3000);await p.click('#pgo');await p.click('[data-a=feel]');ok(/Step done, 3 of 3/.test(await txt(p,'.stepdone')),'the player does not say the step is done: '+await txt(p,'#pfeel'));await p.click('#pfeel [data-a=close]');
 ok(await txt(p,'.hero h1')==='Session done'&&/3 of 3 steps/.test(await txt(p,'.hero'))&&/Logged for/.test(await txt(p,'.hero')),'Today does not say the session is done: '+await txt(p,'.hero h1'));await over(p,'session done');await p.screenshot({path:O+'session-done.png'});
 /* Too easy: the drill is learned, and the next in its strand is offered and opens in the same step. */
 const q=await page(b,{viewport:{width:1366,height:1024}});await q.goto(U);await daily(q);const was=(await names(q))[0];await q.click('.steps li:nth-child(1) [data-a=step]');await q.click('#pgo');await q.waitForTimeout(600);await q.click('#pgo');await q.click('[data-a=feel][data-v=easy]');
 ok(/Marked as learned/.test(await txt(q,'.stepdone')),'too easy: '+await txt(q,'#pfeel'));await q.screenshot({path:O+'too-easy.png'});await q.click('[data-a=easynext]');const nxt=await txt(q,'#ptitle');ok(nxt&&nxt!==was,'the next drill did not open: '+nxt);await q.click('#pclose');
 s=await st(q);const lid=Object.keys(s.drills).find(k=>s.drills[k].learned===t);ok(lid&&(await names(q))[0]===nxt&&await q.locator('.steps li.done').count()===0,'after too easy: '+JSON.stringify([lid,await names(q)]));
 /* Yesterday's drills rest today. Saying yesterday was played, when it did not log, moves today on. */
 const r=await page(b);await r.goto(U);await daily(r);const a=await names(r);ok(await r.locator('[data-a=yday]').count()===1,'no way to mark yesterday');await r.click('[data-a=yday]');const c=await names(r);
 ok(c[0]!==a[0]&&c[1]!==a[1]&&await r.locator('[data-a=yday]').count()===0,'today did not move on from yesterday: '+a+' / '+c);s=await st(r);ok(s.log[y].secs>=600&&s.log[y].ids.length>=2,'yesterday '+JSON.stringify(s.log[y]));
 await r.clock.install({time:new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,12)});await r.reload();await daily(r);const e=await names(r);ok(e[0]===a[0],'the day after, the first drill did not come back: '+e)},
async help(b){/* Help opens over the player without stopping it, with the parts that fit the drill. */
 const p=await page(b,{viewport:{width:1366,height:1024}});await p.goto(U);await drill(p,'p2');await bpm(p,200);await p.click('#pgo');await p.waitForTimeout(700);await p.click('[data-a=phelp]');
 ok(await p.locator('#phelp:visible #h-player').count()===1&&await p.locator('#phelp #h-pages').count()===1&&await p.locator('#phelp #h-stick').count()===0,'help in the player, on a page drill');ok(await txt(p,'#pgo')==='Stop','opening help stopped the drill');await over(p,'help in the player');await p.screenshot({path:O+'help-player.png'});
 await p.click('#phelp [data-a=phelp]');ok(await p.locator('#phelp:visible').count()===0,'help did not close');await p.click('[data-a=phelp]');await p.click('#pgo');await p.click('#pclose');ok(await p.locator('#phelp:visible').count()===0,'help stayed up after the player closed');
 await drill(p,'h9');await p.click('[data-a=phelp]');ok(await p.locator('#phelp #h-stick').count()===1&&await p.locator('#phelp #h-pages').count()===0,'help in the player, on a Stick Control drill');await p.click('#pclose');
 for(const v of ['path','library','log']){await p.click(`nav [data-v=${v}]`);await p.click('.brand [data-a=help]');ok(await p.evaluate(v=>{const r=document.querySelector('#h-'+v).getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight-60},v),'help from '+v)}
 await p.screenshot({path:O+'help.png'});const ph=await page(b,{viewport:{width:390,height:844}});await ph.goto(U);await ph.click('nav [data-v=help]');await over(ph,'help on a phone');await ph.screenshot({path:O+'help-phone.png'})},
async click(b){/* The click plays note values, has a sound and an accent that are chosen apart, stops at once, and every part of the mix has its own volume. */
 const p=await page(b);
 await p.addInitScript(()=>{window.__k=[];window.__off=0;const bufs=[],id=x=>{let i=bufs.indexOf(x);if(i<0)i=bufs.push(x)-1;return String.fromCharCode(97+i)};
  const z=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t,o){if(this.tick)__k.push([t,id(this.buffer)+(this.playbackRate.value>1?'^':'')]);return z.call(this,t,o)};
  const q=AudioBufferSourceNode.prototype.stop;AudioBufferSourceNode.prototype.stop=function(t){if(this.tick)__off++;return q.call(this,t)};
  const sv=AudioParam.prototype.setValueAtTime;AudioParam.prototype.setValueAtTime=function(v,t){if(this.__v===undefined)this.__v=v;return sv.call(this,v,t)};
  const s=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(t){if(this.type==='square')__k.push([t,'~'+Math.round(this.frequency.__v)]);return s.call(this,t)}});
 await p.goto(U);await drill(p,'h14');const names=await p.locator('[data-a=click]').allTextContents();ok(names.join('|')==='Quarters|Eighths|Triplets|Sixteenths|32nds|Off','click choices '+names);
 ok(await txt(p,'[data-a=click][aria-pressed=true]')==='Quarters','the click does not start on quarter notes');ok(await txt(p,'[data-a=snd][aria-pressed=true]')==='Woodblock'&&await txt(p,'[data-a=acc][aria-pressed=true]')==='Woodblock','the click does not start as a woodblock');
 /* Wait for the recordings, then play each note value across a bar line and measure the gaps between clicks. */
 await p.click('[data-a=snd][data-v=wood]');await p.waitForFunction(()=>__k.length>0,null,{timeout:20000});await bpm(p,150);
 const run=async ms=>{await p.evaluate(()=>{__k.length=0});await p.click('#pgo');await p.waitForTimeout(ms);await p.click('#pgo');return p.evaluate(()=>__k.slice())};
 for(const n of [1,2,3,4,8]){await p.click(`[data-a=click][data-v="${n}"]`);const k=await run(2100),t=k.map(x=>x[0]),g=t.slice(1).map((x,i)=>x-t[i]),want=.4/n;
  ok(t.length>=4*n&&g.every(x=>Math.abs(x-want)<.0005),n+' clicks to a beat: '+t.length+' clicks, gaps '+Math.min(...g).toFixed(4)+' to '+Math.max(...g).toFixed(4)+', want '+want.toFixed(4));
  if(n===4){const v=k.slice(0,16).map(x=>x[1]).join('');console.log('sixteenths, one bar of voices:',v);ok(/^(.)(.)\2\2(.)\2\2\2\3\2\2\2\3\2\2\2$/.test(v)&&new Set(v).size===3,'accent, beat and in-between are not three voices: '+v)}}
 /* The accent can be another sound, or none; a sound with one recording plays its accent higher; the beep still works. */
 await p.click('[data-a=click][data-v="1"]');const voices=async()=>(await run(1750)).slice(0,4).map(x=>x[1]).join(' ');
 await p.click('[data-a=acc][data-v=none]');let v=await voices();ok(/^(\S+) \1 \1 \1$/.test(v),'no accent: '+v);
 await p.click('[data-a=snd][data-v=clave]');await p.click('[data-a=acc][data-v=cow]');v=await voices();ok(/^(\S+) (\S+) \2 \2$/.test(v)&&v[0]!==v[2],'cowbell accent on a clave: '+v);
 await p.click('[data-a=snd][data-v=rim]');await p.click('[data-a=acc][data-v=rim]');v=await voices();ok(/^(\w)\^ \1 \1 \1$/.test(v),'rim click accent: '+v);
 await p.click('[data-a=snd][data-v=beep]');await p.click('[data-a=acc][data-v=beep]');v=await voices();ok(v==='~1650 ~1150 ~1150 ~1150','beep: '+v);
 /* Choosing a sound plays it once. */
 await p.evaluate(()=>{__k.length=0});await p.click('[data-a=acc][data-v=wood]');await p.waitForTimeout(400);ok(await p.evaluate(()=>__k.length)===1,'choosing a sound did not play it once');await p.click('[data-a=snd][data-v=wood]');
 /* Stop calls off the clicks that were still to come. */
 await bpm(p,30);await p.click('[data-a=click][data-v="8"]');await p.evaluate(()=>{__off=0});await p.click('#pgo');await p.waitForTimeout(700);await p.click('#pgo');ok(await p.evaluate(()=>__off)>0,'Stop left clicks to play');
 await p.click('[data-a=click][data-v="4"]');await over(p,'click');await p.screenshot({path:O+'click.png'});await p.click('#pclose');
 /* Straight drills, drills counted in three and the metronome each remember their own click. */
 await drill(p,'y5');ok(await txt(p,'[data-a=click][aria-pressed=true]')==='Quarters','a drill in three took the straight drills\' click');await p.click('[data-a=click][data-v="3"]');
 ok(await p.locator('#vClick').count()===1&&await p.locator('#vKit').count()===1&&await p.locator('#vBand').count()===1,'three volumes on a drill with bass and keys');
 await p.evaluate(()=>{const e=document.querySelector('#vBand');e.value=30;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});await over(p,'click y5');await p.screenshot({path:O+'click-band.png'});await p.click('#pclose');
 await drill(p,'h14');ok(await txt(p,'[data-a=click][aria-pressed=true]')==='Sixteenths','the straight click was not kept');ok(await p.locator('#vBand').count()===0&&await p.locator('#vKit').count()===1,'volumes on a drill with no bass');await p.click('#pclose');
 await p.click('[data-a=metro]');ok(await p.locator('[data-a=sub]').count()===0&&(await p.locator('[data-a=click]').allTextContents()).join('|')==='Quarters|Eighths|Triplets|Sixteenths|32nds','metronome choices');
 ok(await p.locator('#vKit').count()===0&&await p.locator('#vBand').count()===0,'the metronome shows volumes it has no use for');await p.click('[data-a=click][data-v="8"]');await over(p,'metronome');await p.screenshot({path:O+'metro.png'});await p.click('#pclose');
 /* So does each free step. The step whose point is the click dropping out has no Off. */
 await p.click('nav [data-v=today]');await p.click('[data-a=mode][data-v=daily]');await p.click('.steps [data-a=step] >> nth=2');ok(/click dropping out/.test(await txt(p,'#ptitle')),'the third step today is not the click dropping out: '+await txt(p,'#ptitle'));
 ok((await p.locator('[data-a=click]').allTextContents()).join('|')==='Quarters|Eighths|Triplets|Sixteenths|32nds'&&await txt(p,'[data-a=click][aria-pressed=true]')==='Quarters','choices in the click dropping out');
 await p.click('[data-a=click][data-v="2"]');await p.click('#pclose');await p.click('.steps [data-a=step] >> nth=2');ok(await txt(p,'[data-a=click][aria-pressed=true]')==='Eighths','a free step forgot its click');await p.click('#pclose');
 let s=await st(p);ok(s.set.clickF.time===2&&Object.keys(s.set.clickF).length===1,'free steps\' click '+JSON.stringify(s.set.clickF));ok(s.set.click===4&&s.set.click3===3&&s.set.clickM===8&&s.set.snd==='wood'&&s.set.acc==='wood'&&s.set.vBand===30&&s.set.vKit===80&&s.set.vClick===80,'click settings '+JSON.stringify(s.set));
 /* Older copies: a click that was off stays off in the drills, and bass and keys start at the guide sounds' volume. */
 const q=await page(b);await q.addInitScript(()=>{if(!localStorage['woodshed.v1'])localStorage['woodshed.v1']=JSON.stringify({v:1,drills:{},cur:{},log:{},goals:[],set:{click:'off',vKit:55,vClick:120,snd:'gong',clickF:{time:0,along:5,tape:4,__proto__:1}}})});await q.goto(U);await drill(q,'h14');
 ok(await txt(q,'[data-a=click][aria-pressed=true]')==='Off','an old "off" was not kept');await q.click('#pgo');await q.waitForTimeout(300);await q.click('#pclose');s=await st(q);
 ok(s.set.click===0&&s.set.click3===0&&s.set.clickM===1&&s.set.vBand===55&&s.set.vKit===55&&s.set.vClick===80&&s.set.snd==='wood'&&JSON.stringify(s.set.clickF)==='{"tape":4}','old click settings '+JSON.stringify(s.set));
 /* A phone is the narrowest screen the controls must fit. */
 const m=await page(b,{viewport:{width:390,height:844}});await m.goto(U);await drill(m,'y5');await over(m,'click on a phone');await m.screenshot({path:O+'click-phone.png',fullPage:true})},
async tempo(b){const p=await page(b);await p.goto(U);await drill(p,'h14');
 await bpm(p,40);await p.click('[data-a=bpm][data-v="-5"]');await p.click('[data-a=bpm][data-v="1"]');ok(await txt(p,'#pbpm')==='36','buttons');await bpm(p,44);await p.click('[data-a=half]');ok(await txt(p,'#pbpm')==='22','half');await p.click('[data-a=half]');ok(await txt(p,'#pbpm')==='44','half back');
 await bpm(p,5);ok(await txt(p,'#pbpm')==='20','floor');await bpm(p,300);ok(await txt(p,'#pbpm')==='300','ceiling');await bpm(p,44);
 await p.click('[data-a=mygoal]');console.log('own goal:',await txt(p,'.tl'));await p.click('#pclose');ok((await txt(p,'body')).includes('Goal 44 (yours)'),'own goal not on the path');
 await drill(p,'h14');ok(await txt(p,'#pbpm')==='44','tempo not kept');await p.click('[data-a=cleargoal]');console.log('cleared:',await txt(p,'.tl'));
 await bpm(p,200);await p.click('[data-a=ramp][data-v="1"]');await p.click('[data-a=rstep][data-v="5"]');await p.click('[data-a=revery][data-v="1"]');const to=+await txt(p,'#prto');ok(to===220,'finish tempo '+to);await p.screenshot({path:O+'ramp.png'});
 await p.click('#pgo');const seen=new Set();for(let i=0;i<16;i++){await p.waitForTimeout(500);seen.add(await txt(p,'#pbpm'))}console.log('build from 200:',[...seen].join(' '));ok([...seen].join(' ')==='200 205 210 215 220','ramp steps');
 await p.click('#pgo');ok(await txt(p,'#pbpm')==='200','did not return to the start');await p.click('[data-v=solid]');let s=await st(p);const d0=Object.values(s.drills.h14.days)[0];ok(d0.b===220&&s.drills.h14.bpm===200,'ramp rating '+JSON.stringify(s.drills.h14));
 await p.click('[data-a=ramp][data-v="0"]');await bpm(p,96);await p.click('[data-a=auto][data-v="0"]');await p.click('[data-v=solid]');s=await st(p);ok(s.drills.h14.bpm===96,'leave the tempo to me '+s.drills.h14.bpm);
 await p.click('[data-a=auto][data-v="1"]');await p.click('[data-v=solid]');s=await st(p);ok(s.drills.h14.bpm===103,'suggest next '+s.drills.h14.bpm);console.log(' ',await txt(p,'#pfeel [role=status]'));await p.click('#pclose');
 await drill(p,'y1');await bpm(p,55);await p.click('#pclose');await drill(p,'y1');ok(await txt(p,'#pbpm')==='55','unrated tempo not kept');
 await bpm(p,240);await p.click('#pdemo');await p.waitForTimeout(900);const a1=await txt(p,'#pgo'),say=await txt(p,'#psay');await p.waitForTimeout(5200);const a2=await txt(p,'#pgo');console.log('listen first:',a1,'/',say,'then',a2,'| timer',await txt(p,'#ptime'));ok(a1==='Stop'&&say==='Listen'&&a2!=='Stop','listen first did not stop itself');await p.click('#pclose')},
async weeks(b){const p=await page(b);await p.clock.install({time:new Date(2026,11,29,18,0)});await p.goto(U);const seen={},log=[];let prev=[];
 for(let i=0;i<70;i++){const d=new Date(2026,11,29+i,18,0);await p.clock.setFixedTime(d);await p.reload();const names=await p.locator('.steps h3').allTextContents(),ks=await p.locator('.steps [data-a=step]').evaluateAll(e=>e.map(x=>x.dataset.v)),tot=await txt(p,'.hero .main');
  if(i<8||d.getDay()===1&&i<40||i===69)log.push(['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()]+' '+d.getDate()+'/'+(d.getMonth()+1)+' ['+tot.replace(/\D+/g,'')+'] '+names.join(' | '));
  ok(ks.length>=3,'short plan day '+i);if(d.getDay()!==1)ok(/: 10 minutes/.test(tot),'day '+i+' is '+tot);
  for(const k of ks){await p.click(`.steps [data-a=step][data-v=${k}]`);
   if(await p.locator('#pfeel [data-v=solid]').count())await p.click('#pfeel [data-v=solid]');else{for(let n=0;n<3&&await p.locator('[data-a=sing]').count();n++)await p.click('[data-a=sing]');await p.click('#pfeel [data-a=feel]')}
   await p.click('#pclose')}
  const s=await st(p),now=Object.keys(s.drills).filter(k=>s.drills[k].learned);now.filter(k=>!prev.includes(k)).forEach(k=>seen[k]=i);prev=now}
 console.log(log.join('\n'));console.log('learned on day:',Object.entries(seen).map(([k,v])=>k+':'+v).join(' '));const s=await st(p);console.log('after 10 weeks: learned',prev.length,'| bars ticked',Object.keys(s.sung).length);
 await p.click('nav [data-v=log]');await p.screenshot({path:O+'weeks-log.png',fullPage:true});await p.click('nav [data-v=today]');await p.screenshot({path:O+'weeks-today.png',fullPage:true})},
async lockin(b){/* A finished page comes back as a lock-in: its ticked bars in shuffled order, four bars each, with the sound dropping out. */
 const t='2026-12-29',sung=Object.fromEntries(['1111','2222','3333','4444','5555','6666','7777'].map(c=>[c,'2026-12-10']));
 const o={v:1,drills:{p1:{bpm:70,days:{},learned:'2026-12-10',due:'2026-12-17',gap:7},h14:{bpm:120,days:{},learned:'2026-12-01',due:'2026-12-20',gap:6}},cur:{},log:{},goals:[],sung,set:{}};
 const p=await page(b);await p.clock.install({time:new Date(2026,11,29,18,0)});await p.addInitScript(o=>{if(!localStorage['woodshed.v1'])localStorage['woodshed.v1']=JSON.stringify(o)},o);await p.goto(U);
 const names=await p.locator('.steps h3').allTextContents(),notes=await p.locator('.steps small').allTextContents();console.log('lock-in day:',names.join(' | '),'/',notes.filter(n=>/Lock in/.test(n)).join(' ; '));ok(names.includes('The seven cells on the snare'),'page not in lock-in');
 await p.click('.steps [data-a=step][data-v=back0]');const first=await txt(p,'.code[aria-pressed=true]');await bpm(p,280);await p.click('#pgo');const seen=new Set(),says=new Set();/* The sound runs on the real clock, so a slow machine hears fewer bars a round: keep listening until three have gone by. */for(let i=0;i<90&&(i<24||seen.size<3);i++){await p.clock.runFor(300);await p.waitForTimeout(300);seen.add((await p.locator('.cells .big').allTextContents()).join(''));says.add(await txt(p,'#psay'))}
 console.log('  bars heard:',[...seen].join(' '),'|',[...says].filter(Boolean).join(' / '));ok(seen.size>=3,'page did not shuffle');ok([...says].some(x=>/Sound off/.test(x))&&[...says].some(x=>/^Bar \d{4}$/.test(x)),'lock-in labels');
 await p.click('#pgo');await p.click('#pfeel [data-v=solid]');console.log(' ',await txt(p,'#pfeel [role=status]'));const s=await st(p);ok(s.drills.p1.gap===14&&s.drills.p1.due==='2027-01-12'&&s.drills.p1.bpm===280,'page review '+JSON.stringify(s.drills.p1));await p.click('#pclose');
 await p.clock.setFixedTime(new Date(2027,0,4,18,0));await p.reload();await p.click('.steps [data-a=step][data-v=along]');await p.screenshot({path:O+'along.png'});console.log('  play along:',await txt(p,'#ptitle'),'|',(await txt(p,'.side')).slice(0,140));await p.click('#pgo');await p.clock.runFor(2000);await p.waitForTimeout(300);ok(await p.locator('#plights i.on').count()===0,'lights flash with the click off');await p.click('#pclose')},
async drills(b){const p=await page(b,{viewport:{width:390,height:844}});await p.goto(U);await p.click('nav [data-v=path]');const body=await p.textContent('body');ok(!BANNED.test(body+await p.content()),'a banned word or a long dash is in the app');
 const ids=await p.evaluate(()=>[...document.querySelectorAll('[data-a=drill]')].map(x=>x.dataset.v));
 for(const id of ids){await openAll(p);await p.click(`[data-a=drill][data-v=${id}]`);await over(p,id);await bpm(p,180);await p.click('#pgo');await p.waitForTimeout(330);if(id==='k7'||id==='y2'){await p.waitForTimeout(1200);await p.screenshot({path:O+id+'.png'})}await p.click('#pclose')}
 console.log('drills opened and played:',ids.length)},
async look(b){const p=await page(b);await p.clock.install({time:new Date(2026,11,28,18,0)});await p.goto(U);await p.screenshot({path:O+'ipad-studio.png',fullPage:true});
 const q=await page(b,{viewport:{width:1366,height:1024},colorScheme:'dark'});await q.goto(U);await drill(q,'p3');await bpm(q,150);await q.click('#pgo');await q.waitForTimeout(3300);await q.screenshot({path:O+'land.png'});await over(q,'land');await q.click('#pclose');
 await drill(q,'h9');await q.click('#pgo');await q.waitForTimeout(3800);await q.screenshot({path:O+'book.png'});await q.click('#pclose');await q.click('nav [data-v=library]');await openAll(q);await q.screenshot({path:O+'lib.png',fullPage:true});
 const r=await page(b);await r.goto(U);await r.click('nav [data-v=library]');await r.screenshot({path:O+'lib-p.png',fullPage:true});await drill(r,'y5');await bpm(r,170);await r.click('#pgo');await r.waitForTimeout(3600);await r.screenshot({path:O+'ipad-play.png'})},
async tracks(b){/* Your own music: files are paired by name, play at any speed, loop, survive a restart and can be removed. The sound itself is measured with the page's own player. */
 const wav=(secs,f)=>{const n=48000*secs,o=Buffer.alloc(44+n*4);o.write('RIFF',0);o.writeUInt32LE(36+n*4,4);o.write('WAVEfmt ',8);o.writeUInt32LE(16,16);o.writeUInt16LE(1,20);o.writeUInt16LE(2,22);o.writeUInt32LE(48000,24);o.writeUInt32LE(192000,28);o.writeUInt16LE(4,32);o.writeUInt16LE(16,34);o.write('data',36);o.writeUInt32LE(n*4,40);for(let i=0;i<n;i++){const v=Math.round(f(i/48000)*32767);o.writeInt16LE(v,44+i*4);o.writeInt16LE(v,46+i*4)}return o};
 const F=(name,buffer)=>({name,mimeType:'audio/wav',buffer}),dr=wav(12,t=>.6*Math.sin(1200*t)*Math.exp(-(t%.5)*30)),mu=wav(12,t=>.3*Math.sin(2*Math.PI*440*t));
 const p=await page(b);await p.goto(U);await p.click('nav [data-v=tracks]');
 await p.setInputFiles('#kfile',[F('Test Tune (drums).wav',dr),F('Test Tune (music).wav',mu),F('Bass Folk Song.wav',mu),F('notes.mp3',Buffer.from('not music'))]);await p.waitForFunction(()=>/Could not read/.test(document.querySelector('#kadd').textContent));
 const rows=await p.locator('#view .vids li').allTextContents();console.log('tracks:',rows.join(' | '),'|',await txt(p,'#kadd'));ok(rows.length===2&&/^Bass Folk Song.*Whole/.test(rows[0])&&/^Test Tune.*apart/.test(rows[1]),'tracks paired wrongly '+rows);
 await p.reload();await p.click('nav [data-v=tracks]');ok(await p.locator('#view .vids li').count()===2,'tracks lost on a restart');
 const at=()=>p.inputValue('#kpos').then(Number),open=()=>p.click('#view .vids li:last-child button');await open();ok(await p.locator('[data-a=kmix]').count()===3,'no drums and music choice');
 await p.click('[data-a=kset][data-v="50"]');await p.click('#kgo');await p.waitForFunction(()=>+document.querySelector('#kpos').value>.3);const a=await at(),t0=Date.now();await p.waitForTimeout(3000);const half=(await at()-a)/((Date.now()-t0)/1000);console.log('half speed moves at',half.toFixed(2));ok(half>.4&&half<.6,'half speed moved at '+half);
 await p.click('[data-a=kmix][data-v=music]');await p.click('[data-a=kmark][data-v="0"]');await p.waitForTimeout(1600);await p.click('[data-a=kmark][data-v="1"]');const L=[];for(let i=0;i<12;i++){await p.waitForTimeout(250);L.push(await at())}console.log('loop:',L.join(' '));ok(Math.max(...L)-Math.min(...L)<1.6&&L.some((x,i)=>i&&x<L[i-1]),'loop did not turn round');
 await over(p,'track');await p.screenshot({path:O+'track.png'});await p.click('#play [data-a=phelp]');ok(/two files/.test(await txt(p,'#phelp')),'no help for tracks');await p.click('#phelp [data-a=phelp]');await p.click('#kclose');
 await open();ok(await txt(p,'#kpct')==='50'&&await p.getAttribute('[data-a=kmix][data-v=music]','aria-pressed')==='true'&&await p.locator('[data-a=kunloop]').count()===1,'speed, levels or loop not kept');
 await p.setViewportSize({width:390,height:844});await over(p,'track on a phone');await p.click('[data-a=kask]');await p.click('[data-a=kremove]');await p.waitForFunction(()=>document.querySelectorAll('#view .vids li').length===1);
 const left=await p.evaluate(()=>new Promise(r=>{indexedDB.open('woodshed-tracks').onsuccess=e=>{e.target.result.transaction('pcm').objectStore('pcm').getAllKeys().onsuccess=q=>r(new Set(q.target.result.map(k=>k.split('/')[0])).size)}}));ok(left===1,'removed track left audio behind');
 /* From Play with the record and back, with the time counted against the step. */
 await p.click('nav [data-v=today]');await p.click('[data-a=mode][data-v=studio]');await p.click('.steps [data-a=step][data-v=along]');const step=await txt(p,'#ptitle');await p.click('#play [data-a=ktrack]');ok(await txt(p,'#ptitle')==='Bass Folk Song','track did not open from the step');
 await p.click('#kgo');await p.waitForTimeout(2600);await p.click('#kclose');const lt=await txt(p,'#ptime');console.log('back in the step:',await txt(p,'#ptitle'),lt);ok(await txt(p,'#ptitle')===step&&/^14:5[6-9]$/.test(lt),'step not picked up again '+lt);await p.click('#pclose');
 /* The sound: full speed is the file itself, a slower one keeps the pitch. */
 const m=await p.evaluate(async()=>{const sr=48000,N=sr*4,x=new Float32Array(N);for(let i=0;i<N;i++)x[i]=.3*Math.sin(6.283185*440*i/sr);const q=Int16Array.from(x,v=>Math.round(v*32768)),R=[];
  for(const rate of [1,.7]){const k=new OfflineAudioContext(2,sr*2,sr);await k.audioWorklet.addModule('data:text/javascript,'+encodeURIComponent(STRETCH));const n=new AudioWorkletNode(k,'woodshed-track',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{chunk:480000,frames:N,parts:1,drumBlock:.06}});await new Promise(r=>n.port.onmessage=r);n.connect(k.destination);
   n.port.postMessage({chunk:0,data:[q,q]});n.port.postMessage({rate,to:0,play:true});await new Promise(r=>setTimeout(r,200));const y=(await k.startRendering()).getChannelData(0);let e=0,z=0;for(let i=sr;i<sr*2-1;i++){e=Math.max(e,Math.abs(y[i]-x[i]));if(y[i]<=0&&y[i+1]>0)z++}R.push(e,z)}return R});
 console.log('full speed differs by at most',m[0].toFixed(5),'| pitch at 70 per cent:',m[3],'Hz');ok(m[0]<.001,'full speed changes the record');ok(Math.abs(m[3]-440)<4,'pitch moved to '+m[3])},
async pwa(b){/* Served from a sub-folder, as on GitHub Pages. */
 let files=f=>fs.readFileSync(A+f);const s=http.createServer((r,w)=>{const u=r.url.split('?')[0];if(!u.startsWith('/woodshed/')){w.writeHead(404);return w.end()}const f=u==='/woodshed/'?'index.html':u.slice(10);if(!fs.existsSync(A+f)){w.writeHead(404);return w.end()}w.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4','.webmanifest':'application/manifest+json'}[path.extname(f)],'cache-control':'max-age=600'});w.end(files(f))});await new Promise(z=>s.listen(8123,z));const H='http://localhost:8123/woodshed/';
 const c=await b.newContext({userAgent:'Mozilla/5.0 (iPad; CPU OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1',viewport:{width:1024,height:1366}}),r=await c.newPage();r.on('pageerror',e=>errs.push(e.message));await r.goto(H);console.log('on an iPad in Safari:',(await txt(r,'.warn:not([hidden])')).slice(0,70));await r.screenshot({path:O+'install.png'});
 const c2=await b.newContext(),d=await c2.newPage();d.on('pageerror',e=>errs.push(e.message));await d.goto(H);await d.waitForSelector('[data-a=okoff]');console.log(await txt(d,'#offt'));
 /* Help: a tab of its own, reached from the top of each page, and all of it is in the saved copy. */
 await d.click('.brand [data-a=help]');ok(await d.getAttribute('nav [aria-pressed=true]','data-v')==='help'&&await d.locator('.help .hrow').count()===11&&await d.locator('#h-today').count()===1,'help did not open from Today');
 await d.click('.hnav [data-v=stick]');ok(await d.evaluate(()=>{const r=document.querySelector('#h-stick').getBoundingClientRect();return r.top>=0&&r.top<200}),'help did not go to the part asked for');await d.click('nav [data-v=today]');
 await new Promise(z=>{s.close(z);s.closeAllConnections()});await d.reload();await d.click('nav [data-v=path]');await openAll(d);await d.click('[data-a=drill][data-v=y1]');await d.click('#pgo');await d.waitForTimeout(800);ok(await txt(d,'#pgo')==='Stop','did not play with the server gone');await d.click('#pclose');
 /* A new version is published: the open app picks it up by itself. */
 const html=fs.readFileSync(A+'index.html','utf8').replace(/const BUILD="[^"]*"/,'const BUILD="9.9, test"'),sw=fs.readFileSync(A+'sw.js','utf8').replace(/woodshed-\w+/,'woodshed-newer');files=f=>f==='index.html'?html:f==='sw.js'?sw:fs.readFileSync(A+f);
 const s2=http.createServer(s.listeners('request')[0]);await new Promise(z=>s2.listen(8123,z));await d.click('nav [data-v=log]');const v1=(await txt(d,'body')).match(/version ([^.]*\.\d)/)[1];
 await d.reload();
 /* The new copy is fetched a second or two after the page has loaded, and the app then reloads itself. Wait for that to have happened
    (the page reloading under us makes a look fail now and then, hence the catch) and not for a fixed time. */
 let fresh=false;for(let i=0;i<60&&!fresh;i++){await d.waitForTimeout(250);fresh=await d.evaluate(()=>caches.keys().then(k=>k.length===1&&k[0]==='woodshed-newer'&&BUILD.startsWith('9.9'))).catch(()=>false)}
 await d.click('nav [data-v=log]');const v2=(await txt(d,'body')).match(/version ([^.]*\.\d)/)[1];console.log('update: version',v1,'then',v2);ok(v2==='9.9','update not picked up');
 await new Promise(z=>{s2.close(z);s2.closeAllConnections()})}
};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const want=process.argv.slice(2);await Promise.all(Object.keys(T).filter(k=>!want.length||want.includes(k)).map(k=>T[k](b).catch(e=>errs.push(k+': '+e.message.split('\n').slice(0,3).join(' ')))));console.log('failed checks',bad);console.log('errors',errs);await b.close();process.exit(bad.length||errs.length?1:0)})();
