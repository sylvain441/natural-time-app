<!-- description: The wall an object hangs on, seen from the same place as the object: a plane in its axis with the light of a window on it, a little smoke before it and the grain of a film, drawn once by the graphics card. It asks the object how it is turned, and its shadow how far the wall is. Without a graphics card the plain ground of the page does. -->
<template>
	<canvas ref="canvas" class="tilted-wall" aria-hidden="true"></canvas>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { hexToRgb } from '@/utils/color';

// The object is an element with a perspective, that holds a turned body, whose first child is the shadow on the wall
const props = defineProps({
	object: { type: Function, required: true },
	round: { type: Boolean, default: false }, // the window: a bull's-eye, or panes
});

const MAX_PIXELS = 2.6e6;
const COLORS = ['lit', 'mid', 'dark']; // --lit, --mid and --dark, given by the page

const VERTEX = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
// Everything on the wall is measured in widths of the object, y down, from the centre of the object
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 u_size, u_center;
uniform vec3 u_eye, u_right, u_down, u_lit, u_mid, u_dark;
uniform vec3 u_shape; // half its width, half its height, the radius of its corners
uniform float u_width, u_wall, u_words, u_round, u_grain;
out vec4 color;

const vec3 BEAM = vec3(-.62, .78, -1.); // the light falls from the upper right, for the window, the smoke and the shadow
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){
	vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
	return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
// The light of a window falls on it: its straight lines run with the wall, they are what tells that one stands aside
float bars(float x, float size, float bar, float soft){ float d = abs(fract(x / size) - .5) * size; return 1. - smoothstep(size * .5 - bar - soft, size * .5 - bar + soft, d); }
float window(vec2 p, float soft){
	vec2 q = p - vec2(.62, .02); // it faces the wall: the beams carry it there straight, its bars run with the edges of the object
	if (u_round > .5) return 1. - smoothstep(1. - soft, 1. + soft, length(p - vec2(.46, -.05)) / 1.04); // a bull's-eye
	vec2 inside = 1. - smoothstep(vec2(1.16, .99) - soft, vec2(1.16, .99) + soft, abs(q));
	return inside.x * inside.y * bars(q.x + .58, 1.16, .035, soft) * bars(q.y, .66, .03, soft);
}
// What the object keeps from the wall: its outline, slid along the beams for as far as the wall is
float hidden(vec2 p, float soft){ vec2 q = abs(p) - u_shape.xy + u_shape.z; return 1. - smoothstep(-soft, soft, length(max(q, 0.)) + min(max(q.x, q.y), 0.) - u_shape.z); }
// SMOKE: what the light crosses before the wall. It is followed from the wall to the eye, back along its beams.
float smoke(vec3 from, vec3 to, float shake){
	float sum = 0.;
	for (int i = 0; i < 40; i += 1) {
		vec3 q = mix(to, from, (float(i) + shake) / 40.); float high = q.z - u_wall; vec2 fall = q.xy + BEAM.xy * high;
		sum += window(fall, .07 + .05 * high) * exp(-high * .75) * (.55 + .9 * noise(q.xy * 2.3 + high * 1.7));
	}
	return sum / 40.;
}

void main(){
	vec2 s = (vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y) - u_center) / u_width;
	vec3 ray = s.x * u_right + s.y * u_down - u_eye;
	float far = (u_wall - u_eye.z) / ray.z;
	vec2 p = u_eye.xy + far * ray.xy;

	float away = length((p - vec2(.12, -.1)) * vec2(.82, 1.));
	vec3 ground = mix(mix(u_lit, u_mid, smoothstep(.1, 1.15, away)), u_dark, smoothstep(.9, 3.1, away));
	float dim = 1. - .85 * smoothstep(.45, .8, dot(u_lit, vec3(.3, .6, .1))); // a pale wall has no room left above it for the light
	vec2 slid = p + BEAM.xy * u_wall;
	ground = mix(ground * .9, u_lit * (1. + .12 * dim), .55 * (1. - hidden(slid, .016)) * window(p, .035 + .03 * length(p)) * (1. - smoothstep(1.2, 2.6, away)) * (1. - smoothstep(u_words - .3, u_words + .1, p.y)));
	ground *= 1. - .5 * hidden(slid, .07) * (1. - .25 * smoothstep(.4, .9, length(p))); // and what it keeps of the light of the room
	// The last two widths before the wall are enough: closer to the eye the beams are out of the picture
	vec3 wall = vec3(p, u_wall), near = wall + normalize(u_eye - wall) * 2.4;
	float shown = 1. - smoothstep(u_words - .5, u_words + .3, p.y);
	ground += u_lit * .5 * dim * smoke(near, wall, hash(gl_FragCoord.xy)) * shown;
	// GRAIN: two sizes, stronger in the greys than in the blacks
	vec2 g = gl_FragCoord.xy / u_grain; float grain = hash(floor(g)) + hash(floor(g / 1.7) + 71.) - 1.;
	ground += grain * .05 * (.45 + .55 * dim) * sqrt(max(max(ground.r, ground.g), ground.b));
	color = vec4(ground, 1.);
}`;

const canvas = ref(null);
let observers = [], timer = 0, near = false, drawn = '';

function program(gl) {
	const made = gl.createProgram();
	for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
		const shader = gl.createShader(type);
		gl.shaderSource(shader, source); gl.compileShader(shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
		gl.attachShader(made, shader);
	}
	gl.linkProgram(made); gl.useProgram(made);
	return made;
}

function draw() {
	const object = props.object(), body = object?.firstElementChild, shadow = body?.firstElementChild;
	const box = canvas.value?.getBoundingClientRect();
	if (!shadow || !box?.width || !near) return;
	const style = getComputedStyle(object), turned = new DOMMatrix(getComputedStyle(body).transform), width = body.offsetWidth;
	const place = object.getBoundingClientRect(), x = place.left + place.width / 2 - box.left, y = place.top + place.height / 2 - box.top;
	const key = [box.width, box.height, x, y, width].map(Math.round).join();
	if (!width || key === drawn) return;

	const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (box.width * box.height)));
	const image = document.createElement('canvas');
	image.width = Math.round(box.width * scale); image.height = Math.round(box.height * scale);
	const gl = image.getContext('webgl2', { antialias: false, alpha: false, failIfMajorPerformanceCaveat: true });
	if (!gl) return;
	const made = program(gl), at = name => gl.getUniformLocation(made, `u_${name}`);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(gl.getAttribLocation(made, 'a')); gl.vertexAttribPointer(gl.getAttribLocation(made, 'a'), 2, gl.FLOAT, false, 0, 0);
	gl.viewport(0, 0, image.width, image.height);
	gl.uniform2f(at('size'), image.width, image.height);
	gl.uniform2f(at('center'), x * scale, y * scale);
	gl.uniform1f(at('width'), width * scale);
	// The axes of the screen, as the object sees them: a rotation is undone by reading it the other way
	const eye = parseFloat(style.perspective) / width;
	gl.uniform3f(at('right'), turned.m11, turned.m21, turned.m31);
	gl.uniform3f(at('down'), turned.m12, turned.m22, turned.m32);
	gl.uniform3f(at('eye'), eye * turned.m13, eye * turned.m23, eye * turned.m33);
	gl.uniform1f(at('wall'), new DOMMatrix(getComputedStyle(shadow).transform).m43 / width);
	gl.uniform1f(at('round'), props.round ? 1 : 0);
	gl.uniform1f(at('grain'), scale); // a grain is a pixel of the page, not of the screen
	gl.uniform1f(at('words'), box.width > 860 ? 99 : place.height / width / 2); // on a phone the words are under the object: the window stops above them
	const round = getComputedStyle(shadow).borderTopLeftRadius, high = body.offsetHeight / width;
	gl.uniform3f(at('shape'), 0.5, high / 2, round.endsWith('%') ? high / 2 : parseFloat(round) / width);
	const colors = getComputedStyle(canvas.value);
	for (const name of COLORS) gl.uniform3fv(at(name), hexToRgb(colors.getPropertyValue(`--${name}`).trim()).map(channel => channel / 255));
	gl.drawArrays(gl.TRIANGLES, 0, 3);

	canvas.value.width = image.width; canvas.value.height = image.height;
	canvas.value.getContext('2d').drawImage(image, 0, 0);
	gl.getExtension('WEBGL_lose_context')?.loseContext(); // one image is all there is to draw
	shadow.style.visibility = 'hidden'; // it is on the wall now
	drawn = key;
}
const redraw = () => { clearTimeout(timer); timer = setTimeout(() => { try { draw(); } catch (error) { console.warn('Tilted wall:', error); } }, drawn ? 120 : 0); };

onMounted(() => {
	const size = new ResizeObserver(redraw);
	size.observe(canvas.value); size.observe(props.object());
	const visibility = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; if (near) redraw(); }, { rootMargin: '60%' });
	visibility.observe(canvas.value);
	observers = [size, visibility];
});
onBeforeUnmount(() => { clearTimeout(timer); observers.forEach(observer => observer.disconnect()); });
</script>

<style>
.tilted-wall { position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; }
</style>
