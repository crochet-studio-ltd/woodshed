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
 const studio=await p.locator('.steps h3').allTextContents();console.log('monday:',studio.join(' | '),'|',await txt(p,'.hero .main'));ok(studio.length>=4&&studio.includes('Stickings round the kit'),'studio plan short');await p.screenshot({path:O+'studio.png',fullPage:true});
 await p.click('[data-a=mode][data-v=daily]');const daily=await p.locator('.steps h3').allTextContents();console.log('daily on a monday:',daily.join(' | '),'|',await txt(p,'.hero .main'));ok(/10 minutes/.test(await txt(p,'.hero .main')),'daily is not 10 minutes');ok(daily.length===2&&!daily.some(x=>/dropping out/.test(x)),'the short day is not hands and one drill: '+daily);await over(p,'today');
 await p.click('.hero [data-a=step]');console.log('step 1:',await txt(p,'#ptitle'));await p.click('#pgo');await p.clock.runFor(4000);const tm=await txt(p,'#ptime');ok(tm==='2:56','timer '+tm);
 await p.click('[data-a=feel][data-v=ok]');console.log(' ',await txt(p,'#pfeel [role=status]'));await p.click('[data-a=next]');console.log('step 2:',await txt(p,'#ptitle'));
 await p.click('[data-v=solid]');const m1=await txt(p,'#pfeel [role=status]');await p.click('[data-v=no]');console.log('  solid:',m1,'| re-rated not yet:',await txt(p,'#pfeel [role=status]'));
 await p.click('#pfeel [data-a=close]');const done=await txt(p,'.hero h1');console.log('after:',done);ok(/Session done/.test(done),'not all done');
 await p.fill('#note','<b>x</b> & fine');await p.reload();ok(await p.inputValue('#note')==='<b>x</b> & fine','note lost');
 for(const t of ['path','library','log']){await p.click(`nav [data-v=${t}]`);await over(p,t);await p.screenshot({path:O+'m-'+t+'.png',fullPage:true})}
 await p.fill('#gnew','Doubles at 120');await p.press('#gnew','Enter');await p.fill('#tnew','Vitamin C <i>');await p.press('#tnew','Enter');await p.fill('#focus','Technique first');
 await p.selectOption('#wt','4');ok(await p.locator('#kform').count()===0&&!/monthly take|record yourself/i.test(await txt(p,'#view')),'recording is still on Progress');
 let s=await st(p);ok(s.goals.length===1&&s.tunes.length===1&&s.focus==='Technique first'&&s.weekTarget===4,'progress forms '+JSON.stringify([s.goals,s.tunes,s.focus,s.weekTarget]));
 await p.check('#g0');await over(p,'log filled');await p.screenshot({path:O+'m-log2.png',fullPage:true});
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-a=export]')]);await dl.saveAs('/tmp/b.json');const before=JSON.stringify(await st(p));
 await p.evaluate(()=>localStorage.clear());await p.reload();await p.click('nav [data-v=log]');await p.setInputFiles('#file',{name:'x.json',mimeType:'application/json',buffer:Buffer.from('{}')});await p.waitForTimeout(200);console.log('bad file:',await txt(p,'#confirm'));
 await p.setInputFiles('#file','/tmp/b.json');await p.click('[data-a=replace]');ok(JSON.stringify(await st(p))===before,'restore differs');
 await p.click('nav [data-v=log]');await p.click('[data-a=untune]');await p.click('[data-a=ungoal]');s=await st(p);ok(!s.goals.length&&!s.tunes.length,'remove buttons')},
