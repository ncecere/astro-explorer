// Evaluate the disk in the sky's tangent plane. The far side folds above
// and below the shadow, while the near edge transits in front of it.
export const lens = `
uniform sampler2D grain;
uniform float seconds;
uniform vec4 well;
float field(vec2 p){return texture2D(grain,p/256.).r;}
float streaks(float r,float s,float speed) {
  float drift=speed*seconds/(.48+r*r);
  vec2 p=vec2(s*9.-drift, r*39.);
  p.y+=field(p*.18)*1.6+field(vec2(s*1.4-drift*.15,r*7.))*.95;
  float t=field(p)*.53+field(p*2.11)*.28+field(p*4.31)*.19;
  return .21+2.85*t*t;
}
vec3 heat(float f){
 f=4.*(1.-exp(-.245*f));return vec3(1.,.245,.063)*f + vec3(.6,.76,.33)*f*smoothstep(.48,2.85,f)
        +vec3(.08,.13,.64)*f*smoothstep(2.5,6.,f);
}
vec3 skyColor(vec3 dir){
 vec3 c=textureLod(env,dir,0.).rgb;
 if(zone==1)c=vec3(c.b*1.35,c.r*.62,c.g*.41);
 if(zone==2)c=vec3(c.g*.28,c.b*.92,c.b*.89);
 if(zone==3)c=vec3(c.r*.45,c.b*.98,c.g*.92);
 if(zone==4)c=vec3(c.b*.25,c.g*.33,c.b*.65);
 if(zone==5)c=vec3(c.b*1.4,c.b*.77,c.r*.48);
 return c;
}
vec3 horizon(vec3 ray){
 vec3 axis=normalize(vec3(well.xy,-1.));
 float z=dot(ray,axis);
 if(well.z<=0.||z<.48)return skyColor(ray);
 vec3 u=normalize(cross(axis,vec3(0,1,0))),v=cross(u,axis);
 vec2 p=vec2(dot(ray,u),dot(ray,v))/(z*well.z);
 float co=cos(well.w),si=sin(well.w);
 p=mat2(co,si,-si,co)*p;
 float r=length(p),a=atan(p.y,p.x);
 float fade=(1.-smoothstep(3.6,5.8,r))*smoothstep(.48,.58,z);
 vec3 bg=skyColor(normalize(ray-axis*fade*.68/max(1.,r*r)));
 if(fade==0.)return bg;
 float side=smoothstep(-.16,.16,p.y);
 float edge=1.24+side*.17;
 float fold=length(vec2(p.x,p.y/(1.+side*.05)));
 float h=fold-edge;
 float f=streaks(fold,cos(a)+.18*sin(a),.8);
 float arc=smoothstep(-.05,.035,h)*exp(-max(0.,h)*5.1);
 float bend=smoothstep(-.08,.34,abs(sin(a)));
 float beaming=1.-.46*cos(a);
 float back=arc*(1.55+side*2.05)*beaming*bend*f;
 // Thin hot photon orbit and a cooler, turbulent outer corona.
 float width=max(.004,fwidth(r)*.85);
 float orbit=exp(-abs(r-1.025)/width)*2.35+.16*exp(-abs(r-1.025)*32.);
 float halo=.105*exp(-abs(h)*3.6)*(bend+.12)*beaming;
 vec3 col=mix(vec3(.00025,.00018,.00036),bg,smoothstep(1.01,1.6,r));
 col+=heat(back+orbit+halo)*fade*.63;
 float x=p.x;
 float y=p.y+.075+.042*exp(-abs(x));
 float spread=.062+.049*abs(x);
 float height=y/spread;
 float noise=streaks(height*.32+1.6,x*.45,1.5);
 float lane=exp(-abs(height)*1.72)*(4.9+1.4*noise);
 lane+=.42*exp(-abs(height)*.58)*noise;
 lane*=exp(-abs(x)*.71)*(.44+.86*noise);
 float opacity=fade*(1.-smoothstep(.35,2.45,abs(height)));
 return mix(col,vec3(.022,.005,.001),opacity*.94)+heat(lane)*fade*.64;
}
`
