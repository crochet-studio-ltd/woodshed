"""Builds docs/index.html, one self-contained page, plus the service worker and manifest a hosted copy needs.
Run: python3 src/build.py"""
import base64,datetime,hashlib,json,pathlib
here=pathlib.Path(__file__).resolve().parent; out=here.parent/'docs'; out.mkdir(exist_ok=True)
rd=lambda n:(here/n).read_text()
b64=lambda n:base64.b64encode((here/n).read_bytes()).decode()
# One grotesque for everything, and its monospace for labels, counts and stickings. Both are variable fonts, so one file covers every weight.
fonts=''.join("@font-face{font-family:'%s';font-style:normal;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}\n"%(f,b64('fonts/'+n))
  for f,n in [('Geist','geist.woff2'),('Geist Mono','geist-mono.woff2')])
css=rd('style.css')
h=rd('shell.html')
ver='4.3, '+datetime.date.today().strftime('%-d %B %Y')
for k,v in {'FONTS':fonts,'CSS':css,'PLAN':'const BUILD='+json.dumps(ver)+', SAMPLES='+rd('samples.json')+', STRETCH='+json.dumps(rd('stretch-engine.js')+rd('stretch.js')).replace('</','<\\/')+';\n'+rd('plan.js'),'APP':rd('app.js').replace('/*TRACKS*/',rd('tracks.js'))}.items(): h=h.replace('/*%s*/'%k,v)
(out/'index.html').write_text(h)
(out/'sw.js').write_text(rd('sw.js').replace('VERSION',hashlib.sha256(h.encode()).hexdigest()[:10]))
(out/'manifest.webmanifest').write_text(json.dumps({"name":"Takt","short_name":"Takt","start_url":"./","display":"standalone","background_color":"#0c0d0e","theme_color":"#0c0d0e","icons":[{"src":"icon-180.png","sizes":"180x180","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"}]}))
