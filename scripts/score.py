"""Render original stereo cues and one-shots. Requires NumPy, SciPy and lameenc."""
import numpy as np, lameenc, os
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
rng=np.random.default_rng(311)
sr=44100
tau=2*np.pi
os.makedirs('public/audio',exist_ok=True)
os.makedirs('media',exist_ok=True)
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
 with open('media/'+name+'.mp3','wb') as f:f.write(enc.encode(x.tobytes())+enc.flush())
t=time(.48)
kick=np.tanh(2.6*sweep(t,206,46,42)*np.exp(-10*t)+.6*noise(t)*np.exp(-270*t))
snare=np.tanh(1.9*sweep(t,322,168,64)*np.exp(-20*t)+1.35*filt(noise(t),1350,'high')*np.exp(-14*t)+.57*noise(t)*np.exp(-9*t))
hat=filt(noise(t),8100,'high')*np.exp(-52*t)
openhat=filt(noise(t),6800,'high')*np.exp(-15*t)
t=time(2.5)
crash=(.7*filt(noise(t),5800,'high')+.23*filt(noise(t),2200,'high'))*np.exp(-2.3*t)
def track(boss,zone=0):
 # The flight theme answers a rising fourth with a falling three-note call.
 # The Warden answers it in half time, then switches to double-time drums.
 unit=60/(156 if boss else [172,180,146,164,152,184][zone])/4
 length=round(unit*16*48*sr)
 mix=np.zeros((length,2))
 def add(x,step,vol,pan=0):
  i=round(step*unit*sr)%length
  for ch,side in enumerate([-1,1]):
   off=(i+(11 if side*pan>0 else 0))%length
   count=min(length-off,len(x))
   g=vol*np.sqrt(1+side*pan)
   mix[off:off+count,ch]+=x[:count]*g
   if count<len(x):mix[:len(x)-count,ch]+=x[count:]*g
 from functools import lru_cache
 @lru_cache(maxsize=440)
 def instrument(n,steps,part):
  d=unit*steps
  t=time(d)
  f=hz(n)
  a=tau*f*t+.044*np.sin(32*t)*np.minimum(t*4,1)
  def env(attack,release):return np.minimum(t/attack,1)*np.clip((d-t)/release,0,1)
  if part=='horn':
   # A soft pitch scoop and progressively opening upper partials.
   a+=.41*np.exp(-70*t)
   y=sum((np.sin(k*a)+.47*np.sin(k*a*1.003))*(1-.84*np.exp(-t*(96/k)))**k/k**.85 for k in range(1,10))
   return y*env(.019,.079)*(.71+.29*np.exp(-8*t))
  if part=='string':
   y=sum(np.sin(k*a+.12*k)*k**(-.79) for k in range(1,10))
   return y*env(.013,.051)*np.exp(-9*t)
  if part=='bell':
   return np.sin(a+2.36*np.sin(a*2.001)*np.exp(-16*t))*np.exp(-6*t)*env(.002,.06)
  if part=='air':
   return (np.sin(a)+.51*np.sin(2.005*a)+.25*np.sin(3.013*a))*env(.245,.31)
  if part=='bass':
   return np.tanh(1.27*np.sin(a)+.46*np.sin(2*a)+.27*np.sin(3*a)+.26*np.sin(6*a)*np.exp(-16*t))*env(.005,.039)
  return filt(np.tanh(3*np.sin(a)+1.7*np.sin(1.5*a)+np.sin(a*3.013)),3200)*env(.006,.061)
 def play(part,n,s,d,g,p=0):add(instrument(n,d,part),s,g,p)
 def horn(n,s,d,g):
  play('horn',n,s,d,g,-.09)
  play('horn',n-12,s+.06,d,g*.51,.35)
  play('horn',n,s+3,d,g*.135,.76)
  play('horn',n,s+6,d,g*.065,-.76)
 # Eight-bar phrases, with distinct melodic answers in successive sections.
 flight=[(0,4,76),(6,2,83),(9,3,81),(12,4,79),(16,6,78),(23,2,74),(26,5,76),
 (32,3,72),(36,3,76),(40,6,83),(48,3,81),(51,2,79),(54,5,78),(60,4,74),
 (64,5,76),(70,2,79),(73,3,83),(76,6,86),(84,3,83),(88,6,81),
 (96,4,79),(102,3,76),(106,4,74),(112,8,71)]
 siege=[(0,6,62),(8,2,69),(11,3,68),(16,8,65),(26,3,62),
 (32,6,63),(40,4,67),(46,2,69),(50,6,70),(58,4,65),
 (64,5,62),(70,2,65),(73,3,68),(76,9,69),(90,4,72),
 (96,6,70),(103,3,69),(108,4,65),(114,8,61)]
 for bar in range(48):
  q=16*bar
  section=bar//8
  j=bar%8
  # Regional harmonic rhythm and lead intervals relative to each chord.
  roots=[[40,38,36,38,40,43,36,35],[38,34,36,38,41,40,34,33],
    [33,36,40,38,41,36,43,40],[35,38,40,43,42,38,40,35],
    [37,37,33,35,37,40,32,35],[40,43,45,41,40,36,38,35]]
  r=([38,38,39,34,38,36,34,33] if boss else roots[zone])[j]
  third=3 if r in (40,35) or boss and r==38 else 4
  quiet=section==2 or (section==5 and j>=4)
  full=section in (1,3,4)
  if j==0:add(crash,q,.096 if quiet else .155,.38)
  if j==7:
   t=time(unit*12)
   add(filt(noise(t),4200,'high')*(t/t[-1])**3,q+4,.14)
  pattern=([0,3,7,10,11,14] if boss else [0,6,10,14])
  if zone:
   pattern=[[],[0,3,6,8,10,14],[0,7,10],[0,3,6,10,13],[0,6,7,11],[0,2,6,8,10,12,14]][zone]
   third=3 if r in (33,35,37,38,40,42,45) else 4
  if quiet:pattern=[0,10]
  for i in range(16):
   s=q+i
   if i in pattern:add(kick,s,.49 if quiet else .71)
   if i in ([8] if quiet or (boss or zone in (2,4)) and section<3 else [4,12]):
    add(snare,s,.46)
    add(snare,s+.21,.103,-.64)
   if j in (3,7) and i in [11,13,14,15] and not quiet:
    add(snare,s,.14+(i-11)*.035,.34*np.sin(i))
   if i%2==0 or full and i in (3,7,13,15):
    add(openhat if i%8==6 else hat,s,.035 if quiet else .088 if i%2==0 else .04,.38*(-1)**(i//2))
   if i in ([0,8] if quiet else [0,3,6,8,10,14]):
    play('bass',r+(12 if i in (3,14) else 0),s,5 if quiet else 1.8,.134 if quiet else .238)
   if i%2==0 and not quiet:
    arp=[0,7,12,third+12,7,12,19,12][i//2]
    play('string',r+12+arp,s,1.73,.125 if full else .092,(-1)**(i//2)*.55)
   if i in [0,6,10] and (boss or full) and not quiet:
    for sign in [-1,1]:play('drive',r+12+.047*sign,s,3.8 if i==0 else 1.73,.082,sign*.76)
   if i in (2,5,9,12) and (quiet or j%4==3):
    play('bell',r+36+[0,third,7,12][(2,5,9,12).index(i)],s,5,.115,.71*np.cos(i))
  for k,degree in enumerate([0,third,7,14]):
   play('air',r+24+degree,q,17,.044 if quiet else .06,(-1)**k*.67)
  if quiet:
   play('bell',r+24,q,9,.133)
   continue
  if zone:
   # Syncopated brass, glacial bell canon, plucked counterpoint,
   # descending night signal and the final fanfare.
   phrase=[[],[(0,2,0),(3,2,7),(6,5,12),(13,2,7)],
     [(0,6,12),(7,4,7),(12,3,third)],
     [(0,3,0),(3,2,third),(6,3,7),(10,2,14),(13,3,12)],
     [(1,6,12),(8,3,7),(11,2,third),(14,2,0)],
     [(0,3,7),(4,2,12),(6,2,14),(8,6,12+third)]][zone]
   for i,(offset,d,k) in enumerate(phrase):
    if section==0 and i%2 and j%2: continue
    if section==3 and i==1: continue
    n=r+24+k+(12 if section==4 and j%2 else 0)
    start=q+offset
    if zone in (1,5):horn(n,start,d,.19)
    elif zone==2:
     play('bell',n,start,d+4,.24,-.31)
     play('bell',n-12,start+3,d+3,.145,.52)
    elif zone==3:
     play('string',n+12,start,d,.19,.27)
     play('bell',n,start+2,d+2,.167,-.36)
    else:
     play('drive',n-12,start,d,.12,-.33)
     play('bell',n+12,start+.1,d+3,.17,.43)
    if full and i==0:horn(r+36+third,start,7,.113)
   continue
  for start,d,n in (siege if boss else flight):
   if start//16!=j:continue
   if section==0 and j in (2,3,6):continue
   if section==3 and start%16>8:continue
   if section==5 and j==3:continue
   horn(n+(12 if boss and section>=3 else 0),q+start%16,d,.21 if full else .188)
   if section==4:play('bell',n+12,q+start%16,d,.096,.41)
 # Short stereo room and a clean, uncrushed crest on drum transients.
 for delay,g in [(.043,.095),(.106,.067),(.213,.05)]:
  mix+=np.roll(mix[:,::-1],int(delay*sr),axis=0)*g
 mix=filt(mix.T,45,'high').T
 # Pull the low end back, and bring out the articulation of the upper parts.
 mix=filt((.62*mix+.76*filt(mix.T,510,'high').T).T,7450).T
 save('overload' if boss else ['pursuit','ember','ice','jade','night','sun'][zone],mix*.81)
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
for region in range(1,6):track(False,region)
