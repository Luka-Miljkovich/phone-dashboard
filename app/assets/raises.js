// Counts times both hands go from below the shoulders to above the head. Jumping jacks count too.
function armPose(p) {
  const [nose, ls, rs, lw, rw] = [0, 11, 12, 15, 16].map(i => p[i]);
  if ([nose, ls, rs, lw, rw].some(q => !q) || [nose, ls, rs].some(q => q.visibility < .5)) return null;
  // Lowered hands may be out of the picture, raised ones must be seen.
  if (lw.y > ls.y && rw.y > rs.y) return 'down';
  if (lw.y < nose.y && rw.y < nose.y && lw.visibility > .3 && rw.visibility > .3) return 'up';
  return 'between';
}

function raiseCounter() {
  let last = null, same = 0, ready = false, count = 0;
  return landmarks => {
    const pose = landmarks ? armPose(landmarks) : null;
    same = pose === last ? same + 1 : 1;
    last = pose;
    if (same === 2) { // two frames in a row, so one bad frame cannot count
      if (pose === 'down') ready = true;
      else if (pose === 'up' && ready) { count++; ready = false; }
    }
    return {count, visible: pose !== null};
  };
}

// After three minutes without a raise, a dark room or a bad angle must not keep the alarm ringing forever.
const stuck = (now, lastRaise) => now - lastRaise >= 180000;

// Day 0 was a Thursday, so 2 and 3 are the weekend, when the alarm does not ring.
const lastWorkday = day => { do day--; while (day % 7 === 2 || day % 7 === 3); return day; };

// Workdays in a row the alarm was stopped by raising arms. A day ended with the stop button neither adds to it nor ends it.
function nextStreak({days, last}, today, raised) {
  if (last === today) return {days, last};
  return {days: (last >= lastWorkday(today) ? days : 0) + (raised ? 1 : 0), last: today};
}

// Black from midnight until the morning alarm. Without one, or once it has rung, until 6:00 at the latest.
function blackout(now, nextAlarm, rang) {
  const next = new Date(nextAlarm);
  if (nextAlarm && next.toDateString() === now.toDateString() && next.getHours() < 12) return now < next;
  return !rang && now.getHours() < 6;
}

if (typeof module !== 'undefined') module.exports = {raiseCounter, nextStreak, blackout, stuck};
