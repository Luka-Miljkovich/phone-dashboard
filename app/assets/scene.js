// The background: sky, weather, a field and a doghouse, with the dog living in it. setWeather() picks the scene.
const SCENE = {w: 384, h: 177, field: 148, feet: 169, home: 6, snowman: 205, byAlarm: 122, byWord: 236, byUsage: 212};
const SKIES = { // sky, ground, darker ground, tufts
  sun: ['#23598a', '#3f8a3a', '#347530', '#5fae4e'], moon: ['#0f1a30', '#1d4427', '#183a21', '#2c5c36'],
  partly: ['#345f82', '#3d8038', '#326c2f', '#569a49'], cloud: ['#414d59', '#3a6b38', '#305a2f', '#4d8248'],
  fog: ['#4d565c', '#46664a', '#3b573f', '#587a5b'], rain: ['#2b3743', '#2c5535', '#24482c', '#3b6b45'],
  storm: ['#232836', '#27482f', '#203c27', '#345b3d'], snow: ['#43546a', '#d5dee7', '#bccad7', '#eef3f7'],
};
// What he picks from. Names listed twice come up twice as often.
const PLAY = ['walk', 'walk', 'walk', 'fetch', 'fetch', 'run', 'scratch', 'bark', 'alarm', 'word'];
const TRICKS = {
  sun: PLAY, partly: PLAY, cloud: PLAY,
  fog: ['walk', 'walk', 'walk', 'scratch', 'bark', 'nap', 'alarm', 'word'], moon: ['walk', 'walk', 'snooze', 'nap', 'alarm', 'word'],
  rain: ['nap'], storm: ['nap'], snow: ['snowman', 'snowman', 'walk', 'walk', 'fetch', 'run', 'scratch', 'nap', 'alarm', 'word'],
};
const LENGTH = {scratch: 32, bark: 28, snooze: 300, admire: 50, inside: 400, alert: 60, growl: 70}; // tenths of a second, on average

