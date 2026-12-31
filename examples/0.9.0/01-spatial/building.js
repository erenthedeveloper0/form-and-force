// Marl Street Baths. The whole building is one fragment shader and no library: a row of vaulted rooms,
// each an extruded arch, with a smaller arch for every door. A ray is followed from room to room through the
// doors, gathers the steam of each, and is sent on once more where it meets water or a wet floor.
{
const canvas = document.querySelector('#building'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const still = matchMedia('(prefers-reduced-motion: reduce)');
const hex = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));

// The rooms, from the street to the yard. All lengths are metres. door: the arch at the far end [half width, height of its sides].
const ROOMS = [
  { id: 'entrance', at: 18, len: 11.5, w: 4.7, h: 3.7, k: 1.7, door: [1.15, 2.1], wall: '#f1f3ea', dado: '#7fa9ad', lamp: '#fdf6ea', bright: 1.45, haze: .004, ink: '#12313b', eye: 1.6, top: 3.72 },
  { id: 'wash', at: 24, len: 10.4, w: 4.5, h: 3.3, k: 1.9, door: [1.5, 1.85], wall: '#9ccfba', dado: '#2f6f64', lamp: '#fff3da', bright: 1.15, haze: .006, ink: '#0c342f', eye: 1.45, top: 3.3 },
  { id: 'long', at: 28, len: 14, w: 5.4, h: 3.6, k: 2.7, door: [1.7, 1.5], wall: '#1c8d95', dado: '#0c5462', lamp: '#ffeccb', bright: 1.1, haze: .009, ink: '#f2f8f0', eye: .66, water: '#4fb8b0', x: -.5, top: 3.6 },
  { id: 'warm', at: 34, len: 10.8, w: 5, h: 3, k: 2.5, door: [1.75, 1.45], wall: '#dfa02a', dado: '#a5620f', lamp: '#ffe6b8', bright: 1, haze: .014, ink: '#3a1f05', eye: .74, x: 1.35, water: '#9c8a3a', top: 3.74 },
  { id: 'salt', at: 38, len: 10.8, w: 5, h: 3, k: 2.8, door: [1.75, 1.4], wall: '#ee8770', dado: '#c14e42', lamp: '#ffdfb8', bright: 1, haze: .018, ink: '#4b100f', eye: .44, x: -1, water: '#c98a7c', top: 3.5 },
  { id: 'hot', at: 42, len: 10.2, w: 4.8, h: 2.9, k: 2.1, door: [1.6, 1.45], wall: '#8e1a1d', dado: '#560d12', lamp: '#ffb56b', bright: 1.1, haze: .034, ink: '#ffe6d2', eye: .72, x: 1.2, water: '#7a2a1c', top: 3.5 },
  { id: 'steam', at: 48, len: 11, w: 4.8, h: 2.9, k: 2.6, door: [1.4, 1.75], wall: '#f0e6d4', dado: '#dcc6a2', lamp: '#ffd9a0', bright: 1, haze: .4, ink: '#4a2f14', eye: 1.55, top: 3.4 },
];
const WALL = .8, REST = 9;                                             // thickness of a wall; where one stands, seen from the next door
const segs = []; let z = 0;
ROOMS.forEach((r, i) => { r.z0 = z; r.z1 = z += r.len; r.rest = r.z1 - REST; segs.push([r.z0, r.z1, r.w, r.h, r.k, 0, i]); segs.push([z, z += WALL, r.door[0], r.door[1], r.door[0], 1, i]); });
const END = z, N = segs.length;

