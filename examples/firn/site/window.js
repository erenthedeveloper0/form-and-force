// A pane of glass with frost on it. The frost is a map of times: every point knows when the ice reaches it. One number,
// the charge, is held against that map; everything it has passed is ice. A second picture, drawn by the hand, takes it off.
export async function pane(canvas, { hill, soft, frost, wipe = false }) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false }); if (!gl) return null;
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const pics = await Promise.all([hill, soft, frost].map(load));
  const VERT = 'attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
  const FRAG = `precision highp float; varying vec2 v; uniform sampler2D uHill, uSoft, uFrost, uHand; uniform vec2 uRes, uHillSize, uFrostSize; uniform float uC, uLight;
  vec2 cover(vec2 q){ float a = uRes.x / uRes.y, b = uHillSize.x / uHillSize.y; vec2 s = a > b ? vec2(1., b / a) : vec2(a / b, 1.); return vec2((q.x - .5) * s.x + .5, a > b ? q.y * s.y : q.y); }
  float when(vec2 q){ return texture2D(uFrost, vec2(q.x, .5 + q.y * .5)).r; }
  float thick(vec2 q){ return texture2D(uFrost, vec2(q.x, clamp(q.y * .5, .001, .499))).r; }
  void main(){
    float k = thick(v), hand = texture2D(uHand, v).r, t = when(v), c = uC * 1.05 - smoothstep(.12 + .3 * k, .55 + .3 * k, hand) * 1.6, a = smoothstep(0., .016, c - t);
    vec2 px = 1.3 / uFrostSize * vec2(1., 2.); vec2 n = vec2(thick(v + vec2(px.x, 0.)) - thick(v - vec2(px.x, 0.)), thick(v + vec2(0., px.y)) - thick(v - vec2(0., px.y)));
    float mist = smoothstep(-.09, .0, c - t) * (1. - hand);                                       // the breath on the glass just before it freezes
    vec2 q = cover(v + n * a * .035); vec3 far = texture2D(uHill, q).rgb, near = texture2D(uSoft, q).rgb;
    vec3 col = mix(far, near, max(a * .92, max(mist * .7, .55 * smoothstep(.02, .2, hand) * (1. - smoothstep(.3, .75, hand))))); col = mix(col, vec3(1.), mist * .07);
    vec3 ice = mix(near, vec3(.965, .975, 1.), .34 + .6 * k); float edge = a * (1. - smoothstep(.0, .055, c - t));
    float lit = dot(n, normalize(vec2(-.55, .83))); ice += lit * vec3(1., .86, .9) * 1.15; ice += edge * .16;
    col = mix(col, ice, a * (.5 + .5 * smoothstep(.05, .5, k)));
    col *= mix(1., .9, smoothstep(.55, .95, length((v - .5) * vec2(1.1, 1.)))) ;
    gl_FragColor = vec4(col * uLight, 1.);
  }`;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n), tex = (i, src) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return t; };
  const pad = Object.assign(document.createElement('canvas'), { width: wipe ? 512 : 2, height: wipe ? 320 : 2 }), h = pad.getContext('2d'); h.fillStyle = '#000'; h.fillRect(0, 0, 999, 999);
  ['uHill', 'uSoft', 'uFrost', 'uHand'].forEach((n, i) => gl.uniform1i(U(n), i)); pics.forEach((p, i) => tex(i, p)); const hand = tex(3, pad);
  gl.uniform2f(U('uHillSize'), pics[0].naturalWidth, pics[0].naturalHeight); gl.uniform2f(U('uFrostSize'), pics[2].naturalWidth, pics[2].naturalHeight / 2);
  const S = { c: 0, light: 1 }; let raf = 0;
  const draw = () => { raf = 0; gl.uniform1f(U('uC'), S.c); gl.uniform1f(U('uLight'), S.light); gl.drawArrays(gl.TRIANGLES, 0, 3); }, ask = () => { raf ||= requestAnimationFrame(draw); };
  const size = () => { const r = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.5); canvas.width = Math.max(2, r.width * k); canvas.height = Math.max(2, r.height * k); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U('uRes'), canvas.width, canvas.height); draw(); };
  new ResizeObserver(size).observe(canvas); size();
  return {
    charge(v) { if (Math.abs(v - S.c) > 0.0004) { S.c = v; ask(); } },
    // Wiping: a soft round hand, drawn into a small picture; it closes again by itself, as glass does.
    rub(x, y, r) { const g = h.createRadialGradient(x * 512, y * 320, 0, x * 512, y * 320, r); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.7, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); h.fillStyle = g; h.beginPath(); h.arc(x * 512, y * 320, r, 0, 7); h.fill(); this.send(); },
    fade(v) { h.fillStyle = `rgba(0,0,0,${v})`; h.fillRect(0, 0, 512, 320); this.send(); },
    send() { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, hand); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pad); ask(); },
  };
}
