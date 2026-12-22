// A pixel Rottweiler with a cropped tail and a steel chain. scene.js decides what he does.
// Sprites are drawn at twice the scene's resolution: 96 x 72 dots cover 48 x 36 scene pixels.
const DOG = {w: 48, h: 36, ground: 35, mouth: 38};
const C = {body: '#2d2624', dark: '#1b1615', lit: '#4a3f3a', tan: '#b4682f', tanLit: '#d08a4a', line: '#86766b', eye: '#f1ece2', iris: '#8a4b1c',
  nose: '#0c0908', tongue: '#dd6672', ball: '#ff7a1a', shine: '#ffc08a', fx: '#f1ece2', steel: '#a9b2b8', glint: '#ffffff'};

function dogPixels(pose, f, blink, smile) {
  let px = new Map();
  const dot = (x, y, c) => px.set(Math.round(x) + ',' + Math.round(y), c);
  const r = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c); };
  const oval = (cx, cy, rx, ry, c) => {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) dot(x, y, c);
  };
  const poly = (pts, c) => {
    const ys = pts.map(p => p[1]);
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
      const xs = [];
      pts.forEach(([x1, y1], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; if ((y1 <= y) !== (y2 <= y)) xs.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1)); });
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x <= xs[k + 1]; x++) dot(x, y, c);
    }
  };
  // Runs past both given ends until it leaves the neck, so it always reaches edge to edge.
  const chain = (x1, y1, x2, y2) => {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)), steep = Math.abs(y2 - y1) > Math.abs(x2 - x1);
    const at = i => [Math.round(x1 + (x2 - x1) * i / n), Math.round(y1 + (y2 - y1) * i / n)];
    let from = 0, to = n;
    while (from > -8 && px.has(at(from).join())) from--;
    while (to < n + 8 && px.has(at(to).join())) to++;
    for (let i = from; i <= to; i++) {
      const [x, y] = at(i), c = i % 4 ? C.steel : C.glint;
      dot(x, y, c); dot(x + steep, y + !steep, i % 2 ? c : C.dark);
    }
  };
  // Broad flat skull, clear stop, short deep muzzle. Black on top, mahogany on the sides.
  const head = (dx, dy, {open = false, shut = blink, growl = false} = {}) => {
    const o = (x, y, a, b, c) => oval(x + dx, y + dy, a, b, c), q = (x, y, w, h, c) => r(x + dx, y + dy, w, h, c);
    o(61, 15, 12, 10, C.body); q(54, 5, 15, 5, C.body);
    q(70, 12, 11, 10, C.body); q(81, 13, 1, 8, C.body);
    o(66, 20, 6, 5, C.tan); q(70, 16, 10, 7, C.tan); q(72, 16, 7, 2, C.tanLit);
    if (open) { q(70, 22, 9, 2, C.dark); q(71, 23, 8, 2, C.tongue); q(69, 25, 9, 3, C.tan); }
    else if (growl) { // lips pulled back over the teeth, brow down, nose wrinkled
      q(66, 20, 14, 5, C.dark);
      for (let i = 0; i < 6; i++) { q(67 + i * 2, 20, 1, 2, C.eye); q(68 + i * 2, 23, 1, 2, C.eye); }
      q(77, 20, 2, 3, C.eye); q(68, 25, 10, 2, C.tan);
      q(74, 14, 1, 2, C.dark); q(76, 14, 1, 2, C.dark);
    } else if (smile) { // panting: jaw dropped, corner of the mouth pulled up, tongue bobbing
      const out = f % 4 < 2 ? 7 : 5;
      q(69, 21, 11, 3, C.dark); q(67, 20, 3, 2, C.dark); q(65, 18, 2, 3, C.dark); q(64, 17, 1, 2, C.dark);
      q(68, 24, 10, 3, C.tan); q(67, 22, 2, 3, C.tan);
      q(72, 22, 5, out, C.tongue); q(73, 22 + out, 3, 1, C.tongue); q(74, 23, 1, out - 2, '#b94a58');
    } else { q(69, 21, 11, 1, C.dark); q(68, 22, 10, 2, C.tan); }
    q(79, 11, 4, 4, C.nose); q(80, 11, 2, 1, C.lit);
    q(66, 7, 4, 2, C.tan);
    if (shut) q(67, 12, 4, 1, C.line); else { q(67, 10, 3, 3, C.iris); q(68, 10, 2, 2, C.nose); q(69, 10, 1, 1, C.eye); }
    if (growl) { q(65, 8, 3, 2, C.body); q(67, 9, 5, 1, C.dark); q(70, 10, 2, 1, C.dark); }
    q(57, 5, 9, 1, C.lit);
    poly([[52, 5], [61, 5], [62, 9], [57, 18], [53, 15]].map(([x, y]) => [x + dx, y + dy]), C.dark); // folded ear
    q(53, 5, 8, 1, C.lit); q(61, 8, 1, 3, C.lit);
  };
  // Draws something turned nose-up around a point.
  const raised = (draw, cx, cy, angle) => {
    const body = px, cos = Math.cos(angle), sin = Math.sin(angle);
    px = new Map(); draw();
    const flat = px; px = body;
    for (let y = 0; y < 50; y++) for (let x = 40; x < 96; x++) {
      const i = x - cx, j = y - cy, c = flat.get(Math.round(cx + i * cos - j * sin) + ',' + Math.round(cy + i * sin + j * cos));
      if (c) dot(x, y, c);
    }
  };
  const paw = (x, y, c = C.tan) => { r(x, y, 10, 5, c); r(x + 1, y - 1, 7, 1, c); r(x + 6, y + 2, 1, 3, C.dark); r(x + 8, y + 2, 1, 3, C.dark); };

  if (pose === 'sit' || pose === 'scratch') {
    const s = pose === 'scratch', d = s ? 3 : 0;
    r(41, 50, 7, 14, C.dark); paw(41, 65, '#8c5025');
    poly([[12, 56], [20, 42], [33, 26], [56, 26], [60, 40], [58, 54], [50, 62], [40, 69], [16, 69]], C.body);
    oval(52, 40, 10, 14, C.body);
    oval(22, 56, 14, 14, C.body);
    for (let i = 0; i < 9; i++) dot(12 + i, 48 - i, C.lit);
    r(48, 50, 9, 10, C.body); r(48, 57, 8, 9, C.tan); paw(48, 65);
    oval(57, 40, 4, 5, C.tan);
    poly([[33, 32], [40 , 12 + d], [60, 18 + d], [60, 36]], C.body);
    head(s ? -12 : -9, d, {shut: blink || s});
    chain(38, 24 + d, 58, 28 + d);
    if (s) {
      const up = f % 2, kx = up ? 24 : 21, ky = up ? 36 : 40, tx = up ? 38 : 34, ty = up ? 17 : 23;
      const limb = (g, c) => { poly([[14 - g, 60 + g], [kx - 5 - g, ky - 2 - g], [kx + 5 + g, ky - 3 - g], [31 + g, 58 + g]], c); poly([[kx - 5 - g, ky + 4 + g], [tx - 4 - g, ty - g], [tx + 4 + g, ty + 1 - g], [kx + 5 + g, ky + 6 + g]], c); };
      limb(1, C.line); limb(0, C.body);
      oval(tx + 1, ty, 6, 5, C.line); oval(tx + 1, ty, 5, 4, C.tan);
    } else { r(20, 66, 20, 4, C.tan); r(36, 67, 1, 3, C.dark); r(38, 67, 1, 3, C.dark); }
  } else if (pose === 'lie' || pose === 'snooze') {
    const z = pose === 'snooze';
    oval(18, 57, 13, 13, C.body); r(14, 50, 40, 20, C.body); oval(48, 56, 13, 13, C.body);
    r(16, 46, 30, 6, C.body); r(17, 46, 26, 1, C.lit);
    r(22, 66, 18, 4, C.tan); r(36, 67, 1, 3, C.dark);
    r(48, 65, 20, 5, C.body); r(58, 65, 14, 5, C.tan); paw(66, 65);
    oval(60, 57, 3, 5, C.tan);
    if (!z) poly([[34, 56], [40, 28], [58, 34], [61, 56]], C.body);
    head(z ? 0 : -10, z ? 43 : 17, {shut: z || blink});
    if (z) chain(44, 50, 50, 62); else chain(38, 42, 59, 46);
  } else if (pose === 'inside') { // asleep, only the front of him out of the doghouse door
    oval(36, 58, 14, 12, C.body); r(34, 65, 24, 5, C.tan); paw(54, 65);
    head(-16, 42, {shut: true});
    chain(28, 50, 34, 62);
  } else {
    const run = pose === 'run', growl = pose === 'growl', up = growl || pose === 'barkup' || pose === 'lookup', open = (pose === 'bark' || pose === 'barkup') && f % 4 < 2, b = run ? f % 2 * 2 : open ? 1 : 0;
    const [near, far] = run ? [[-9, 9], [-3, 2], [9, -9], [3, -2]][f % 4] : [0, 0];
    const front = (x, d, c, t) => { poly([[x, 42 - b], [x + 9, 42 - b], [x + 8 + d, 58], [x + 1 + d, 58]], c); r(x + d, 56, 8, 10, t); paw(x + d, 65, t); };
    const hind = (x, d, c, t) => { oval(x + 5, 44 - b, 9, 11, c); poly([[x, 48 - b], [x + 11, 48 - b], [x + 6 + d, 59], [x - 1 + d, 59]], c); r(x - 1 + d, 57, 7, 9, t); paw(x - 1 + d, 65, t); };
    hind(24, far, C.dark, '#8c5025'); front(45, -far, C.dark, '#8c5025');
    oval(20, 37 - b, 11, 11, C.body); r(18, 26 - b, 36, 24, C.body); oval(53, 38 - b, 13, 15, C.body); // deep chest
    r(19, 26 - b, 30, 1, C.lit);
    hind(14, near, C.body, C.tan); front(52, -near, C.body, C.tan);
    oval(63, 38 - b, 3, 5, C.tan);
    poly([[42, 30 - b], [51, 10 - b], [70, 18 - b], [66, 40 - b]], C.body); // thick neck
    if (up) raised(() => head(0, 2 - b, {open, growl, shut: blink && !growl}), 57, 22, .45); else head(0, -b, {open});
    chain(47, 23 - b, 67, 28 - b);
  }
  // A light rim keeps him readable against dark skies.
  const rim = [];
  for (const key of px.keys()) {
    const [x, y] = key.split(',').map(Number);
    for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (!px.has(i + ',' + j) && j < 70) rim.push(i + ',' + j);
  }
  rim.forEach(k => px.set(k, pose === 'inside' ? '#3a312e' : C.line)); // softer in the dark doorway
  if (pose === 'bark' && f % 4 < 2) {
    const far = f < 2 ? 0 : 2;
    r(86, 14 - far, 5, 2, C.fx); r(87, 21, 8, 2, C.fx); r(86, 28 + far, 5, 2, C.fx);
  }
  if (pose === 'barkup' && f % 4 < 2) for (let i = 0; i < 6; i++) for (const [x, y] of [[80, 4], [86, 8], [88, 15]]) r(x + i, y - Math.round(i * .7) + (f < 2 ? 0 : 1), 1, 2, C.fx);
  if (pose === 'growl') for (let i = 0; i < 8; i++) for (const [x, y] of [[84, 6], [86, 13]]) r(x + i, y + ((i >> 1) + f) % 2 * 2, 1, 2, C.fx); // rumbling
  return px;
}

