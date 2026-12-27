// description: The sun of the tutorial: noon is at 180° all year, and at each solstice it rises and sets right on the moustaches. The real one runs up to 4° early or late, and never as far on both sides.
import { MustachesRange, NaturalDate, NaturalSunPosition } from 'natural-time-js';

const DEGREE = 240000; // ms

export function evenSun(sun, naturalDate, latitude) {
  const { winterSunrise, winterSunset, summerSunrise, summerSunset, averageMustacheAngle: moustache } = MustachesRange(naturalDate, latitude);
  const longest = summerSunset - summerSunrise, shortest = winterSunset - winterSunrise, day = sun.sunset - sun.sunrise;
  const half = 90 + moustache * (2 * day - longest - shortest) / (longest - shortest);
  const even = [0, 180 - half, 180 + half, 360], real = [0, sun.sunrise, sun.sunset, 360];
  // Its height is that of the real sun at the same point of its way, so that it is on the horizon right as it rises and sets
  const { time, nadir, longitude } = naturalDate, i = time < even[1] ? 0 : time < even[2] ? 1 : 2;
  const way = real[i] + (time - even[i]) / (even[i + 1] - even[i]) * (real[i + 1] - real[i]);
  return { ...sun, ...NaturalSunPosition(new NaturalDate(nadir + way * DEGREE, longitude), latitude), sunrise: even[1], sunset: even[2] };
}
