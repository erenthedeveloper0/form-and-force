// The pin bed: one instanced draw call in plain WebGL2, no libraries.
// Every peg reads its height, scene, glow and calm from one small float texture;
// the same texture is marched towards the sun, so each peg throws a true shadow.

const TILT = 0.29, FOV = 0.49;
const ct = Math.cos(TILT), st = Math.sin(TILT), F = 1 / Math.tan(FOV / 2);

const VS = `#version 300 es
precision highp float; precision highp int;
uniform highp sampler2D uData; uniform ivec2 uGrid; uniform vec4 uCam; uniform vec2 uProj;
out vec3 vP; out vec3 vN; out vec2 vUv; flat out ivec2 vCell; flat out vec4 vD; flat out float vFloor;
const vec2 Q[6] = vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));
void main(){
  int id = gl_InstanceID; ivec2 c = ivec2(id % uGrid.x, id / uGrid.x);
  vec4 d = texelFetch(uData, c, 0);
  int face = gl_VertexID / 6; vec2 q = Q[gl_VertexID % 6];
  vec3 p, n; float S = mix(.465, .5, d.w);
  if(face == 0){ p = vec3(q*S, d.x); n = vec3(0,0,1); }
  else if(face == 4){ p = vec3(q*.5, d.x - 1.1); n = vec3(0,0,1); } // floor of the gap
  else { float z = q.y > 0. ? d.x : -9.;
    if(face == 1){ n = vec3(0,-1,0); p = vec3(q.x*S,-S,z); }
    else if(face == 2){ n = vec3(1,0,0); p = vec3(S,q.x*S,z); }
    else { n = vec3(-1,0,0); p = vec3(-S,-q.x*S,z); } }
  vec2 o = vec2(c) - vec2(uGrid - 1)*.5;
  p.xy += o; vP = p; vN = n; vUv = q; vFloor = face == 4 ? 1. : 0.; vCell = c; vD = d;
  float y = p.y*uCam.x + p.z*uCam.y, w = uCam.z - (p.z*uCam.x - p.y*uCam.y);
  gl_Position = vec4(p.x*uProj.x, y*uProj.y, (w - uCam.z)*.5 , w);
}`;

const FS = `#version 300 es
precision highp float; precision highp int;
uniform highp sampler2D uData; uniform ivec2 uGrid; uniform vec4 uCam;
uniform vec3 uAlb[8]; uniform vec3 uSun[8]; uniform vec3 uAmb[8]; uniform vec3 uDir[8]; uniform vec3 uGlow[8];
in vec3 vP; in vec3 vN; in vec2 vUv; flat in ivec2 vCell; flat in vec4 vD; flat in float vFloor; out vec4 o;
float hAt(ivec2 c){ return texelFetch(uData, clamp(c, ivec2(0), uGrid-1), 0).x; }
float hash(ivec2 c){ return fract(sin(dot(vec2(c), vec2(12.9898,78.233)))*43758.5453); }
void main(){
  int s = int(vD.y + .5); float calm = vD.w;
  vec3 L = normalize(uDir[s]), N = vN; float side = max(step(N.z, .5), vFloor);
  if(side < .5){ vec2 e = smoothstep(.62, 1.05, abs(vUv))*sign(vUv); N = normalize(vec3(e*.75*(1.-calm*.85), 1.)); }
  // shadow: walk towards the sun over the peg tops
  float sh = 1.; vec2 org = vec2(uGrid)*.5; float inv = 1./max(length(L.xy), .001);
  vec2 dir = L.xy*inv; float rise = L.z*inv;
  if(vFloor > .5 || (side > .5 && dot(vN, L) <= 0.)) sh = 0.;
  else for(int i=1;i<=30;i++){
    float t = .55*float(i); ivec2 c = ivec2(floor(vP.xy + dir*t + org));
    if(c == vCell) continue;
    float over = hAt(c) - (vP.z + rise*t);
    sh = min(sh, 1. - smoothstep(.02, .3 + t*.05, over)); if(sh < .01) break;
  }
  // occlusion: how far the neighbours stand above this point
  float oc = 0.;
  oc += max(0., hAt(vCell+ivec2(1,0))-vP.z); oc += max(0., hAt(vCell+ivec2(-1,0))-vP.z);
  oc += max(0., hAt(vCell+ivec2(0,1))-vP.z); oc += max(0., hAt(vCell+ivec2(0,-1))-vP.z);
  oc += .5*max(0., hAt(vCell+ivec2(3,0))-vP.z)+.5*max(0., hAt(vCell+ivec2(-3,0))-vP.z)+.5*max(0., hAt(vCell+ivec2(0,3))-vP.z);
  float ao = 1./(1. + oc*.34);
  if(side > .5) { ivec2 nb = vCell + ivec2(vN.xy); ao *= vFloor > .5 ? .45 : exp(-max(0., hAt(nb) - vP.z)*1.5); }
  float nl = max(dot(N, L), 0.)/max(L.z, .2);
  vec3 alb = uAlb[s]*(1. + (hash(vCell)-.5)*.09*(1.-calm));
  vec3 V = normalize(vec3(-vP.x, uCam.w - vP.y, uCam.z)), H = normalize(L+V);
  vec3 col = alb*(uAmb[s]*ao + uSun[s]*min(nl, 1.9)*sh);
  col += uSun[s]*pow(max(dot(N,H),0.), 46.)*.32*sh*(1.-calm);
  col += uGlow[s]*vD.z*(side > .5 ? .55*exp(-(vD.x - vP.z)*.28) : 1.);
  // where words stand the bed is level and evenly lit
  vec3 flatc = uAlb[s]*(uAmb[s]*.9 + uSun[s]*.92);
  col = mix(col, side > .5 ? flatc*.86 : flatc*(.97+.03*N.y), calm*.93);
  col = col/(1. + max(col - .82, 0.)*.55);
  o = vec4(pow(clamp(col, 0., 1.), vec3(1./2.2)), 1.);
}`;

