"""Builds docs/index.html, one self-contained page, plus the service worker and manifest a hosted copy needs.
Run: python3 src/build.py"""
import base64,datetime,hashlib,json,pathlib
here=pathlib.Path(__file__).resolve().parent; out=here.parent/'docs'; out.mkdir(exist_ok=True)
rd=lambda n:(here/n).read_text()
fonts=''.join("@font-face{font-family:'%s';font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}\n"%(f,w,base64.b64encode((here/'fonts'/n).read_bytes()).decode())
  for f,w,n in [('Barlow',400,'barlow-400.woff2'),('Barlow',600,'barlow-600.woff2'),('Barlow Condensed',600,'barlow-condensed-600.woff2')])
h=rd('shell.html')
ver='2.1, '+datetime.date.today().strftime('%-d %B %Y')
for k,v in {'FONTS':fonts,'CSS':rd('style.css'),'PLAN':'const BUILD='+json.dumps(ver)+', SAMPLES='+rd('samples.json')+';\n'+rd('plan.js'),'APP':rd('app.js')}.items(): h=h.replace('/*%s*/'%k,v)
(out/'index.html').write_text(h)
(out/'sw.js').write_text(rd('sw.js').replace('VERSION',hashlib.sha256(h.encode()).hexdigest()[:10]))
(out/'manifest.webmanifest').write_text(json.dumps({"name":"Woodshed","short_name":"Woodshed","start_url":"./","display":"standalone","background_color":"#c4261b","theme_color":"#c4261b","icons":[{"src":"icon-180.png","sizes":"180x180","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"}]}))