async old(b){/* A copy saved by version 1 must still open, with its progress. */
 const old={v:1,drills:{h1:{bpm:88,days:{'2026-12-20':{f:'ok',b:88}}},d2:{bpm:124,days:{'2026-12-01':{f:'solid',b:130}},learned:'2026-12-03',due:'2026-12-09',gap:6},d17:{bpm:90,days:{}}},cur:{h:'h1',d:'d3'},
  log:{'2026-12-20':{secs:660,steps:{warm:'ok',drill:'solid'},note:'older note',mode:'daily',plan:{daily:[{k:'warm',id:'h1',min:3,t:'Hands'}]}},'2026-12-29':{secs:0,steps:{},note:'',plan:{daily:[{k:'warm',id:'h1',min:3,t:'Hands'},{k:'drill',id:'d17',min:5,t:'Jazz'}]}}},
  goals:[{t:'An old goal',done:true}],weekTarget:4,questions:'Ask about grip',kids:[{name:'a',done:{}}],set:{click:'24',gap:1,mute:{S:true},guide:true},backup:''};
 const p=await page(b);await p.clock.install({time:new Date(2026,11,29,18,0)});await p.addInitScript(o=>{if(!localStorage['woodshed.v1'])localStorage['woodshed.v1']=JSON.stringify(o)},old);await p.goto(U);
 const steps=await p.locator('.steps h3').allTextContents();console.log('version 1 copy, today:',steps.join(' | '));ok(steps.length===3,'v1 plan');
 await p.click('nav [data-v=path]');const body=await txt(p,'body');ok(body.includes('Now 88'),'v1 tempo lost');ok(/Learned/.test(body),'v1 learned lost');
 await p.click('nav [data-v=log]');const lg=await txt(p,'body');ok(lg.includes('older note')&&lg.includes('An old goal')&&lg.includes('Ask about grip'),'v1 notes lost');
 await p.click('nav [data-v=today]');await p.click('.hero [data-a=step]');await p.click('#pgo');await p.clock.runFor(1500);await p.click('[data-v=solid]');await p.click('#pclose');const s=await st(p);ok(s.set.click===1&&s.set.click3===1&&s.set.clickM===1&&s.set.snd==='wood'&&s.set.acc==='wood'&&s.set.ramp&&s.set.vKit===80&&s.set.vBand===80&&s.log['2026-12-29'].plan.v===4,'v1 settings '+JSON.stringify(s.set))},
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
 ok(await p.getAttribute('[data-a=move][aria-pressed=true]','data-v')==='1','a pad drill does not open moving on after twenty');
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
 const p=await page(b,{viewport:{width:1366,height:1024}});await p.clock.install();await p.goto(U);await daily(p);const first=await names(p);ok(first.length===2,'two steps on a short day: '+first);
 /* Play a step and close it without answering: it still counts. */
 await p.click('.steps li:nth-child(1) [data-a=step]');await p.click('#pgo');await p.clock.runFor(40000);await p.click('#pclose');
 ok(await p.locator('.steps li.done').count()===1&&/Done today/.test(await txt(p,'.steps li:nth-child(1)')),'a step played and closed did not log: '+await txt(p,'.steps li:nth-child(1)'));let s=await st(p);ok(s.log[t].steps.hands==='played'&&s.log[t].ids.length===1&&s.log[t].secs>=30,'the day after one step '+JSON.stringify(s.log[t]));
 /* A few seconds of a step is not a step. */
 await p.click('.steps li:nth-child(2) [data-a=step]');await p.click('#pgo');await p.clock.runFor(5000);await p.click('#pclose');ok(await p.locator('.steps li.done').count()===1,'five seconds counted as a step');ok(/Carry on/.test(await txt(p,'.hero .main')),'the session does not offer to carry on');
 await p.click('.steps li:nth-child(2) [data-a=did]');ok(await p.locator('.steps li.done').count()===2,'Mark as done');
 /* The last step, rated: the player says so, and Today says the session is done. */
 await p.click('.steps li:nth-child(2) [data-a=step]');await p.click('#pgo');await p.clock.runFor(3000);await p.click('#pgo');await p.click('[data-a=feel]');ok(/Step done, 2 of 2/.test(await txt(p,'.stepdone')),'the player does not say the step is done: '+await txt(p,'#pfeel'));await p.click('#pfeel [data-a=close]');
 ok(await txt(p,'.hero h1')==='Session done'&&/2 of 2 steps/.test(await txt(p,'.hero'))&&/Logged for/.test(await txt(p,'.hero')),'Today does not say the session is done: '+await txt(p,'.hero h1'));await over(p,'session done');await p.screenshot({path:O+'session-done.png'});
 /* Too easy: the drill is learned, and the next in its strand is offered and opens in the same step. */
 const q=await page(b,{viewport:{width:1366,height:1024}});await q.goto(U);await daily(q);const was=(await names(q))[0];await q.click('.steps li:nth-child(1) [data-a=step]');await q.click('#pgo');await q.waitForTimeout(600);await q.click('#pgo');await q.click('[data-a=feel][data-v=easy]');
 ok(/Marked as learned/.test(await txt(q,'.stepdone')),'too easy: '+await txt(q,'#pfeel'));await q.screenshot({path:O+'too-easy.png'});await q.click('[data-a=easynext]');const nxt=await txt(q,'#ptitle');ok(nxt&&nxt!==was,'the next drill did not open: '+nxt);await q.click('#pclose');
 s=await st(q);const lid=Object.keys(s.drills).find(k=>s.drills[k].learned===t);ok(lid&&(await names(q))[0]===nxt&&await q.locator('.steps li.done').count()===0,'after too easy: '+JSON.stringify([lid,await names(q)]));
 /* Yesterday's drills rest today. Saying yesterday was played, when it did not log, moves today on. */
 const r=await page(b);await r.goto(U);await daily(r);const a=await names(r);ok(await r.locator('[data-a=yday]').count()===1,'no way to mark yesterday');await r.click('[data-a=yday]');const c=await names(r);
 ok(c[0]!==a[0]&&c[1]!==a[1]&&await r.locator('[data-a=yday]').count()===0,'today did not move on from yesterday: '+a+' / '+c);s=await st(r);ok(s.log[y].secs>=600&&s.log[y].ids.length>=2,'yesterday '+JSON.stringify(s.log[y]));
 await r.clock.install({time:new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,12)});await r.reload();await daily(r);const e=await names(r);ok(e[0]===c[0],'a drill that was shown but never played was dropped the day after: '+e)},
