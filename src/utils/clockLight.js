// description: Turns a moment into the CSS variables that draw the clock. Pure function: same moment, same image. The astronomy comes from natural-time-js.
import { hourWall } from '@/utils/hourWall';
import { hexToRgb, interpolateNumber, mixHexColors, smoothstep } from '@/utils/color';

const RADIANS = Math.PI / 180;

// Colours by sun elevation, in degrees. Green always stays the middle channel: that is what keeps violet out of the twilights.
const SUN_DISC = [[-12, '#C99F2F'], [-6, '#D99A35'], [-1, '#FF9838'], [2, '#FFB52E'], [10, '#FFD21F']];
const DIAL_FACE = [[-18, '#D5CFC2'], [-12, '#D8D2C6'], [-6, '#E1DBCF'], [0, '#F3ECE1'], [5, '#FBF7EF'], [14, '#FDFCF9']]; // the same paper, in less light
const MOON_SHADE = [[-8, '#36434F'], [2, '#4E687F']]; // never the blue of the night ring, on which it rests
const SHADE = [[-5, '#0B1020'], [-1, '#3A2616'], [14, '#3E2C18'], [40, '#34291C']]; // of the shadows on the wall and on the plate: warm, as on the home page
const HORIZON = 0.9; // edge of the plate, for a ring of radius 1

function ramp(stops, value) {
  if (value <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [from, a] = stops[i - 1], [to, b] = stops[i];
    if (value <= to) {
      const amount = (value - from) / (to - from);
      return typeof a === 'string' ? mixHexColors(a, b, amount) : interpolateNumber(a, b, amount);
    }
  }
  return stops[stops.length - 1][1];
}

// natural-time-js stops counting at the horizon; twilight comes from its events, -12 being its night.
export function sunElevation({ naturalDate, sun }) {
  const time = naturalDate.time;
  const polarNight = sun.sunrise === sun.sunset;
  const horizon = polarNight ? sun.highestAltitude : 0;
  if (!polarNight && time >= sun.sunrise && time <= sun.sunset) return sun.altitude;
  const evening = time > sun.sunset;
  const edge = evening ? sun.sunset : sun.sunrise;
  const night = evening ? sun.nightStart : sun.nightEnd;
  const since = Math.abs(time - edge), twilight = Math.abs(night - edge);
  if (since < twilight) return interpolateNumber(horizon, -12, since / twilight);
  return Math.max(-18, -12 - (since - twilight) * 0.3);
}

/** @param {boolean} hasMoon false when the moon is not shown */
export function clockVariables(context, hasMoon = true) {
  const { naturalDate, sun, moon, mustaches, hemisphere } = context;
  const { time, longitude } = naturalDate;
  const elevation = sunElevation(context);
  const moonAngle = time - moon.phase;
  const moonUp = hasMoon ? smoothstep(0, 8, moon.altitude) : 0;
  const moonFullness = (1 - Math.cos(moon.phase * RADIANS)) / 2;

  // Only the sun casts a shadow: it keeps growing while it fades out with the dusk. The moon's was tried: a smudge along the hand.
  const away = [Math.sin(time * RADIANS) * hemisphere, -Math.cos(time * RADIANS)];
  const length = ramp([[-6, 2.5], [2, 1.75], [15, 1.15], [50, 0.75]], elevation);
  const cast = smoothstep(-6, 0.5, elevation);
  // The engraving is lit by the sun too, but from above at night: lit from under the horizon, holes are read as bumps.
  const sunlit = smoothstep(-9, 0, elevation);
  const lean = [away[0] * sunlit, interpolateNumber(1, away[1], sunlit)];

  const { inks } = hourWall(elevation);
  const variables = {
    hemisphere, time, moustache: mustaches.averageMustacheAngle,
    'ntz-angle': time - longitude,
    'moon-angle': moonAngle, 'moon-phase': moon.phase,
    sunrise: sun.sunrise, sunset: sun.sunset,
    'event-width': sun.sunrise % 180 === 0 ? 0 : 3, // no gold mark where the sun neither rises nor sets

    // The edge of the plate is the horizon: a body at 0 is cut in half by it, the sun right on its gold mark.
    // Under the horizon both wait on the edge, so that they can always be found: the sun a little further in, dimmed but still yellow.
    'sun-orbit': HORIZON + (elevation > 0 ? elevation * 0.0055 : ramp([[-12, -0.05], [0, 0]], elevation)),
    'moon-orbit': HORIZON + moon.altitude * 0.0055,
    'moon-halo': (0.4 + 0.6 * moonFullness) * (0.7 + 0.3 * moonUp) * ramp([[-8, 0.62], [2, 0.45]], elevation),

    shade: hexToRgb(ramp(SHADE, elevation)).map(Math.round).join(' '),
    'shadow-x': away[0] * length, 'shadow-y': away[1] * length,
    'lean-x': lean[0], 'lean-y': lean[1],
    'shadow-opacity': cast * ramp([[-6, 0.45], [0, 0.42], [14, 0.32]], elevation),
    'wall-shadow': cast * ramp([[-6, 0.55], [0, 0.46], [14, 0.4]], elevation), // of the whole clock, plainer than what the plate and the hand cast

    'dial-face': ramp(DIAL_FACE, elevation),
    'dial-lip': ramp([[-10, 0.3], [2, 0.95]], elevation),
    'sun-color': ramp(SUN_DISC, elevation),
    'moon-shade': ramp(MOON_SHADE, elevation),

    'ink-top': inks.top, 'ink-bottom': inks.bottom,
    'sun-glow-opacity': ramp([[-9, 0], [-3, 0.55], [1, 0.95], [12, 0.75]], elevation),
  };
  return Object.fromEntries(Object.entries(variables).map(([name, value]) => [`--${name}`, typeof value === 'number' ? Number(value.toFixed(4)) : value]));
}
