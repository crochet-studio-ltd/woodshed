"""Adds the click sounds to samples.json: a woodblock from the Versilian Community Sample Library, and claves and a cowbell
from Virtuosity Drums. Both libraries are CC0 (public domain). The drum and bass recordings already in the file are left alone.
Each sound comes three ways, in this order: the softer note between beats, the beat, and the accent.
Run: python3 make_clicks.py <folder holding vcsl and virtuosity_drums>"""
import subprocess,sys,json,base64,pathlib,numpy as np
root=pathlib.Path(sys.argv[1]);W=root/'vcsl/Idiophones/Struck Idiophones/Woodblock';P=root/'virtuosity_drums/Samples/perc/close';SR=44100
def rd(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',str(p),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.float32).copy()
def pitch(x):
    """The strongest partial in the first tenth of a second."""
    y=x[:SR//10];f=np.abs(np.fft.rfft(y*np.hanning(len(y)),1<<17));return float(np.fft.rfftfreq(1<<17,1/SR)[np.argmax(f)])
def cut(x,secs,at=.3):
    """From half a millisecond before the hit itself (the woodblock recordings have a faint sound first), faded at both ends, at full level."""
    a=np.abs(x);k=int(np.argmax(a>a.max()*at));i=max(0,k-int(.0005*SR));y=x[i:i+int(secs*SR)].astype(np.float32).copy()
    f=int(.0003*SR);y[:f]*=np.linspace(0,1,f);g=int(len(y)*.4);y[-g:]*=np.linspace(1,0,g)**2
    return y*(.89/np.abs(y).max())
def enc(x,rate=1.0):
    """A rate above 1 plays the recording faster, and so higher."""
    m=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(round(SR*rate)),'-ac','1','-i','-','-ar',str(SR),'-b:a','96k','-f','mp3','-'],input=x.tobytes(),capture_output=True,check=True).stdout
    return base64.b64encode(m).decode()
# Woodblock: a hard hit for the beat, a soft hit on the same block between beats, and a smaller block for the accent, tuned to sit an octave above.
lo=cut(rd(W/'wood_click_ff.wav'),.2);soft=cut(rd(W/'wood_click_mp.wav'),.18);hi=cut(rd(W/'wood_click2_mp.wav'),.2)
tune=2*pitch(lo)/pitch(hi);print('woodblock',round(pitch(lo)),'Hz, accent block',round(pitch(hi)),'Hz, played at',round(tune,3))
out={'cw':[enc(soft),enc(lo),enc(hi,tune)]}
# Claves and cowbell: a soft and a hard hit, and the hard hit a fourth higher for the accent.
for k,name,secs in [('cc','claves/Claves1_Hit',.12),('cb','cowbell/Cowbell1_Normal',.3)]:
    hard=cut(rd(P/f'{name}_v3_rr1_Close.wav'),secs,.08);quiet=cut(rd(P/f'{name}_v1_rr1_Close.wav'),secs,.08)
    out[k]=[enc(quiet),enc(hard),enc(hard,4/3)];print(k,round(pitch(hard)),'Hz')
f=pathlib.Path(__file__).parent/'samples.json';j=json.loads(f.read_text());j.update(out)
s=json.dumps(j,separators=(',',':'));f.write_text(s);print({k:[len(x) for x in v] for k,v in out.items()},len(s)//1024,'KB in all')