async moveon(b){/* Sessions move on by themselves: play is logged while it happens, three drills in a strand take turns, a chosen drill rests after it is played, and a day from an older version still counts. */
 const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),D0=new Date(2027,0,5,12),day=n=>new Date(2027,0,5+n,12);
 const names=q=>q.locator('.steps h3').allTextContents(),daily=async q=>{await q.click('nav [data-v=today]');await q.click('[data-a=mode][data-v=daily]')};
 const p=await page(b,{viewport:{width:1366,height:1024}});await p.clock.install({time:D0});await p.goto(U);await daily(p);const seen=[await names(p)];
 /* Play for forty seconds and leave without pressing anything: no Close, no answer. */
 const leave=async()=>{await p.click('.steps li:nth-child(1) [data-a=step]');await p.click('#pgo');await p.clock.runFor(40000);await p.reload();await daily(p)};
 await leave();let s=await st(p);const first=s.log[iso(D0)];ok(first&&first.steps.hands==='played'&&first.ids&&first.ids.length===1,'play was not logged while it happened: '+JSON.stringify(first));ok(/Done today/.test(await txt(p,'.steps li:nth-child(1)')),'Today does not show the step as done');
 for(let n=1;n<=3;n++){await p.clock.setFixedTime(day(n));await p.reload();await daily(p);seen.push(await names(p));ok(await p.locator('[data-a=yday]').count()===0,'day '+n+' still asks about yesterday');if(n<3)await leave()}
 console.log('hands, four days running:',seen.map(x=>x[0]).join(' | '));ok(new Set(seen.slice(0,3).map(x=>x[0])).size===3&&seen[3][0]===seen[0][0],'three drills did not take turns: '+seen.map(x=>x[0]));
 /* A drill chosen with Work on this now comes first, then rests like any other. */
 await p.click('nav [data-v=path]');await openAll(p);await p.click('[data-a=pin][data-v=h9]');await daily(p);ok(/Stick Control, page 5: 1 to 4/.test((await names(p))[0]),'the chosen drill is not first: '+await names(p));await leave();
 await p.clock.setFixedTime(day(4));await p.reload();await daily(p);const after=await names(p);ok(!/Stick Control, page 5: 1 to 4/.test(after[0]),'the chosen drill came straight back the next day');await leave();
 await p.clock.setFixedTime(day(5));await p.reload();await daily(p);ok(/Stick Control, page 5: 1 to 4/.test((await names(p))[0]),'the chosen drill did not return after a session of rest: '+await names(p));
 /* A day played on an older version, with time on the clock and nothing else, still counts as played. Its drills rest today. */
 const q=await page(b);await q.clock.install({time:D0});await q.addInitScript(k=>{if(!localStorage['woodshed.v1'])localStorage['woodshed.v1']=JSON.stringify({v:1,bk:1,set:{},drills:{},cur:{hands:'h14'},goals:[],log:{[k]:{secs:1500,steps:{},note:'',mode:'studio',plan:{v:2,studio:[{k:'hands',id:'h14',min:5,t:'Hands'},{k:'kit',id:'h3',min:10,t:'Round the kit'},{k:'jazz',id:'d1',min:10,t:'Jazz'},{k:'along',free:'along',min:15,t:'x'}]}}}})},iso(day(-1)));
 await q.goto(U);await daily(q);const old=await names(q);console.log('after an old studio day:',old.join(' | '));ok(!old.includes('Eight on a hand')&&!old.includes('Singles round the kit')&&!old.includes('Four on the ride'),'a day from an older version did not count: '+old);
 /* A day missed in between changes nothing: the last session is what rests. */
 await q.clock.setFixedTime(day(1));await q.reload();await daily(q);const gap=await names(q);ok(!gap.includes('Eight on a hand'),'after a day off, the last session came back: '+gap)},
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
 let s=await st(p);ok(s.set.click===4&&s.set.click3===3&&s.set.clickM===8&&s.set.snd==='wood'&&s.set.acc==='wood'&&s.set.vBand===30&&s.set.vKit===80&&s.set.vClick===80,'click settings '+JSON.stringify(s.set));
 /* Older copies: a click that was off stays off in the drills, and bass and keys start at the guide sounds' volume. */
 const q=await page(b);await q.addInitScript(()=>{if(!localStorage['woodshed.v1'])localStorage['woodshed.v1']=JSON.stringify({v:1,drills:{},cur:{},log:{},goals:[],set:{click:'off',vKit:55,vClick:120,snd:'gong',clickF:{time:0,along:5,tape:4,__proto__:1}}})});await q.goto(U);await drill(q,'h14');
 ok(await txt(q,'[data-a=click][aria-pressed=true]')==='Off','an old "off" was not kept');await q.click('#pgo');await q.waitForTimeout(300);await q.click('#pclose');s=await st(q);
 ok(s.set.click===0&&s.set.click3===0&&s.set.clickM===1&&s.set.vBand===55&&s.set.vKit===55&&s.set.vClick===80&&s.set.snd==='wood'&&JSON.stringify(s.set.clickF)==='{}','old click settings '+JSON.stringify(s.set));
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
  ok(ks.length>=2,'short plan day '+i);if(d.getDay()!==1)ok(/: 10 minutes/.test(tot),'day '+i+' is '+tot);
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
 console.log('  bars heard:',[...seen].join(' '),'|',[...says].filter(Boolean).join(' / '));ok(seen.size>=3,'page did not shuffle');ok(![...says].some(x=>/Sound off/.test(x))&&[...says].some(x=>/^Bar \d{4}$/.test(x)),'lock-in labels, or the sound dropped out');
 await p.click('#pgo');await p.click('#pfeel [data-v=solid]');console.log(' ',await txt(p,'#pfeel [role=status]'));const s=await st(p);ok(s.drills.p1.gap===14&&s.drills.p1.due==='2027-01-12'&&s.drills.p1.bpm===280,'page review '+JSON.stringify(s.drills.p1));await p.click('#pclose')},
