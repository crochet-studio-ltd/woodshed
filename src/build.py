"""Builds docs/index.html, one self-contained page, plus the service worker and manifest a hosted copy needs.
Run: python3 src/build.py"""
import base64,datetime,hashlib,json,pathlib
here=pathlib.Path(__file__).resolve().parent; out=here.parent/'docs'; out.mkdir(exist_ok=True)
rd=lambda n:(here/n).read_text()
b64=lambda n:base64.b64encode((here/n).read_bytes()).decode()
# Titles and big numbers, text, and the LED digits of the tempo. The first two are variable fonts, so one file covers every weight.
fonts=''.join("@font-face{font-family:'%s';font-style:%s;font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}\n"%(f,s,w,b64('fonts/'+n))
  for f,s,w,n in [('Fraunces','italic','600 900','fraunces-italic.woff2'),('Jost','normal','400 700','jost.woff2'),('DSEG7','normal','700','dseg7-classic-bold.woff2')])
# The two tiles behind everything: film grain and a field of stars.
css=rd('style.css').replace('url(GRAIN)','url(data:image/png;base64,%s)'%b64('art/grain.png')).replace('url("STARS")','url(data:image/svg+xml;base64,%s)'%b64('art/stars.svg'))
h=rd('shell.html')
ver='3.2, '+datetime.date.today().strftime('%-d %B %Y')
for k,v in {'FONTS':fonts,'CSS':css,'PLAN':'const BUILD='+json.dumps(ver)+', SAMPLES='+rd('samples.json')+';\n'+rd('plan.js'),'APP':rd('app.js')}.items(): h=h.replace('/*%s*/'%k,v)
(out/'index.html').write_text(h)
(out/'sw.js').write_text(rd('sw.js').replace('VERSION',hashlib.sha256(h.encode()).hexdigest()[:10]))
(out/'manifest.webmanifest').write_text(json.dumps({"name":"Woodshed","short_name":"Woodshed","start_url":"./","display":"standalone","background_color":"#0b0719","theme_color":"#0b0719","icons":[{"src":"icon-180.png","sizes":"180x180","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"}]}))
