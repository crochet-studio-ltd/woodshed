"""Drives the built app in WebKitGTK, the engine family Safari uses, to catch anything that only breaks there.
Setup on Ubuntu: apt-get install webkit2gtk-driver gstreamer1.0-plugins-good gstreamer1.0-libav xvfb, and pip install selenium.
(gstreamer1.0-libav is what lets this browser play the tour; without it the check only confirms the app says the film could not load.)
Run: xvfb-run -a -s "-screen 0 1500x1500x24" python3 tests/check-webkit.py [url]
With no url it opens docs/index.html as a file. Give an http address to check the offline copy as well.
As root in a container, WebKit also needs WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS=1, which is acceptable only because the page is our own."""
import sys,time,json,os,pathlib,tempfile
from selenium import webdriver
from selenium.webdriver.webkitgtk.options import Options
from selenium.webdriver.webkitgtk.service import Service
from selenium.webdriver.common.by import By
U=sys.argv[1] if len(sys.argv)>1 else (pathlib.Path(__file__).resolve().parent.parent/'docs'/'index.html').as_uri()
O=os.environ.get('SHOTS',tempfile.gettempdir()+'/woodshed-webkit')+'/';os.makedirs(O,exist_ok=True)
o=Options();o.binary_location='/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser';o.add_argument('--automation')
d=webdriver.WebKitGTK(options=o,service=Service('/usr/bin/WebKitWebDriver'))
bad=[]
def js(s,*a):return d.execute_script(s,*a)
def q(s):return d.find_element(By.CSS_SELECTOR,s)
def click(s):
    e=q(s);js('arguments[0].scrollIntoView({block:"center"})',e);e.click()
def txt(s):return ' '.join(q(s).text.split())
def warn():
    w=js('const w=document.querySelector("#warn");return w.hidden?"":w.textContent')
    if w:bad.append('WARN '+w)
def over(n):
    w=js('return [document.documentElement.scrollWidth,innerWidth]')
    if w[0]>w[1]:bad.append('OVERFLOW %s %s'%(n,w))