async drills(b){const p=await page(b,{viewport:{width:390,height:844}});await p.goto(U);await p.click('nav [data-v=path]');const body=await p.textContent('body');ok(!BANNED.test(body+await p.content()),'a banned word or a long dash is in the app');
 const ids=await p.evaluate(()=>[...document.querySelectorAll('[data-a=drill]')].map(x=>x.dataset.v));
 for(const id of ids){await openAll(p);await p.click(`[data-a=drill][data-v=${id}]`);await over(p,id);await bpm(p,180);await p.click('#pgo');await p.waitForTimeout(330);if(id==='k7'||id==='y2'){await p.waitForTimeout(1200);await p.screenshot({path:O+id+'.png'})}await p.click('#pclose')}
 console.log('drills opened and played:',ids.length)},
async look(b){const p=await page(b);await p.clock.install({time:new Date(2026,11,28,18,0)});await p.goto(U);await p.screenshot({path:O+'ipad-studio.png',fullPage:true});
 const q=await page(b,{viewport:{width:1366,height:1024},colorScheme:'dark'});await q.goto(U);await drill(q,'p3');await bpm(q,150);await q.click('#pgo');await q.waitForTimeout(3300);await q.screenshot({path:O+'land.png'});await over(q,'land');await q.click('#pclose');
 await drill(q,'h9');await q.click('#pgo');await q.waitForTimeout(3800);await q.screenshot({path:O+'book.png'});await q.click('#pclose');await q.click('nav [data-v=library]');await openAll(q);await q.screenshot({path:O+'lib.png',fullPage:true});
 const r=await page(b);await r.goto(U);await r.click('nav [data-v=library]');await r.screenshot({path:O+'lib-p.png',fullPage:true});await drill(r,'y5');await bpm(r,170);await r.click('#pgo');await r.waitForTimeout(3600);await r.screenshot({path:O+'ipad-play.png'})},
