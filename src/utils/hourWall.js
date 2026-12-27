// description: How much of each ground of the wall is seen for a height of the sun (HourWall.vue), and what it makes for the words written on it: the colour of the wall there, and the ink.
import { hexToRgb, interpolateNumber, mixHexColors, smoothstep } from '@/utils/color';

export const DARK_INK = '#1A1917';
const LIGHT_INK = '#F2EFE6';

// Each ground at the top, in the middle and at the bottom, from the night to the day
const GROUNDS = {
  clock: { blue: ['#162436', '#1B2C40', '#162436'], night: ['#111822', '#171F2A', '#111822'], dusk: ['#456272', '#8E8D83', '#D3966A'], low: ['#DDD0B8', '#EBCBA0', '#EFBC88'], day: ['#EFE9DD', '#F4EFE4', '#EFE9DD'] },
  moons: { blue: ['#14303E', '#193947', '#14303E'], night: ['#111822', '#171F2A', '#111822'], dusk: ['#275467', '#40819A', '#7DBAC5'], low: ['#6AB0C0', '#83C6D2', '#A2D5DA'], day: ['#97D6E0', '#87CBD9', '#7CC5D4'] },
};

const luminance = color => hexToRgb(color)
  .map(channel => channel / 255)
  .map(channel => channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  .reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
// On the blues of the twilight the light ink reads better than its figure says: the dark one waits until it is clearly ahead.
const inkOn = color => contrast(luminance(DARK_INK), luminance(color)) > 1.25 * contrast(luminance(LIGHT_INK), luminance(color)) ? DARK_INK : LIGHT_INK;

/**
 * The light on the plate of the 13 moons, in the terms of LAMP (spiralPlate.js). The shadows go once around the buttons in a day, as the hand of
 * the clock around its dial: down at noon, up in the middle of the night. They keep their length, only their side changes.
 * In steps: each one is painted again.
 */
export function plateLight(elevation, time, hemisphere) {
  const step = (value, size) => Math.round(value / size) * size, day = step(smoothstep(-8, 2, elevation), 0.05);
  const turn = step(time, 3) * Math.PI / 180, x = Math.sin(turn) * hemisphere, y = -Math.cos(turn);
  return { x, y, strong: 0.75 + 0.25 * day, lip: 0.16 + 0.84 * day, night: 1 - day };
}

/** @param {number} elevation of the sun, in degrees @param {'clock'|'moons'} tones */
export function hourWall(elevation, tones = 'clock') {
  const height = Math.sin(elevation * Math.PI / 180); // as on the first screen (SunScene.vue), with its figures
  const day = smoothstep(0.02, 0.42, height);
  const light = {
    night: 1 - smoothstep(-15, -9, elevation), // the blue hour, then the night
    dusk: smoothstep(-0.2, -0.07, height), low: smoothstep(-0.07, 0.06, height),
    day: tones === 'moons' ? smoothstep(0.02, 0.2, height) : day,
    lamp: 0.85 * interpolateNumber(0.55, 1, day) * smoothstep(-0.1, 0.04, height),
    ember: 0.9 * smoothstep(-0.25, -0.1, height) * (1 - smoothstep(-0.04, 0.16, height)),
  };
  const grounds = GROUNDS[tones];
  const [top, middle, bottom] = [0, 1, 2].map(i => ['night', 'dusk', 'low', 'day'].reduce((color, name) => mixHexColors(color, grounds[name][i], light[name]), grounds.blue[i]));
  return { light, top, middle, bottom, inks: { top: inkOn(top), middle: inkOn(middle), bottom: inkOn(bottom) } };
}