function startScene(canvas, random = Math.random) {
  const ctx = canvas.getContext('2d'), {w: W, h: H, field, feet, home, snowman, byAlarm, byWord, byUsage} = SCENE;
  ctx.scale(2, 2); // the canvas has twice the dots, for the dog
  const top = feet - DOG.ground, min = 0, max = W - DOG.w;
  let kind = 'cloud', dark = false, f = 0;
  let x = 170, left = false, mode = 'sit', t = 0, last = '', rested = true, pace = 5, usageHigh = false, urgent = '', asleep = false, hold = false, ball = null, goal = x, then = 'sit', laps = 0, len = 60;
  const box = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(a), Math.round(b), w, h); };
  const go = m => { mode = m; t = 0; len = (LENGTH[m] || 0) * (.5 + random() * 1.5); };
  const moveTo = (to, after, speed = 1.5) => { pace = speed; goal = Math.max(min, Math.min(max, to)); then = after; if (goal !== x) left = goal < x; go('run'); };

  const goHome = speed => { if (x === home) { left = false; go('inside'); } else moveTo(home, 'inside', speed); };

  function next() {
    if (asleep) return goHome(3);
    if (urgent) { rested = true; moveTo(urgent === 'growl' ? byUsage : byWord, urgent, 3); return; }
    // After everything he does, he rests for 20 to 50 seconds. In rain he just stays in.
    rested = !rested;
    if (!rested && TRICKS[kind].length > 1) {
      go(['sit', 'lie', 'lie', 'stand'][Math.floor(random() * 4)]);
      len = 200 + random() * 300;
      return;
    }
    const all = usageHigh && TRICKS[kind].length > 1 ? [...TRICKS[kind], 'growl', 'growl', 'growl'] : TRICKS[kind];
    const options = all.filter(m => m !== last), m = options.length ? options[Math.floor(random() * options.length)] : TRICKS[kind][0];
    last = m;
    if (m === 'nap') goHome();
    else if (m === 'walk') moveTo(x > (min + max) / 2 ? random() * 60 : max - random() * 60, 'done');
    else if (m === 'alarm') moveTo(byAlarm, 'alarm');
    else if (m === 'growl') moveTo(byUsage, 'growl', 3);
    else if (m === 'word') moveTo(byWord, 'word');
    else if (m === 'snowman') moveTo(snowman - DOG.w - 2, 'greet');
    else if (m === 'run') { laps = 3; moveTo(x > (min + max) / 2 ? min : max, 'lap', 5); }
    else if (m === 'fetch') { left = x > (min + max) / 2; hold = true; go('ready'); }
    else go(m);
  }

  // Drops what he is doing if that is resting or sleeping, otherwise goes as soon as he is done.
  function hurry(what) {
    if (asleep) return;
    urgent = what;
    if (['sit', 'lie', 'stand', 'snooze', 'inside'].includes(mode)) next();
  }

  function live() {
    t++;
    if (mode === 'ready' && t > 10) {
      hold = false;
      const from = x + (left ? DOG.w - DOG.mouth - 5 : DOG.mouth), to = Math.max(min + 4, Math.min(W - 8, from + (left ? -1 : 1) * (90 + random() * 150)));
      ball = {x: from, y: top + 11, vx: (to - from) / 24, vy: -3.4, n: 24};
      go('watch');
    } else if (mode === 'watch' && t > 5) go('chase');
    else if (mode === 'chase') {
      const to = Math.max(min, Math.min(max, left ? ball.x - DOG.w + DOG.mouth + 5 : ball.x - DOG.mouth)), d = to - x;
      x += Math.sign(d) * Math.min(6, Math.abs(d));
      if (Math.abs(d) < 1 && !ball.n) { ball = null; hold = true; moveTo(40 + random() * 260, 'drop', 5); }
    } else if (mode === 'run') {
      const d = goal - x;
      x += Math.sign(d) * Math.min(pace, Math.abs(d));
      if (Math.abs(d) < 1) {
        if (then === 'drop' || then === 'done') { hold = false; next(); }
        else if (then === 'growl') { left = false; urgent = ''; go('growl'); }
        else if (then === 'alarm' || then === 'word') { left = then === 'word'; if (urgent === then) urgent = ''; go('alert'); }
        else if (then === 'lap') { if (--laps > 0) moveTo(left ? max : min, 'lap', 5); else next(); }
        else if (then === 'greet') { left = false; go(random() < .5 ? 'bark' : 'admire'); }
        else if (urgent) next(); // no nap first
        else { left = false; go(then); }
      }
    } else if (len && t > len) next();
    if (ball && ball.n) {
      ball.n--; ball.x += ball.vx; ball.y += ball.vy; ball.vy += .5;
      if (ball.y > feet - 5 || !ball.n) { ball.y = feet - 5; ball.vy *= -.55; }
    }
  }

  const looks = () => asleep && (kind === 'sun' || kind === 'partly') ? 'moon' : kind; // it can still be light at 20:00

  function sky() {
    const look = looks();
    const [air, ground, shade, tuft] = SKIES[look];
    box(0, 0, W, H, air);
    if (look === 'sun' || look === 'partly') {
      const a = 350, b = 21; // right of "Claude usage", like the moon
      box(a - 6, b - 9, 12, 18, '#f2b544'); box(a - 9, b - 6, 18, 12, '#f2b544'); box(a - 8, b - 8, 16, 16, '#f2b544');
      const o = f % 20 < 10 ? 13 : 14;
      for (const [i, j] of [[0, -1], [0, 1], [-1, 0], [1, 0], [.7, -.7], [-.7, .7], [.7, .7], [-.7, -.7]]) box(a + i * o - 1, b + j * o - 1, 2, 2, '#f2b544');
      if (look === 'partly') { box(a - 8, b - 1, 18, 5, '#c9d3da'); box(a - 15, b + 4, 32, 5, '#c9d3da'); box(a - 20, b + 9, 42, 6, '#c9d3da'); box(a - 17, b + 15, 36, 2, '#9aa8b3'); }
    }
    if (look === 'moon') {
      for (let i = 0; i < 40; i++) if ((f + i * 7) % 60 > 4) box(i * 97 % W, i * 53 % 125, 1, 1, '#8f9bb3');
    }
    const clouds = {partly: 3, cloud: 6, rain: 7, storm: 7, snow: 5, fog: 3}[look] || 0;
    ctx.globalAlpha = look === 'storm' || look === 'rain' ? .1 : .14; // faint, the text sits on top
    for (let i = 0; i < clouds; i++) {
      const a = (i * 71 + f * .12 * (1 + i % 3 * .4)) % (W + 80) - 70, b = 6 + i * 37 % 100;
      box(a + 14, b, 24, 6, '#fff'); box(a + 6, b + 6, 46, 6, '#fff'); box(a, b + 12, 62, 8, '#fff');
    }
    if (look === 'fog') for (let i = 0; i < 7; i++) box((i * 90 + f * .3) % (W + 200) - 200, 20 + i * 22, 200, 6, '#fff');
    ctx.globalAlpha = 1;
    box(0, field, W, H - field, ground);
    for (let i = 0; i < 16; i++) box(i * 53 % W, field + 6 + i * 17 % 24, 18, 2, shade);
    for (let i = 0; i < 60; i++) box(i * 61 % W, field + i * 13 % 30 - 1, 1, look === 'snow' ? 1 : 3, tuft);
    if (look === 'sun') for (let i = 0; i < 12; i++) box(i * 83 % W, field + 4 + i * 11 % 24, 2, 2, i % 2 ? '#f4efe4' : '#f0c64f');
    if (dark && !asleep && look !== 'moon') { ctx.globalAlpha = .45; box(0, 0, W, H, '#050a18'); ctx.globalAlpha = 1; }
    if (look === 'rain' || look === 'storm') {
      ctx.globalAlpha = .4;
      for (let i = 0; i < 80; i++) box((i * 67 + 400 - f * 3 % 384) % W, (i * 41 + f * 11) % H, 1, 5, '#9cc4e4');
      ctx.globalAlpha = 1;
    }
    if (look === 'snow') for (let i = 0; i < 70; i++) box((i * 67 + Math.sin((f + i * 9) / 14) * 5 + W) % W, (i * 41 + f * (1 + i % 3 * .4)) % H, i % 4 ? 1 : 2, i % 4 ? 1 : 2, '#dbe4ec');
    if (look === 'storm' && f % 90 < 3) for (const [a, b, h] of [[123, 88, 14], [119, 101, 12], [115, 112, 16], [111, 127, 18]]) box(a, b, 4, h, '#ffe08a');
  }

  // A crescent right of "Claude usage": a disc minus a smaller one up and to its left.
  function moon() {
    ctx.fillStyle = '#e6e0d2';
    for (let y = -14.25; y < 14.5; y += .5) {
      const w = Math.sqrt(207 - y * y), q = 144 - (y + 2.4) ** 2, start = q > 0 ? Math.max(-w, Math.sqrt(q) - 7.2) : -w;
      const a = Math.round(start * 2) / 2, b = Math.round(w * 2) / 2;
      if (b > a) ctx.fillRect(350 + a, 21 + y - .25, b - a, .5);
    }
  }

  function house() {
    const g = feet, wood = '#8a5a35', plank = '#75492a', roof = '#8f3a32', edge = '#5e2621';
    box(8, g - 28, 44, 28, wood);
    for (let i = 0; i < 3; i++) box(8, g - 21 + i * 7, 44, 1, plank);
    for (let i = 0; i < 14; i++) box(30 - i * 2, g - 42 + i, i * 4 + 1, 1, wood);
    for (let i = 0; i < 16; i++) { box(28 - i * 2, g - 45 + i, 4, 3, roof); box(30 + i * 2, g - 45 + i, 4, 3, roof); }
    box(-4, g - 30, 5, 2, edge); box(60, g - 30, 5, 2, edge);
    box(17, g - 20, 27, 20, '#1c1310'); box(20, g - 23, 21, 3, '#1c1310');
    if (kind === 'snow') for (let i = 0; i < 16; i++) { box(28 - i * 2, g - 47 + i, 4, 2, '#f4f8fb'); box(30 + i * 2, g - 47 + i, 4, 2, '#f4f8fb'); }
  }

  function snowMan() {
    const a = snowman, g = feet, ice = '#f4f8fb', low = '#c3d1de';
    box(a + 2, g - 16, 22, 16, ice); box(a, g - 13, 26, 10, ice); box(a + 2, g - 2, 22, 2, low);
    box(a + 5, g - 28, 16, 12, ice); box(a + 4, g - 26, 18, 8, ice); box(a + 5, g - 17, 16, 1, low);
    box(a + 8, g - 38, 11, 10, ice); box(a + 7, g - 36, 13, 7, ice);
    box(a + 6, g - 40, 15, 2, '#2a2523'); box(a + 9, g - 46, 9, 6, '#2a2523'); box(a + 9, g - 41, 9, 1, '#b3423a');
    box(a + 9, g - 35, 1, 2, '#2a2523'); box(a + 13, g - 35, 1, 2, '#2a2523'); box(a + 4, g - 33, 6, 2, C.ball);
    box(a + 7, g - 28, 13, 2, '#b3423a'); box(a + 9, g - 26, 3, 5, '#b3423a');
    box(a + 12, g - 22, 2, 2, '#2a2523'); box(a + 12, g - 10, 2, 2, '#2a2523');
    box(a - 5, g - 24, 9, 1, '#5b4030'); box(a + 22, g - 24, 9, 1, '#5b4030');
  }

  function dim(by) { ctx.globalAlpha = by; box(0, 0, W, H, '#000'); ctx.globalAlpha = 1; }

  function zzz(a, b) {
    for (let i = 0; i < 3; i++) {
      const p = (f + i * 14) % 42, size = 5 + Math.floor(p / 14), u = Math.round(a + p / 4 + i), v = Math.round(b - p / 2);
      ctx.globalAlpha = 1 - p / 42;
      box(u, v, size, 1, C.eye); box(u, v + size - 1, size, 1, C.eye);
      for (let k = 1; k < size - 1; k++) box(u + size - 1 - k, v + k, 1, 1, C.eye);
    }
    ctx.globalAlpha = 1;
  }

  return {
    setWeather(k, night) {
      dark = night;
      if (k === kind) return;
      kind = k; last = ''; ball = null; hold = false;
      rested = false;
      if (k === 'rain' || k === 'storm') goHome(5); else next();
    },
    // Close to a Claude limit he goes straight over to the usage panel, and keeps coming back to it.
    setUsage(high) {
      if (high && !usageHigh) hurry('growl');
      if (!high && urgent === 'growl') urgent = '';
      usageHigh = high;
    },
    // At night he runs home and sleeps until morning, whatever happens.
    setNight(on) {
      if (on === asleep) return;
      asleep = on; urgent = ''; ball = null; hold = false; rested = false;
      next();
    },
    newWord() { if (!urgent) hurry('word'); },
    step() {
      f++;
      live();
      sky(); house();
      if (kind === 'snow') snowMan();
      if (asleep) dim(.6);
      if (looks() === 'moon') moon();
      if (mode === 'inside') { drawDog(ctx, 9, top, false, 'inside', f, false); zzz(46, feet - 18); }
      else {
        const pose = {run: 'run', chase: 'run', ready: 'stand', watch: 'stand', admire: 'sit', alert: t % 24 < 10 ? 'barkup' : 'lookup'}[mode] || mode;
        drawDog(ctx, x + (mode === 'growl' && t % 4 < 2 ? .5 : 0), top, left, pose, mode === 'run' && pace < 5 ? t >> 1 : t, hold);
        if (mode === 'snooze') zzz(x + (left ? 6 : 34), feet - 18);
      }
      if (ball) drawBall(ctx, Math.round(ball.x), Math.round(ball.y));
      if (asleep) dim(.4); // the scenery twice, so he and the moon stay a little brighter
      return {mode, x, ball: ball && ball.x, hold};
    },
  };
}

if (typeof module !== 'undefined') module.exports = {startScene, SKIES, TRICKS, SCENE};
