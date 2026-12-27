"""Makes samples.json from two CC0 (public domain) libraries: Virtuosity Drums (Versilian Studios) and Meatbass (Karoryfer).
Run: python3 make_samples.py <folder holding virtuosity_drums and karoryfer.meatbass>"""
import subprocess,sys,json,base64,pathlib,numpy as np
from concurrent.futures import ThreadPoolExecutor
root=pathlib.Path(sys.argv[1]);D=root/'virtuosity_drums/Samples';B=root/'karoryfer.meatbass/Samples/pizz';SR=44100
def rd(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',str(p),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.float32).copy()
def mix(kind,name,mics):
    xs=[rd(D/m/kind/f'{m}_{kind}_{name}.flac')*g for m,g in mics.items()];n=max(map(len,xs));o=np.zeros(n)
    for x in xs:o[:len(x)]+=x
    return o
def enc(x,secs,kb):
    a=np.abs(x);i=max(0,int(np.argmax(a>a.max()*.08))-40);x=x[i:i+int(secs*SR)].astype(np.float32).copy()
    f=min(len(x),int(secs*.35*SR));x[-f:]*=np.linspace(1,0,f)**2;x*=.89/np.abs(x).max()
    m=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a',f'{kb}k','-f','mp3','-'],input=x.tobytes(),capture_output=True,check=True).stdout
    LEV.append(float(np.sqrt(np.mean(x[:int(.25*SR)]**2))))
    return base64.b64encode(m).decode()
C={'oh':1,'mid':.35};S={'oh':.6,'snaremic':.6};K={'oh':.35,'kickmic':.9};T={'oh':.8,'mid':.5}
J={};LEV=[]
def add(k,kind,names,m,s,kb): J[k]=[(kind,n,m,s,kb) for n in names]
add('R1','ride',['ride_vl1_rr1','ride_vl1_rr2'],C,1.9,72);add('R2','ride',['ride_vl2_rr1','ride_vl2_rr2','ride_vl2_rr3'],C,2.3,72);add('R3','ride',['ride_vl3_rr1','ride_vl3_rr2'],C,2.5,72)
add('C1','hh',['closed_vl1_rr1','closed_vl1_rr2'],C,.3,72);add('C2','hh',['closed_vl2_rr1','closed_vl2_rr2'],C,.3,72);add('C3','hh',['closed_vl4_rr1','closed_vl4_rr2'],C,.35,72)
add('O','hh',['half_vl3_rr1','half_vl3_rr2'],C,.9,72);add('H','hh',['pedal_vl2_rr1','pedal_vl3_rr2'],C,.3,72)
add('S1','snare',['center_vl4','center_vl6','center_vl7'],S,.45,64);add('S2','snare',['center_vl18','center_vl20'],S,.6,64);add('S3','snare',['center_vl33','center_vl35'],S,.75,64)
add('X','snare',['crossstick_vl9','crossstick_vl11'],S,.3,64)
add('K1','kick',['snon_vl1_rr1','snon_vl1_rr2'],K,.5,64);add('K2','kick',['snon_vl3_rr1','snon_vl3_rr2'],K,.6,64);add('K3','kick',['snon_vl4_rr1'],K,.7,64)
add('T1','htom',['center_vl5'],T,.8,56);add('T2','htom',['center_vl10','center_vl11'],T,.9,56);add('T3','htom',['center_vl15'],T,1.1,56)
add('F1','ltom',['center_vl5'],T,.9,56);add('F2','ltom',['center_vl10','center_vl11'],T,1.1,56);add('F3','ltom',['center_vl15'],T,1.3,56)
add('A','crash',['crash_vl3_rr1'],C,2.6,72)
add('L','ride',['bell_vl2_rr1','bell_vl2_rr2'],C,1.8,72);add('Z','snare',['buzz_vl5','buzz_vl7','buzz_vl9'],S,.8,64)
def f0(x):
    y=x[SR//8:SR//8+SR//2];s=np.correlate(y,y,'full')[len(y)-1:];lo,hi=SR//400,SR//25;k=lo+int(np.argmax(s[lo:hi]));return SR/k
def job(a):
    k,l=a;r=[]
    for n in l:
        x=mix(n[0],n[1],n[2]);a2=np.abs(x);i=max(0,int(np.argmax(a2>a2.max()*.08))-40);y=x[i:i+int(.25*SR)]/np.abs(x).max()*.89;RMS.setdefault(k,[]).append(float(np.sqrt(np.mean(y**2))));r.append(enc(x,n[3],n[4]))
    return k,r
RMS={}
N={'c':0,'eb':3,'gb':6,'a':9}
def bass(a):
    n,o=a;x=rd(B/f'{n}{o}_vl3_rr1.wav');f=f0(x);return f'{n}{o}',N[n]+12*(o+1),round(69+12*np.log2(f/440),2),enc(x,1.7,56)
with ThreadPoolExecutor(4) as ex:
    out=dict(ex.map(job,J.items()));bs=list(ex.map(bass,[('eb',1),('gb',1),('a',1),('c',2),('eb',2),('gb',2),('a',2),('c',3),('eb',3)]))
for b in bs:print(b[0],'named',b[1],'measured',b[2])
out['bass']={str(b[1]):b[3] for b in bs}
import math
print(' '.join(f'{k}:{20*math.log10(sum(v)/len(v)):.0f}dB' for k,v in sorted(RMS.items())))
s=json.dumps(out,separators=(',',':'));(pathlib.Path(__file__).parent/'samples.json').write_text(s);print(len(s)//1024,'KB')
