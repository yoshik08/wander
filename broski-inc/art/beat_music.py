"""Makes every sound from maths. In: event log from the game. Out: one wav. Proof that no audio files are needed."""
import sys,wave,numpy as np
SR=44100;rng=np.random.default_rng(1)
def env(n,d):return np.exp(-np.arange(n)/SR/d)
def tone(f0,f1,l,d,sq=0):
    n=int(l*SR);f=np.linspace(f0,f1,n);p=np.cumsum(f)/SR*2*np.pi;s=np.sin(p);return (np.sign(s)*.5+s*.5 if sq else s)*env(n,d)
def noise(l,d,hp=1):
    n=int(l*SR);x=rng.normal(size=n);x=np.diff(x,prepend=0) if hp else x;return x*env(n,d)*.35
surdo=tone(95,48,.4,.13);surdo2=tone(130,75,.25,.08);shk=noise(.06,.018);tam=noise(.05,.012)+tone(900,760,.05,.012)*.6
def ago(f):return tone(f,f,.16,.045,1)*.5+tone(f*2.4,f*2.4,.16,.02)*.3
bass=[55,55,65.4,49]
S=dict(sale=lambda:np.concatenate([tone(1320,1320,.05,.03,1),tone(1760,1760,.16,.06,1)])*.32,poke=lambda:tone(520,170,.28,.12,1)*.5,tip=lambda:np.concatenate([tone(f,f,.06,.05,1)for f in(880,1108,1318,1760,2217)])*.4,
 up=lambda:tone(420,900,.1,.06,1)*.4,slam=lambda:tone(150,34,.6,.2)*1.3+noise(.6,.12,0)[:int(.6*SR)]*.8,hype=lambda:tone(170,34,.8,.25)*1.4+noise(.8,.2,0)*.7)
L=float(sys.argv[3]);out=np.zeros(int((L+1)*SR))
def put(t,s,g=1):
    i=int(t*SR);j=min(len(out),i+len(s))
    if j>i:out[i:j]+=s[:j-i]*g
for l in open(sys.argv[1]):
    a=l.split()
    if a[:1]==["BT"]:
        t=float(a[1]);k=int(a[2]);h=float(a[3]);q=k%16
        put(t,shk,.5+.3*(k%2==0))
        if q in(0,8):put(t,surdo,1.0)
        if q in(4,12):put(t,surdo2,.75)
        if q in(0,3,6,10,12):put(t,ago(784 if q in(0,6,12)else 1046),.42)
        if h>.3 or q in(2,5,7,9,11,14):put(t,tam,.5+.3*h)
        if h>.3 and q%4==0:put(t,surdo,.8)
        if k%4 in(0,3):
            f=bass[(k//16)%4]*(2 if k%4==3 else 1);put(t,tone(f*2,f*2,.17,.09,1),.34)
    elif a[:1]==["EV"]:put(float(a[1]),S[a[2]](),.9)
out=np.tanh(out*.8)*.85
w=wave.open(sys.argv[2],"wb");w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out[:int(L*SR)]*32767).astype("<i2").tobytes())
