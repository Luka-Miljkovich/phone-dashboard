// Turns the hourly forecast into four 3-hour blocks.
// Codes 0 to 2 only mean "not overcast", so more than half cloud still counts as cloudy.
const mostlyCloudy = (code, cover) => code < 3 && cover > 50;
const kindOf = (code, day = 1, cover = 0) => code >= 95 ? 'storm' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow'
  : code >= 51 ? 'rain' : code >= 45 ? 'fog' : code === 3 || mostlyCloudy(code, cover) ? 'cloud' : code === 2 ? (day ? 'partly' : 'cloud') : day ? 'sun' : 'moon';

function outlook(w) {
  const h = w.hourly, hour = i => h.time[i].slice(11, 16);
  const now = h.time.findIndex(t => t.slice(0, 13) === w.current.time.slice(0, 13));
  if (now < 0) throw new Error('Forecast does not cover now');
  return [0, 3, 6, 9].map(o => now + o).filter(i => i + 3 <= h.time.length).map(i => {
    const code = Math.max(...h.weather_code.slice(i, i + 3)); // a higher code is worse weather
    const rain = Math.max(...h.precipitation_probability.slice(i, i + 3));
    let kind = kindOf(code, h.is_day[i]);
    if (rain < 20 && ['rain', 'snow', 'storm'].includes(kind)) kind = 'cloud'; // the two sources can disagree
    if (rain >= 50 && !['rain', 'snow', 'storm'].includes(kind)) kind = 'rain';
    return {time: i === now ? 'Now' : hour(i), kind, temp: Math.round(h.temperature_2m[i]), rain};
  });
}

const cloud = ['............', '....wwww....', '..wwwwwwww..', '.wwwwwwwwww.', '.wwwwwwwwww.', '..gggggggg..'];
const ICONS = {
  sun: ['.....yy.....', '.y...yy...y.', '..y......y..', '....yyyy....', '...yyyyyy...', 'yy.yyyyyy.yy', 'yy.yyyyyy.yy', '...yyyyyy...', '....yyyy....', '..y......y..', '.y...yy...y.', '.....yy.....'],
  moon: ['............', '.....www....', '.......www..', '........www.', '........www.', '........www.', '.......wwww.', '.w....wwwww.', '.wwwwwwwww..', '..wwwwwwww..', '....wwww....', '............'],
  partly: ['.......y....', '...y.......y', '.....yyyy...', '....yyyyyy..', '....yyyyyy.y', '...wwwwyyy..', '.wwwwwwwwy..', 'wwwwwwwwwww.', 'wwwwwwwwwww.', '.ggggggggg..', '............', '............'],
  cloud: ['............', '............', ...cloud, '............', '............', '............', '............'],
  rain: [...cloud, '............', '..b..b..b...', '..b..b..b...', '............', '...b..b..b..', '...b..b..b..'],
  snow: [...cloud, '............', '..w...w...w.', '............', '....w...w...', '............', '..w...w...w.'],
  storm: [...cloud, '.....yyy....', '....yyy.....', '...yyyyy....', '.....yy.....', '....yy......', '....y.......'],
  fog: ['............', '............', '.wwwwwwww...', '............', '...wwwwwwww.', '............', '.gggggggg...', '............', '...gggggggg.', '............', '............', '............'],
};
const ICON_NAMES = {sun: 'Sunny', moon: 'Clear', partly: 'Partly cloudy', cloud: 'Cloudy', rain: 'Rain', snow: 'Snow', storm: 'Storm', fog: 'Fog'};

function weatherIcon(kind) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = 12;
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', ICON_NAMES[kind]);
  ICONS[kind].forEach((row, j) => [...row].forEach((p, i) => {
    if (p === '.') return;
    x.fillStyle = {y: '#e8a33d', w: '#d9d3c7', g: '#8d867a', b: '#6fa8dc'}[p];
    x.fillRect(i, j, 1, 1);
  }));
  return c;
}

if (typeof module !== 'undefined') module.exports = {outlook, kindOf, mostlyCloudy, ICONS};