try:
    d.set_window_size(1024,1366);d.get(U);time.sleep(1)
    print('engine:',js('return navigator.userAgent'))
    print('window:',js('return [innerWidth,innerHeight]'))
    print('today:',' | '.join(e.text.split('\n')[0] for e in d.find_elements(By.CSS_SELECTOR,'.steps h3')));warn();over('today');d.save_screenshot(O+'today.png')
    for t in ['path','library','log']:
        click('nav [data-v=%s]'%t);time.sleep(.2);js('document.querySelectorAll("details").forEach(d=>d.open=true)');warn();over(t);d.save_screenshot(O+t+'.png')
    click('nav [data-v=today]');click('.hero [data-a=step]');time.sleep(.5);print('step:',txt('#ptitle'));warn()
    click('#pgo');time.sleep(4.2);print('  after 4 s: timer',txt('#ptime'),'| say',repr(txt('#psay')),'| lights on',len(d.find_elements(By.CSS_SELECTOR,'#plights i.on')),'| button',txt('#pgo'));d.save_screenshot(O+'play.png');warn()
    click('#pgo');click('#pfeel [data-v=solid]');print(' ',txt('#pfeel [role=status]'));click('#pclose');warn()
    # a page of cells
    click('nav [data-v=path]');js('document.querySelectorAll("details").forEach(d=>d.open=true)');click('[data-a=drill][data-v=p2]');time.sleep(.3)
    print('page:',txt('#ptitle'),'|',len(d.find_elements(By.CSS_SELECTOR,'.code')),'bars');js('const s=document.querySelector("#pslide");s.value=200;s.dispatchEvent(new Event("input",{bubbles:true}))')
    click('#pgo');time.sleep(1);click('.code[data-v="1212"]');time.sleep(2.6);print('  bar now:',''.join(e.text for e in d.find_elements(By.CSS_SELECTOR,'.cells .big')),'|',txt('#ptick'));click('[data-a=sing]');time.sleep(.3)
    click('[data-a=ride][data-v=shuffle]');click('[data-a=ramp][data-v="1"]');time.sleep(.2);d.save_screenshot(O+'page.png');over('page');warn()
    click('#pgo');time.sleep(3);print('  build:',txt('#pbpm'));click('#pgo');click('#pclose');warn()
    # dial, metronome
    click('[data-a=dial]');click('[data-a=cell][data-v="2-6"]');click('[data-a=voice][data-v=SK]');d.save_screenshot(O+'dial.png');warn();over('dial');click('#pclose')
    click('[data-a=metro]');click('[data-a=beats][data-v="5"]');click('#pgo');time.sleep(1.5);click('#pgo');click('#pclose');warn()
    # the click: every note value, each sound and accent, and the three volumes, in a drill with bass and keys
    click('[data-a=drill][data-v=y5]');time.sleep(.3)
    js('window.__ck=[];const z=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t,o){if(this.tick)__ck.push(Math.round(this.buffer.duration*1000));return z.call(this,t,o)}')
    for k in ['snd','acc']:
        for v in ['clave','cow','rim','beep','wood']:click('[data-a=%s][data-v=%s]'%(k,v));time.sleep(.4)
    made=js('return __ck')
    if len(made)!=8:bad.append('CLICK recordings did not all play when chosen %r'%made)
    click('[data-a=acc][data-v=none]');click('[data-a=acc][data-v=clave]');click('#pgo')
    for v in ['2','3','4','8','0','1']:click('[data-a=click][data-v="%s"]'%v);time.sleep(.7)
    for k,v in [('vClick',55),('vKit',70),('vBand',35)]:js('const s=document.querySelector(arguments[0]);s.value=arguments[1];s.dispatchEvent(new Event("input",{bubbles:true}))','#'+k,v)
    time.sleep(.5);click('#pgo');d.save_screenshot(O+'click.png');over('click');warn();click('#pclose')
    s=json.loads(js('return localStorage["woodshed.v1"]'))['set'];got=[s.get(k) for k in ['click','click3','clickM','snd','acc','vClick','vKit','vBand']];print('click:',made,got)
    if got!=[1,1,1,'wood','clave',55,70,35]:bad.append('CLICK settings not saved as chosen %r'%got)
    # a page of stickings, made up for the check: add it in the Library, then see a drill lay it out and play it
    page='\n'.join('%d %s'%(n,''.join('RL'[(n*i+i//3)%2] for i in range(16))) for n in range(1,25))
    click('nav [data-v=library]');js('document.querySelectorAll("details").forEach(d=>d.open=true)');q('#scnew').send_keys(page);click('#scform button');time.sleep(.3);said=txt('#scsay');over('library');d.save_screenshot(O+'page-added.png')
    click('nav [data-v=path]');js('document.querySelectorAll("details").forEach(d=>d.open=true)');click('[data-a=drill][data-v=h10]');time.sleep(.3);cells=''.join(e.text for e in d.find_elements(By.CSS_SELECTOR,'.cells.hands .big'))
    js('const s=document.querySelector("#pslide");s.value=240;s.dispatchEvent(new Event("input",{bubbles:true}))');click('#pgo');time.sleep(1.8);click('.exb[data-v="6"]');time.sleep(1.4);now=txt('#psay');lit=len(d.find_elements(By.CSS_SELECTOR,'#pgrid .at'));d.save_screenshot(O+'book.png');over('book');warn()
    click('#pgo');click('#pclose');print('page of stickings:',said,'|',cells,'|',now,'| lit',lit)
    if 'Page 5 added' not in said or cells!=''.join('RL'[(5*i+i//3)%2] for i in range(16)) or 'Exercise 6' not in now or lit<3:bad.append('BOOK page %r %r %r %r'%(said,cells,now,lit))
    # progress forms and saved state
    click('nav [data-v=log]');q('#tnew').send_keys('Vitamin C');click('#tform button');time.sleep(.2)
    s=json.loads(js('return localStorage["woodshed.v1"]'));print('saved: tunes',[t['t'] for t in s['tunes']],'| sung',list(s['sung']),'| drills',{k:v['bpm'] for k,v in s['drills'].items()},'| secs today',list(s['log'].values())[0]['secs'])
    d.save_screenshot(O+'log.png');warn()
    if U.startswith('http'):
        time.sleep(2);click('nav [data-v=today]');print('offline banner:',js('const e=document.querySelector("#offt");return e?e.textContent:"(none)"'),'| service worker:',js('return !!navigator.serviceWorker&&!!navigator.serviceWorker.controller'),'| caches:',d.execute_async_script('const cb=arguments[0];caches.keys().then(cb,()=>cb("no caches"))'))
    if U.startswith('http'):
        # the tour: press the button for chapter 3 and see that the film starts there, with the browser's controls in place of the play button
        click('nav [data-v=library]');time.sleep(.4);d.save_screenshot(O+'tour.png');over('tour')
        want=float(q('#tour .chapters button:nth-child(3)').get_attribute('data-v'));click('#tour .chapters button:nth-child(3)')
        for i in range(60):
            time.sleep(.5);v=js('const v=document.querySelector("#tourv");return {t:Math.round(v.currentTime*10)/10,paused:v.paused,ready:v.readyState,err:v.error&&v.error.code,film:v.parentNode.className,note:!document.querySelector("#tournote").hidden,controls:v.controls,size:[v.videoWidth,v.videoHeight],length:Math.round(v.duration||0),fullScreen:!!(document.fullscreenElement||document.webkitFullscreenElement)}')
            if v['err'] or (v['ready']>=3 and not v['paused'] and v['t']>want+1):break
        print('tour, chapter 3 (starts at %d s):'%want,v);d.save_screenshot(O+'tour-playing.png')
        if v['err']:
            if not(v['note'] and not v['controls'] and 'on' not in v['film']):bad.append('TOUR could not load and the app did not say so %r'%v)
        elif not(want<=v['t']<=want+40 and 'on' in v['film'] and v['controls'] and not v['note']):bad.append('TOUR did not play from the chapter %r'%v)
        js('document.querySelector("#tourv").pause()');warn()
    print('audio:',js('const A=window.AudioContext||window.webkitAudioContext;return {AudioContext:!!window.AudioContext,webkit:!!window.webkitAudioContext,audioSession:!!navigator.audioSession,wakeLock:!!navigator.wakeLock,share:!!navigator.share,persist:!!(navigator.storage&&navigator.storage.persist)}'))
except Exception as e:
    bad.append('EXC '+repr(e)[:400]);
    try:d.save_screenshot(O+'fail.png')
    except Exception:pass
print('problems:',bad)
d.quit()
