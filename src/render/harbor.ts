import * as T from "three";
import { walls } from "../sim/config";
import { Forge } from "./forge";
const dark = 0x23313d,
	iron = 0x526575,
	paint = 0xe86722,
	white = 0xd3e0dc,
	amber = 0xffab36;
function surface() {
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = 1024;
	const c = canvas.getContext("2d");
	if (!c) throw Error("Canvas 2D unavailable");
	let seed = 42;
	const rand = () => {
		seed = Math.imul(seed, 16807) >>> 0;
		return seed / 4294967296;
	};
	for (let i = 0; i < 4; i++)
		for (let j = 0; j < 4; j++) {
			const x = i * 256,
				y = j * 256;
			c.fillStyle = "#29323a";
			c.fillRect(x, y, 256, 256);
			c.fillStyle = "#9fa9ab";
			c.fillRect(x + 2, y + 2, 254, 254);
			c.fillStyle = ["#70818a", "#6a7b83", "#718089", "#72818b"][
				Math.floor(rand() * 4)
			];
			c.fillRect(x + 3, y + 3, 253, 253);
			c.fillStyle = "#39474f";
			for (const dx of [10, 246])
				for (const dy of [10, 246]) {
					c.fillRect(x + dx - 2, y + dy - 2, 4, 4);
				}
			for (let k = 0; k < 8; k++) c.fillRect(x + 17 + k * 7, y + 12, 4, 10);
		}
	for (let i = 0; i < 3000; i++) {
		c.fillStyle = rand() > 0.5 ? "#c1ccdb0b" : "#1f2b3509";
		c.fillRect(rand() * 1024, rand() * 1024, rand() * 75, rand() * 14);
	}
	for (const x of [110, 910]) {
		c.fillStyle = "#222e39";
		c.fillRect(x, 0, 24, 1024);
		c.fillStyle = "#a3aeb3";
		c.fillRect(x, 0, 3, 1024);
		for (let i = 0; i < 1024; i += 10) c.fillRect(x + 5, i, 16, 2);
		c.fillStyle = "#eda22b";
		c.fillRect(x < 500 ? 153 : 879, 0, 9, 1024);
		c.fillStyle = "#e3dfd4";
		for (let i = 0; i < 1024; i += 128)
			c.fillRect(x < 500 ? 177 : 859, i, 5, 58);
	}
	const pixels = c.getImageData(0, 0, 1024, 1024);
	for (let i = 0; i < pixels.data.length; i += 4) {
		const n = (rand() - 0.52) * 37;
		for (let j = 0; j < 3; j++) pixels.data[i + j] += n;
	}
	c.putImageData(pixels, 0, 0);
	const map = new T.CanvasTexture(canvas);
	map.wrapS = map.wrapT = T.RepeatWrapping;
	map.repeat.set(10, 8);
	map.colorSpace = T.SRGBColorSpace;
	map.anisotropy = 4;
	map.offset.x = 0.23;
	return map;
}
function crane(b: Forge, x: number, z: number, h: number, span: number) {
	const rust = 0xbd4c21;
	for (const i of [-1, 1]) {
		const dx = x + i * span * 0.5;
		b.box(dark, dx, 1, z, 4, 2, 9);
		for (const j of [-1, 1]) {
			b.box(rust, dx, h * 0.49, z + j * 2, 2, h, 2, -j * 0.15, i * 0.064);
			b.box(
				white,
				dx + i * 0.65,
				4,
				z + j * 3.5,
				2.13,
				1,
				2.2,
				-j * 0.15,
				i * 0.064,
			);
		}
		b.box(dark, dx, h + 4, z, 2.2, 9, 1.4);
		b.box(amber, dx, h + 8.6, z, 1, 0.5, 1);
		b.box(
			dark,
			dx + i * span * 0.235,
			h + 4,
			z,
			Math.hypot(span * 0.47, 8),
			0.14,
			0.14,
			0,
			-i * Math.atan2(8, span * 0.47),
		);
	}
	for (const y of [h - 2.6, h]) {
		b.box(rust, x, y, z, span * 2, 1.15, 4.5);
		b.box(amber, x, y + 0.5, z + 2.26, span * 2, 0.2, 0.14);
	}
	for (let i = -span; i < span; i += 2)
		b.box(
			paint,
			x + i,
			h - 1.3,
			z + 1.95,
			0.36,
			3.4,
			0.37,
			0,
			i % 4 ? 0.64 : -0.64,
		);
	b.part(iron, x + 4, h - 4, z, 6, 2.9, 4);
	b.box(0x143548, x + 4, h - 4, z + 2, 5, 1, 0.27);
	for (const i of [-1, 1])
		b.box(dark, x + 4 + i * 1.35, h - 7, z, 0.09, 6, 0.09);
	b.box(amber, x + 4, h - 10, z, 4, 1, 1.2);
}
export function harbor(scene: T.Scene) {
	const ground = new T.Mesh(
		new T.PlaneGeometry(220, 180),
		new T.MeshLambertMaterial({ map: surface() }),
	);
	ground.rotation.x = -Math.PI / 2;
	scene.add(ground);
	const sky = new T.Mesh(
		new T.SphereGeometry(320, 40, 24),
		new T.ShaderMaterial({
			side: T.BackSide,
			depthWrite: false,
			vertexShader:
				"varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
			fragmentShader: `varying vec3 v;
 float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);vec4 h=fract(sin(dot(a,vec2(27.1,83.5))+vec4(0.,27.1,83.5,110.6))*4375.);return mix(mix(h.x,h.y,b.x),mix(h.z,h.w,b.x),b.y);}
 void main(){
 vec3 d=normalize(v);
 float y=max(0.,d.y);
 vec3 col=mix(vec3(.87,.91,.94),vec3(.17,.44,.7),smoothstep(-.05,.5,y));
 vec2 uv=d.xz/(.05+y)*1.85;
 float n=noise(uv)*.55+noise(uv*3.)*.27+noise(uv*8.)*.13+noise(uv*15.)*.05;
 col=mix(col,vec3(1.,.98,.96),smoothstep(.44,.78,n)*.74);
 float sun=max(0.,dot(d,normalize(vec3(.6,.28,-1.))));
 gl_FragColor=vec4(col+vec3(.52,.38,.18)*pow(sun,25.),1.);}`,
		}),
	);
	sky.renderOrder = 2;
	sky.onBeforeRender = (_r, _s, c) => sky.position.copy(c.position);
	scene.add(sky);
	const b = new Forge();
	walls.forEach(({ x, z, w, d, h }, idx) => {
		const color = [0x46586a, 0xb0522b, 0x365162, 0x935239, 0x657380][idx % 5];
		b.box(color, x, h / 2, z, w, h, d);
		for (const side of [-1, 1]) {
			const dx = x + (side * w) / 2,
				dz = z + (side * d) / 2;
			for (let i = -w / 2 + 0.6; i < w / 2; i += 0.88)
				b.box(color, x + i, h / 2, dz, 0.28, h - 0.4, 0.28);
			for (let i = -d / 2 + 0.6; i < d / 2; i += 0.88)
				b.box(color, dx, h / 2, z + i, 0.28, h - 0.4, 0.28);
			for (const j of [-1, 1]) {
				b.box(dark, dx, h / 2, z + (j * d) / 2, 0.58, h + 0.34, 0.58);
				b.box(amber, dx, h * 0.78, z + (j * d) / 2, 0.64, 0.52, 0.64);
			}
			b.box(iron, x, h * 0.46, dz, w * 0.59, h * 0.82, 0.41);
			for (let i = 0; i < h * 0.75; i += 0.53)
				b.box(dark, x, 0.7 + i, dz, w * 0.56, 0.07, 0.5);
			b.box(dark, x, h - 0.85, dz, w * 0.6, 1, 0.69);
			b.box(0xffe288, x, h - 0.7, dz, w * 0.39, 0.19, 0.74);
			for (let k = 0; k < 4; k++)
				b.box(
					amber,
					x + w * 0.37,
					h * 0.6 + k * 0.42,
					dz,
					0.86,
					0.21,
					0.44,
					0,
					0.32,
				);
		}
		for (const y of [0.22, h - 0.08, h * 0.36])
			b.box(dark, x, y, z, w + 0.38, 0.34, d + 0.38);
		if (h > 10 && w > 8) {
			b.box(iron, x, h + 0.4, z, w * 0.75, 0.8, d * 0.77);
			for (const i of [-1, 1]) {
				b.cyl(dark, x + i * 2, h + 1, z, 2.25, 1.4);
				b.cyl(iron, x + i * 2, h + 1.73, z, 2, 0.23);
			}
		}
	});
	for (const i of [-1, 1]) {
		b.box(dark, i * 110, 1, 0, 0.65, 2, 180);
		b.box(dark, 0, 1, i * 90, 220, 2, 0.65);
		for (let j = -105; j < 110; j += 8) {
			b.box(amber, j, 2, i * 90, 3, 0.25, 0.8);
			b.box(amber, i * 110, 2, j, 1, 0.25, 3);
			const h = 12 + Math.sin(j * 3 + i) * 9 + Math.cos(j) * 5;
			b.box(iron, j, h / 2, i * 111, 8, h, 17);
			b.box(iron, i * 131, h / 2, j, 18, h, 9);
			b.cyl(dark, j, h * 0.68, i * 110, 2, h * 1.5);
			b.cyl(paint, j, h * 1.39, i * 110, 2.12, 1.3);
		}
	}
	for (let j = 0; j < 4; j++)
		b.cyl(j % 2 ? iron : paint, -112, 4 + j * 1.6, 0, 1.38, 172, Math.PI / 2);
	crane(b, -78, -40, 24, 37);
	crane(b, -11, -95, 36, 48);
	crane(b, 85, -82, 29, 36);
	crane(b, 48, 98, 28, 38);
	for (const i of [-1, 1]) {
		for (let j = 0; j < 10; j++)
			b.box(
				white,
				-82 + i * 1.25,
				0.013,
				60 - j * 9,
				2.84,
				0.018,
				0.33,
				0,
				0,
				-i * 0.43,
			);
		for (let j = 0; j < 21; j++)
			b.box(amber, -100 + j * 10, 0.013, 48 + i * 4, 6, 0.019, 0.15);
	}
	scene.add(b.mesh());
}
