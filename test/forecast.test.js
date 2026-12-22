const assert = require('assert'), {outlook, kindOf, mostlyCloudy, ICONS} = require('../app/assets/forecast.js');
const make = (hour, rain, code = () => 3) => {
  const n = [...Array(48).keys()], p = x => String(x).padStart(2, '0');
  return {current: {time: `2026-12-22T${p(hour)}:45`}, hourly: {time: n.map(i => `2026-12-${22 + Math.floor(i / 24)}T${p(i % 24)}:00`),
    precipitation_probability: n.map(rain), weather_code: n.map(code), temperature_2m: n.map(() => 9.6), is_day: n.map(i => +(i % 24 > 7 && i % 24 < 17))}};
};
const o = outlook(make(19, i => i === 21 ? 60 : 0, i => i === 21 ? 61 : 0));
assert.deepEqual(o.map(b => [b.time, b.kind, b.rain]), [['Now', 'rain', 60], ['22:00', 'moon', 0], ['01:00', 'moon', 0], ['04:00', 'moon', 0]]);
assert.equal(outlook(make(9, () => 0, () => 61))[1].kind, 'cloud', 'no rain icon at 0%');
for (const [k, rows] of Object.entries(ICONS)) assert(rows.length === 12 && rows.every(r => r.length === 12), k);

assert.equal(outlook(make(9, () => 70, () => 0))[0].kind, 'rain', '70% must not look sunny');
assert.equal(outlook(make(19, () => 0, () => 2))[0].kind, 'cloud', 'no sun icon after dark');
assert.deepEqual([kindOf(2, 1, 50), kindOf(2, 1, 51), kindOf(0, 1, 90), kindOf(61, 1, 100), kindOf(45, 1, 100)], ['partly', 'cloud', 'cloud', 'rain', 'fog'], 'no sun above half cloud');
assert.deepEqual([mostlyCloudy(2, 51), mostlyCloudy(3, 100)], [true, false], 'overcast keeps its own name');
console.log('ok');
