// Render the film, or a part of it, straight to H.264.
//   node render.mjs <work folder> <out.mp4> [--from 0] [--to 55] [--fps 60] [--jobs 4] [--crf 17] [--preset medium] [--w 2560] [--glass]
// The range is split over several browsers; the parts are encoded with the same settings and joined without re-encoding.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn, execFileSync } from 'child_process'; import { serve } from './serve.mjs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'); const [work, out, ...r] = process.argv.slice(2), opt = (k, d) => { const i = r.indexOf('--' + k); return i < 0 ? d : r[i + 1]; };
const fps = +opt('fps', 60), F0 = Math.round(+opt('from', 0) * fps), F1 = Math.round(+opt('to', 55) * fps), jobs = +opt('jobs', 4), crf = opt('crf', '17'), preset = opt('preset', 'medium'), w = +opt('w', 2560), q = +opt('q', 1), t0 = Date.now();
const s = await serve(work), dir = fs.mkdtempSync(path.join(path.dirname(path.resolve(out)), 'parts-')), done = new Array(jobs).fill(0);
// cut points: weights follow the drawing cost per second, so all browsers finish at about the same time
const cost = T => (T < 4 ? 1.1 : T < 16 ? 2 : T < 23.5 ? 1.3 : T < 50 ? 1 : 1), sum = []; let acc = 0; for (let f = F0; f < F1; f++) { acc += cost(f / fps); sum.push(acc); }
const cut = [F0]; for (let j = 1; j < jobs; j++) { let f = F0 + sum.findIndex(v => v >= acc * j / jobs); cut.push(f); } cut.push(F1);
async function part(j) {
  const [a, b] = [cut[j], cut[j + 1]], file = path.join(dir, `p${j}.mp4`);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${w}:-2:flags=lanczos:in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-c:v', 'libx264', '-preset', preset, '-crf', crf, '-profile:v', 'high', '-threads', '2', '-g', String(fps * 2), '-x264-params', 'open-gop=0', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-video_track_timescale', '15360', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const end = new Promise((ok, no) => ff.on('close', c => (c ? no(new Error('ffmpeg ' + c)) : ok())));
  const srv = http.createServer((rq, rs) => { rs.setHeader('access-control-allow-origin', '*'); rs.setHeader('access-control-allow-headers', '*'); if (rq.method === 'OPTIONS') return rs.end(); const c = []; rq.on('data', d => c.push(d)); rq.on('end', () => { const go = () => rs.end('ok'); ff.stdin.write(Buffer.concat(c)) ? go() : ff.stdin.once('drain', go); }); }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await br.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => { console.error('page error', e.message); process.exit(1); });
  await p.goto(s.url); await p.waitForFunction(() => window.film?.ready || document.title.startsWith('ERR'), null, { timeout: 60000 });
  if (r.includes('--glass')) await p.evaluate(() => film.glass()); if (r.includes('--clean')) await p.evaluate(() => film.clean()); if (r.includes('--putih')) await p.evaluate(() => film.bubble('putih'));
  for (let f = a; f < b; f += 12) { await p.evaluate(async ([f, n, fps, url, q]) => { for (let i = f; i < n; i++) { const T = i / fps; if (T > 22.9 && T < 50.6) await film.prepare(T, .1); film.draw(T); const bl = await new Promise(r => film.canvas.toBlob(r, 'image/jpeg', q)); await fetch(url, { method: 'POST', body: bl }); } }, [f, Math.min(b, f + 12), fps, `http://127.0.0.1:${srv.address().port}/`, q]); done[j] = Math.min(b, f + 12) - a; }
  ff.stdin.end(); await end; await br.close(); srv.close(); return file;
}
const tick = setInterval(() => console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s  ${done.reduce((a, b) => a + b, 0)}/${F1 - F0} frames`), 30000);
const files = await Promise.all(Array.from({ length: jobs }, (_, j) => part(j))); clearInterval(tick);
fs.writeFileSync(path.join(dir, 'list.txt'), files.map(f => `file '${f}'`).join('\n')); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', out]); fs.rmSync(dir, { recursive: true }); s.close();
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s  ${F1 - F0} frames  ${(fs.statSync(out).size / 1e6).toFixed(1)} MB  ${out}`);
