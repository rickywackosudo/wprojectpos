// The 3D mascot, drawn live from its GLB (skinned, with its own clips) in the look of the film: ink lines, flat steps of light,
// halftone in the shadows, cyan and pink rim light and a white sticker edge. No library: a small glTF reader and one shader.
import { clamp, lerp } from './util.js';
let gl = null, cv = null, P = null, M = null, U = {}, TEX = null, JT = null; const SZ = 1100;
const TYPE = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
/* ---------- matrices, column major ---------- */
const mul = (a, b, o = new Float32Array(16)) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const trs = (t, q, s) => { const [x, y, z, w] = q, X = x * 2, Y = y * 2, Z = z * 2, xx = x * X, xy = x * Y, xz = x * Z, yy = y * Y, yz = y * Z, zz = z * Z, wx = w * X, wy = w * Y, wz = w * Z; return new Float32Array([(1 - yy - zz) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0, (xy - wz) * s[1], (1 - xx - zz) * s[1], (yz + wx) * s[1], 0, (xz + wy) * s[2], (yz - wx) * s[2], (1 - xx - yy) * s[2], 0, t[0], t[1], t[2], 1]); };
const slerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; } let p = 1 - t, q = t; if (d < .9995) { const o = Math.acos(d), n = Math.sin(o); p = Math.sin((1 - t) * o) / n; q = Math.sin(t * o) / n; } const r = [0, 1, 2, 3].map(i => a[i] * p + b[i] * q * s), l = Math.hypot(...r); return r.map(v => v / l); };
const VS = `#version 300 es
precision highp float; precision highp int; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 j; layout(location=3) in vec4 w; layout(location=4) in vec2 uv;
uniform highp sampler2D J; uniform mat4 V; uniform mat3 R; uniform float fat; out vec3 N; out vec2 T; out vec3 Q;
mat4 B(float i){ int k=int(i+.5); return mat4(texelFetch(J,ivec2(0,k),0),texelFetch(J,ivec2(1,k),0),texelFetch(J,ivec2(2,k),0),texelFetch(J,ivec2(3,k),0)); }
void main(){ mat4 S=B(j.x)*w.x+B(j.y)*w.y+B(j.z)*w.z+B(j.w)*w.w; vec4 q=S*vec4(p,1.); vec3 m=normalize(mat3(S)*n); q.xyz+=m*fat; N=R*m; T=uv; Q=q.xyz; gl_Position=V*q; }`;
const FS = `#version 300 es
precision highp float; in vec3 N; in vec2 T; in vec3 Q; uniform sampler2D C; uniform float mode, time, cell; uniform vec3 inkc; out vec4 o;
vec3 sat(vec3 c,float k){ float l=dot(c,vec3(.2126,.7152,.0722)); return mix(vec3(l),c,k); }
float hue(vec3 c){ float M=max(c.r,max(c.g,c.b)),m=min(c.r,min(c.g,c.b)),d=M-m+1e-5; float h=M==c.r?mod((c.g-c.b)/d,6.):M==c.g?(c.b-c.r)/d+2.:(c.r-c.g)/d+4.; return h/6.; }
void main(){
  if(mode<.5){ o=vec4(inkc,1.); return; }
  vec3 c=texture(C,T).rgb; if(mode<1.5){ o=vec4(c,1.); return; }
  vec3 n=normalize(N); if(!gl_FrontFacing) n=-n; float l=dot(c,vec3(.2126,.7152,.0722)),M=max(c.r,max(c.g,c.b)),S=(M-min(c.r,min(c.g,c.b)))/(M+1e-4),h=hue(c);
  // colours of the film: the brown trousers become night violet, the grey hair and the mask turn cool, skin and shirt stay what they are
  float brown=smoothstep(.16,.30,S)*(1.-smoothstep(.50,.60,M))*smoothstep(.10,.16,M)*(1.-smoothstep(.10,.15,abs(h-.05)));
  float grey=(1.-smoothstep(.10,.24,S))*smoothstep(.30,.40,M)*(1.-smoothstep(.80,.90,M));
  float teal=smoothstep(.10,.20,S)*(1.-smoothstep(.42,.55,M))*smoothstep(.28,.36,h)*(1.-smoothstep(.60,.70,h));
  float skin=smoothstep(.56,.66,M)*smoothstep(.14,.24,S)*(1.-smoothstep(.10,.14,abs(h-.06)));
  vec3 g=sat(c,1.28);
  g=mix(g,mix(vec3(.10,.06,.28),vec3(.34,.21,.68),smoothstep(.12,.48,M)),brown*.95);
  g=mix(g,mix(vec3(.24,.22,.52),vec3(.86,.93,1.04),smoothstep(.22,.80,M)),grey*.74);
  g=mix(g,mix(vec3(.02,.09,.18),vec3(.14,.62,.78),smoothstep(.10,.46,M)),teal*.85);
  // light in flat steps from the upper left
  float d=dot(n,normalize(vec3(-.50,.55,.67))); float lit=smoothstep(.60,.64,d), dark=1.-smoothstep(.10,.14,d);
  g=mix(g,g*vec3(.58,.50,.92)+vec3(.02,.0,.07),dark*.80); g=mix(g,min(g*1.13+.025,vec3(1.)),lit);
  // halftone where the light turns into shadow
  vec2 f=mat2(.7071,.7071,-.7071,.7071)*gl_FragCoord.xy/cell,k=fract(f)-.5; float band=smoothstep(.62,.12,d)*(1.-dark); float ht=smoothstep(.09,-.09,length(k)-.60*sqrt(band)); g=mix(g,g*vec3(.60,.52,.94)+vec3(.02,.0,.07),ht*(.74-.34*skin)*smoothstep(.05,.12,M));
  // thin neon rims, cyan on the light side, pink on the other
  float e=1.-abs(n.z),a=smoothstep(.70,.78,e)*smoothstep(.05,.35,-n.x+n.y*.25),b=smoothstep(.66,.74,e)*smoothstep(.10,.40,n.x);
  g=mix(g,vec3(.16,.94,1.),a*.95); g=mix(g,vec3(1.,.20,.52),b*.95);
  o=vec4(clamp(g,0.,1.),1.); }`;
