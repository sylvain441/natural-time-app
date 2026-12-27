// description: The score of the tutorial: its words, and what moves when. The file to edit to change what is told. Drawn by TutorialHeroLab.vue.
//
// play(s, t) receives the scene as the previous step left it and moves it to millisecond t. Nothing else keeps state, so any
// instant can be drawn alone: that is what lets the same tutorial be clicked on a page, embedded in an app or filmed image by image.
// It returns the moment when everything has settled.
//
// Angles are Natural Time angles, 0 at the bottom, 180 at the top, and only ever grow: time does not go backwards.
// Text: **bold** is a highlighter stroke, *italic* an underline, \n a line break, \u00a0 a space where the line is not cut. In French only while it is on trial.
import { smoothstep } from '@/utils/color';

const clamp = value => Math.min(1, Math.max(0, value));
const seg = (t, from, to) => smoothstep(from, to, t);
const out = (t, from, to) => 1 - (1 - clamp((t - from) / (to - from))) ** 2; // starts at once, lands softly

// The hand never jumps: it leaves softly and lands softly. It lingers while the sun rises and sets, or the whole wall would
// flash, and takes that time back in the middle of the night, where there is nothing to see.
const SAMPLES = 360, TURN_MS = 8000;
function pace(angle) {
  const depth = Math.cos(angle * Math.PI / 180); // 1 at midnight, 0 at the horizon
  return 1 + 1.4 * smoothstep(0.62, 0.85, depth) - 0.6 * smoothstep(-0.2, 0.15, depth) * (1 - smoothstep(0.55, 0.75, depth));
}
const trips = new Map();
function journey(from, ahead) {
  const key = `${from.toFixed(2)}|${ahead.toFixed(2)}`;
  if (!trips.has(key)) {
    const spent = [0];
    for (let i = 0; i < SAMPLES; i += 1) {
      spent.push(spent[i] + 1 / pace(from + ahead * seg((i + 0.5) / SAMPLES, 0, 1)));
    }
    trips.set(key, {
      ms: Math.max(1000, TURN_MS * ahead / 360 * spent[SAMPLES] / SAMPLES),
      at(p) {
        const want = clamp(p) * spent[SAMPLES];
        let i = 1;
        while (i < SAMPLES && spent[i] < want) i += 1;
        return from + ahead * seg((i - 1 + (want - spent[i - 1]) / (spent[i] - spent[i - 1])) / SAMPLES, 0, 1);
      },
    });
  }
  return trips.get(key);
}
const ahead = (from, to) => (((to - from) % 360) + 360) % 360;

// The scene before the first step: the home page. Every value the drawing knows is here.
export const OPENING = {
  angle: 222,   // of the hand
  light: null,  // angle the light is held at, when the hand works without the sun
  pose: 0,      // 0 where the home page left the clock, 1 beside the words
  marks: 1,     // the moustaches of the home page
  hand: 1,      // how far it has grown out of its hub
  aside: 0,     // degrees between the hand and the sun
  out: 0,       // 0 the sun is the big plate, 1 it is at the tip of the hand
  dug: 0,       // the hollow the sun leaves in the wall: the dial, from the first step to the last
  land: 0,      // the landscape at the bottom of it
  numbers: 0,   // degrees of numbers already engraved, from midnight on
  midnight: 0, noon: 0, // their two names
};

// The plan of the whole tutorial. Parts to come only have a length.
export const PARTS = [
  { name: 'Le soleil', steps: 1 },
  { name: "L'aiguille", steps: 2 },
  { name: 'Le cadran', steps: 2 },
  { name: 'Les moustaches', steps: 5 },
  { name: 'Temps naturel', steps: 3 },
];

// First the scene plays under its title alone, then the text comes, then the line.
// points: what the line shows if there is one, the 'sun', a radius on the 'hand' or an angle of the 'dial', another one on an upright screen,
// where the words are above.
export const STEPS = [
  {
    title: 'Le soleil',
    text: "**Notre horloge** depuis la nuit des\u00a0temps.\nLes oiseaux la lisent *sans l'avoir apprise*.\nNous aussi, on savait.",
    // No clock yet. The hand draws back into its hub, the sun leaves its place in the wall, a hollow, for the morning sky, and
    // crosses it. The light slides to the morning by the shortest way: no night to wait for.
    play(s, t) {
      const from = s.angle, near = ((138 - from + 540) % 360) - 180, GONE = 500;
      s.hand = 1 - seg(t, 0, GONE);
      s.marks = s.hand;
      s.light = t < 1500 ? from + near * seg(t, 0, 1500) : null;
      if (t >= GONE) s.angle = 138 + 84 * seg(t, 1500, 4600); // nothing shows the angle while the sun is in the middle
      s.pose = seg(t, 0, 1300);
      s.dug = seg(t, 300, 1000);
      s.out = seg(t, 700, 1900);
      s.land = out(t, 1000, 2200);
      return 4600;
    },
  },
  {
    title: "L'aiguille",
    text: "Je n'ai qu'une seule aiguille.\n**Elle pointe vers le soleil**, là où il se trouve *ici et maintenant* dans\u00a0le\u00a0ciel.",
    // It grows out of the middle and turns until it finds the sun, which has not moved
    play(s, t) {
      s.hand = out(t, 200, 1000);
      s.aside = -84 * (1 - seg(t, 600, 1900));
      return 1900;
    },
  },
  {
    // From the afternoon to noon the next day, through one night
    title: 'Un seul tour par jour',
    text: "**Regarder mon aiguille ou regarder\u00a0le\u00a0ciel**,\nc'est exactement pareil.\nLa même information…",
    play(s, t) {
      s.angle = journey(s.angle, ahead(s.angle, 180)).at(t / 7500);
      return 7500;
    },
  },
  {
    title: 'Midi, minuit',
    text: "Au plus haut, c'est le **vrai milieu\u00a0du\u00a0jour**.\nAu plus bas, le **milieu de la nuit**.\nQuand le soleil y est, *mon aiguille aussi*.",
    play(s, t) {
      s.noon = seg(t, 0, 600);
      s.angle = journey(s.angle, 180).at((t - 900) / 4200);
      s.midnight = seg(t, 4800, 5400);
      return 5400;
    },
  },
  {
    // It starts again from midnight and leaves the numbers behind it, 0 first. The day rises with it and then holds, or the next
    // night would flash by. The landscape goes once the sun is well above it: the hollow was the dial.
    title: 'Le cadran', points: { to: 'dial', angle: 90, upright: 250 },
    text: 'Mon cadran est divisé en **360°**.\nComme *un cercle*.',
    play(s, t) {
      const from = s.angle, rise = 4200, turned = journey(from, 180).at(t / rise) - from + 402 * seg(t, rise, rise + 3800);
      s.angle = from + turned;
      s.numbers = turned;
      s.light = from + Math.min(222, turned);
      s.land = 1 - smoothstep(120, 200, turned);
      return rise + 3800;
    },
  },
];
