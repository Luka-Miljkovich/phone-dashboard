const RAISES = 5;
let stream = null, active = null; // active: the current camera run, null when stopped
let cheering = false, hop = 0, frame = 0; // Ajk hops for every raise, and keeps hopping once it is done

const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const savedStreak = () => JSON.parse(localStorage.getItem('streak')) || {days: 0, last: 0};
const streakDays = () => { const s = savedStreak(); return s.last >= lastWorkday(today()) ? s.days : 0; };
const streakText = days => days ? `${days}-day streak` : '';

setInterval(() => {
  if ($('ring').hidden || document.hidden) return;
  frame++;
  if (hop) hop--; else if (cheering) hop = 8;
  const ctx = $('coach').getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 48, 46);
  drawDog(ctx, 0, 10 - Math.round(Math.sin(hop / 8 * Math.PI) * 9), true, hop ? 'bark' : 'sit', frame, false);
}, 100);

function showRing(on) {
  if (cheering || on === !$('ring').hidden) return;
  $('ring').hidden = !on;
  Android.bright(on); // the white screen is the only light in a dark room
  stopCamera();
  if (on && !document.hidden) startCamera();
}

function stopCamera() {
  active = null;
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null;
}

function finish(raised) {
  stopCamera();
  Android.stopAlarm();
  if (!raised) $('ring').hidden = true;
  else cheering = true;
  try {
    localStorage.setItem('streak', JSON.stringify(nextStreak(savedStreak(), today(), raised)));
    $('hint').textContent = streakText(streakDays());
  } catch (e) { console.error('Streak not saved: ' + e); }
  if (!raised) return Android.bright(false);
  $('ringTitle').textContent = 'Done. Good job!';
  $('count').hidden = true;
  setTimeout(() => { cheering = false; showRing(false); }, 5000);
}

// The camera or detection is broken, so offer the stop button at once.
function cameraFailed(e) {
  console.error('Camera check failed: ' + e);
  stopCamera();
  $('count').hidden = true;
  $('ringTitle').textContent = 'Camera not working';
  $('hint').textContent = 'You can stop the alarm without moving this time.';
  $('stop').hidden = $('retry').hidden = false;
}

const within = (ms, what, promise) => Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error(what + ' timed out')), ms))]);

async function loadPose() {
  const {PoseLandmarker} = await import('./pose/vision_bundle.mjs');
  const files = {wasmLoaderPath: '/pose/vision_wasm_internal.js', wasmBinaryPath: '/pose/vision_wasm_internal.wasm'};
  const load = delegate => PoseLandmarker.createFromOptions(files, {baseOptions: {modelAssetPath: '/pose/pose.task', delegate}, runningMode: 'VIDEO', numPoses: 1});
  return load('GPU').catch(() => load('CPU'));
}

async function startCamera() {
  stopCamera();
  const run = active = {};
  $('ringTitle').textContent = `Raise both arms over your head ${RAISES} times`;
  $('hint').textContent = 'Starting camera';
  $('count').textContent = RAISES;
  $('count').hidden = false;
  $('stop').hidden = $('retry').hidden = true;
  let pose;
  try {
    const video = $('video'); // never shown
    const camera = await within(20000, 'Camera', navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: 'user', width: 640, height: 480}}));
    if (active !== run) return camera.getTracks().forEach(t => t.stop());
    video.srcObject = stream = camera;
    await within(10000, 'Video', video.play());
    pose = await within(40000, 'Pose model', loadPose());
    const count = raiseCounter();
    let lastFrame = -1, lastNew = performance.now(), lastRaise = lastNew;
    while (active === run) {
      await new Promise(r => setTimeout(r, 15));
      if (active !== run) return;
      if (video.currentTime === lastFrame) {
        if (performance.now() - lastNew > 15000) throw new Error('No camera picture');
        continue;
      }
      lastFrame = video.currentTime;
      lastNew = performance.now();
      const seen = count(pose.detectForVideo(video, lastNew).landmarks[0]);
      if ($('count').textContent != RAISES - seen.count) { hop = 8; lastRaise = lastNew; }
      $('count').textContent = RAISES - seen.count;
      const offerStop = stuck(lastNew, lastRaise);
      $('stop').hidden = !offerStop;
      $('count').hidden = offerStop; // both do not fit on the screen
      $('hint').textContent = offerStop ? 'Three minutes without a raise. Try more light, or stop the alarm here.' : seen.visible ? (seen.count ? 'Ajk says keep going!' : 'I can see you.') : 'Looking for you. Stand in front of the phone.';
      if (seen.count >= RAISES) finish(true);
    }
  } catch (e) {
    if (active === run) cameraFailed(e);
  } finally {
    if (pose) pose.close();
  }
}

// Android takes the camera away while the dashboard is not on screen, so start again on return.
document.addEventListener('visibilitychange', () => {
  if ($('ring').hidden || cheering) return;
  if (document.hidden) stopCamera(); else startCamera();
});
