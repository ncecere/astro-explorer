"""Render original stereo cues and one-shots. Requires NumPy, SciPy and lameenc."""
import numpy as np, lameenc, os
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
rng=np.random.default_rng(311)
sr=44100
tau=2*np.pi
os.makedirs('public/audio',exist_ok=True)
def time(sec): return np.arange(round(sec*sr))/sr
def noise(t):return rng.standard_normal(len(t))
def filt(x,f,kind='low'):return sosfilt(butter(2,f,kind,fs=sr,output='sos'),x)
def pitch(f):return np.sin(tau*np.cumsum(f)/sr)
def sweep(t,a,b,k):return pitch(b+(a-b)*np.exp(-k*t))
def hz(n):return 440*2**((n-69)/12)
def save(name,x):
 x=np.tanh(x);x=(x/(abs(x).max()+1e-8)*30000).astype('<i2')
 if x.ndim==1:write(('media/' if name=='shot' else 'public/audio/')+name+'.wav',sr,x);return
 enc=lameenc.Encoder();enc.set_bit_rate(192);enc.set_in_sample_rate(sr);enc.set_channels(2);enc.set_quality(2)
 with open('public/audio/'+name+'.mp3','wb') as f:f.write(enc.encode(x.tobytes())+enc.flush())
t=time(.48)
kick=np.tanh(2.6*sweep(t,206,46,42)*np.exp(-10*t)+.6*noise(t)*np.exp(-270*t))
snare=np.tanh(1.9*sweep(t,322,168,64)*np.exp(-20*t)+1.35*filt(noise(t),1350,'high')*np.exp(-14*t)+.57*noise(t)*np.exp(-9*t))
hat=filt(noise(t),8100,'high')*np.exp(-52*t)
openhat=filt(noise(t),6800,'high')*np.exp(-15*t)
t=time(2.5)
crash=(.7*filt(noise(t),5800,'high')+.23*filt(noise(t),2200,'high'))*np.exp(-2.3*t)
def voice(n,d,part):
 t=time(d);f=hz(n)
 vibrato=.003*np.sin(34*t)*np.minimum(1,t*6)
 def saw(r):return ((np.cumsum(f*r*(1+vibrato))/sr)%1)*2-1
 if part=='bass':
  x=filt(np.tanh((saw(1)+.56*saw(2.004)+np.sin(tau*t*f))*2),670)
 elif part=='lead':
  x=filt(np.tanh(1.25*(saw(1)+saw(1.006)+saw(.994)+.45*saw(.5))),3900)
 elif part=='chord':
  x=filt((saw(.997)+saw(1.004)+.35*saw(2)),1600)
 elif part=='pluck':
  x=filt((saw(1)+.45*saw(2.01)),3600)*np.exp(-14*t)
 else:
  x=filt(np.tanh(4*(saw(1)+saw(1.5)+saw(2.005))),2300)
 return x*np.minimum(1,t*160)*np.clip((d-t)*36,0,1)
