// In every weather: only the right tricks, dog and ball stay on screen, and the ball always comes back.
const assert = require('assert');
globalThis.document = {createElement: () => ({getContext: () => ({fillRect() {}})})};
require('../app/assets/dog.js');
const {startScene, SKIES, TRICKS, SCENE} = require('../app/assets/scene.js');
const quiet = () => {};
const canvas = {getContext: () => ({scale: quiet, save: quiet, restore: quiet, translate: quiet, drawImage: quiet, fillRect(x, y, w, h) { if (!Number.isFinite(x + y + w + h)) throw new Error('bad drawing'); }})};
assert.deepEqual(Object.keys(SKIES).sort(), Object.keys(TRICKS).sort());
for (const kind of Object.keys(SKIES)) {
  const scene = startScene(canvas), seen = new Set(); let out = 0, lo = 999, hi = 0;
  scene.setWeather(kind, false);
  for (let i = 0; i < 60000; i++) {
    const s = scene.step(); seen.add(s.mode); lo = Math.min(lo, s.x); hi = Math.max(hi, s.x);
    assert(s.x >= 0 && s.x <= SCENE.w - 48, kind + ' dog off screen');
    if (s.ball != null) { assert(s.ball >= 0 && s.ball <= SCENE.w - 5, kind + ' ball off screen'); assert(++out < 150, 'ball never fetched'); } else out = 0;
  }
  if (kind === 'rain' || kind === 'storm') assert.deepEqual([...seen].sort(), ['inside', 'run'], kind);
  if (kind === 'sun') assert(lo < 10 && hi > SCENE.w - 60, 'uses the whole width');
  if (kind === 'sun') for (const m of ['chase', 'run', 'lie', 'alert']) assert(seen.has(m), m);
  if (kind === 'snow') for (const m of ['admire', 'bark', 'inside', 'chase']) assert(seen.has(m), m);
}
// Growls soon after a limit gets close, also in rain, and never without a high reading.
for (const kind of ['sun', 'rain']) {
  const scene = startScene(canvas), run = n => { let g = 0; for (let i = 0; i < n; i++) g += scene.step().mode === 'growl'; return g; };
  scene.setWeather(kind, false);
  assert.equal(run(9000), 0, kind + ' growled for nothing');
  scene.setUsage(true); assert(run(1500) > 0, kind + ' did not growl');
  scene.setUsage(false); run(200); assert.equal(run(9000), 0, kind + ' kept growling');
}
// Barks at a new word within a minute, also in rain, and goes back to his usual day after it.
for (const kind of ['sun', 'rain', 'snow']) for (let i = 0; i < 50; i++) {
  const scene = startScene(canvas); scene.setWeather(kind, false);
  for (let j = 0; j < 500 + i * 37; j++) scene.step();
  scene.newWord(); let n = 0, s;
  do s = scene.step(); while (!(s.mode === 'alert' && s.x === SCENE.byWord) && ++n < 600);
  assert(n < 600, kind + ' ignored the new word');
  if (kind === 'rain') { for (n = 0; scene.step().mode !== 'inside'; n++) assert(n < 1000, 'stayed out in the rain'); }
}
// Sleeps in his house all night, whatever happens, and comes out in the morning.
for (const kind of Object.keys(SKIES)) for (let i = 0; i < 20; i++) {
  const scene = startScene(canvas); scene.setWeather(kind, false);
  for (let j = 0; j < 500 + i * 37; j++) scene.step();
  scene.setNight(true); let n = 0;
  while (scene.step().mode !== 'inside') assert(++n < 200, kind + ' did not go to bed');
  for (let j = 0; j < 3000; j++) {
    if (j === 500) scene.newWord();
    if (j === 1000) scene.setUsage(true);
    if (j === 1500) scene.setWeather(kind === 'snow' ? 'sun' : 'snow', true);
    assert.equal(scene.step().mode, 'inside', kind + ' left his bed');
  }
  scene.setNight(false);
  for (n = 0; scene.step().mode === 'inside'; n++) assert(n < 1500, 'never woke up');
}
console.log('ok');