function shader(t, s) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); return h; }
export async function loadMascot(url = '/assets/maskot.glb') {
  if (M) return M; const b = await (await fetch(url)).arrayBuffer(), dv = new DataView(b), jl = dv.getUint32(12, true), G = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, jl))), bin = 20 + jl + 8;
  const acc = i => { const a = G.accessors[i], v = G.bufferViews[a.bufferView], T = TYPE[a.componentType]; const o = bin + (v.byteOffset || 0) + (a.byteOffset || 0), n = a.count * N[a.type]; return { d: new T(b.slice(o, o + n * T.BYTES_PER_ELEMENT)), n: N[a.type], c: a.count, t: a.componentType, norm: !!a.normalized }; };
  cv = document.createElement('canvas'); cv.width = cv.height = SZ; gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }); if (!gl) throw new Error('no webgl2');
  P = gl.createProgram(); gl.attachShader(P, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(P, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); for (const u of ['J', 'V', 'R', 'fat', 'C', 'mode', 'time', 'cell', 'inkc']) U[u] = gl.getUniformLocation(P, u);
  const parts = []; for (const me of G.meshes) for (const p of me.primitives) { const va = gl.createVertexArray(); gl.bindVertexArray(va); ['POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0', 'TEXCOORD_0'].forEach((k, i) => { if (p.attributes[k] == null) return; const a = acc(p.attributes[k]); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a.d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a.n, a.t, a.norm, 0, 0); }); const ix = acc(p.indices); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix.d, gl.STATIC_DRAW); parts.push({ va, n: ix.c, t: ix.t, ink: /tinta/i.test(me.name) }); } gl.bindVertexArray(null);
  const im = G.images[0], iv = G.bufferViews[im.bufferView], bm = await createImageBitmap(new Blob([new Uint8Array(b, bin + (iv.byteOffset || 0), iv.byteLength)], { type: im.mimeType }), { colorSpaceConversion: 'none' }); TEX = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, TEX); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bm); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  JT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, JT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const par = new Int32Array(G.nodes.length).fill(-1); G.nodes.forEach((n, i) => (n.children || []).forEach(c => { par[c] = i; })); const order = []; const walk = i => { order.push(i); (G.nodes[i].children || []).forEach(walk); }; G.scenes[G.scene ?? 0].nodes.forEach(walk);
  const rest = G.nodes.map(n => ({ translation: n.translation ?? [0, 0, 0], rotation: n.rotation ?? [0, 0, 0, 1], scale: n.scale ?? [1, 1, 1] })), sk = G.skins[0], clips = {}; for (const a of G.animations) { let dur = 0; const ch = a.channels.map(c => { const s = a.samplers[c.sampler], t = acc(s.input).d, v = acc(s.output); dur = Math.max(dur, t[t.length - 1]); return { node: c.target.node, path: c.target.path, t, v: v.d, n: v.n, step: s.interpolation === 'STEP' }; }); clips[a.name] = { dur, ch }; }
  return M = { G, parts, par, order, rest, joints: sk.joints, ibm: acc(sk.inverseBindMatrices).d, clips, names: G.nodes.map(n => n.name) };
}
// pose = list of [clip, time, weight]; later entries are laid over the earlier ones
function solve(pose) {
  const L = M.rest.map(r => ({ ...r })); for (const [name, time, w] of pose) { if (w <= 0) continue; const c = M.clips[name], t = ((time % c.dur) + c.dur) % c.dur, touched = new Set(); for (const h of c.ch) { let i = 0; const T = h.t; let a = 0, b = T.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= t) a = m; else b = m; } i = a; const u = h.step || T.length < 2 ? 0 : clamp((t - T[i]) / (T[i + 1] - T[i] || 1)), g = k => Array.from(h.v.subarray(k * h.n, k * h.n + h.n)), p = g(i), q = g(Math.min(i + 1, T.length - 1)), v = h.path === 'rotation' ? slerp(p, q, u) : p.map((e, k) => lerp(e, q[k], u)); const o = L[h.node][h.path]; if (!o) continue; L[h.node][h.path] = w >= 1 ? v : h.path === 'rotation' ? slerp(o, v, w) : o.map((e, k) => lerp(e, v[k], w)); touched.add(h.node + h.path); } if (w < 1) L.forEach((l, i) => { for (const k of ['rotation', 'translation', 'scale']) if (!touched.has(i + k)) l[k] = k === 'rotation' ? slerp(l[k], M.rest[i][k], w) : l[k].map((e, q) => lerp(e, M.rest[i][k][q], w)); }); }
  const Wd = []; for (const i of M.order) { const l = L[i], m = trs(l.translation, l.rotation, l.scale); Wd[i] = M.par[i] < 0 ? m : mul(Wd[M.par[i]], m); } const J = new Float32Array(M.joints.length * 16); M.joints.forEach((n, i) => J.set(mul(Wd[n], M.ibm.subarray(i * 16, i * 16 + 16)), i * 16)); return J;
}
/* the figure on its own canvas: feet at (SZ/2, SZ*.93), `px` pixels per metre */
export function figure(pose, { yaw = 0, pitch = .08, px = 700, raw = false, fat = .006, time = 0, cell = 17 } = {}) {
  const J = solve(pose), k = 2 * px / SZ, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); const R = new Float32Array([cy, sp * sy, -cp * sy, 0, 0, cp, sp, 0, sy, -sp * cy, cp * cy, 0, 0, 0, 0, 1]), Pm = new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, -k * .25, 0, 0, -.86, 0, 1]), V = mul(Pm, R);
  gl.viewport(0, 0, SZ, SZ); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.useProgram(P); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, JT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 4, M.joints.length, 0, gl.RGBA, gl.FLOAT, J); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TEX); gl.uniform1i(U.J, 1); gl.uniform1i(U.C, 0); gl.uniformMatrix4fv(U.V, false, V); gl.uniformMatrix3fv(U.R, false, [R[0], R[1], R[2], R[4], R[5], R[6], R[8], R[9], R[10]]); gl.uniform1f(U.time, time); gl.uniform1f(U.cell, cell); gl.uniform3f(U.inkc, .035, .02, .06);
  for (const p of M.parts) { gl.bindVertexArray(p.va); if (p.ink) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.uniform1f(U.mode, 0); gl.uniform1f(U.fat, raw ? 0 : -fat);      // the hull is turned inside out, so minus makes the line thicker
 } else { gl.disable(gl.CULL_FACE); gl.uniform1f(U.mode, raw ? 1 : 2); gl.uniform1f(U.fat, 0); } gl.drawElements(gl.TRIANGLES, p.n, p.t, 0); } gl.bindVertexArray(null); return cv;
}
/* white sticker edge around the figure */
let st = null, tm = null; export function sticker(fig, edge = 15) { const mk = () => { const c = document.createElement('canvas'); c.width = c.height = SZ; return c.getContext('2d'); }; st ??= mk(); tm ??= mk(); tm.globalCompositeOperation = 'source-over'; tm.clearRect(0, 0, SZ, SZ); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; tm.drawImage(fig, Math.cos(a) * edge, Math.sin(a) * edge); } tm.globalCompositeOperation = 'source-in'; tm.fillStyle = '#FFFFFF'; tm.fillRect(0, 0, SZ, SZ); st.clearRect(0, 0, SZ, SZ); st.drawImage(tm.canvas, 0, 0); st.drawImage(fig, 0, 0); return st.canvas; }
export { SZ };
