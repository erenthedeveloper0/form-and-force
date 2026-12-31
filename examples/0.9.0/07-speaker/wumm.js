/* Wumm. The scroll is the volume knob, and the louder it gets, the more of the page is shaken.
   One beat (110 a minute) moves everything; how far the page has been turned up decides how hard. */
(() => {
const $ = s => document.querySelector(s), root = document.documentElement
const glc = document.createElement('canvas')
const gl = glc.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true })
if (!gl) return root.classList.remove('js')           // the posters stand without us

const still = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k
const ramp = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) }
const seeded = n => () => (n = n * 16807 % 2147483647) / 2147483647
let W = 1, H = 1, D = 1, tall = false                 // the stage in canvas pixels, its density, and whether it stands upright

/* ---------- letters that fill whatever box they are given ---------- */
const WIDTHS = ['ultra-condensed', 'extra-condensed', 'condensed', 'semi-condensed', 'normal', 'semi-expanded', 'expanded', 'extra-expanded']
function fit(c, text, x, y, w, h, weight = 900) {
  let best, off = 1e9
  for (const width of WIDTHS) {
    c.font = `${weight} ${width} 200px Any`
    const m = c.measureText(text), mw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, mh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
    const d = Math.abs(Math.log(mw / mh / (w / h)))
    if (d < off) { off = d; best = { width, l: m.actualBoundingBoxLeft, a: m.actualBoundingBoxAscent, mw, mh } }
  }
  c.save(); c.font = `${weight} ${best.width} 200px Any`
  c.translate(x, y); c.scale(w / best.mw, h / best.mh); c.fillText(text, best.l, best.a); c.restore()
}
/* the same, letter by letter, so that each keeps clear of the next */
function spread(c, text, x, y, w, h, gap, weight) {
  c.font = `${weight} normal 200px Any`
  const wide = [...text].map(l => c.measureText(l).width), one = (w - gap * (text.length - 1)) / wide.reduce((a, b) => a + b)
  ;[...text].forEach((l, i) => { if (l !== ' ') fit(c, l, x, y, wide[i] * one, h, weight); x += wide[i] * one + gap })
}
function sheet(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c.getContext('2d', { willReadFrequently: false }) }
/* a word over the stage, in one line, or in two where the stage is upright */
function lettering(lines, x, y, w, h, weight = 860, gap = .025) {
  const c = sheet(W, H); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'
  const g = gap * Math.min(W, H), lh = (h - g * (lines.length - 1)) / lines.length
  lines.forEach((l, i) => spread(c, l, x, y + i * (lh + g), w, lh, g, weight))
  return c.canvas
}

/* ---------- WebGL, the little that is needed ---------- */
const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0,1); }`
const HEAD = `#version 300 es
precision highp float; out vec4 o; uniform vec2 R,C; uniform float S,t,e,v,q; uniform sampler2D T;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
const vec3 L = vec3(-.46,-.62,.635);
vec2 at(){ return vec2(gl_FragCoord.x, R.y-gl_FragCoord.y); }
`
function program(frag, vert = VERT) {
  const p = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(p, s)
  }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p)
  const at = {}
  return { p, set(u) { for (const k in u) { const l = at[k] ??= gl.getUniformLocation(p, k), x = u[k]; if (l) x.length ? gl[`uniform${x.length > 3 ? '3fv' : x.length + 'fv'}`](l, x) : gl.uniform1f(l, x) } } }
}
const quad = gl.createVertexArray(); gl.bindVertexArray(quad)
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
function texture(old, source, w, h) {
  const x = old || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x)
  if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, source)
  else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D) }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, w ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return x
}
function paint(ctx, prog, tex, u) {
  gl.viewport(0, 0, W, H); gl.useProgram(prog.p); gl.bindVertexArray(quad); gl.bindTexture(gl.TEXTURE_2D, tex); gl.disable(gl.BLEND)
  prog.set({ R: [W, H], ...u }); gl.drawArrays(gl.TRIANGLES, 0, 3); ctx.drawImage(glc, 0, 0)
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)

/* the loudspeaker: a frame, a rubber roll, a paper cone, a cap. Whatever is printed over it goes along */
const CONE = program(HEAD + `
uniform vec3 ground,cone,ink,over,rub; uniform float dark,body,deep;
float form(float r){
  if(r>1.) return 0.;
  if(r>.84){ float k=(r-.92)/.08; return .1*sqrt(max(0.,1.-k*k)); }
  if(r>.3) return -(.84-r)*.7+.0045*sin(r*170.);
  return -.378+(sqrt(.15-r*r)-.245)*1.15; }
float z(float r){ return form(r) + e*v*.62*smoothstep(1.,.8,r) + v*.045*sin(r*15.-t*11.52)*smoothstep(.98,1.2,r); }
void main(){
  vec2 p=at(), s=(p-C)/S, d=s; float r=length(s);
  for(int i=0;i<3;i++) d=s/(1.+deep*z(length(d)));
  float k=length(d), dh=(z(k+.004)-z(k-.004))/.008; vec2 dir=d/max(k,1e-4);
  vec3 n=normalize(vec3(-dh*dir,1.)); float lit=max(0.,dot(n,L))/L.z;
  vec2 uv=(C+d*S)/R; float w=texture(T,uv).r;
  vec3 base = k>1. ? ground : k>.84||k<.3 ? rub : cone;
  base*=1.+(noise(p*.9)-.5)*.05;
  vec3 c=mix(base,k>1.?ink:k>.84?ink:over,w*step(dark,.5));
  float gloss = k<=1.&&k>.84 ? .55 : k<.3 ? .28 : .07;
  float sp=pow(max(0.,dot(reflect(-L,n),vec3(0,0,1))),k<.3?22.:12.);
  float inside=smoothstep(.845,.78,k);
  vec3 day = c*mix(1.,mix(.42,1.,clamp(lit,0.,1.5)),1.)+gloss*sp*(1.-w*.6);
  day*=1.-.5*inside*smoothstep(.1,-.75,dot(dir,-L.xy))*0.-.35*inside*smoothstep(.62,.84,k)*smoothstep(-.2,.8,dot(dir,L.xy));
  day=mix(day,day*(1.-.45*exp(-(k-1.)*16.)*smoothstep(-.4,.9,-dot(dir,L.xy))),step(1.,k));
  if(body>0.){ float edge=smoothstep(body+.004,body,r), roll=smoothstep(body-.11,body,r);
    float side=dot(s/max(r,1e-3),L.xy); day=mix(day,day*(1.+side*.42*roll),step(1.,k));
    vec2 sh=s-vec2(.2,.26); float shade=smoothstep(body+.24,body-.2,length(sh));
    vec3 floor_=vec3(.945,.925,.875)*(1.+(noise(p*.6)-.5)*.03)*(1.-.5*shade); day=mix(floor_,day,edge); }
  /* after the fuse, the letters are the only lamp */
  float glow=textureLod(T,uv,5.).r*.5+textureLod(T,uv,7.).r*.9+textureLod(T,vec2(.5),9.).r*.4;
  vec3 night=vec3(.028,.024,.02)+ground*glow*(.1+.3*lit*lit)*(k<1.?1.:.35)*(.55+.75*e)+gloss*sp*.12*ground*glow;
  night=mix(night,ground*(.8+.3*e)*mix(1.,clamp(lit,.55,1.25),.5),w);
  o=vec4(mix(day,night*q,dark),1); }`)

/* a cup from above */
const TEA = program(HEAD + `
float h(vec2 s){ float r=length(s), a=atan(s.y,s.x);
  float rings=sin(r*30.+t*11.52)*(.35+.65*smoothstep(0.,1.,r))+.6*sin(r*53.+t*17.);
  float cells=cos(r*34.)*cos(a*14.)*smoothstep(.12,.5,r)*cos(t*11.52);
  return (rings*(.25+.75*e)*.6+cells*smoothstep(.3,.9,q)*1.5)*(.1+q)*.0125*smoothstep(1.02,.9,r); }
