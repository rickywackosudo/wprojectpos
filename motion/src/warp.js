// Draws a cut-out picture through a fine mesh (WebGL), so hands, straps and tape can bend a little.
// The shader also turns the coloured rim light of the art into dualchrome: cyan and pink drift with the angle.
import { layer } from './core.js';
let gl = null, prog, U = {}, vb, ib, cv, GN = 0; const NX = 44, NY = 34, tex = new Map(), SIZE = 1600;
function setup() {
  cv = document.createElement('canvas'); cv.width = SIZE; cv.height = SIZE; gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true });
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, `#version 300 es
in vec4 a; uniform vec2 s; out vec2 uv; void main(){ uv=a.zw; gl_Position=vec4(a.x/s.x*2.-1., 1.-a.y/s.y*2., 0.,1.); }`));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; uniform float ph, amt, br; uniform vec4 tint;
vec3 toHSV(vec3 c){ vec4 K=vec4(0.,-1./3.,2./3.,-1.); vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)); vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r)); float d=q.x-min(q.w,q.y); return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-10)), d/(q.x+1e-10), q.x); }
vec3 toRGB(vec3 c){ vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.); return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y); }
void main(){ vec4 c=texture(t,uv); if(c.a<.003){o=vec4(0.);return;} vec3 k=c.rgb/c.a; vec3 h=toHSV(k);
  float cy=smoothstep(.40,.47,h.x)*(1.-smoothstep(.60,.68,h.x)), pk=smoothstep(.78,.84,h.x)*(1.-smoothstep(.965,.985,h.x)), lm=smoothstep(.125,.16,h.x)*(1.-smoothstep(.26,.32,h.x));
  float w=sin(ph+uv.x*5.+uv.y*3.4), sat=smoothstep(.3,.62,h.y)*smoothstep(.12,.4,h.z);
  h.x=fract(h.x+amt*sat*(cy*(.10+.14*w)+pk*(-.03-.09*w)+lm*(.02+.10*w)));
  k=toRGB(h)*br; k=mix(k,tint.rgb,tint.a); o=vec4(k*c.a,c.a); }`));
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
  for (const n of ['s', 'ph', 'amt', 'br', 'tint']) U[n] = gl.getUniformLocation(prog, n);
  const idx = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i; idx.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1); } GN = idx.length;
  vb = gl.createBuffer(); ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); const l = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
}
function texture(img) { if (tex.has(img)) return tex.get(img); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); tex.set(img, t); return t; }
// parts: [{ img, fn(u,v)->[x,y] in frame px, ph, amt, br, tint }]; ox,oy: frame position of the GL canvas
export function warp(ctx, ox, oy, parts, { alpha = 1, shadow = null } = {}) {
  if (!gl) setup(); gl.viewport(0, 0, SIZE, SIZE); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.s, SIZE, SIZE); const v = new Float32Array((NX + 1) * (NY + 1) * 4);
  for (const p of parts) { const r = p.uv ?? [0, 0, 1, 1]; let q = 0; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = r[0] + (r[2] - r[0]) * i / NX, w = r[1] + (r[3] - r[1]) * j / NY, o = p.fn(u * p.img.width, w * p.img.height); v[q++] = o[0] - ox; v[q++] = o[1] - oy; v[q++] = u; v[q++] = w; }
    gl.bindTexture(gl.TEXTURE_2D, texture(p.img)); gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW); gl.uniform1f(U.ph, p.ph ?? 0); gl.uniform1f(U.amt, p.amt ?? 0); gl.uniform1f(U.br, p.br ?? 1); gl.uniform4fv(U.tint, p.tint ?? [0, 0, 0, 0]); gl.drawElements(gl.TRIANGLES, GN, gl.UNSIGNED_SHORT, 0); }
  ctx.save(); ctx.globalAlpha *= alpha; ctx.drawImage(cv, ox, oy); ctx.restore();
}
