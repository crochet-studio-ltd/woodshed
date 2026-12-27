/* Renders the Home Screen icons, docs/icon-180.png and docs/icon-512.png, from icon.svg.
   Run: node src/art/icons.js. Needs Playwright with Chromium, as the tests do. */
let pw;try{pw=require('playwright')}catch(e){pw=require('/opt/node22/lib/node_modules/playwright')}
const fs=require('fs'),path=require('path');
(async()=>{
  const svg=fs.readFileSync(path.join(__dirname,'icon.svg'),'utf8'),b=await pw.chromium.launch();
  for(const n of [180,512]){
    const p=await b.newPage({viewport:{width:n,height:n}});
    await p.setContent(`<style>html,body{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${svg}`);
    await p.screenshot({path:path.join(__dirname,'..','..','docs',`icon-${n}.png`)});
    await p.close();
  }
  await b.close();
})();