const sprites = {};
function drawDog(ctx, x, y, left, pose, f, hasBall) {
  f %= 240;
  const blink = f % 40 > 37, smile = !hasBall && ['sit', 'lie', 'stand', 'run'].includes(pose), key = [pose, f % 8, blink, smile];
  if (!sprites[key]) {
    const c = sprites[key] = document.createElement('canvas'), g = c.getContext('2d');
    c.width = DOG.w * 2; c.height = DOG.h * 2;
    for (const [at, color] of dogPixels(pose, f % 8, blink, smile)) { const [i, j] = at.split(','); g.fillStyle = color; g.fillRect(+i, +j, 1, 1); }
  }
  ctx.save();
  ctx.translate(Math.round(x * 2) / 2 + (left ? DOG.w : 0), y);
  if (left) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprites[key], 0, 0, DOG.w, DOG.h);
  if (hasBall) drawBall(ctx, DOG.mouth, 9);
  ctx.restore();
}

function drawBall(ctx, x, y) {
  ctx.fillStyle = C.ball; ctx.fillRect(x + .5, y, 4, 5); ctx.fillRect(x, y + .5, 5, 4);
  ctx.fillStyle = C.shine; ctx.fillRect(x + 1, y + 1, 1, 1);
}

if (typeof module !== 'undefined') Object.assign(globalThis, {DOG, C, drawDog, drawBall});