export function createBed(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('Pin bed unavailable:', gl.getProgramInfoLog(prog)); return null;
  }
  gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray()); gl.enable(gl.DEPTH_TEST);
  const u = n => gl.getUniformLocation(prog, n);
  const loc = Object.fromEntries(['uGrid', 'uCam', 'uProj', 'uAlb', 'uSun', 'uAmb', 'uDir', 'uGlow'].map(n => [n, u(n)]));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);

  const bed = { cols: 0, rows: 0, data: null, D: 0 };

  bed.resize = (w, h, pitch, dpr) => {
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const H = h / pitch, W = w / pitch, asp = w / h;
    bed.w = w; bed.h = h; bed.pitch = pitch; bed.asp = asp;
    bed.D = H * F / 2;
    bed.cols = Math.ceil(W * 1.13) + 2; bed.rows = Math.ceil(H * 1.2) + 4;
    bed.data = new Float32Array(bed.cols * bed.rows * 4);
    // rows are level on screen, so each needs one y, one x origin and one x step
    bed.rowY = new Float32Array(bed.rows); bed.rowX = new Float32Array(bed.rows); bed.rowS = new Float32Array(bed.rows);
    for (let r = 0; r < bed.rows; r++) {
      const y = r - (bed.rows - 1) / 2, d = bed.D + y * st;
      bed.rowY[r] = (1 - (y * ct * F) / d) * h / 2;
      const s = F / asp / d * w / 2;
      bed.rowS[r] = s; bed.rowX[r] = w / 2 - (bed.cols - 1) / 2 * s;
    }
    gl.uniform2i(loc.uGrid, bed.cols, bed.rows);
    gl.uniform4f(loc.uCam, ct, st, bed.D, -bed.D * st);
    gl.uniform2f(loc.uProj, F / asp, F);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, bed.cols, bed.rows, 0, gl.RGBA, gl.FLOAT, bed.data);
  };
  // screen pixels to peg column and row
  bed.pick = (px, py) => {
    const nx = px / bed.w * 2 - 1, ny = 1 - py / bed.h * 2;
    const y = ny * bed.D / (F * ct - ny * st), x = nx * bed.asp * (bed.D + y * st) / F;
    return [x + (bed.cols - 1) / 2, y + (bed.rows - 1) / 2];
  };
  bed.light = l => { for (const k of ['Alb', 'Sun', 'Amb', 'Dir', 'Glow']) gl.uniform3fv(loc['u' + k], l[k]); };
  bed.draw = () => {
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, bed.cols, bed.rows, gl.RGBA, gl.FLOAT, bed.data);
    gl.clearColor(0.05, 0.03, 0.05, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, bed.cols * bed.rows);
  };
  return bed;
}