const ready = () => document.documentElement.classList.remove('wait');
if (!gl) ready(); else {
const V = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;
const F = `#version 300 es
precision highp float;
#define N ${N}
#define R ${ROOMS.length}
#define END ${END.toFixed(3)}
out vec4 o;
uniform vec3 uSize; uniform vec3 uCam; uniform vec4 uLens; // focal length, height of the horizon, yaw, time
uniform vec4 uA[N]; uniform vec3 uB[N];                   // z0 z1 w h | rise, door?, room
uniform vec3 uWall[R]; uniform vec3 uDado[R]; uniform vec3 uLamp[R]; uniform vec3 uInk[R]; uniform vec4 uWater[R]; uniform float uHaze[R];
uniform sampler2D uSigns, uHand; uniform vec4 uDrop[6]; uniform int uSeg; uniform float uSnow;
#define T uLens.w

float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ float n=h1(p); return vec2(n,h1(p+n*37.+3.1)); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15; }
bool within(vec2 p,float w,float h,float k){ if(abs(p.x)>w||p.y<-.4) return false; if(p.y<=h) return true; float a=p.x/w,b=(p.y-h)/k; return a*a+b*b<1.; }

struct Hit { float t; vec3 p,n; int seg,kind; };          // kind: 0 floor 1 side 2 vault 3 end wall 4 water 5 lamp 6 open air
vec3 veil; float clear_;                                  // light gathered on the way, and what still comes through
vec3 lampAt(int r,int j){ vec4 A=uA[r*2]; return vec3((j&1)==0?-.39*A.z:.39*A.z,A.w+uB[r*2].x*.42,j<2?A.x+2.3:A.y-1.6); }

Hit walk(vec3 ro,vec3 rd,int s,float hand){
  Hit H; H.kind=6; H.t=1e4; H.seg=s; float t0=0.; veil=vec3(0.); clear_=1.; int d=rd.z>0.?1:-1;
  for(int i=0;i<N;i++){
    vec4 A=uA[s]; vec3 B=uB[s]; int r=int(B.z); bool door=B.y>.5; float w=A.z,h=A.w,k=B.x;
    float tz=abs(rd.z)<1e-5?1e4:((d>0?A.y:A.x)-ro.z)/rd.z, tp=1e4; int kind=1; vec3 n=vec3(0.);
    if(rd.y<0.){ float tf=-ro.y/rd.y; tp=tf; kind=0; n=vec3(0,1,0);
      if(!door&&uWater[r].w>.5){ float q=ro.z+tf*rd.z; if(q>A.x+1.05&&q<A.y-1.05){ float tw=(-.09-ro.y)/rd.y; tp=tw; kind=4; } } }
    float ts=abs(rd.x)<1e-5?1e4:((rd.x>0.?w:-w)-ro.x)/rd.x;
    if(ts<tp&&ro.y+ts*rd.y<=h){ tp=ts; kind=1; n=vec3(rd.x>0.?-1.:1.,0,0); }
    { float ax=ro.x/w,ay=(ro.y-h)/k,bx=rd.x/w,by=rd.y/k,a=bx*bx+by*by,b=ax*bx+ay*by,c=ax*ax+ay*ay-1.,q=b*b-a*c;
      if(q>0.){ float tv=(-b+sqrt(q))/a; vec2 p=ro.xy+tv*rd.xy; if(p.y>h&&tv<tp&&tv>0.){ tp=tv; kind=2; n=-normalize(vec3(p.x/(w*w),(p.y-h)/(k*k),0.)); } } }
    if(!door){ for(int j=0;j<2;j++){ vec3 c=lampAt(r,j*2+(rd.x>0.?1:0))-ro; float b=dot(c,rd),q=.2*.2-dot(c,c)+b*b; if(q>0.){ float tl=b-sqrt(q); if(tl>t0-.01&&tl<min(tp,tz)){ tp=tl; kind=5; n=normalize(ro+rd*tl-(c+ro)); } }
        float m=dot(rd.xz,rd.xz),tr=dot(c.xz,rd.xz)/m; if(tr>t0&&tr<min(tp,tz)&&length(c.xz-rd.xz*tr)<.013&&ro.y+tr*rd.y>c.y+ro.y){ tp=tr; kind=7; n=-rd; } } }
    float t1=min(tp,tz), len=max(0.,t1-t0);
    // the steam of this room
    float haze=uHaze[r]; vec3 lit=uLamp[r]*mix(uWall[r],vec3(1.),.35)*(r==R-1?.92:.5);
    if(r==R-1){ vec3 m=ro+rd*(t0+min(len,3.)*.6); float b=fbm(m.xy*.62+vec2(T*.06,-T*.13)+m.z*.35); haze*=.25+1.5*b; lit*=.5+.95*fbm(m.xy*.9+vec2(-T*.05,-T*.2)+9.); haze*=1.-.985*hand; }
    if(!door&&haze>.012) for(int j=0;j<4;j++){ vec3 c=lampAt(r,j)-ro; float b=clamp(dot(c,rd),t0,t1); vec3 e=c-rd*b; lit+=uLamp[r]*.16/(.12+dot(e,e)); }
    float a=1.-exp(-haze*len); veil+=clear_*a*lit; clear_*=1.-a; t0=t1;
    if(tp<=tz){ H.t=tp; H.p=ro+rd*tp; H.n=n; H.seg=s; H.kind=kind; return H; }
    int nx=s+d; vec3 p=ro+rd*tz;
    if(nx<0){ H.t=tz; H.p=p; H.n=vec3(0,0,1); H.seg=s; H.kind=3; return H; }
    if(nx>=N){ H.t=tz; H.p=p; return H; }
    if(!within(p.xy,uA[nx].z,uA[nx].w,uB[nx].x)){ H.t=tz; H.p=p; H.n=vec3(0,0,-float(d)); H.seg=s; H.kind=3; return H; }
    s=nx; if(clear_<.004) return H;
  }
  return H;
}

float ripple(vec2 p,out vec2 g){
  g=vec2(0.); float e=.035; vec2 q=p*vec2(1.5,1.1);
  float a=fbm(q+vec2(T*.17,T*.11)),b=fbm(q+vec2(e*6.,0)+vec2(T*.17,T*.11)),c=fbm(q+vec2(0,e*6.)+vec2(T*.17,T*.11)); g+=vec2(b-a,c-a)*.33;
  vec2 q2=p*4.7-vec2(T*.32,-T*.21); a=ns(q2); g+=vec2(ns(q2+vec2(.2,0))-a,ns(q2+vec2(0,.2))-a)*.05;
  for(int i=0;i<6;i++){ vec4 D=uDrop[i]; if(D.w<=0.) continue; vec2 v=p-D.xy; float r=length(v)+1e-3,f=r-D.z*1.15; g+=v/r*sin(f*17.)*exp(-f*f*5.)*D.w*.11/(1.+r*.8); }
  return a;
}
float caustic(vec2 p){ vec2 q=p*2.3+vec2(ns(p*1.3+T*.1),ns(p*1.3-T*.12+4.))*1.1; float a=ns(q+vec2(T*.32,T*.13)),b=ns(q*1.3+vec2(-T*.22,T*.27)+5.); float v=1.-abs(a-b)*3.1; return pow(clamp(v,0.,1.),5.)*.8; }

vec3 night(vec3 ro,vec3 rd);

// Tiles made by hand: none has quite the colour of its neighbour, and none lies quite flat.
vec3 surface(Hit H,vec3 rd,float px,out float gloss){
  int s=H.seg,r=int(uB[s].z); bool door=uB[s].y>.5; vec4 A=uA[s]; vec3 p=H.p,n=H.n; float foot=px*H.t/max(.08,abs(dot(rd,n)));
  if(H.kind==7) return uLamp[r]*.05;
  if(H.kind==5) return uLamp[r]*(2.6+1.6*pow(max(0.,dot(-rd,n)),2.));
  vec2 q; vec3 tx,ty; float size=.152;
  if(H.kind==0){ q=p.xz; tx=vec3(1,0,0); ty=vec3(0,0,1); size=.24; }
  else if(H.kind==1){ q=p.zy; tx=vec3(0,0,1); ty=vec3(0,1,0); }
  else if(H.kind==2){ float a=atan((p.y-A.w)/uB[s].x,p.x/A.z); q=vec2(a*(A.z+uB[s].x)*.5,p.z); tx=normalize(cross(n,vec3(0,0,1))); ty=vec3(0,0,1); }
  else { q=p.xy; tx=vec3(1,0,0); ty=vec3(0,1,0); }
  if(H.kind!=0){ float row=floor(q.y/(size*.5)); q.x+=mod(row,2.)*size*.5; }                     // laid like bricks
  vec2 cell=H.kind==0?vec2(size):vec2(size,size*.5), g=q/cell, id=floor(g), f=fract(g); vec2 rn=h2(id+float(r)*17.+float(H.kind)*5.);
  float far=clamp(foot/cell.y*.9,0.,1.), keep=1.-far; vec2 e=min(f,1.-f)*cell; float aa=foot*.6+.0008, joint=(1.-smoothstep(.0035-aa*.5,.0035+aa,min(e.x,e.y)))*keep;
  vec3 col=uWall[r]; bool low=H.kind==1||H.kind==3||(H.kind==1&&door);
  if(H.kind==0){ col=mix(uDado[r],uWall[r],mod(id.x+id.y,2.)*keep*.75+.2+.18*far); }
  if(low&&!door){ float edge=1.14; col=p.y<edge?uDado[r]:uWall[r]; if(p.y>edge&&p.y<edge+.076) col=uInk[r]*.8+uWall[r]*.1; }
  if(door){ int r2=min(r+1,R-1); col=mix(uWall[r2],uWall[r],.15); if(H.kind==0) col=mix(uDado[r],vec3(.6),.4); }
  if(H.kind==3&&H.n.z<0.&&!door){                                                                // round each door a course of darker tiles, and over it the degrees of the next room
    vec4 D=uA[s+1]; vec2 v=vec2(p.x/D.z,max(0.,p.y-D.w)/D.z); float ring=p.y<D.w?abs(p.x)-D.z:(length(vec2(p.x,p.y-D.w))-D.z);
    if(ring<.3) { col=uDado[r]; float jt=p.y<D.w?abs(fract(p.y/.152)-.5):abs(fract(atan(p.x,p.y-D.w)*(D.z+.15)/.152)-.5); joint=max(joint*0.,smoothstep(.47,.5,jt)*keep); joint=max(joint,smoothstep(.012,.0,abs(ring-.3))*keep); }
    if(ring<.05) col=uInk[r]*.6+uWall[r]*.2;
    vec2 c=(p.xy-vec2(0.,D.w+D.z+.86))/vec2(1.7,.85)+.5; if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.){ float m=textureLod(uSigns,vec2(c.x,(float(r)+1.-c.y)/8.),max(0.,log2(foot*301.))).r*step(.04,c.y)*step(c.y,.96); col=mix(col,uInk[r],m); }
  }
  col*=1.+(rn.x-.5)*.2*keep; col=mix(col,col*vec3(1.05,.98,.9),rn.y*keep*.6);
  vec2 bend=(rn-.5)*.085+(f-.5)*.045; vec3 nn=normalize(n+(tx*bend.x+ty*bend.y)*keep);
  vec3 sum=vec3(0.); float sp=0.; vec3 rr=reflect(rd,nn);
  for(int j=0;j<4;j++){ vec3 d=lampAt(r,j)-p; float q2=dot(d,d); vec3 l=d*inversesqrt(q2); sum+=max(dot(nn,l)*.85+.15,0.)/(q2*.55+.7); float a=max(dot(rr,l),0.); sp+=(pow(a,260.)*7.+pow(a,26.)*.22)/(1.+q2*.12); }
  float lampy=dot(sum,vec3(.333));
  vec3 light=uLamp[r]*(lampy*1.5+.3);
  float z0=uA[r*2].x,z1=uA[r*2].y; int up=min(r+1,R-1),dn=max(r-1,0);                            // what comes in from next door
  light+=uLamp[up]*mix(uWall[up],vec3(1.),.2)*exp(-max(0.,z1-p.z)*.55)*(H.kind==3&&n.z<0.?0.:.42);
  light+=uLamp[dn]*uWall[dn]*exp(-max(0.,p.z-z0)*.6)*(H.kind==3&&n.z>0.?0.:.2);
  if(door) light=mix(uLamp[r],uLamp[up],.5)*(.62-.12*n.y);
  float ao=1.; if(!door){ ao-=.42*exp(-p.y*4.5)*(H.kind==0?0.:1.); if(H.kind!=3) ao-=.3*exp(-min(p.z-z0,z1-p.z)*2.6); if(H.kind==3||H.kind==0) ao-=.32*exp(-max(0.,A.z-abs(p.x))*2.6); if(H.kind==2) ao-=.12; }
  if(uWater[r].w>.5&&H.kind!=0&&!door){ vec2 c=H.kind==3?p.xy:p.zy; light+=uLamp[r]*caustic(c+vec2(0.,p.y*.3))*exp(-p.y*.5)*.42; }
  col=mix(col,col*.5+vec3(.03),joint*.72);
  gloss=(H.kind==0?.55:.0)*(1.-joint);
  float fr=.045+.5*pow(1.-max(0.,dot(-rd,nn)),5.);
  return col*light*ao+uLamp[r]*sp*(1.-joint)*.55*ao+uLamp[r]*mix(vec3(1.),uWall[r],.5)*fr*.22*(1.-joint)*ao;
}

float flakes(vec3 rd){ float s=0.; vec2 v=vec2(atan(rd.x,rd.z),rd.y/length(rd.xz)); for(int i=0;i<5;i++){ float f=float(i),k=6.+f*7.; vec2 q=v*k+vec2(sin(T*.4+f)*.3+T*.12*(1.+f*.3),T*(1.15+f*.18)); vec2 id=floor(q); vec2 r=h2(id+f*31.); vec2 c=fract(q)-.5-(r-.5)*.66; float w=mix(.062,.05,f/4.)*(.4+r.x*.8); s+=smoothstep(w,w*.25,length(c))*step(.42,r.y)*mix(.95,.4,f/4.); } return s; }
float win(vec2 p,float w){ return p.y<2.25?max(abs(p.x)-w,1.15-p.y):length(p-vec2(0.,2.25))-w; }

// Outside: snow, dark, and the same rooms seen as lit windows.
vec3 night(vec3 ro,vec3 rd){
  float up=max(rd.y,0.); vec3 col=mix(vec3(.026,.043,.075),vec3(.005,.010,.024),smoothstep(0.,.55,up));
  float az=atan(rd.x,rd.z), hedge=.028+.05*fbm(vec2(az*7.,1.))+.018*ns(vec2(az*60.,4.)); col=mix(vec3(.006,.010,.018),col,smoothstep(hedge-.004,hedge+.004,rd.y));
  float best=1e4; vec3 pn=vec3(0.); int which=-1; int face=0;
  for(int i=0;i<R;i++){ vec4 A=uA[i*2]; float w=A.z+.4,h=A.w+.1,k=uB[i*2].x+.42,z0=A.x-(i==0?.4:0.)-.4,z1=A.y+.4;
    float sx=ro.x>0.?w:-w,t=(sx-ro.x)/rd.x; if(t>0.&&t<best){ vec3 p=ro+rd*t; if(p.z>z0&&p.z<z1&&p.y>0.&&p.y<h){ best=t; which=i; face=1; pn=vec3(sign(sx),0,0); } }
    t=(z1-ro.z)/rd.z; if(t>0.&&t<best){ vec3 p=ro+rd*t; if(within(p.xy,w,h,k)&&p.y>0.){ best=t; which=i; face=2; pn=vec3(0,0,1); } }
    vec2 a=vec2(ro.x/w,(ro.y-h)/k),b=vec2(rd.x/w,rd.y/k); float aa=dot(b,b),bb=dot(a,b),q=bb*bb-aa*(dot(a,a)-1.); if(q>0.){ t=(-bb-sqrt(q))/aa; if(t>0.&&t<best){ vec3 p=ro+rd*t; if(p.z>z0&&p.z<z1&&p.y>h){ best=t; which=i; face=3; pn=normalize(vec3(p.x/(w*w),(p.y-h)/(k*k),0.)); } } }
  }
  float tg=rd.y<0.?-ro.y/rd.y:1e4;
  if(tg<best){ vec3 p=ro+rd*tg; float n=fbm(p.xz*.55)*.6+fbm(p.xz*2.3)*.25; vec3 c=vec3(.05,.075,.118)*(.62+n*.62);
    for(int i=0;i<R;i++){ vec4 A=uA[i*2]; float w=A.z+.4,d=abs(p.x)-w,u=(p.z-A.x)/(A.y-A.x); if(d<0.) continue; float m=smoothstep(-.12-d*.05,.12+d*.05,u)*smoothstep(1.12+d*.05,.88-d*.05,u); float per=abs(fract(u*3.)-.5)*2.; float bars=mix(smoothstep(.85,.3,per),.6,clamp(d*.22,0.,1.)); c+=uLamp[i]*mix(uWall[i],uWall[i]*uWall[i],.35)*m*bars*.62*exp(-d*.24)*smoothstep(0.,.9,d+.25)*(.75+n*.5); }
    float dz=p.z-END; if(dz>0.){ float sp=exp(-p.x*p.x/(2.+dz*1.3))*exp(-dz*.17); c+=uLamp[R-1]*sp*.75*(.75+n*.5); }
    col=mix(col,c,exp(-tg*.007)); }
  else if(which>=0){ vec3 p=ro+rd*best; vec4 A=uA[which*2]; float px=best/uLens.x; vec3 c;
    vec2 q=face==1?p.zy:p.xy; vec2 g=q/vec2(.23,.075); g.x+=mod(floor(g.y),2.)*.5; float keep=clamp(1.3-px/.05,0.,1.); vec2 f=fract(g); float joint=max(step(f.y,.14),step(f.x,.05))*keep; c=vec3(.052,.036,.034)*(.8+.45*h1(floor(g))*keep)*(1.-.3*joint);
    c+=vec3(.03,.045,.07)*.25;
    if(face==1){ float u=(p.z-A.x)/(A.y-A.x)*3.,cell=(A.y-A.x)/3.; vec2 v=vec2((fract(u)-.5)*cell,p.y); float d=win(v,.95); if(u>0.&&u<3.){ vec3 G=uLamp[which]*mix(uWall[which],vec3(1.),.06); float sm=.62+.5*fbm(vec2(p.z*1.4,p.y*1.2+T*.03)); float bar=min(abs(v.x),min(abs(v.y-1.75),abs(v.y-2.3))); float aa=px*1.2+.004; vec3 pane=G*2.1*sm*(1.05-.12*(v.y-1.)); pane*=mix(1.,.16,1.-smoothstep(.022-aa*.4,.022+aa,bar)); c=mix(pane,c+G*.13*exp(-d*2.2),smoothstep(-aa,aa,d)); if(v.y<1.15&&v.y>1.05&&abs(v.x)<1.08) c=vec3(.3,.36,.45)*.5+G*.35; } c=mix(c,vec3(.17,.22,.3),smoothstep(A.w-.02,A.w+.06,p.y)); }
    if(face==2&&which==R-1){ vec4 D=uA[N-1]; float d=p.y<D.w?abs(p.x)-D.z:length(vec2(p.x,p.y-D.w))-D.z; vec3 G=uLamp[R-1]; c=mix(G*(1.5+.5*fbm(p.xy*1.3+vec2(0.,-T*.25))),c+G*.32*exp(-max(d,0.)*1.5),smoothstep(-.02,.02,d)); }
    if(face==3){ float n=fbm(p.xz*.8); c=vec3(.11,.15,.225)*(.5+.6*max(0.,pn.y))*(.75+n*.45); }
    col=mix(col,c,exp(-best*.007)); }
  // what the open door breathes out
  { vec3 c=vec3(0.,2.6,END+.8)-ro; float b=dot(c,rd); if(b>0.&&b<best+2.){ vec3 e=c-rd*b; e.y-=.8; float m=exp(-(e.x*e.x*.35+e.z*e.z*.25+e.y*e.y*.22)); col+=uLamp[R-1]*m*.22*fbm(vec2(e.x*.9+3.,-e.y*.8-T*.35)); } }
  return col+vec3(.62,.72,.86)*flakes(rd)*.62*uSnow;
}

vec3 through(vec3 ro,vec3 rd,int s,float hand,float px,bool deep){
  Hit H=walk(ro,rd,s,hand); vec3 v=veil; float c=clear_; vec3 col=vec3(0.);
  if(c<.004) return v;
  if(H.kind==6){ return v+c*night(ro+rd*H.t,rd); }
  if(H.kind==4){                                                                                 // water that is only seen in water
    int r=int(uB[H.seg].z); return v+c*uWater[r].rgb*uLamp[r]*.35; }
  float gl; col=surface(H,rd,px,gl); return v+c*col;
}

void main(){
  vec2 uv=(gl_FragCoord.xy-vec2(uSize.z,uSize.y*(1.-uLens.y))); float px=1./uLens.x; vec3 rd=normalize(vec3(uv.x,uv.y,uLens.x)); float cy=cos(uLens.z),sy=sin(uLens.z); rd=vec3(rd.x*cy+rd.z*sy,rd.y,-rd.x*sy+rd.z*cy);
  vec2 sc=gl_FragCoord.xy/uSize.xy; float hand=texture(uHand,vec2(sc.x,1.-sc.y)).r; vec3 col;
  if(uSeg<0) col=night(uCam,rd);
  else {
    Hit H=walk(uCam,rd,uSeg,hand); vec3 v=veil; float c=clear_; col=v;
    if(c>.004){
      if(H.kind==6) col+=c*night(uCam+rd*H.t,rd);
      else if(H.kind==4){ int r=int(uB[H.seg].z); vec2 g; ripple(H.p.xz,g); float calm=1./(1.+H.t*.05); vec3 n=normalize(vec3(-g.x*calm,1.,-g.y*calm)); float fr=.03+.97*pow(1.-max(0.,dot(-rd,n)),5.);
        vec3 rf=reflect(rd,n); rf.y=abs(rf.y)+.002; vec3 up=through(H.p+vec3(0,.012,0),normalize(rf),H.seg,0.,px*2.,true);
        vec3 td=refract(rd,n,.75); float len=1.2/max(.12,-td.y); vec3 b=H.p+td*len; vec2 q=b.xz/.24; float fw=clamp(px*H.t/max(.1,-rd.y)/.24,0.,1.); vec2 f=abs(fract(q)-.5); float jt=smoothstep(.47,.49,max(f.x,f.y))*(1.-fw);
        vec4 W=uWater[r]; vec3 floor_=mix(W.rgb,vec3(1.),.25)*(.92+.2*(h1(floor(q))-.5)*(1.-fw))*(1.-.4*jt)*uLamp[r]*(.44+.62*caustic(b.xz*.9));
        vec3 dn=mix(W.rgb*uLamp[r]*.24,floor_,exp(-len*.42));
        col+=c*(mix(dn,up,fr)); }
      else { float gl; vec3 s=surface(H,rd,px,gl); if(gl>0.&&uB[H.seg].y<.5){ vec2 k=floor(H.p.xz/.24); vec2 j=(h2(k+3.)-.5)*.02; vec3 n=normalize(vec3(j.x,1.,j.y)); float fr=.05+.8*pow(1.-max(0.,dot(-rd,n)),4.); vec3 rf=reflect(rd,n); rf.y=abs(rf.y)+.001; vec3 up=through(H.p+vec3(0,.01,0),normalize(rf),H.seg,0.,px*2.,false); s=mix(s,up,clamp(fr*gl*1.5,0.,.8)); } col+=c*s; }
    }
  }
  col*=1.12; col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14); col=pow(clamp(col,0.,1.),vec3(1./2.2));
  col+=(h1(gl_FragCoord.xy+fract(T))-.5)/200.; o=vec4(col,1.);
}`;
const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
const prog = gl.createProgram(); const vs = make(gl.VERTEX_SHADER, V), fs = make(gl.FRAGMENT_SHADER, F); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
const U = {}, u = (n) => (U[n] ??= gl.getUniformLocation(prog, n));
const begin = () => {
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { ready(); console.warn('The building could not be drawn, so the rooms are shown as sheets.', gl.getShaderInfoLog(fs)); return; }
  document.documentElement.classList.add('built'); ready(); gl.useProgram(prog);
  let gone = false; canvas.addEventListener('webglcontextlost', () => { gone = true; document.documentElement.classList.remove('built'); });
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.uniform4fv(u('uA'), segs.flatMap((s) => s.slice(0, 4))); gl.uniform3fv(u('uB'), segs.flatMap((s) => s.slice(4)));
  for (const [n, k] of [['uWall', 'wall'], ['uDado', 'dado'], ['uLamp', 'lamp'], ['uInk', 'ink']]) gl.uniform3fv(u(n), ROOMS.flatMap((r) => hex(r[k]).map((v) => v * (k === 'lamp' ? r.bright : 1))));
  gl.uniform4fv(u('uWater'), ROOMS.flatMap((r) => (r.water ? [...hex(r.water), 1] : [0, 0, 0, 0]))); gl.uniform1fv(u('uHaze'), ROOMS.map((r) => r.haze));
  const tex = (unit, src, mip) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const signs = document.createElement('canvas'); signs.width = 512; signs.height = 2048; { const c = signs.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 512, 2048); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '250px Federo'; [...ROOMS.slice(1).map((r) => r.at), 4].forEach((t, i) => c.fillText(`${t}°`, 268, i * 256 + 136)); }
  tex(0, signs, true); const hand = document.createElement('canvas'); hand.width = 96; hand.height = 60; const hc = hand.getContext('2d'); hc.fillStyle = '#000'; hc.fillRect(0, 0, 96, 60); tex(1, hand); gl.uniform1i(u('uSigns'), 0); gl.uniform1i(u('uHand'), 1);

  /* ---- the way through ------------------------------------------------------------------------------------------- */
  const sections = ROOMS.map((r) => document.getElementById(r.id)), yard = document.getElementById('yard'), all = [...sections, yard], nav = document.querySelector('.glass'), links = all.map((s) => nav.querySelector(`a[href="#${s.id}"]`)), snow = yard.querySelector('.snow');
  let W, Hh, f, phone, hor, mid, scale = 1, dirty = true;
  const size = () => {
    W = innerWidth; Hh = innerHeight; phone = W < 760 || W / Hh < .8; document.documentElement.classList.toggle('narrow', phone); const v = phone ? 58 : 38; f = Hh / 2 / Math.tan(v * Math.PI / 360); if (!phone) f = Math.min(f, W / 1.02); hor = phone ? .44 : .62; mid = phone ? W / 2 - 24 : W / 2;
    const d = 1.5 * scale; canvas.width = Math.round(W * d); canvas.height = Math.round(Hh * d); gl.viewport(0, 0, canvas.width, canvas.height);
    document.documentElement.style.setProperty('--m', `${f / REST}px`);
    const m = f / REST, edge = Math.max(18, Math.min(56, W * .034)); ROOMS.forEach((r, i) => { const x = phone ? 0 : r.x || 0; r.a = Math.max(-r.w + .36, x - (W / 2 - edge) / m); r.b = r.door[0] + .52; const end = Math.min(r.w - .3, x + (W / 2 - edge - 92) / m);
      sections[i].style.setProperty('--lcol', (-r.door[0] - .46 - r.a).toFixed(2)); sections[i].style.setProperty('--rcol', (end - r.b).toFixed(2)); sections[i].style.setProperty('--over', (r.b - r.a).toFixed(3)); }); dirty = true;
  };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const tops = () => all.map((s) => s.offsetTop);
  let way = 0, now = 0;                                                // where the scroll says one is, where one is: 0 entrance … 6 steam, 7 yard
  const aim = () => { const t = tops(), y = scrollY; let i = 0; while (i < 7 && y >= t[i + 1] - 1) i++; way = i === 7 ? 7 : i + clamp((y - t[i]) / (t[i + 1] - t[i])); if (still.matches) way = Math.round(way); };
  const height = (zz) => { let y = 1.6; for (const r of ROOMS) if (zz > r.z0 - 2 && zz < r.z1 + 2) { const inn = r.water ? sm(r.z0 + .6, r.z0 + 2.4, zz) * (1 - sm(r.z1 - 2.6, r.z1 - .5, zz)) : sm(r.z0, r.z0 + 2, zz) * (1 - sm(r.z1 - 2, r.z1, zz)); y += (r.eye - 1.6) * inn; } return y; };
  const sway = (zz) => { let x = 0; for (const r of ROOMS) if (r.x) x += r.x * (phone ? .5 : 1) * sm(r.z0 + .5, r.rest, zz) * (1 - sm(r.rest + .5, r.z1 - .8, zz)); return x; };
  const cam = { x: 0, y: 1.6, z: 0, yaw: 0, seg: 0 }, look = { x: 0, y: 0, tx: 0, ty: 0 };
  function place(s) {
    const i = Math.min(6, Math.floor(s)), t = s - i;
    if (s <= 6.0001) { const e = sm(.06, .96, t), a = ROOMS[i].rest, b = (ROOMS[i + 1] || ROOMS[i]).rest; cam.z = mix(a, b, e); cam.y = height(cam.z); cam.x = sway(cam.z); cam.yaw = 0; }
    else if (t < .42) { const e = sm(.04, 1, t / .42 * .82); cam.z = mix(ROOMS[6].rest, END + 7, e); cam.y = 1.6; cam.x = 0; cam.yaw = 0; }
    else { const base = sm(.04, 1, .82), z0 = mix(ROOMS[6].rest, END + 7, base), e = sm(.42, .97, t); const px = phone ? 13 : 19, pz = END + (phone ? 12 : 11), py = phone ? 2 : 2.5; const c = [mix(0, px, e), mix(1.6, py, e), mix(z0, pz, e) + Math.sin(e * Math.PI) * 5]; [cam.x, cam.y, cam.z] = c; const goal = Math.atan2(-cam.x * (phone ? 1 : 1.0) + (phone ? 0 : 3), (END - (phone ? 13 : 17)) - cam.z); cam.yaw = (goal > 0 ? goal - Math.PI * 2 : goal) * sm(0, .86, e); }
    if (!still.matches && s < 6.6) { cam.x += look.x * .22; cam.y += look.y * .1; }
    cam.seg = -1; if (cam.z < END) segs.forEach((q, k) => { if (cam.z >= q[0] && cam.z < q[1]) cam.seg = k; });
  }

  /* ---- words on the walls ------------------------------------------------------------------------------------------ */
  const walls = sections.map((s) => ({ block: s.querySelector('.words'), sides: [...s.querySelectorAll('.wall')].map((el) => ({ el, left: el.classList.contains('left') })) }));
    function hang(s) {
    ROOMS.forEach((r, i) => {
      const d = r.z1 - cam.z, seen = s < 6.7 && (phone ? 1 - sm(.1, .32, Math.abs(s - i)) : sm(REST + 4.5, REST + 1.2, d) * sm(1.5, 3.2, d)) * (i === 6 ? 1 - sm(6.12, 6.3, s) : 1);
      const { block, sides } = walls[i]; if (!seen) { if (block.style.visibility) block.style.visibility = ''; return; }
      block.style.visibility = 'visible'; block.style.opacity = seen; block.style.color = r.ink;
      sides.forEach(({ el, left }) => { if (phone) { el.style.transform = ''; return; } const x = left ? r.a : r.b; el.style.transform = `translate(${mid + f * (x - cam.x) / d}px,${Hh * hor - f * (r.top - cam.y) / d}px) scale(${REST / d})`; });
    });
    const o = sm(6.86, 6.98, s); snow.style.visibility = o ? 'visible' : ''; snow.style.opacity = o; snow.style.color = '#e9f1f7';
    const near = Math.round(clamp(s, 0, 7)); links.forEach((a, i) => (i === near ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
    const i = Math.min(6, Math.floor(s)), ts = [...ROOMS.map((r) => r.at), 4], t = s - i; nav.style.setProperty('--now', (s >= 7 ? 4 : i === 6 ? mix(48, 4, sm(.3, .75, t)) : mix(ts[i], ts[i + 1], sm(.35, .85, t))).toFixed(2));
  }

  /* ---- hands --------------------------------------------------------------------------------------------------------- */
  const drops = Array.from({ length: 6 }, () => [0, 0, 0, 0]); let di = 0, lastDrop = 0, wiped = 0;
  const wave = (x, y) => { const g = hc.createRadialGradient(x / W * 96, y / Hh * 60, 0, x / W * 96, y / Hh * 60, phone ? 20 : 13); g.addColorStop(0, '#fffa'); g.addColorStop(1, '#fff0'); hc.fillStyle = g; hc.fillRect(0, 0, 96, 60); wiped = 1; };
  const touch = (x, y, press) => {
    look.tx = (x / W - .5) * 2; look.ty = -(y / Hh - .5) * 2; const t = performance.now();
    if (now > 5.55 && now < 6.5) wave(x, y);
    const i = Math.min(6, Math.floor(now + .5)), r = ROOMS[i]; if (r?.water && y > Hh * hor + 6 && (press || t - lastDrop > 170)) { const d = f * (cam.y + .09) / (y - Hh * hor), zz = cam.z + d, xx = cam.x + (x - mid) * d / f; if (zz < r.z1 - 1 && Math.abs(xx) < r.w) { drops[di++ % 6] = [xx, zz, 0, press ? 1.5 : .6]; lastDrop = t; } }
  };
  addEventListener('pointermove', (e) => touch(e.clientX, e.clientY)); addEventListener('pointerdown', (e) => touch(e.clientX, e.clientY, true)); addEventListener('touchmove', (e) => touch(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  if (still.matches) { hc.fillStyle = '#fff'; hc.beginPath(); hc.ellipse(48, 30, 15, 23, 0, 0, 7); hc.filter = 'blur(6px)'; hc.fill(); hc.filter = 'none'; }

  /* ---- the clock ------------------------------------------------------------------------------------------------------- */
  let last = 0, slow = 0, frames = 0, T = 4;
  function draw() {
    place(now); hang(now); const d = canvas.width / W;
    gl.uniform3f(u('uSize'), canvas.width, canvas.height, mid * d); gl.uniform3f(u('uCam'), cam.x, cam.y, cam.z); const out = now > 6 ? sm(.42, 1, now - 6) : 0; gl.uniform4f(u('uLens'), f * d * mix(1, phone ? 1 : .92, out), mix(hor, phone ? .34 : .4, out), cam.yaw, T); gl.uniform1i(u('uSeg'), cam.seg); gl.uniform4fv(u('uDrop'), drops.flat()); gl.uniform1f(u('uSnow'), 1);
    if (now > 5.2 && now < 6.8) { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, hand); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(t) {
    if (gone) return;
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; aim();
    if (still.matches) { if (way !== now || dirty) { now = way; dirty = false; draw(); } return void requestAnimationFrame(tick); }
    T += dt; now += (way - now) * (1 - Math.exp(-dt * 6)); if (Math.abs(way - now) < 1e-4) now = way; look.x += (look.tx - look.x) * dt * 2.4; look.y += (look.ty - look.y) * dt * 2.4;
    drops.forEach((q) => { if (q[3] > 0) { q[2] += dt; q[3] -= dt * .42; } }); if (wiped) { hc.fillStyle = `rgba(0,0,0,${Math.min(.2, dt * .32)})`; hc.fillRect(0, 0, 96, 60); }
    // A slow machine gets fewer points, not fewer pictures.
    frames++; if (dt > .026) slow++; if (frames === 40) { if (slow > 22 && scale > .4) { scale = Math.max(.4, scale * .78); size(); } frames = slow = 0; }
    draw(); requestAnimationFrame(tick);
  }
  size(); aim(); now = way; addEventListener('resize', size); still.addEventListener('change', () => { dirty = true; });
  addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'), s = a && document.querySelector(a.hash); if (!s) return; e.preventDefault(); scrollTo({ top: s.offsetTop, behavior: still.matches ? 'auto' : 'smooth' }); history.replaceState(null, '', a.hash); });
  if (location.hash) { const s = document.querySelector(location.hash); if (s) requestAnimationFrame(() => { scrollTo(0, s.offsetTop); aim(); now = way; }); }
  requestAnimationFrame(tick);
};
document.fonts.load('40px Federo').finally(begin);
}
}