float window(vec2 w){ w=(w-vec2(-.46,-.5))*mat2(.94,-.34,.34,.94); vec2 b=smoothstep(vec2(.17,.23),vec2(.155,.215),abs(w)); return b.x*b.y*smoothstep(.006,.014,abs(w.x))*smoothstep(.006,.014,abs(w.y+.04)); }
void main(){
  vec2 p=at(), s=(p-C)/S; float r=length(s), x=.006;
  vec3 table=vec3(.137,.282,.847)*(1.+(noise(p*.7)-.5)*.05);
  float sh=smoothstep(1.32,.92,length(s-vec2(.17,.22)));
  vec2 hs=s-vec2(1.17,-.36); float hr=length(hs), handle=abs(hr-.21)-.058, hsh=abs(length(hs-vec2(.1,.13))-.21)-.058;
  sh=max(sh,smoothstep(.07,-.03,hsh)*.9);
  vec3 c=table*(1.-.55*sh);
  for(int i=0;i<18;i++){ float f=float(i), a=hash(vec2(f,3.))*6.283, far=1.18+hash(vec2(f,8.))*.62, big=.02+.07*pow(hash(vec2(f,5.)),3.);
    float on=smoothstep(.0,.06,q-.22-f*.035); vec2 w=s-vec2(cos(a),sin(a))*far; float b=length(w)-big*on+.0022*sin(atan(w.y,w.x)*3.+f);
    if(on>0.){ float m=smoothstep(.004,-.002,b); c=mix(c,vec3(.75,.3,.03),m); c+=m*smoothstep(.012,.0,length(w+big*.4))*.9; } }
  float hm=smoothstep(.004,-.004,handle); vec3 white=vec3(.985,.975,.95);
  c=mix(c,white*(.8+.28*dot(normalize(hs)*sign(hr-.21),normalize(L.xy))),hm);
  float cup=smoothstep(1.082,1.076,r); float rim=(r-1.036)/.044;
  c=mix(c,white*(.86+.2*dot(s/r,normalize(L.xy))*rim),cup);
  if(r<1.){
    vec2 g=vec2(h(s+vec2(x,0))-h(s-vec2(x,0)),h(s+vec2(0,x))-h(s-vec2(0,x)))/(2.*x);
    float lap=(h(s+vec2(x,0))+h(s-vec2(x,0))+h(s+vec2(0,x))+h(s-vec2(0,x))-4.*h(s))/(x*x);
    vec2 uv=(p-g*S*.17)/R; float w=texture(T,uv).r, wsh=texture(T,uv-vec2(.012,.02)*S/R).r;
    vec3 tea=mix(vec3(.56,.15,.012),vec3(.96,.5,.06),smoothstep(.15,1.05,r)); tea=mix(tea,vec3(.9,.4,.03),.25);
    tea*=1.-.35*wsh*(1.-w); tea=mix(tea,vec3(1.,.93,.77),w);
    tea*=clamp(1.-lap*.0055,.62,1.55);
    float lit=dot(normalize(vec3(-g*2.4,1.)),L)/L.z; tea*=mix(1.,lit,.55);
    tea+=vec3(1.,.97,.9)*window(s+g*.55)*.82; tea+=pow(max(0.,lit-1.),2.)*1.6;
    tea*=1.-.42*smoothstep(.86,1.,r)*smoothstep(-.3,.9,dot(s,L.xy));
    c=mix(c,tea,smoothstep(1.,.994,r)); }
  o=vec4(c,1); }`)

/* a wall, with somebody on the other side of it */
const WALL = program(HEAD + `
uniform vec3 k0,k1,k2;
float h(vec2 p){ float a=0.; vec3 k[3]=vec3[3](k0,k1,k2); for(int i=0;i<3;i++){ vec2 d=(p-k[i].xy*R)/S; a+=k[i].z*exp(-dot(d,d)*13.); } return a+.012*v*e*sin(p.x/S*9.-t*11.52); }
void main(){ vec2 p=at(); float x=2.; vec2 g=vec2(h(p+vec2(x,0))-h(p-vec2(x,0)),h(p+vec2(0,x))-h(p-vec2(0,x)))/(2.*x)*S;
  vec2 uv=(p-g*S*.09)/R; vec3 c=texture(T,uv).rgb;
  vec2 u=2./R; float em=dot(texture(T,uv+u).rgb-texture(T,uv-u).rgb,vec3(.33));
  float lit=dot(normalize(vec3(-g*.9,1.)),L)/L.z; c*=mix(1.,lit,.85); c+=pow(max(0.,lit-1.1),2.)*.5; c-=em*.12;
  o=vec4(c*(1.+(noise(p*.8)-.5)*.05),1); }`)

/* a number that goes outwards in rings of cut paper, one a beat */
const RINGS = program(HEAD + `
uniform float gap,step_; uniform vec3 pal[7];
void main(){ vec2 p=at(), s=(p-C)/S; float r=length(s);
  vec2 d=s/(1.+v*(.05+.13*e)*exp(-r*r*2.4)+.012*sin(r*17.-t*11.52)); d+=.006*vec2(noise(s*9.+4.),noise(s*9.))-.003; vec2 uv=(C+d*S)/R;
  float a=texture(T,uv).r; vec2 x=2.5/R; vec2 g=vec2(texture(T,uv+vec2(x.x,0)).r-texture(T,uv-vec2(x.x,0)).r,texture(T,uv+vec2(0,x.y)).r-texture(T,uv-vec2(0,x.y)).r); g/=max(length(g),1e-5);
  float light=dot(g,normalize(L.xy)); vec3 c; float px=1.2/S;
  if(a<0.) c=pal[6];
  else { float y=a/gap-step_, i=floor(y), f=y-i; c=pal[int(mod(i,6.))];
    float sh=min(f,a/gap); c*=1.-(.5*exp(-sh*3.4))*smoothstep(-.5,.9,-light);
    c+=.16*smoothstep(1.-.05,1.,f)*max(0.,-light); c=mix(pal[6],c,smoothstep(0.,px,a)); }
  o=vec4(c*(1.+(noise(p*.75)-.5)*.07),1); }`)

/* salt: every grain knows its place in the word, and in each of the three figures */
const GRAINS = program(`#version 300 es
precision highp float; in float a_; out vec4 o;
void main(){ float m=smoothstep(.5,.36,length(gl_PointCoord-.5)); if(m<.02) discard; o=vec4(vec3(1.,.985,.95)*a_,m); }`, `#version 300 es
precision highp float; layout(location=1) in vec4 A; layout(location=2) in vec4 B; layout(location=3) in vec2 k; uniform vec2 R,clear; uniform float q,e,v,t,dens; out float a_;
float go(float a,float b){ float x=clamp((q-a-k.x*.07)/(b-a),0.,1.); return x*x*(3.-2.*x); }
void main(){ float x=go(.17,.33), y=go(.47,.57), z=go(.71,.81);
  vec2 p=mix(mix(mix(A.xy,A.zw,x),B.xy,y),B.zw,z);
  float walk=4.*(x*(1.-x)+y*(1.-y)+z*(1.-z)); float an=k.y*6.283+floor(t*22.+k.x*9.)*2.4;
  float loose=smoothstep(0.,.18,q)*(1.-x)*.5;
  vec2 j=vec2(cos(an),sin(an))*(walk*.011+(.0022+.012*loose)*e*(.4+k.x))*(.5+v);
  p+=j; float up=walk*.5+e*v*k.x*.5; gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1); gl_PointSize=dens*(1.25+k.x*1.25+up*1.1); a_=.72+.28*k.y; vec2 w=p-clear.xy; a_*=1.-.93*smoothstep(.06,-.02,max(w.x,-w.y)); }`)

/* ---------- what the scenes are made of, made again whenever the stage changes ---------- */
const INK = { yellow: '#ffc91f', ink: '#17130a', red: '#d8341c', blue: '#2348d8', mint: '#9fd8bd', pink: '#ff7db4' }
const made = {}, tex = {}
const hold = (p, a, b) => clamp((p - a) / (b - a))

function makeSalt() {
  const shape = (W / H).toFixed(2); if (made.shape === shape) return; made.shape = shape
  const n = tall ? 20000 : 46000, r = seeded(41), pad = .035 * W
  const word = tall ? lettering(['SA', 'LT'], pad, .05 * H, W - 2 * pad, .55 * H) : lettering(['SALT'], pad, .06 * H, W - 2 * pad, .54 * H)
  const w = 360, h = Math.round(w * H / W), c = sheet(w, h); c.drawImage(word, 0, 0, w, h)
  const px = c.getImageData(0, 0, w, h).data, a = new Float32Array(n * 10), unit = Math.min(W, H)
  const figures = [[2, 5], [3, 7], [5, 9]]
  /* how far a point of the plate swings, and which way that grows */
  const swing = (x, y, [n, m]) => {
    const P = Math.PI, U = ((x - .5) * W / unit + .5) * P, V = ((y - .5) * H / unit + .5) * P, a = Math.cos(n * U), b = Math.cos(m * V), c = Math.cos(m * U), d = Math.cos(n * V)
    return [a * b + c * d, (-n * Math.sin(n * U) * b - m * Math.sin(m * U) * d) * P * W / unit, (-m * a * Math.sin(m * V) - n * c * Math.sin(n * V)) * P * H / unit]
  }
  for (let i = 0; i < n; i++) {
    let x, y; do { x = r(); y = r() } while (px[(Math.floor(y * h) * w + Math.floor(x * w)) * 4] < 128)
    const o = i * 10; a[o] = x; a[o + 1] = y
    let u = x, z = tall ? (y - .05) / .55 : (y - .06) / .54              // the word is let out over the whole plate, and then every walk is short
    figures.forEach((f, j) => {
      const wide = j ? .03 : .06; u += (r() + r() - 1) * wide * 1.6; z += (r() + r() - 1) * wide * 2
      for (let s = 0; s < 18; s++) { const [k, gx, gy] = swing(u, z, f), g = gx * gx + gy * gy + 1.5; u -= clamp(k * gx / g, -.02, .02); z -= clamp(k * gy / g, -.02, .02) }
      const l = Math.sqrt(-2 * Math.log(r() + 1e-9)) * .0034, th = r() * 6.283
      a[o + 2 + j * 2] = u + Math.cos(th) * l * unit / W; a[o + 3 + j * 2] = z + Math.sin(th) * l * unit / H
    })
    a[o + 8] = r(); a[o + 9] = r()
  }
  made.grains ??= { va: gl.createVertexArray(), b: gl.createBuffer() }; made.grains.n = n
  gl.bindVertexArray(made.grains.va); gl.bindBuffer(gl.ARRAY_BUFFER, made.grains.b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW)
  ;[[1, 4, 0], [2, 4, 16], [3, 2, 32]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 40, o) })
}

/* five letters of porcelain, painted blue, each of them already knowing where it will break */
function makeChina() {
  const r = seeded(7), shelf = tall ? .47 * H : .575 * H, tallest = tall ? .4 * H : .5 * H, x0 = .035 * W, x1 = tall ? .8 * W : .755 * W
  const cell = (x1 - x0) / 5, narrow = { I: .5 }, sum = 4.5, gap = cell * .1
  let x = x0
  made.china = { shelf, edge: x1, letters: [...'CHINA'].map((ch, i) => {
    const w = (narrow[ch] || 1) * (x1 - x0) / sum - gap, h = tallest * (1 - .05 * (i % 2)), c = sheet(w, h)
    c.fillStyle = '#fff'; fit(c, ch, 0, 0, w, h)
    c.globalCompositeOperation = 'source-atop'
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#fffefb'); g.addColorStop(.6, '#f3f1ea'); g.addColorStop(1, '#cfd3dd'); c.fillStyle = g; c.fillRect(0, 0, w, h)
    c.strokeStyle = c.fillStyle = '#1d3fae'; c.lineCap = 'round'
    const u = Math.min(w, h) / 10
    for (let k = 0; k < 4 + h / u / 3.2; k++) {                          // sprigs
      const fx = w * (.1 + .8 * r()), fy = h * (.05 + .9 * k / (4 + h / u / 3.2)), s = u * (.7 + .7 * r()), t = r() * 6
      c.lineWidth = u * .13; c.beginPath(); c.moveTo(fx, fy); c.bezierCurveTo(fx + 3 * s, fy + 2 * s, fx - 3 * s, fy + 3 * s, fx + s, fy + 5 * s); c.stroke()
      for (let p = 0; p < 6; p++) { const an = t + p * 1.047; c.beginPath(); c.ellipse(fx + Math.cos(an) * s * .75, fy + Math.sin(an) * s * .75, s * .52, s * .3, an, 0, 7); c.fill() }
      c.save(); c.fillStyle = '#fff'; c.beginPath(); c.arc(fx, fy, s * .24, 0, 7); c.fill(); c.restore()
      for (let p = 0; p < 3; p++) { c.beginPath(); c.ellipse(fx + s * (p % 2 ? 1.2 : -.9), fy + s * (1.7 + p), s * .5, s * .2, p % 2 ? -.6 : .6, 0, 7); c.fill() }
    }
    c.globalCompositeOperation = 'source-over'
    /* the painted line along the edge: the letter once more, smaller, cut out of its own blue */
    const line = sheet(w, h), inner = sheet(w, h), t = u * .55
    line.fillStyle = '#1d3fae'; fit(line, ch, 0, 0, w, h)
    for (let a = 0; a < 16; a++) { const an = a * Math.PI / 8; inner.globalCompositeOperation = a ? 'destination-in' : 'source-over'; inner.drawImage(line.canvas, Math.cos(an) * t, Math.sin(an) * t) }
    const ring = sheet(w, h); ring.drawImage(inner.canvas, 0, 0); ring.globalCompositeOperation = 'destination-out'
    const thin = sheet(w, h); for (let a = 0; a < 16; a++) { const an = a * Math.PI / 8; thin.globalCompositeOperation = a ? 'destination-in' : 'source-over'; thin.drawImage(line.canvas, Math.cos(an) * t * 1.7, Math.sin(an) * t * 1.7) }
    ring.drawImage(thin.canvas, 0, 0); c.drawImage(ring.canvas, 0, 0)
    /* the break: cells around a few points */
    const seeds = Array.from({ length: 9 }, () => [w * r(), h * r()])
    const shards = seeds.map(([sx, sy], a) => {
      let poly = [[0, 0], [w, 0], [w, h], [0, h]]
      seeds.forEach(([ox, oy], b) => {
        if (a === b) return
        const mx = (sx + ox) / 2, my = (sy + oy) / 2, nx = ox - sx, ny = oy - sy, side = p => (p[0] - mx) * nx + (p[1] - my) * ny, next = []
        poly.forEach((p, k) => { const s = poly[(k + 1) % poly.length], d = side(p), f = side(s); if (d <= 0) next.push(p); if (d * f < 0) { const z = d / (d - f); next.push([mix(p[0], s[0], z), mix(p[1], s[1], z)]) } })
        poly = next
      })
      if (poly.length < 3) return null
      const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), l = Math.min(...xs), tp = Math.min(...ys), piece = sheet(Math.max(...xs) - l + 2, Math.max(...ys) - tp + 2)
      piece.translate(-l, -tp); piece.beginPath(); poly.forEach((p, k) => piece[k ? 'lineTo' : 'moveTo'](p[0], p[1])); piece.closePath(); piece.clip(); piece.drawImage(c.canvas, 0, 0)
      const cw = piece.canvas.width, chh = piece.canvas.height
      return { c: piece.canvas, x: l + cw / 2, y: tp + chh / 2, w: cw, h: chh, to: r() * 2 - 1, up: r(), turn: (r() * 2 - 1) * 5, rest: r() }
    }).filter(Boolean)
    const l = { ch, i, w, h, x, c: c.canvas, shards, fallen: made.china?.letters[i].fallen || 0, seed: r() }
    x += w + gap; return l
  }) }
}

/* the wall: paint, letters, and what the knocking does to them */
const KNOCKS = [[.3, .25], [.6, .42], [.8, .22]]
function crack(c, r, x, y, a, len, wide) {
  const pts = [[x, y]]; const n = Math.ceil(len / (W * .012))
  for (let i = 0; i < n; i++) { a += (r() - .5) * 1.1; x += Math.cos(a) * W * .012; y += Math.sin(a) * W * .012; pts.push([x, y]); if (r() < .13 && len > W * .06) crack(c, r, x, y, a + (r() < .5 ? -.9 : .9), len * .45, wide * .6) }
  for (const [o, s] of [[wide * .55, 'rgba(255,255,255,.55)'], [0, '#10231c']]) {
    c.strokeStyle = s; c.lineJoin = 'round'
    for (let i = 1; i < pts.length; i++) { c.lineWidth = Math.max(.7, wide * (1 - i / pts.length)); c.beginPath(); c.moveTo(pts[i - 1][0] + o, pts[i - 1][1] + o); c.lineTo(pts[i][0] + o, pts[i][1] + o); c.stroke() }
  }
}
function wallAt(step) {
  if (made.wallStep === step) return; made.wallStep = step
  const c = made.wall ??= sheet(W, H), k = step / 16, pad = .035 * W
  if (c.canvas.width !== W || c.canvas.height !== H) { c.canvas.width = W; c.canvas.height = H }
  c.fillStyle = INK.mint; c.fillRect(0, 0, W, H)
  c.fillStyle = '#8fcbae'; const bar = W / (tall ? 12 : 28); for (let i = 0; i < 28; i += 2) c.fillRect(i * bar, 0, bar, H)
  c.fillStyle = '#0f3b2d'
  if (tall) { spread(c, 'WA', pad, .05 * H, W - 2 * pad, .27 * H, pad * .6, 860); spread(c, 'LL', pad, .335 * H, W - 2 * pad, .27 * H, pad * .6, 860) } else spread(c, 'WALL', pad, .06 * H, W - 2 * pad, .54 * H, pad * .5, 860)
  const unit = Math.min(W, H)
  KNOCKS.forEach(([kx, ky], i) => {
    const r = seeded(90 + i * 13), on = clamp(k * 1.7 - i * .32); if (!on) return
    const x = kx * W, y = ky * H * (tall ? 1.1 : 1.15)
    for (let j = 0; j < 7; j++) crack(c, r, x, y, j * .9 + r(), unit * (.12 + .5 * r()) * on, unit * .011)
    const open = clamp((on - .45) / .55); if (!open) return
    /* plaster off, bricks behind it */
    const path = new Path2D(), m = 15, bite = Array.from({ length: m }, () => .07 + .11 * r()); for (let j = 0; j <= m; j++) { const a = (j % m + .4 * bite[j % m] * 9) / m * 6.283, d = unit * bite[j % m] * open * [1.5, 1.1, .8][i]; path[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d) }
    c.save(); c.translate(unit * .004, unit * .006); c.fillStyle = '#fff'; c.fill(path); c.restore()
    c.save(); c.clip(path); c.fillStyle = '#e8d9c4'; c.fillRect(x - unit, y - unit, 2 * unit, 2 * unit)
    const bw = unit * .098, bh = unit * .036
    for (let row = -7; row < 8; row++) for (let col = -4; col < 5; col++) { c.fillStyle = ['#c8432a', '#b93a22', '#d4553a'][Math.abs(row * 3 + col * 5) % 3]; c.fillRect(x + (col + (row % 2 ? .5 : 0)) * bw + bw * .04, y + row * bh + bh * .1, bw * .92, bh * .8) }
    c.lineWidth = unit * .022; c.strokeStyle = 'rgba(40,10,0,.45)'; c.translate(unit * .006, unit * .008); c.stroke(path); c.restore()
  })
  tex.wall = texture(tex.wall, c.canvas)
}
/* a picture of the speaker, hung on a nail by somebody who trusted the wall */
function picture(c, q, b) {
  const s = (tall ? .3 : .27) * Math.min(W, H), x = tall ? .74 * W : .845 * W, y = tall ? .06 * H : .09 * H
  const goes = b.still ? 0 : clamp((q - .62) / .2), drop = goes * goes * 1.25 * H, swing = b.still ? .06 : Math.sin(b.n * Math.PI) * .05 * (.3 + q * 2.4) + goes * 1.5
  c.save(); c.translate(x, y); c.fillStyle = '#17130a'; c.beginPath(); c.arc(0, 0, s * .03, 0, 7); c.fill()
  c.translate(0, drop); c.rotate(swing); c.strokeStyle = '#17130a'; c.lineWidth = s * .014; c.beginPath(); c.moveTo(-s * .3, s * .24); c.lineTo(0, 0); c.lineTo(s * .3, s * .24); c.stroke()
  c.translate(-s / 2, s * .22); framed(c, s, b.e); c.restore()
}
function framed(c, s, e) {
  c.shadowColor = 'rgba(4,30,20,.5)'; c.shadowOffsetX = s * .05; c.shadowOffsetY = s * .07; c.shadowBlur = s * .04; c.fillStyle = '#fff6ea'; c.fillRect(0, 0, s, s * 1.16); c.shadowColor = 'transparent'
  c.fillStyle = INK.yellow; c.fillRect(s * .09, s * .09, s * .82, s * .98)
  for (const [r, f] of [[.38, '#f04a17'], [.32, '#17130a'], [.22, '#2b2418'], [.2, '#17130a'], [.11, '#f04a17']]) { c.fillStyle = f; c.beginPath(); c.arc(s * .5, s * .5, s * r * (1 + e * .06), 0, 7); c.fill() }
  c.strokeStyle = '#17130a'; c.lineWidth = s * .035; c.strokeRect(s * .017, s * .017, s * .966, s * 1.126)
}

/* how far every point is from the number: two passes of a parabola sweep, on a small sheet */
function distances() {
  const w = 480, h = Math.round(w * H / W), c = sheet(w, h), f = w / W; c.scale(f, f); c.fillStyle = '#fff'
  if (tall) fit(c, '10', .16 * W, .17 * H, .68 * W, .36 * H); else fit(c, '10', .25 * W, .17 * H, .5 * W, .56 * H)
  const px = c.getImageData(0, 0, w, h).data, FAR = 1e9
  const sweep = g => {
    const run = (n, get, set) => { const v = new Int32Array(n), z = new Float64Array(n + 1), f = Float64Array.from({ length: n }, (_, i) => get(i)); let k = 0; z[0] = -FAR; z[1] = FAR
      for (let q = 1; q < n; q++) { let s; while ((s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])) <= z[k]) k--; v[++k] = q; z[k] = s; z[k + 1] = FAR }
      for (let q = 0, k = 0; q < n; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) ** 2 + f[v[k]]) } }
    for (let x = 0; x < w; x++) run(h, y => g[y * w + x], (y, d) => { g[y * w + x] = d })
    for (let y = 0; y < h; y++) { const row = g.slice(y * w, y * w + w); run(w, x => row[x], (x, d) => { g[y * w + x] = d }) }
    return g
  }
  const out = new Float64Array(w * h), ins = new Float64Array(w * h)
  for (let i = 0; i < w * h; i++) { const a = px[i * 4 + 3] / 255; out[i] = a >= 1 ? 0 : a <= 0 ? 1e8 : Math.max(0, .5 - a) ** 2; ins[i] = a >= 1 ? 1e8 : a <= 0 ? 0 : Math.max(0, a - .5) ** 2 }
  sweep(out); sweep(ins)
  tex.ten = texture(tex.ten, Float32Array.from(out, (d, i) => (Math.sqrt(d) - Math.sqrt(ins[i])) / f / Math.min(W, H)), w, h)
}

/* ---------- the scenes ---------- */
const P = () => .035 * W
const scenes = [
  { id: 'wumm', len: 1.5, vol: [0, 1.7], on: INK.yellow,
    make() { const p = P(); tex.wumm = texture(tex.wumm, tall ? lettering(['WU', 'MM'], p, .04 * H, W - 2 * p, .6 * H, 800) : lettering(['WUMM'], p, .055 * H, W - 2 * p, .66 * H, 800)) },
    at: () => tall ? [.5 * W, .345 * H, .41 * W] : [.5 * W, .385 * H, .475 * H],
    draw(c, q, b) { const [x, y, s] = this.at(); paint(c, CONE, tex.wumm, { C: [x, y], S: s, t: b.t, e: b.e, v: .1 + q * .62, q: 1, ground: rgb(INK.yellow), cone: rgb('#1c1811'), over: rgb(INK.yellow), ink: rgb(INK.ink), rub: rgb('#f04a17'), deep: .62, dark: 0, body: 0 }) } },
  { id: 'tea', len: 1.5, vol: [1.7, 3], on: INK.blue,
    at: () => tall ? [.5 * W, .32 * H, .58 * W] : [.63 * W, .47 * H, .56 * H],
    make() { const [x, y, s] = this.at(); tex.tea = texture(tex.tea, tall ? lettering(['TEA'], .08 * W, y - .4 * s, .84 * W, .8 * s) : lettering(['TEA'], x - .84 * s, y - .42 * s, 1.68 * s, .84 * s)) },
    draw(c, q, b) { const [x, y, s] = this.at(); paint(c, TEA, tex.tea, { C: [x, y], S: s, t: b.t, e: b.e, v: b.v, q }) } },
  { id: 'salt', len: 2.4, vol: [3, 5], on: '#15131c', make: makeSalt, at: () => [.5 * W, .5 * H],
    draw(c, q, b) {
      gl.viewport(0, 0, W, H); gl.clearColor(...rgb('#15131c'), 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(GRAINS.p); gl.bindVertexArray(made.grains.va)
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      GRAINS.set({ R: [W, H], clear: made.clear, q, e: b.e, v: b.v, t: b.t, dens: D * (tall ? 1 : 1.3) }); gl.drawArrays(gl.POINTS, 0, made.grains.n); c.drawImage(glc, 0, 0)
    } },
  { id: 'china', len: 2.2, vol: [5, 7], on: INK.red, make: makeChina, at: () => [.5 * W, .5 * H],
    draw(c, q, b) {
      const { shelf, edge, letters } = made.china, th = .03 * Math.min(W, H), floor = tall ? .7 * H : .98 * H
      c.fillStyle = INK.red; c.fillRect(0, 0, W, H)
      c.fillStyle = '#8f1d0c'; c.beginPath(); c.moveTo(0, shelf + th); c.lineTo(edge, shelf + th); c.lineTo(edge - th * 1.2, shelf + th * 2.1); c.lineTo(0, shelf + th * 2.1); c.fill()
      if (tall) { c.fillStyle = '#fff6ea'; c.fillRect(0, floor, W, th * .8) }
      const over = []; let free = 1e9
      for (const l of [...letters].reverse()) {
        const due = .16 + .165 * (4 - l.i), want = q > due ? 1 : 0
        l.fallen = b.still ? want : clamp(l.fallen + clamp(want - l.fallen, -b.dt / .7, b.dt / 1.7))
        if (l.fallen && l.was !== 1 && l.fallen > .5) { l.was = 1; shake = Math.max(shake, 1) } if (l.fallen < .5) l.was = 0
        let x = mix(l.x, edge - l.w * .55, clamp(q / due)); if (!l.fallen) { x = Math.min(x, free - l.w); free = x - .008 * W } const hop = Math.max(0, b.beat(l.seed * .14)) * b.v * .11 * H * (.5 + l.seed)
        if (l.fallen) { over.push([l, x]); continue }
        c.save(); c.translate(x + l.w / 2, shelf - hop); c.rotate((l.seed - .5) * hop / H * 2.6); c.shadowColor = 'rgba(70,5,0,.4)'; c.shadowOffsetX = .012 * H; c.shadowOffsetY = .012 * H + hop * .2; c.shadowBlur = 0
        c.drawImage(l.c, -l.w / 2, -l.h); c.restore()
      }
      c.fillStyle = '#fff6ea'; c.fillRect(0, shelf, edge, th)
      for (const [l, x] of over) {
        const f = l.fallen * 1.7, tip = clamp(f / .42), drop = Math.max(0, f - .3), hit = .82, land = floor - l.h * .3
        if (f < hit) {
          const a = tip * tip * .8 + drop * 2.2, y = shelf + (land - shelf) * (drop / (hit - .3)) ** 2
          c.save(); c.translate(x + l.w * .8 + drop * .14 * W, y); c.rotate(a); c.shadowColor = 'rgba(70,5,0,.35)'; c.shadowOffsetX = c.shadowOffsetY = .02 * H; c.drawImage(l.c, -l.w * .8, -l.h); c.restore(); continue
        }
        const k = clamp((f - hit) / .85), bx = Math.min(x + l.w * .8 + (hit - .3) * .14 * W, W * .9)
        for (const s of l.shards) {
          const far = bx + s.to * (tall ? .3 : .17) * W * (.35 + .65 * k ** .6), rest = floor - (.1 + .9 * s.rest) * .13 * H * (1 - Math.abs(s.to) * .75) - Math.min(s.w, s.h) * .3
          const y = mix(land - l.h * .15, rest, k * k) - s.up * .52 * H * 4 * k * (1 - k) * .55
          c.save(); c.translate(clamp(far, s.w * .3, W - s.w * .2), y); c.rotate(s.turn * k ** .7); c.shadowColor = 'rgba(70,5,0,.4)'; c.shadowOffsetX = c.shadowOffsetY = .008 * H; c.drawImage(s.c, -s.w / 2, -s.h / 2); c.restore()
        }
      }
    } },
  { id: 'wall', len: 1.7, vol: [7, 9], on: INK.mint, make() { made.wallStep = -1; wallAt(0) }, at: () => [.5 * W, .4 * H],
    draw(c, q, b) {
      wallAt(Math.round(clamp(q * 1.15) * 16)); const y = tall ? 1.1 : 1.15, n = Math.floor(b.n)
      const k = KNOCKS.map(([kx, ky], i) => [kx, ky * y, clamp(q * 3 - i * .45 + .35) * .36 * [b.beat(0), b.beat(.5), n % 2 ? b.beat(.25) : 0][i]])
      paint(c, WALL, tex.wall, { S: Math.min(W, H), t: b.t, e: b.e, v: b.v, k0: k[0], k1: k[1], k2: k[2] }); picture(c, q, b)
    } },
  { id: 'ten', len: 1.4, vol: [9, 10], on: INK.ink, make: distances, at: () => tall ? [.5 * W, .35 * H, .55 * W] : [.5 * W, .45 * H, H],
    draw(c, q, b) {
      const [x, y] = this.at(), f = b.n % 1
      paint(c, RINGS, tex.ten, { C: [x, y], S: Math.min(W, H), t: b.t, e: b.e, v: b.v, gap: tall ? .1 : .075, step_: b.still ? 0 : Math.floor(b.n) % 6 + ramp(f, 0, .38), pal: [INK.pink, INK.red, INK.yellow, INK.blue, INK.mint, '#fff6ea', INK.ink].flatMap(rgb) })
      if (!b.still) shake = Math.max(shake, .25 + q * .5)
    } },
  { id: 'dark', len: 1.3, vol: [10, 10], on: '#070606', cut: true,
    make() { const p = P(); tex.dark = texture(tex.dark, tall ? lettering(['14', 'H'], .12 * W, .06 * H, .76 * W, .5 * H) : lettering(['14 H'], .13 * W, .07 * H, .74 * W, .56 * H)) },
    at: () => tall ? [.5 * W, .32 * H, .43 * W] : [.5 * W, .35 * H, .475 * H],
    draw(c, q, b) { const [x, y, s] = this.at(); paint(c, CONE, tex.dark, { C: [x, y], S: s, t: b.t, e: b.e, v: .17, q: ramp(q, .13, .3), ground: rgb(INK.yellow), cone: rgb('#1c1811'), over: rgb(INK.yellow), ink: rgb(INK.yellow), rub: rgb('#1d1910'), deep: .3, dark: 1, body: 0 }) } },
  { id: 'order', len: 0, vol: [0, 0], on: '#f1ecdf',
    make() { const [x, y, s] = this.at(); tex.order = texture(tex.order, lettering(['WUMM'], x - .5 * s, y - .16 * s, s, .32 * s)) },
    at: () => tall ? [.4 * W, .275 * H, .33 * W] : [.695 * W, .54 * H, .345 * H],
    draw(c, q, b) {
      const [x, y, s] = this.at(), r = seeded(12)
      paint(c, CONE, tex.order, { C: [x, y], S: s, t: 0, e: 0, v: 0, q: 1, ground: rgb(INK.yellow), cone: rgb('#1c1811'), over: rgb(INK.yellow), ink: rgb(INK.ink), rub: rgb('#f04a17'), deep: .62, dark: 0, body: 1.17 })
      const u = Math.min(W, H), cx = tall ? .87 * W : .46 * W, cy = tall ? .42 * H : .86 * H, cr = .085 * u                              // where the cup stood
      c.strokeStyle = 'rgba(150,74,10,.55)'; for (let i = 0; i < 4; i++) { c.lineWidth = cr * (.04 + .07 * r()); const a = r() * 6; c.beginPath(); c.arc(cx, cy, cr * (1 + .02 * i), a, a + 2 + 4 * r()); c.stroke() }
      const [gx, gy] = tall ? [.12 * W, .4 * H] : [.94 * W, .43 * H]                                                                   // the salt, still in a heap
      c.fillStyle = '#fff'; c.shadowColor = 'rgba(60,40,10,.6)'; c.shadowOffsetX = c.shadowOffsetY = D; for (let i = 0; i < 420; i++) { const a = r() * 6.28, d = u * .11 * (r() + r()) * r(), g = D * (1 + 1.4 * r()); c.fillRect(gx + Math.cos(a) * d * 1.3, gy + Math.sin(a) * d, g, g) } c.shadowColor = 'transparent'
      if (!tall) { c.save(); c.translate(.905 * W, .72 * H); c.rotate(.42); framed(c, .2 * H, 0); c.restore() }                           // the picture, and what is left of the china
      const lie = tall ? [[.86, .07, 1, 2], [.9, .17, 0, 4], [.07, .055, 3, 1], [.16, .43, 4, 5]] : [[.885, .1, 1, 2], [.955, .2, 0, 4], [.5, .09, 3, 1], [.475, .3, 4, 5], [.83, .93, 2, 3], [.5, .62, 1, 6], [.72, .06, 4, 2], [.965, .6, 3, 4], [.555, .95, 0, 1]]
      lie.forEach(([X, Y, i, j]) => { const l = made.china.letters[i].shards, p = l[j % l.length], k = .17 * u / Math.max(p.w, p.h) * (.75 + .5 * r())
        c.save(); c.translate(X * W, Y * H); c.rotate(r() * 6); c.shadowColor = 'rgba(60,40,10,.4)'; c.shadowOffsetX = .008 * u; c.shadowOffsetY = .012 * u; c.shadowBlur = 6 * D; c.drawImage(p.c, -p.w * k / 2, -p.h * k / 2, p.w * k, p.h * k); c.restore() })
    } },
]
let sum = 0
for (const s of scenes) { s.el = document.getElementById(s.id); s.c = s.el.querySelector('canvas').getContext('2d', { alpha: false }); s.from = sum; sum += s.len }
const TOTAL = sum, WIPE = .38
$('#track').style.height = `${(TOTAL + 1) * 100}svh`

/* ---------- the volume ---------- */
const bar = $('#bar'), knob = $('#knob'), num = $('#num')
let pos = 0, seen = -1, shake = 0, clock = 0, last = 0, loud = 0, key = ''
const span = () => Math.max(1, root.scrollHeight - innerHeight)
const where = () => clamp(scrollY / span()) * TOTAL
const volume = p => { const i = scenes.findLastIndex(s => p >= s.from), s = scenes[i]; return s.len ? mix(...s.vol, clamp((p - s.from) / s.len)) : 0 }
const placeOf = v => { const s = scenes.find(s => v <= s.vol[1] && s.vol[1] > s.vol[0]) || scenes[5]; return s.from + s.len * clamp((v - s.vol[0]) / (s.vol[1] - s.vol[0])) * .999 }
const go = (p, smooth = true) => scrollTo({ top: still.matches ? scenes.findLastIndex(s => p >= s.from) * scenes[0].el.offsetHeight : p / TOTAL * span(), behavior: smooth && !still.matches ? 'smooth' : 'instant' })

/* the knob and its neighbours, in the colours of whatever they stand on */
function dress(s, vol) {
  if (key !== s.id) { key = s.id; bar.style.setProperty('--key', s.el.dataset.key || s.el.dataset.ink); bar.style.setProperty('--on', s.on); $('#go').hidden = key === 'order'; bar.dataset.at = key }
  const whole = Math.round(vol); knob.style.setProperty('--turn', `${mix(-135, 135, vol / 10).toFixed(1)}deg`)
  if (num.textContent !== `${whole}`) { num.textContent = whole; knob.setAttribute('aria-valuenow', whole) }
}

const BPS = 110 / 60
const env = n => { const f = n - Math.floor(n); return (1 - Math.exp(-f * 34)) * Math.exp(-f * 3.6) * 1.22 }

const BEST = { wumm: .5, tea: .45, salt: .42, china: .5, wall: .6, ten: .5, dark: .7, order: 1 }
function posters() {
  const b = { t: .4, dt: 0, n: .12, e: env(.12), v: .5, still: true, beat: d => env(.12 + d) }
  for (const s of scenes) { if (s.id === 'order') need(scenes[3]); need(s); s.el.style.clipPath = 'none'; s.draw(s.c, BEST[s.id], { ...b, v: mix(...s.vol, .5) / 10 }) }
}
function frame(now) {
  requestAnimationFrame(frame)
  if (still.matches) {
    if (seen !== 'posters') { seen = 'posters'; $('#stage').style.transform = ''; posters() }
    const at = scrollY / Math.max(1, scenes[0].el.offsetHeight), i = Math.min(7, Math.round(at)); loud = i > 6 ? 0 : volume(scenes[i].from + scenes[i].len * .5); dress(scenes[Math.min(7, Math.floor(at + .93))], loud); return
  }
  const past = Math.min(.4, (now - last) / 1000 || .016), dt = Math.min(.05, past); last = now
  const to = where(); pos = Math.abs(to - pos) > 2.5 ? to : mix(pos, to, 1 - Math.exp(-past * 13)); if (Math.abs(to - pos) < 4e-4) pos = to
  seen = pos
  clock += dt; const n = clock * BPS, vol = volume(pos); loud = vol
  const b = { t: clock, dt, n, e: env(n), v: vol / 10, still: false, beat: d => env(n + d) }
  beatDue(Math.floor(n), vol)
  let i = scenes.findLastIndex(s => pos >= s.from), s = scenes[i], q = s.len ? (pos - s.from) / s.len : 1
  const next = scenes[i + 1], left = next ? next.from - pos : 9, wiping = next && !next.cut && left < WIPE
  const shown = [[s, q]]; if (wiping) shown.push([next, 0])
  for (const x of scenes) { const on = shown.some(y => y[0] === x); if (x.shown !== on) { x.el.classList.toggle('on', on); x.shown = on } }
  for (const [x, k] of shown) { if (x.id === 'order') need(scenes[3]); need(x); x.draw(x.c, k, b) }
  s.el.style.clipPath = 'none'; s.el.style.zIndex = 0
  let under = s
  if (wiping) {                                       // the next scene comes out of the loudspeaker, as a wave does
    const [cx, cy] = next.at(), x = cx / D, y = cy / D, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.12, k = 1 - left / WIPE, rad = far * k * k, pts = []
    for (let a = 0; a < 180; a++) { const an = a * Math.PI / 90, r = rad * (1 + (.012 + .05 * b.v) * (.35 + b.e) * Math.sin(an * 24 + clock * 5) * Math.sin(an * 7 - clock * 3)); pts.push(`${(x + Math.cos(an) * r).toFixed(1)}px ${(y + Math.sin(an) * r).toFixed(1)}px`) }
    next.el.style.clipPath = `polygon(${pts})`; next.el.style.zIndex = 1
    if (rad > Math.hypot(x - 190, y - innerHeight + 70)) under = next
  }
  dress(under, vol)
  shake *= Math.exp(-dt * 6); const m = shake > .01 ? shake * 9 * b.e + shake * 3 : 0
  $('#stage').style.transform = m ? `translate(${(Math.sin(clock * 61) * m).toFixed(1)}px,${(Math.cos(clock * 47) * m).toFixed(1)}px) scale(${(1 + 2.4 * m / Math.min(innerWidth, innerHeight)).toFixed(4)})` : ''
  measure(dt)
}

/* the knob: drag it round, or up and down; the keys go by whole steps */
let grab = null
const angle = e => { const r = knob.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) }
knob.addEventListener('pointerdown', e => { knob.setPointerCapture(e.pointerId); grab = { a: angle(e), y: e.clientY, x: e.clientX, v: loud } })
knob.addEventListener('pointermove', e => {
  if (!grab) return
  const r = knob.getBoundingClientRect(), near = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width
  let d = angle(e) - grab.a; d = Math.atan2(Math.sin(d), Math.cos(d))
  grab.v = clamp(grab.v + (near ? d / (Math.PI * 1.5) * 10 : (grab.y - e.clientY + e.clientX - grab.x) / 32), 0, 10); Object.assign(grab, { a: angle(e), y: e.clientY, x: e.clientX })
  go(placeOf(grab.v), false)
})
for (const t of ['pointerup', 'pointercancel']) knob.addEventListener(t, () => { grab = null })
let aim = null, tired
knob.addEventListener('keydown', e => {
  const v = aim ?? Math.round(loud), to = { ArrowUp: v + 1, ArrowRight: v + 1, ArrowDown: v - 1, ArrowLeft: v - 1, PageUp: v + 3, PageDown: v - 3, Home: 0, End: 10 }[e.key]
  if (to === undefined) return; e.preventDefault(); aim = clamp(to, 0, 10); clearTimeout(tired); tired = setTimeout(() => { aim = null }, 900); go(placeOf(aim))
})
for (const a of document.querySelectorAll('a[href="#order"]')) a.addEventListener('click', e => { e.preventDefault(); go(TOTAL, false); $('#order input').focus({ preventScroll: true }) })
$('#order').addEventListener('focusin', () => { if (key !== 'order') go(TOTAL, false) })

/* sound, for whoever asks for it: a kick on the beat, as loud as the knob says and never louder than the player lets it */
let air = null, lastBeat = 0
function beatDue(n, vol) {
  if (n === lastBeat) return; lastBeat = n
  if (!air || air.state !== 'running' || key === 'order' || document.hidden) return
  const at = air.currentTime + .01, dark = key === 'dark', g = dark ? .16 : .05 + .5 * (vol / 10) ** 1.4, o = air.createOscillator(), a = air.createGain()
  o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(46, at + .11); a.gain.setValueAtTime(g, at); a.gain.exponentialRampToValueAtTime(.001, at + .42)
  o.connect(a).connect(air.out); o.start(at); o.stop(at + .45)
  const bass = air.createOscillator(), c = air.createGain(); bass.type = 'triangle'; bass.frequency.value = [55, 55, 65.4, 49][Math.floor(n / 4) % 4] * (n % 4 === 3 ? 2 : 1)
  c.gain.setValueAtTime(0, at + .24); c.gain.linearRampToValueAtTime(g * .55, at + .27); c.gain.exponentialRampToValueAtTime(.001, at + .5); bass.connect(c).connect(air.out); bass.start(at + .24); bass.stop(at + .52)
}
$('#sound').addEventListener('click', async e => {
  const b = e.currentTarget
  if (!air) { air = new AudioContext(); const l = air.createDynamicsCompressor(); l.threshold.value = -14; l.ratio.value = 12; l.connect(air.destination); air.out = l } else if (air.state === 'running') await air.suspend(); else await air.resume()
  const on = air.state === 'running'; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Sound is on' : 'Sound is off'
})

/* the order, and an answer to the neighbour */
const note = $('#note'), say = ['To 3B,|which speaker was that??|I want one.|3A', 'To 3A,|one of them is yours.|Bring your own china.|3B']
$('#buy').addEventListener('change', e => { const two = e.target.value === '2'; $('#sum').textContent = two ? '€480' : '€240'; note.classList.toggle('new', two); say[+two].split('|').forEach((t, i) => { note.children[i].textContent = t }) })
$('#buy').addEventListener('submit', e => { e.preventDefault(); $('#done').textContent = 'Thank you. Nothing was ordered: Wumm is a sample and does not exist.' })

/* the stage, and a coarser one for a machine that cannot keep the beat */
let cap = 1.6, slow = 0, frames = 0
function measure(dt) { if (++frames < 40) return; slow = mix(slow, dt, .06); if (slow > .034 && cap > .75) { cap = Math.max(.75, cap * .75); slow = 0; frames = 0; size() } }
function size() {
  D = Math.min(cap, Math.max(1, devicePixelRatio || 1)) ; if (cap < 1) D = cap
  W = glc.width = Math.round(innerWidth * D); H = glc.height = Math.round(scenes[0].el.clientHeight * D); tall = W < H * 1.05
  for (const s of scenes) { s.c.canvas.width = W; s.c.canvas.height = H; s.ready = false }
  const words = $('#salt .say').getBoundingClientRect(); made.clear = [words.right / innerWidth + .01, words.top / innerHeight - .02 + (still.matches ? (scrollY - 2 * scenes[0].el.offsetHeight) / innerHeight : 0)]   // where no grain may lie
  seen = -1; clearTimeout(ahead); prepare()
}
let ahead
const need = s => { if (!s.ready) { s.ready = true; s.make() } }
function prepare() { ahead = setTimeout(() => { const s = scenes.find(s => !s.ready); if (s) { if (s.id === 'order') need(scenes[3]); need(s); prepare() } }, 60) }
const calm = () => root.classList.toggle('calm', still.matches); calm(); still.addEventListener('change', () => { calm(); scrollTo(0, 0); size() })
let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(size, 160) })
document.fonts.load('900 200px Any').then(() => document.fonts.load('900 ultra-condensed 200px Any')).finally(() => { size(); if (location.hash === '#order') go(TOTAL, false); requestAnimationFrame(frame) })
})()
