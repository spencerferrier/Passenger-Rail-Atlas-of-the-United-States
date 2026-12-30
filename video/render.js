// Renders the video frame by frame: Chromium draws each frame, ffmpeg joins them.
//   node video/render.js              full size, both formats
//   node video/render.js --preview    half size, both formats
//   node video/render.js --format vertical
//   node video/render.js --stills 2,13,20   PNG stills at those seconds
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), { spawn } = require('child_process'), { once } = require('events');
const { chromium } = require('playwright');
const box = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'config.js'), 'utf8'), box); const C = box.window.CONFIG;
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, has = k => process.argv.includes('--' + k);
const out = path.resolve(arg('out', path.join(__dirname, 'out'))), scale = has('preview') ? .5 : 1, formats = arg('format') ? [arg('format')] : Object.keys(C.formats);
const page = 'file://' + path.join(__dirname, 'index.html') + '#render';

async function worker(format) {
  // --disable-gpu keeps drawing in software, so every run gives the same pixels
  const b = await chromium.launch({ args: ['--disable-gpu', '--force-color-profile=srgb', '--font-render-hinting=none'] }), p = await b.newPage();
  p.on('pageerror', e => { console.error(e.message); process.exit(1); });
  await p.goto(page); await p.evaluate(async ([f, s]) => { await fontsReady(); window.S = makeScene(document.getElementById('c'), f, s); }, [format, scale]);
  return { b, frame: async t => Buffer.from(await p.evaluate(t => { S.draw(t); return document.getElementById('c').toDataURL('image/png').slice(22); }, t), 'base64') };
}

function script() {   // the voiceover text always matches config.js
  const mark = s => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, '0')}${s % 1 ? '.' + Math.round(s % 1 * 10) : ''}`, floor = Math.floor;
  const S = C.scenes.filter(s => s.say), n = s => s.split(/\s+/).length;
  fs.writeFileSync(path.join(__dirname, 'voiceover.md'), `# Voiceover\n\nMade from \`config.js\`. ${S.reduce((a, s) => a + n(s.say), 0)} words in ${C.length} seconds.\n\n| Time | Seconds | Words | Line |\n|---|---|---|---|\n${S.map(s => `| ${mark(s.from)} to ${mark(s.sayTo || s.to)} | ${(s.sayTo || s.to) - s.from} | ${n(s.say)} | ${s.say} |`).join('\n')}\n\nSave the recording as \`${C.audio}\` in this folder and render again.\n`);
}

async function video(format) {
  const [w, h] = C.formats[format], total = Math.round(C.length * C.fps), file = path.join(out, `rail-atlas-${format}-${w * scale}x${h * scale}${has('preview') ? '-preview' : ''}.mp4`);
  const audio = path.join(__dirname, C.audio), sound = C.audio && fs.existsSync(audio), n = Math.max(1, Math.min(+arg('workers', os.cpus().length), 8)), W = await Promise.all([...Array(n)].map(() => worker(format)));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(C.fps), '-c:v', 'png', '-i', '-', ...(sound ? ['-i', audio] : []), '-map', '0:v', ...(sound ? ['-map', '1:a', '-af', 'apad', '-c:a', 'aac', '-b:a', '192k'] : []),
    '-t', String(C.length), '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'medium', '-crf', has('preview') ? '23' : '18', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-threads', '4',
    '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:v', '+bitexact', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] }), done = once(ff, 'close');
  const start = Date.now(), ready = new Map(); let next = 0, wrote = 0;
  const pump = async () => { while (ready.has(wrote)) { const f = ready.get(wrote); ready.delete(wrote); wrote++; if (wrote % 300 === 0) console.log(`${format}: ${wrote} of ${total} frames, ${Math.round((Date.now() - start) / 1000)} s`); if (!ff.stdin.write(f)) await once(ff.stdin, 'drain'); } };
  let chain = Promise.resolve();
  await Promise.all(W.map(async k => { while (next < total) { const i = next++; ready.set(i, await k.frame(i / C.fps)); await (chain = chain.then(pump)); } await k.b.close(); }));
  await chain; ff.stdin.end(); const [code] = await done; if (code) throw new Error('ffmpeg failed'); console.log(`${file}${sound ? '' : ' (silent: no ' + C.audio + ')'}`);
}

(async () => {
  fs.mkdirSync(out, { recursive: true }); script();
  for (const f of formats) {
    if (has('stills')) { const k = await worker(f); for (const t of arg('stills').split(',')) fs.writeFileSync(path.join(out, `still-${f}-${t}.png`), await k.frame(+t)); await k.b.close(); }
    else await video(f);
  }
})().catch(e => { console.error(e); process.exit(1); });
