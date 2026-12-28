/* ---------- your own tracks ----------
   Music from this device, slowed or sped up with the pitch left alone. If a track comes as two files, drums and everything else, each has its own level.
   The audio is kept on the device as plain sound, in ten-second pieces, so any place in a track opens at once. It never leaves the device. */
const KR=48000, CHUNK=KR*10, STEM=/(no[ _-]?drums?|drumless|minus[ _-]?drums?|drums?|bass|vocals?|others?|music|instrumental)/i;
let K=null, TRACKS=[], adding=null, kac=null, kdb=null;
const req=r=>new Promise((y,n)=>{r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const kdbOpen=()=>kdb||(kdb=(()=>{const r=indexedDB.open('woodshed-tracks',1);r.onupgradeneeded=()=>{r.result.createObjectStore('tracks',{keyPath:'id'});r.result.createObjectStore('pcm')};return req(r)})().catch(e=>{kdb=null;throw e}));
const store=async(n,m)=>(await kdbOpen()).transaction(n,m).objectStore(n);
const pcmKey=(id,part,i)=>id+'/'+part+'/'+String(i).padStart(4,'0'), pcmAll=id=>IDBKeyRange.bound(id+'/',id+'/\uffff');
const loadTracks=async()=>{TRACKS=(await req((await store('tracks','readonly')).getAll())).sort((a,b)=>a.name.localeCompare(b.name));if(tab==='tracks'&&!P&&!K)render()};
const keepTrack=async t=>{try{await req((await store('tracks','readwrite')).put(t))}catch(e){}};
const clock=s=>{s=Math.max(0,s);return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')}, clock1=s=>clock(s)+'.'+Math.floor(s*10%10);

/* Files that are parts of one track share a name, apart from the word for the part at one end: "So What (drums)" and "So What (music)". */
function groupFiles(files){
  const G=new Map(), base=f=>f.name.replace(/\.[^.]+$/,'').trim();
  for(const f of files){
    const b=base(f), pre=new RegExp('^[\\s(\\[]*'+STEM.source+'(?=$|[\\s)\\]_.-])[\\s)\\]_.-]*','i'), end=new RegExp('(?:^|[\\s(\\[_.-]+)'+STEM.source+'[\\s)\\]]*$','i');
    const m=b.match(end)||b.match(pre), stem=m&&m[1], name=m?b.replace(m[0],'').trim():b, k=name.toLowerCase();
    if(!G.has(k))G.set(k,{name:name||'My track',parts:[]});G.get(k).parts.push({f,b,stem,drums:!!stem&&/^drums?$/i.test(stem)});
  }
  const L=[];
  for(const g of G.values()){
    const dr=g.parts.filter(p=>p.drums), rest=g.parts.filter(p=>!p.drums&&p.stem);
    /* With both halves there, a file with no part in its name is the whole record, and playing it as well would double everything. */
    if(dr.length===1&&rest.length)L.push({name:g.name,drums:dr[0].f,rest:rest.map(p=>p.f)});
    else g.parts.forEach(p=>L.push({name:p.b,rest:[p.f]}));
  }
  return L;
}
/* Decode to 48,000 samples a second in stereo. */
async function decode(f){
  const b=await new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,1,KR).decodeAudioData(await f.arrayBuffer());
  const l=b.getChannelData(0);return [l,b.numberOfChannels>1?b.getChannelData(1):l];
}
async function putPart(id,part,ch){
  const n=Math.ceil(ch[0].length/CHUNK);
  for(let i=0;i<n;i++){
    const d=ch.map(c=>{const s=c.subarray(i*CHUNK,(i+1)*CHUNK),o=new Int16Array(s.length);for(let j=0;j<s.length;j++)o[j]=Math.max(-32768,Math.min(32767,Math.round(s[j]*32768)));return o});
    await req((await store('pcm','readwrite')).put(d,pcmKey(id,part,i)));
  }
}
async function addTracks(files){
  if(adding)return;const L=groupFiles(files), bad=[];let full=false;
  for(let i=0;i<L.length&&!full;i++){
    const g=L[i], id='t'+Date.now().toString(36)+i;
    adding=`Adding ${g.name}${L.length>1?', '+(i+1)+' of '+L.length:''}. Keep the app open.`;showAdding();
    try{
      let frames=0,part=0;
      if(g.drums){const d=await decode(g.drums);frames=d[0].length;await putPart(id,part++,d)}
      const m=await decode(g.rest[0]);
      for(const f of g.rest.slice(1)){const x=await decode(f);if(x[0].length>m[0].length)for(const c of [0,1]){const n=new Float32Array(x[0].length);n.set(m[c]);m[c]=n}else if(m[0]===m[1])m[1]=m[0].slice();for(const c of [0,1])for(let j=0;j<x[c].length;j++)m[c][j]+=x[c][j]}
      frames=Math.max(frames,m[0].length);await putPart(id,part++,m);
      await req((await store('tracks','readwrite')).put({id,name:g.name,frames,parts:part,speed:100,bpm:0,vD:100,vM:100,loop:null,added:today()}));
    }catch(e){
      try{await req((await store('pcm','readwrite')).delete(pcmAll(id)))}catch(e){}
      if(e&&e.name==='QuotaExceededError'){full=true}else bad.push(g.name);
    }
  }
  adding=null;
  try{await loadTracks()}catch(e){}
  const n=$('#kadd');
  if(n)n.textContent=full?'This device has no room left for more. Remove a track you no longer play and try again.':bad.length?`Could not read ${bad.join(', ')}. Downloads from Apple Music and Spotify are locked, so this needs a file from a CD or one you bought.`:'';
}
function showAdding(){const n=$('#kadd'),b=$('[data-a="kpick"]');if(n)n.textContent=adding||'';if(b)b.disabled=!!adding}
const trackSay=t=>clock(t.frames/KR)+(t.parts>1?'. Drums and music apart':'. Whole track')+(t.speed!==100?'. Last at '+t.speed+' per cent':'')+'.';
const trackRows=()=>TRACKS.map(t=>`<li class="vid"><div><b>${esc(t.name)}</b><small>${trackSay(t)}</small></div><button data-a="ktrack" data-v="${t.id}" aria-label="Open ${esc(t.name)}">Open</button></li>`).join('');

/* ---------- playing one ---------- */
const kvol=()=>{if(!K||!K.gM)return;const now=kac.currentTime,g=v=>(v/100)**2;K.gD.gain.setTargetAtTime(g(K.t.vD),now,.015);K.gM.gain.setTargetAtTime(g(K.t.parts>1?K.t.vM:K.t.vM),now,.015)};
const kspan=()=>{const l=K.t.loop;return l&&l[1]-l[0]>=KR*.5?l:null};
async function openTrack(id,back){
  const t=TRACKS.find(x=>x.id===id);if(!t)return;
  K={t,back,at:t.loop?t.loop[0]:0,on:false,wait:0,secs:0,taps:[],sent:new Set()};const k=K;
  $('#play').hidden=false;document.body.style.overflow='hidden';drawTrack();$('#play').scrollTop=0;$('#kclose').focus();
  try{
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
    if(!kac){kac=new (window.AudioContext||window.webkitAudioContext)({sampleRate:KR});
      /* A page opened as a file may not load a script from a blob, only from a data address. */
      const js=web?URL.createObjectURL(new Blob([STRETCH],{type:'text/javascript'})):'data:text/javascript,'+encodeURIComponent(STRETCH);
      kac.mod=kac.audioWorklet.addModule(js);kac.mod.catch(()=>{kac=null})}
    kac.resume().catch(()=>{});await kac.mod;if(K!==k)return;
    const n=k.node=new AudioWorkletNode(kac,'woodshed-track',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[t.parts*2],processorOptions:{chunk:CHUNK,frames:t.frames,parts:t.parts,drumBlock:.06}});
    const s=kac.createChannelSplitter(t.parts*2);n.connect(s);k.out=kac.createGain();k.out.gain.value=0;k.out.connect(kac.destination);
    const pair=i=>{const m=kac.createChannelMerger(2),g=kac.createGain();g.gain.value=0;s.connect(m,i*2,0);s.connect(m,i*2+1,1);m.connect(g);g.connect(k.out);return g};
    k.gM=pair(t.parts-1);k.gD=t.parts>1?pair(0):kac.createGain();
    n.port.onmessage=e=>{const d=e.data;if(K!==k)return;
      if(d.ready){k.ready=true;kpaint();if(k.want)kstart()}
      if(d.fail)kfail();
      if('at' in d&&k.on&&!(k.hold>performance.now())){k.at=d.at;kfeed();kplace()}
      if(d.end){kstop();k.at=kspan()?t.loop[0]:0;n.port.postMessage({to:k.at});kfeed();kpaint()}};
    n.port.postMessage({rate:t.speed/100,loop:kspan(),to:k.at});kvol();kfeed();
  }catch(e){if(K===k)kfail()}
}
const kfail=()=>{const s=$('#ksay');if(s)s.textContent='This track would not open. Close the app, open it again and retry.'};
/* Keep the audio near the playhead, and near the start of a loop, in the player's hands, and let the rest go. */
function kfeed(){
  const k=K,t=k.t,c=Math.floor(k.at/CHUNK),last=Math.floor((t.frames-1)/CHUNK),L=kspan(),want=[c,c+1,c+2,c-1];
  if(L){const a=Math.floor(L[0]/CHUNK);want.push(a-1,a,a+1)}
  const w=[...new Set(want)].filter(i=>i>=0&&i<=last), key=w.join();if(key===k.fed)return;k.fed=key;
  k.node.port.postMessage({keep:w});for(const i of k.sent)if(!w.includes(i))k.sent.delete(i);
  for(const i of w)if(!k.sent.has(i)){k.sent.add(i);
    store('pcm','readonly').then(s=>Promise.all([...Array(t.parts)].map((_,p)=>req(s.get(pcmKey(t.id,p,i)))))).then(ps=>{
      if(K!==k||!k.sent.has(i))return;const none=new Int16Array(0),d=ps.flatMap(x=>x||[none,none]);k.node.port.postMessage({chunk:i,data:d},[...new Set(d.map(a=>a.buffer))]);
    }).catch(()=>{if(K===k)k.sent.delete(i),k.fed=''})}
}
async function kstart(){
  const k=K;if(!k||k.on)return;if(!k.ready){k.want=true;kpaint();return}k.want=false;
  try{await kac.resume()}catch(e){}if(K!==k||k.on)return;
  k.on=true;k.tickAt=performance.now();k.node.port.postMessage({play:true});k.out.gain.cancelScheduledValues(kac.currentTime);k.out.gain.setTargetAtTime(1,kac.currentTime,.012);
  k.timer=setInterval(()=>{while(performance.now()-k.tickAt>=1000){k.tickAt+=1000;k.secs++;day().secs++;if(k.secs%10===0)save()}},250);kpaint();
  try{const l=await navigator.wakeLock.request('screen');if(K===k&&k.on)k.lock=l;else l.release().catch(()=>{})}catch(e){}
}
function kstop(){
  const k=K;if(!k)return;k.want=false;clearInterval(k.lead);k.lead=0;
  if(k.on){k.on=false;clearInterval(k.timer);k.out.gain.cancelScheduledValues(kac.currentTime);k.out.gain.setTargetAtTime(0,kac.currentTime,.012);const n=k.node;setTimeout(()=>{if(!k.on)n.port.postMessage({play:false,to:k.at})},80);
    if(k.lock){k.lock.release().catch(()=>{});k.lock=null}save();keepTrack(k.t)}
  kpaint();
}
/* A few seconds to get your sticks in your hands. */
function kgo(){
  if(!K)return;if(K.on||K.lead||K.want)return kstop();
  if(!S.set.lead)return kstart();
  const k=K;kac&&kac.resume().catch(()=>{});let n=5;const s=()=>{const e=$('#ksay');if(e)e.textContent=n?String(n):''};s();
  k.lead=setInterval(()=>{if(--n<=0){clearInterval(k.lead);k.lead=0;kstart()}s()},1000);kpaint();
}
function kto(s){const k=K;k.at=Math.round(Math.max(0,Math.min(k.t.frames-KR*.25,s)));k.hold=performance.now()+150;if(k.node){k.node.port.postMessage({to:k.at});kfeed()}kplace()}
function kspeed(n){const t=K.t;t.speed=Math.max(40,Math.min(130,Math.round(n)));if(K.node)K.node.port.postMessage({rate:t.speed/100});kpaint()}
function kloop(l){const k=K;k.t.loop=l;if(k.node){k.node.port.postMessage({loop:kspan()});const L=kspan();if(L&&(k.at<L[0]||k.at>=L[1]))kto(L[0]);kfeed()}keepTrack(k.t);kredraw()}
function kclose(){const k=K;if(!k)return;kstop();keepTrack(k.t);save();K=null;if(k.node){const n=k.node;setTimeout(()=>{try{n.disconnect();k.out.disconnect()}catch(e){}if(!K&&kac)kac.suspend().catch(()=>{})},120)}
  $('#play').hidden=true;$('#phelp').hidden=true;$('#play').innerHTML='';document.body.style.overflow='';
  if(k.back){open(k.back.step,k.back.list);P.left=Math.max(0,k.back.left-k.secs);P.secs=k.back.secs+k.secs;paint()}else render()}
function kplace(){if(!K)return;const s=$('#kpos');if(!s)return;if(!K.drag)s.value=K.at/KR;$('#ktime').textContent=clock(K.at/KR)+' / '+clock(K.t.frames/KR)}
function kpaint(){
  if(!K)return;const t=K.t,g=$('#kgo');if(!g)return;
  $('#kpct').textContent=t.speed;$('#kslide').value=t.speed;g.textContent=K.on||K.lead?'Stop':K.want?'Opening':'Play';
  $('#kbpm').textContent=t.bpm?`About ${Math.round(t.bpm*t.speed/100)} beats a minute. The record is about ${Math.round(t.bpm)}.`:'Tap along with the record to see its tempo in beats a minute.';
  $$('[data-a="kset"]').forEach(e=>e.setAttribute('aria-pressed',+e.dataset.v===t.speed));
  $$('[data-a="kmix"]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.v===kmix()));kplace();
}
const kmix=()=>{const t=K.t;return t.vD>0&&t.vM>0?'all':t.vM>0?'music':t.vD>0?'drums':''};
function drawTrack(){
  const t=K.t,L=t.loop,two=t.parts>1,b=(a,v,l,x='')=>`<button data-a="${a}" data-v="${v}" ${x}>${l}</button>`;
  const end=(i,n)=>`<div class="opts"><small>${n}</small><b class="time">${clock1(L[i]/KR)}</b>${b('knudge',i+',-.1','−0.1',`aria-label="${n} a tenth of a second earlier"`)}${b('knudge',i+',.1','+0.1',`aria-label="${n} a tenth of a second later"`)}</div>`;
  $('#play').innerHTML=`<div class="split"><section class="stage"><div class="top"><div class="row"><button id="kclose" data-a="kclose">Close</button><button data-a="phelp">Help</button></div><span class="time" id="ktime"></span></div>
  <div class="ktitle"><p class="eyebrow">${two?'Drums and music apart':'Whole track'}</p><h2 id="ptitle">${esc(t.name)}</h2></div>
  <input type="range" id="kpos" min="0" max="${(t.frames/KR).toFixed(2)}" step="0.1" aria-label="Place in the track, in seconds">
  <div class="say big" id="ksay" role="status"></div>
  <div class="tempo">${b('kby',-5,'−5','aria-label="5 per cent slower"')}${b('kby',-1,'−1','aria-label="1 per cent slower"')}<div class="big"><span id="kpct" aria-live="polite"></span><small>per cent speed</small></div>${b('kby',1,'+1','aria-label="1 per cent faster"')}${b('kby',5,'+5','aria-label="5 per cent faster"')}</div>
  <input type="range" id="kslide" min="40" max="130" step="1" aria-label="Speed, from 40 to 130 per cent">
  <button class="go" data-a="kgo" id="kgo"></button>
  <div class="row under">${b('kskip',-10,'Back 10 seconds')}${b('kskip',10,'On 10 seconds')}</div></section>
  <section class="side">
  ${two?`<fieldset><legend>Hear</legend><div class="opts">${b('kmix','all','Everything')}${b('kmix','music','No drums')}${b('kmix','drums','Drums only')}</div></fieldset>`:''}
  <fieldset><legend>Volume</legend><div class="vols">${two?`<label for="kvD">Drums</label><input type="range" id="kvD" min="0" max="100" value="${t.vD}"><label for="kvM">Music</label>`:'<label for="kvM">Track</label>'}<input type="range" id="kvM" min="0" max="100" value="${t.vM}"></div></fieldset>
  <fieldset><legend>Speed</legend><div class="opts">${[50,60,70,80,90,100].map(n=>b('kset',n,n)).join('')}</div><p class="key" id="kbpm" style="margin:12px 0 8px"></p><div class="opts">${b('ktap','','Tap its tempo')}</div></fieldset>
  <fieldset><legend>Loop a section</legend><p class="key" style="margin-bottom:10px">Play to where the section starts and press Start here, then End here when it finishes.</p><div class="opts">${b('kmark',0,'Start here')}${b('kmark',1,'End here')}${L?b('kunloop','','Loop off'):''}</div>
  ${L?`<div class="rampset">${end(0,'Start')}${L[1]>L[0]?end(1,'End'):''}</div>`:''}</fieldset>
  <fieldset><legend>Before it starts</legend><div class="opts">${b('klead',0,'Straight in',`aria-pressed="${!S.set.lead}"`)}${b('klead',5,'Five seconds to get ready',`aria-pressed="${!!S.set.lead}"`)}</div></fieldset>
  <fieldset><legend>This track</legend><label for="kname">Name</label><input id="kname" value="${esc(t.name)}" style="width:100%;margin-bottom:12px"><div class="row" id="kdel">${b('kask','','Remove from this device')}</div></fieldset></section></div>`;
  kpaint();
}
function kredraw(){const a=$('#play .side'),y=a?a.scrollTop:0,z=$('#play').scrollTop,s=document.activeElement&&document.activeElement.dataset,q=s&&s.a?`#play [data-a="${s.a}"][data-v="${s.v}"]`:'';drawTrack();$('#play').scrollTop=z;if(a)$('#play .side').scrollTop=y;const e=q&&$(q);if(e)e.focus({preventScroll:true})}
VIEW.tracks=()=>`<section class="band hero rings">${brand('tracks')}<h1>Play along</h1><p style="margin-top:12px">Your own music, at any speed, with the pitch left alone. If a track comes as two files, one of drums and one of everything else, you can take the drummer out and sit in.</p>
  <div class="row" style="margin-top:18px"><button class="main" data-a="kpick" ${adding?'disabled':''}>Add music</button></div><input type="file" id="kfile" multiple accept="audio/*,.mp3,.m4a,.wav,.aif,.aiff,.flac" hidden><p class="key" id="kadd" role="status" style="margin:14px 0 0">${esc(adding||'')}</p></section>
  <section class="band"><h2>Your tracks</h2>${TRACKS.length?`<ul class="vids">${trackRows()}</ul>`:'<p>Nothing here yet. Add an MP3, M4A or WAV from this device.</p>'}</section>
  <section class="band panel"><h2>Good to know</h2><ul class="recs"><li><b>Drums and music.</b> Pick both files at once, named alike: So What (drums) and So What (music). They become one track with two volumes.</li><li><b>What works.</b> Files from a CD, or downloads you bought. Songs from Spotify or an Apple Music subscription are locked.</li><li><b>Where it lives.</b> On this device only, and it plays with no internet. Save a copy, under Progress, does not include music, so keep the files.</li><li><b>Room.</b> A track split in two takes about 23 MB a minute.</li></ul></section>`;
const KACT={
  kpick(){$('#kfile').click()}, ktrack(v){let b=null;if(P){b={step:P.step,list:P.list,left:P.left,secs:P.secs};stop();keepTempo();P=null}openTrack(v,b)}, kclose, kgo,
  kby(v){kspeed(K.t.speed+ +v)}, kset(v){kspeed(+v)}, kskip(v){kto(K.at+v*KR)},
  kmix(v){const t=K.t;t.vD=v==='music'?0:100;t.vM=v==='drums'?0:100;$('#kvD').value=t.vD;$('#kvM').value=t.vM;kvol();kpaint()},
  ktap(){const n=performance.now();if(K.taps.length&&n-K.taps[K.taps.length-1]>2600)K.taps=[];K.taps.push(n);K.taps=K.taps.slice(-12);if(K.taps.length>3){const b=60000*(K.taps.length-1)/(n-K.taps[0]);K.t.bpm=Math.round(b/(K.on?K.t.speed/100:1)*10)/10;kpaint()}},
  /* A new start keeps the old end if it still comes after it. An end before the start does nothing. */
  kmark(v){const L=K.t.loop,at=Math.round(K.at);if(+v===0)kloop([at,L&&L[1]>at+KR*.5?L[1]:0]);else if(at>(L?L[0]:0)+KR*.5)kloop([L?L[0]:0,at])},
  knudge(v){const [i,d]=v.split(',').map(Number),L=[...K.t.loop];L[i]=Math.max(0,Math.min(K.t.frames,L[i]+Math.round(d*KR)));if(!L[1]||L[1]-L[0]>=KR*.5)kloop(L)},
  kunloop(){kloop(null)}, klead(v){S.set.lead=+v;save();kredraw()},
  kask(){$('#kdel').innerHTML='<span>Remove this track and its audio from this device?</span><button data-a="kremove">Remove</button><button data-a="kkeep">Keep it</button>'}, kkeep(){kredraw()},
  async kremove(){const id=K.t.id;kclose();try{await req((await store('tracks','readwrite')).delete(id));await req((await store('pcm','readwrite')).delete(pcmAll(id)))}catch(e){}loadTracks().catch(()=>{})}
};
document.addEventListener('input',e=>{const x=e.target;if(!K)return;if(x.id==='kslide')kspeed(+x.value);if(x.id==='kpos'){K.drag=true;$('#ktime').textContent=clock(+x.value)+' / '+clock(K.t.frames/KR)}
  if(x.id==='kvD'||x.id==='kvM'){K.t[x.id.slice(1)]=+x.value;kvol();kpaint()}if(x.id==='kname'){K.t.name=x.value.trim()||'My track';$('#ptitle').textContent=K.t.name}});
document.addEventListener('change',e=>{const x=e.target;if(x.id==='kfile'&&x.files.length){addTracks([...x.files]);x.value=''}if(!K)return;if(x.id==='kpos'){K.drag=false;kto(+x.value*KR)}if(/^k(vD|vM|name|slide)$/.test(x.id))keepTrack(K.t)});
document.addEventListener('keydown',e=>{if(!K||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&e.target.type!=='range')return;
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)kgo()}else if(e.key==='Escape')kclose();else if(e.target.type!=='range'&&e.key==='ArrowUp'){e.preventDefault();kspeed(K.t.speed+1)}else if(e.target.type!=='range'&&e.key==='ArrowDown'){e.preventDefault();kspeed(K.t.speed-1)}});
document.addEventListener('keyup',e=>{if(K&&e.code==='Space'&&e.target.tagName==='BUTTON')e.preventDefault()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&K)kstop()});
