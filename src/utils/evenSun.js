// description: The sun of the tutorial: noon is at 180° all year, and at each solstice it rises and sets right on the moustaches. The real one runs up to 4° early or late, and never as far on both sides.
import { MustachesRange } from 'natural-time-js';

export function evenSun(sun, naturalDate, latitude) {
  const { winterSunrise, winterSunset, summerSunrise, summerSunset, averageMustacheAngle: moustache } = MustachesRange(naturalDate, latitude);
  const longest = summerSunset - summerSunrise, shortest = winterSunset - winterSunrise, day = sun.sunset - sun.sunrise;
  const half = 90 + moustache * (2 * day - longest - shortest) / (longest - shortest);
  return { ...sun, sunrise: 180 - half, sunset: 180 + half };
}