def track(boss):
 unit=60/(164 if boss else 148)/4
 length=round(unit*16*32*sr)
 mix=np.zeros((length,2))
 def add(x,step,vol,pan=0):
  i=round(step*unit*sr)%length;end=min(len(x),length-i)
  for side,mul in enumerate([1-pan,1+pan]):
   mix[i:i+end,side]+=x[:end]*vol*mul
   if end<len(x):mix[:len(x)-end,side]+=x[end:]*vol*mul
 roots=([38,38,34,36,38,41,34,33] if boss else [40,36,43,38,40,36,33,38])
 motifs=([[12,19,15,14,12,10,7],[12,15,19,22,19,15,14],[19,17,15,14,12,14,15],[10,12,14,17,15,14,10]] if boss else [[12,19,22,19,15,14,12],[15,19,24,22,19,15,14],[10,14,19,22,19,17,15],[14,17,22,19,17,14,10]])
 for bar in range(32):
  q=16*bar;r=roots[bar%8];fill=bar%8==7
  if bar%4==0:add(crash,q,.14,.25)
  for i in range(16):
   s=q+i
   if i in ([0,3,6,8,10,14] if boss else [0,6,8,11]) or (bar%4==3 and i==15):add(kick,s,.69)
   if i in [4,12] or fill and i>=13:
    add(snare,s,.45 if i<13 else .26)
    add(snare,s+.17,.1,.68)
   if i%2==0 or boss or fill:add(openhat if i%8==6 else hat,s,.075 if i%2==0 else .034,.42 if i%4 else -.38)
   if i%2==0 or i in (3,11):
    add(voice(r-12+(12 if i in (3,10,14) else 0),unit*(.85 if i%2 else 1.58),'bass'),s,.34)
   if bar%8>=2 or boss:
    add(voice(r+12+[0,7,12,19,12,7,19,12][i%8],unit*1.7,'pluck'),s,.095,.57*np.sin(i))
  for j in [0,6,10]:
   for sign in [-1,1]:
    add(voice(r+sign*.06,unit*(4.2 if not j else 1.64),'riff'),q+j,.102,sign*.76)
  for n in [12,19,24]:
   add(voice(r+n,unit*15.8,'chord'),q,.062,.5 if n==19 else -.48)
  if bar%8<6:
   for j,i in enumerate([0,3,6,8,10,12,14]):
    n=(50 if boss else 52)+motifs[(bar//2)%4][j]+(12 if bar>=16 and j<2 else 0)
    if bar%2 and j in (1,3,5):continue
    x=voice(n,unit*([2.85,2,1.6,1.7,1.7,1.6,1.85][j] if not bar%2 else 4),'lead')
    add(x,q+i,.145);add(x,q+i+3,.055,.74);add(x,q+i+6,.028,-.7)
  if fill:
   t=time(16*unit);add(filt(noise(t),3700,'high')*(t/t[-1])**3,q,.18)
 mix=filt(mix.T,32,'high').T
 save('pursuit' if not boss else 'overload',mix*1.05)
for name,d in [('shot',.33),('blast',1.6),('boost',1.15),('impact',.48),('swoop',.74),('alarm',1.8)]:
 t=time(d);n=noise(t);low=filt(n,260)*8
 if name=='shot':
  # Transient, descending plasma tone and a short, overdriven low-mid punch.
  # The second harmonic keeps the punch audible on small speakers.
  punch=sweep(t,374,91,65)
  body=np.tanh(1.8*punch+.56*sweep(t,748,182,65)) * np.exp(-24*t)
  zap=(sweep(t,1560,198,51)+.34*sweep(t,2370,303,49))*np.exp(-27*t)
  crack=filt(filt(n,6100),1200,'high')*np.exp(-163*t)
  hiss=filt(n,1750)*np.exp(-32*t)
  dry=1.02*body+.62*zap+.81*crack+.67*hiss
  # A quiet, filtered reflection trails the pulse without washing out the next shot.
  echo=np.roll(filt(dry,1600),int(.048*sr));echo[:int(.048*sr)]=0
  x=(dry+.18*echo+.19*sweep(t,540,118,21)*np.exp(-14*t))*np.minimum(1,t/.0007)
  x*=np.clip((d-t)/.024,0,1)
 if name=='blast':x=(low*1.8+.7*n*np.exp(-7*t)+1.25*sweep(t,167,39,16))*np.exp(-3.6*t)
 if name=='boost':x=(low+filt(n,2200)*1.5+.45*pitch(55+t*232))*np.sin(np.pi*t/d)**1.4
 if name=='impact':x=(low+n*.48+sweep(t,565,92,22))*np.exp(-10*t)
 if name=='swoop':x=(filt(n,1700)+.12*pitch(630-460*t))*np.sin(np.pi*t/d)**2
 if name=='alarm':x=(sweep(t,90,250,2)+.67*sweep(t,91,253,2)+.22*low)*np.sin(np.pi*t/d)
 save(name,x)
track(False);track(True)