async long(b){/* The studio session: no recording and no playing along, and a long run that takes each sticking along five routes round the kit, ten repeats on each. */
 const SC5=new Function(fs.readFileSync(path.resolve(__dirname,'..','src','plan.js'),'utf8')+';return SC5')();
 const say=(q,re,ms=3000)=>q.waitForFunction(r=>new RegExp(r).test(document.querySelector('#psay').textContent),re,{timeout:ms}).then(()=>true,()=>false);
 const p=await page(b,{viewport:{width:1366,height:1024}});await p.addInitScript(()=>{window.__sine=0;const s=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(t){if(this.type==='sine')__sine++;return s.call(this,t)}});
 /* A plan saved earlier in the day by an older version, with the steps that have gone, must not break today. */
 await p.addInitScript(()=>{if(!localStorage['woodshed.v1']){const d=new Date(),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');localStorage['woodshed.v1']=JSON.stringify({v:1,bk:1,set:{},drills:{},cur:{},log:{[k]:{secs:0,steps:{},note:'',mode:'studio',plan:{v:2,studio:[{k:'along',free:'along',min:15,t:'Play with the record'},{k:'tape',free:'tape',min:5,t:'Record and listen'}]}}},goals:[],takes:[{d:'2026-12-07',what:'x',m:[3,3,3,3],note:''}]})}});
 await p.goto(U);ok(await p.locator('nav [data-v=tracks]').count()===0,'the Tracks tab is still there');ok(await p.getAttribute('[data-a=mode][aria-pressed=true]','data-v')==='studio','the saved day did not load');
 const names=await p.locator('.steps h3').allTextContents(),mins=await p.locator('.steps .big').allTextContents(),all=await txt(p,'#view');console.log('studio:',names.map((n,i)=>n+' '+mins[i]).join(' | '));
 ok(names.length===4&&!names.some(x=>/dropping out/.test(x))&&names[1]==='Stickings round the kit'&&/^20/.test(mins[1])&&/^12/.test(mins[2]),'the studio session is not built round the long run: '+names);ok(!/record|play along|a take/i.test(all),'recording or playing along is still on Today: '+(all.match(/.{30}(record|play along|a take).{30}/i)||[''])[0]);
 ok(/Stickings round the kit/.test(await txt(p,'.hero h1')),'the long run does not lead the session');await over(p,'studio');await p.screenshot({path:O+'studio.png',fullPage:true});
 for(const t of ['library','log','help']){await p.click(`nav [data-v=${t}]`);const x=await txt(p,'#view');ok(!/play along|playing along to|record yourself|monthly take|Tracks|drop out|drop-out|dropping out/.test(x),t+' still speaks of recording, playing along or drop-outs: '+(x.match(/.{30}(play along|record yourself|monthly take|Tracks|drop out|drop-out|dropping out).{30}/)||[''])[0])}
 await p.click('nav [data-v=today]');ok(/sticking 1, 0 of 5 routes ticked/.test(await txt(p,'#view .steps')),'Today does not say where the long run is: '+await txt(p,'#view .steps li:nth-child(2)'));await p.click('.steps [data-a=step][data-v=run]');
 const rows=async()=>(await p.locator('#pgrid .grid span').allTextContents()).join(','),lit=v=>p.locator(`#pgrid b[data-vo=${v}]`).evaluateAll(a=>a.map(e=>e.classList.contains('x')?'x':'.').join(''));
 ok(await p.locator('.exlist .exb').count()===24&&await p.locator('.rtb').count()===5&&/Route 1 of 5: Apart/.test(await txt(p,'.route')),'the long run does not open on exercise 1, route 1');
 let r=await rows();console.log('  route 1 rows:',r,'| floor tom',await lit('F'));ok(/Hi-hat foot/.test(r)&&/Snare/.test(r)&&/Floor tom/.test(r)&&/Kick/.test(r)&&!/High tom/.test(r),'route 1 rows: '+r);
 ok(await lit('F')===[...SC5[0]].map(c=>c==='R'?'x':'.').join('')&&await lit('S')===[...SC5[0]].map(c=>c==='L'?'x':'.').join(''),'route 1 does not put the right hand on the floor tom and the left on the snare');
 ok(await p.locator('[data-a=gap]').count()===0&&!/drop out/.test(await txt(p,'.side')),'the player still offers to drop the sound out');ok(!/Too easy/.test(await txt(p,'#pfeel'))&&/Have this in your ear/.test(await txt(p,'.side')),'the long run offers too easy, or has no record to keep in the ear');
 /* It stays on one sticking and one route until it is told to move. */
 ok(await p.locator('[data-a=move]').count()===0&&/Sticking 1 of 24/.test(await txt(p,'.stk'))&&!await p.locator('.exall').evaluate(e=>e.open),'it does not open staying put, with the other stickings tucked away');
 await bpm(p,300);await p.click('#pgo');ok(await say(p,'Sticking 1, route 1, repeat 1$'),'the count does not start on route 1');
 ok(await say(p,'Sticking 1, route 1, repeat 1[2-9]$',14000),'it moved on by itself after ten repeats');ok(await p.evaluate(()=>__sine)===0,'it pinged while staying put');
 await p.click('.rtb[data-v="1"]');ok(await say(p,'Sticking 1, route 2, repeat 1$'),'a tapped route did not come in on the bar line');await p.waitForTimeout(200);r=await rows();ok(/Route 2 of 5: Two toms/.test(await txt(p,'.route'))&&/High tom/.test(r)&&!/Snare/.test(r)&&await txt(p,'.rtb[aria-pressed=true]')==='2 Two toms','route 2 laid out: '+r);
 await p.click('.stk [aria-label="Next sticking"]');ok(await say(p,'Sticking 2, route 1, repeat 1$'),'Next did not bring the second sticking');await p.waitForTimeout(200);ok(/Sticking 2 of 24/.test(await txt(p,'.stk'))&&await lit('F')===[...SC5[1]].map(c=>c==='R'?'x':'.').join(''),'sticking 2 is not laid out');
 /* Linking the five routes is a second phase. It opens only when each route of this sticking is ticked. */
 ok(await p.locator('[data-a=move]').count()===0&&/0 of 5 ticked/.test(await txt(p,'#pmove')),'linking is on offer before the routes are ticked: '+await txt(p,'#pmove'));
 await p.click('[data-a=got]');await p.waitForTimeout(100);ok(await txt(p,'.rtb[data-v="0"]')==='1 Apart ✓'&&/1 of 5 ticked/.test(await txt(p,'#pmove'))&&await txt(p,'#pgo')==='Stop','a route ticked while playing: '+await txt(p,'#pmove'));
 await p.click('[data-a=got]');ok(/0 of 5 ticked/.test(await txt(p,'#pmove')),'a tick did not come off');await p.click('#pgo');
 for(let i=0;i<5;i++){await p.click(`.rtb[data-v="${i}"]`);await p.click('[data-a=got]')}ok(await p.locator('[data-a=move]').count()===2&&await p.getAttribute('[data-a=move][aria-pressed=true]','data-v')==='0','with five ticks the second phase did not open');await p.screenshot({path:O+'long-run-ticked.png'});
 await p.click('[data-a=move][data-v="1"]');ok(/Next: Apart/.test(await txt(p,'.route')),'linked, it does not say which route comes next');await p.click('#pgo');ok(await say(p,'Sticking 2, route 5, repeat 1 of 10'),'linked, the count is not out of ten');
 ok(await lit('S')==='xxxx........xxxx'&&await lit('T')==='....xxxx........'&&await lit('F')==='........xxxx....','both hands do not travel together: '+await lit('S'));await over(p,'long run');await p.screenshot({path:O+'long-run.png'});
 /* After the fifth route comes the first again, on the same sticking: it never goes on to the next sticking by itself. */
 ok(await say(p,'Sticking 2, route 1, repeat 1 of 10',12000),'after the last route the first did not follow on the same sticking');ok(await p.evaluate(()=>__sine)===2,'no ping at the change of route: '+await p.evaluate(()=>__sine));
 /* While the tempo is building it stays, whatever it was asked. */
 await p.click('[data-a=ramp][data-v="1"]');ok(/While the tempo is building it stays/.test(await txt(p,'#pmove')),'no word that a build keeps it in place');ok(await say(p,'Sticking 2, route 1, repeat 1[2-9]$',14000),'it moved on while the tempo was building');await p.click('[data-a=ramp][data-v="0"]');
 await p.click('#pgo');await p.click('#pfeel [data-v=solid]');ok(/Step done, 1 of 4/.test(await txt(p,'#pfeel')),'the long run did not log: '+await txt(p,'#pfeel'));await p.click('#pclose');
 let s=await st(p);ok(s.drills.run.at===2&&s.drills.run.rt===0&&Object.keys(s.drills.run.got).length===5&&s.set.moveRun===true&&s.takes.length===1,'the place in the long run was not kept, or old data was thrown away '+JSON.stringify(s.drills.run));
 /* It reopens where it was left, and the held groove says how long to stay. */
 await p.click('.steps [data-a=step][data-v=run]');ok(await txt(p,'.exb[aria-pressed=true]')==='2'+SC5[1]&&/Sticking 2 of 24/.test(await txt(p,'.stk')),'it did not reopen on sticking 2: '+await txt(p,'.stk'));await p.click('.rtb[data-v="2"]');ok(/Route 3 of 5/.test(await txt(p,'.route')),'a route tapped while stopped did not show');await p.click('#pclose');
 await p.click('.steps [data-a=step][data-v=kit]');ok(/12 minutes without stopping/.test(await txt(p,'.side')),'the held groove does not say how long');await p.click('#pclose');
 /* The daily ten minutes are as they were. */
 await p.click('[data-a=mode][data-v=daily]');const d=await p.locator('.steps h3').allTextContents();ok(d.length===2&&!d.includes('Stickings round the kit'),'the long run is in the ten minutes: '+d)},
async pwa(b){/* Served from a sub-folder, as on GitHub Pages. */
 let files=f=>fs.readFileSync(A+f);const s=http.createServer((r,w)=>{const u=r.url.split('?')[0];if(!u.startsWith('/woodshed/')){w.writeHead(404);return w.end()}const f=u==='/woodshed/'?'index.html':u.slice(10);if(!fs.existsSync(A+f)){w.writeHead(404);return w.end()}w.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4','.webmanifest':'application/manifest+json'}[path.extname(f)],'cache-control':'max-age=600'});w.end(files(f))});await new Promise(z=>s.listen(8123,z));const H='http://localhost:8123/woodshed/';
 const c=await b.newContext({userAgent:'Mozilla/5.0 (iPad; CPU OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1',viewport:{width:1024,height:1366}}),r=await c.newPage();r.on('pageerror',e=>errs.push(e.message));await r.goto(H);console.log('on an iPad in Safari:',(await txt(r,'.warn:not([hidden])')).slice(0,70));await r.screenshot({path:O+'install.png'});
 const c2=await b.newContext(),d=await c2.newPage();d.on('pageerror',e=>errs.push(e.message));await d.goto(H);await d.waitForSelector('[data-a=okoff]');console.log(await txt(d,'#offt'));
 /* Help: a tab of its own, reached from the top of each page, and all of it is in the saved copy. */
 await d.click('.brand [data-a=help]');ok(await d.getAttribute('nav [aria-pressed=true]','data-v')==='help'&&await d.locator('.help .hrow').count()===10&&await d.locator('#h-today').count()===1,'help did not open from Today');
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
