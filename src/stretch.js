/* The sound of a track, off the main thread. It holds the few seconds of audio round the playhead and plays them at any speed with the pitch left alone.
   A track has one part (the whole record) or two (drums, then everything else). Each part is stretched on its own, so the drums can use a shorter
   window that keeps the hits crisp, and both read from one clock, so they cannot drift apart. At full speed the record is played as it is, untouched.
   In: {parts, frames}, {chunk, data}, {keep}, {to}, {play}, {rate}, {loop}. Out: {ready}, {at}, {end}. Positions are in samples, and a chunk is CHUNK of them. */
class TrackProcessor extends AudioWorkletProcessor{
  constructor(o){
    super(o);
    const p=o.processorOptions;this.CH=p.chunk;this.len=p.frames;this.n=p.parts;
    this.at=0;this.rate=1;this.on=false;this.loop=null;this.data=new Map();this.tick=0;this.parts=null;
    this.wet=0;this.old=null; /* wet: 0 is the record itself, 1 the stretched sound. old: the place just left, faded out so that a jump does not click. */
    this.port.onmessage=e=>this.told(e.data);
    Promise.all([...Array(this.n)].map(()=>SignalsmithStretch())).then(ms=>{
      this.parts=ms.map((m,i)=>{
        m._main();
        if(this.n===2&&i===0)m._configure(2,Math.round(p.drumBlock*sampleRate),Math.round(p.drumBlock*sampleRate/4),false);else m._presetDefault(2,sampleRate);
        m._reset();m._setTransposeSemitones(0,8000/sampleRate);
        const inl=m._inputLatency(),outl=m._outputLatency(),size=inl+outl,ptr=m._setBuffers(2,size);
        return {m,inl,outl,size,in:[ptr,ptr+size*4],out:[ptr+size*8,ptr+size*12]};
      });
      this.port.postMessage({ready:true});
    }).catch(e=>this.port.postMessage({fail:String(e&&e.message||e)}));
  }
  told(d){
    if('chunk' in d)this.data.set(d.chunk,d.data.map(a=>{const f=new Float32Array(a.length);for(let i=0;i<a.length;i++)f[i]=a[i]/32768;return f}));
    if('keep' in d)for(const k of [...this.data.keys()])if(!d.keep.includes(k))this.data.delete(k);
    if('rate' in d)this.rate=d.rate;
    if('loop' in d)this.loop=d.loop;
    if('to' in d){this.jump();this.at=d.to}
    if('play' in d)this.on=d.play;
  }
  /* The part's last few milliseconds of record, ending at sample `end`. Outside the record is silence. */
  fill(part,p,end){
    const mem=p.m.HEAP8.buffer;
    for(let c=0;c<2;c++){
      const buf=new Float32Array(mem,p.in[c],p.size);let s=end-p.size,w=0;
      if(s<0){w=Math.min(p.size,-s);buf.fill(0,0,w);s+=w}
      while(w<p.size){
        const i=Math.floor(s/this.CH),from=s-i*this.CH,k=this.data.get(i),a=k&&k[part*2+c],n=Math.min(p.size-w,this.CH-from),have=a?Math.max(0,Math.min(n,a.length-from)):0;
        if(have)buf.set(a.subarray(from,from+have),w);
        if(have<n)buf.fill(0,w+have,w+n);
        w+=n;s+=n;
      }
    }
  }
  jump(){if(this.on)this.old={at:Math.round(this.at),left:384}}
  /* Add the record itself, from sample `from`, with a level that runs in a straight line from a to b. */
  dry(part,out,from,n,a,b){
    for(let c=0;c<2;c++)for(let j=0,o=out[part*2+c];j<n;j++){
      const s=from+j,i=Math.floor(s/this.CH),k=s>=0&&this.data.get(i),v=k&&k[part*2+c][s-i*this.CH];
      if(v)o[j]+=v*(a+(b-a)*j/n);
    }
  }
  has(s){return s<0||s>=this.len||this.data.has(Math.floor(s/this.CH))}
  process(_,outs){
    const out=outs[0],n=out[0].length;
    if(!this.parts||!this.on)return true;
    const L=this.loop, ends=this.parts.map(p=>{
      let t=this.at+p.outl*this.rate;
      if(L&&this.at<L[1]&&t>=L[1])t=L[0]+(t-L[1])%(L[1]-L[0]);
      return Math.round(t+p.inl);
    });
    /* If the next stretch of the record has not arrived yet, wait for it and hold the place. */
    if(this.has(Math.round(this.at)+n)&&ends.every((e,i)=>this.has(e)&&this.has(e-this.parts[i].size))){
      const w=this.wet,to=this.rate===1?0:1,w2=this.wet=w<to?Math.min(to,w+n/960):Math.max(to,w-n/960),o=this.old,x=o?o.left/384:0,x2=o?Math.max(0,o.left-n)/384:0;
      this.parts.forEach((p,i)=>{
        if(w||w2){
          this.fill(i,p,ends[i]);p.m._seek(p.size,this.rate);p.m._process(0,n);
          const mem=p.m.HEAP8.buffer;
          for(let c=0;c<2;c++){const f=new Float32Array(mem,p.out[c],n);for(let j=0;j<n;j++)out[i*2+c][j]=f[j]*(w+(w2-w)*j/n)}
        }
        if(w<1||w2<1){this.dry(i,out,Math.round(this.at),n,(1-w)*(1-x),(1-w2)*(1-x2));if(o)this.dry(i,out,o.at,n,(1-w)*x,(1-w2)*x2)}
      });
      if(o){o.at+=n;o.left-=n;if(o.left<=0)this.old=null}
      const was=this.at;this.at+=n*this.rate;
      if(L&&this.at>=L[1]&&was<L[1]){this.jump();this.at=L[0]+(this.at-L[1])%(L[1]-L[0])}
      if(this.at>=this.len){this.on=false;this.port.postMessage({end:true})}
    }
    if(++this.tick%16===0)this.port.postMessage({at:this.at});
    return true;
  }
}
registerProcessor('woodshed-track',TrackProcessor);
