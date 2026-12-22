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

// Days in a row the alarm was stopped by raising arms. A day with a broken camera neither adds to it nor ends it.
function nextStreak({days, last}, today, raised) {
  if (last === today) return {days, last};
  return {days: (last === today - 1 ? days : 0) + (raised ? 1 : 0), last: today};
}

if (typeof module !== 'undefined') module.exports = {raiseCounter, nextStreak};
