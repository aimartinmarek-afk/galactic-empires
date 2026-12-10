// Syntetizovaný zvuk (WebAudio): střelba, exploze, hlasy ras, ambient a dynamická bojová hudba.
let ctx = null, master, musicGain, sfxGain, noiseBuf; const A = { vol: +(localStorage.getItem('ge_vol') ?? .6), mus: +(localStorage.getItem('ge_mus') ?? .35), battle: 0, last: {} };
export const Audio = A;
A.init = function () {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = A.vol; master.connect(ctx.destination);
  sfxGain = ctx.createGain(); sfxGain.connect(master); musicGain = ctx.createGain(); musicGain.gain.value = A.mus; musicGain.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  startMusic();
};
A.setVol = v => { A.vol = v; localStorage.setItem('ge_vol', v); if (master) master.gain.value = v; };
A.setMus = v => { A.mus = v; localStorage.setItem('ge_mus', v); if (musicGain) musicGain.gain.value = v; };
function env(g, t0, a, d, v = 1) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); }
function tone(type, f0, f1, dur, vol, delay = 0, dest) { const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); env(g, t, .005, dur, vol); o.connect(g); g.connect(dest || sfxGain); o.start(t); o.stop(t + dur + .05); }
function noise(dur, vol, f, q = 1, delay = 0, type = 'lowpass') { const t = ctx.currentTime + delay, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; fl.type = type; fl.frequency.value = f; fl.Q.value = q; env(g, t, .004, dur, vol); s.connect(fl); fl.connect(g); g.connect(sfxGain); s.start(t, Math.random()); s.stop(t + dur + .05); }
function throttle(k, ms) { const n = performance.now(); if (A.last[k] && n - A.last[k] < ms) return false; A.last[k] = n; return true; }
A.fx = function (name, race, size = 1) {
  if (!ctx || !throttle(name + race, 45)) return;
  switch (name) {
    case 'tracer': case 'pbolt': case 'spine': case 'claw': if (race === 'krys') { tone('sine', 1500, 700, .1, .07); } else if (race === 'terran') { tone('square', 900, 240, .07, .08); noise(.05, .06, 3000, 1, 0, 'highpass'); } else if (race === 'mek') tone('sawtooth', 1400, 500, .09, .06); else { noise(.08, .1, 1200, 3, 0, 'bandpass'); tone('triangle', 300, 120, .08, .06); } break;
    case 'rocket': case 'torpedo': noise(.25, .12, 700, 1); tone('sawtooth', 200, 90, .25, .06); break;
    case 'shell': case 'arc': case 'siege': tone('sine', 140, 40, .3, .35); noise(.18, .18, 500); break;
    case 'laser': case 'laserG': case 'beam': tone('sawtooth', 1800, 300, .12, .05); break;
    case 'plasma': case 'plasmaS': case 'plasmaArc': tone('sine', 500, 120, .22, .13); tone('triangle', 900, 200, .15, .05); break;
    case 'acid': case 'bile': case 'acidS': case 'sporeT': noise(.2, .12, 900, 6, 0, 'bandpass'); tone('sine', 220, 90, .18, .09); break;
    case 'flame': noise(.14, .14, 1800, .5, 0, 'highpass'); break;
    case 'sniper': tone('square', 1200, 90, .18, .12); noise(.1, .12, 2000, 1, 0, 'highpass'); break;
    case 'orbital': case 'ion': case 'sporeO': tone('sawtooth', 90, 30, .9, .3); noise(.6, .2, 300); break;
    case 'boom': tone('sine', 110 / Math.sqrt(size), 30, .5 + size * .15, Math.min(.6, .25 + size * .08)); noise(.4 + size * .12, Math.min(.5, .2 + size * .06), 900 / Math.sqrt(size)); break;
    case 'hit': noise(.07, .06, 1500, 2); break;
    case 'build': tone('square', 330, 440, .1, .06); tone('square', 440, 660, .1, .06, .1); break;
    case 'done': tone('triangle', 520, 520, .12, .1); tone('triangle', 780, 780, .2, .1, .12); break;
    case 'click': tone('square', 700, 500, .04, .05); break;
    case 'alert': tone('sawtooth', 440, 440, .15, .1); tone('sawtooth', 330, 330, .25, .1, .18); break;
    case 'warp': tone('sine', 80, 900, .45, .12); noise(.4, .08, 4000, 1, 0, 'highpass'); break;
    case 'land': tone('sine', 60, 40, 1.2, .2); noise(1.2, .1, 500); break;
    case 'ack': voice(race); break;
  }
};
function voice(race) {
  if (!throttle('ack', 160)) return;
  if (race === 'terran') { tone('square', 520 + Math.random() * 100, 480, .06, .07); tone('square', 640, 600, .07, .07, .07); }
  else if (race === 'mek') { const f = 300 + Math.random() * 200; tone('sawtooth', f, f * 1.5, .07, .06); tone('sawtooth', f * 1.5, f * .7, .09, .06, .08); }
  else if (race === 'krys') { const f = 900 + Math.random() * 300; tone('sine', f, f, .09, .06); tone('sine', f * 1.5, f * 1.5, .14, .05, .06); }
  else { noise(.14, .12, 500 + Math.random() * 300, 5, 0, 'bandpass'); tone('triangle', 180, 90, .14, .08); }
}
// generativní hudba – pomalé pady, při boji rytmus
function startMusic() {
  const scale = [0, 3, 5, 7, 10, 12, 15, 17]; let step = 0;
  const base = 55;
  setInterval(() => {
    if (!ctx || A.mus <= 0 || document.hidden) return;
    const t = ctx.currentTime, root = base * Math.pow(2, ((step >> 3) % 4 === 3 ? 5 : (step >> 3) % 4 === 2 ? 3 : 0) / 12);
    if (step % 8 === 0) { for (const i of [0, 7, 12]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500 + A.battle * 600; o.frequency.value = root * Math.pow(2, i / 12); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + 2.2); g.gain.linearRampToValueAtTime(.0001, t + 6.5); o.connect(f); f.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 7); } }
    if (Math.random() < .35 + A.battle * .4) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = root * 4 * Math.pow(2, scale[(Math.random() * scale.length) | 0] / 12); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 1.2); o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 1.3); }
    if (A.battle > .3 && step % 2 === 0) { const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = 160; g.gain.setValueAtTime(.18 * A.battle, t); g.gain.exponentialRampToValueAtTime(.0001, t + .22); s.connect(f); f.connect(g); g.connect(musicGain); s.start(t, Math.random()); s.stop(t + .3); }
    step++; A.battle = Math.max(0, A.battle - .03);
  }, 750);
}
A.ambient = function (biome) { /* ambient je součástí hudby; biom mění jen filtr – ponecháno jednoduché */ };
