const RAISES = 5;
let stream = null, active = null; // active: the current camera run, null when stopped

function showRing(on) {
  if (on === !$('ring').hidden) return;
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

function finish() { stopCamera(); Android.stopAlarm(); showRing(false); }

// The only way to skip the arm raises: the camera or detection is broken.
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
    let lastFrame = -1, lastNew = performance.now();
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
      $('count').textContent = RAISES - seen.count;
      $('hint').textContent = seen.visible ? 'I can see you.' : 'Looking for you. Stand in front of the phone.';
      if (seen.count >= RAISES) finish();
    }
  } catch (e) {
    if (active === run) cameraFailed(e);
  } finally {
    if (pose) pose.close();
  }
}

// Android takes the camera away while the dashboard is not on screen, so start again on return.
document.addEventListener('visibilitychange', () => {
  if ($('ring').hidden) return;
  if (document.hidden) stopCamera(); else startCamera();
});
$('retry').onclick = startCamera;
$('stop').onclick = finish;
