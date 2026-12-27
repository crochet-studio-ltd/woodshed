/* A small static server for docs/, for the checks that need a real http address.
   Unlike python's http.server it answers Range requests, which a browser needs before it will seek in the tour.
   Run: node tests/serve.js [port]   (default 8765, this machine only) */
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','docs'),PORT=+process.argv[2]||8765;
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4','.webmanifest':'application/manifest+json'};
http.createServer((q,r)=>{
  let f;try{f=decodeURIComponent(q.url.split('?')[0])}catch(e){r.writeHead(400);return r.end()}
  if(f.endsWith('/'))f+='index.html';
  const p=path.join(ROOT,path.normalize(f));
  if(p!==ROOT&&!p.startsWith(ROOT+path.sep)){r.writeHead(403);return r.end()}
  fs.stat(p,(e,st)=>{
    if(e||!st.isFile()){r.writeHead(404);return r.end('not found')}
    const h={'content-type':TYPES[path.extname(p)]||'application/octet-stream','accept-ranges':'bytes','cache-control':'max-age=600'};
    const m=/^bytes=(\d*)-(\d*)$/.exec(q.headers.range||'');
    if(m&&(m[1]||m[2])){
      /* "a-b", "a-" (from a to the end) or "-n" (the last n bytes) */
      let a=m[1]?+m[1]:Math.max(0,st.size-(+m[2])),b=m[1]&&m[2]?Math.min(+m[2],st.size-1):st.size-1;
      if(a>b||a>=st.size){r.writeHead(416,{'content-range':'bytes */'+st.size});return r.end()}
      r.writeHead(206,{...h,'content-range':`bytes ${a}-${b}/${st.size}`,'content-length':b-a+1});
      return q.method==='HEAD'?r.end():fs.createReadStream(p,{start:a,end:b}).pipe(r);
    }
    r.writeHead(200,{...h,'content-length':st.size});
    q.method==='HEAD'?r.end():fs.createReadStream(p).pipe(r);
  });
}).listen(PORT,'127.0.0.1',()=>console.log('docs/ on http://127.0.0.1:'+PORT+'/'));
