import { arms, guard as shieldTiming } from "../sim/config";
import type { Kestrel } from "./kestrel";
import { harbor } from "./harbor";
import { pickups } from "./items";
import { fortress } from "./boss";
import * as T from "three";
import { rig } from "./rig";
import { Sparks, shadows } from "./fx";
import { hitWall, along, dist, clamp } from "../sim/world";
import type { Game, Fx } from "../sim/game";
export class View {
	renderer: T.WebGLRenderer;
	flashes: Fx[] = [];
	target = new T.WebGLRenderTarget(1, 1);
	quad = new T.Mesh(
		new T.PlaneGeometry(2, 2),
		new T.MeshBasicMaterial({
			map: this.target.texture,
			depthTest: false,
			depthWrite: false,
		}),
	);
	// WPE can leave the depth attachment at zero even after gl.clear.
	// Write far-plane depth explicitly before opaque geometry.
	prime = new T.Mesh(
		new T.PlaneGeometry(2, 2),
		new T.ShaderMaterial({
			vertexShader: "void main(){gl_Position=vec4(position.xy,1.,1.);}",
			fragmentShader: "void main(){gl_FragColor=vec4(0.);}",
			colorWrite: false,
			depthFunc: T.AlwaysDepth,
		}),
	);
	flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
	scene = new T.Scene();
	camera = new T.PerspectiveCamera(55, 1, 0.1, 450);
	fx = new Sparks(this.scene);
	shade = shadows(this.scene);
	shields = Array.from({ length: 9 }, () => {
		const m = new T.Mesh(
			this.fx.shield,
			new T.MeshBasicMaterial({
				transparent: true,
				opacity: 0.34,
				side: T.DoubleSide,
				color: 0x60fffd,
				depthWrite: false,
			}),
		);
		this.scene.add(m);
		return m;
	});
	boss = fortress(this.scene);
	items = pickups(this.scene);
	models: ReturnType<typeof rig>[] = [];
	ratio = Math.min(devicePixelRatio, 1.5);
	constructor(
		canvas: HTMLCanvasElement,
		g: Game,
		readonly player: Kestrel,
	) {
		const context = canvas.getContext("webgl2", {
			alpha: false,
			antialias: false,
			preserveDrawingBuffer: false,
		});
		if (!context) throw Error("WebGL 2 無法啟動，請確認裝置支援硬體加速。");
		this.renderer = new T.WebGLRenderer({ canvas, context });

		this.scene.fog = new T.FogExp2(0xb7cfe0, 0.009);
		const sun = new T.DirectionalLight(0xffeed3, 2.35);
		sun.position.set(40, 66, 19);
		this.scene.add(sun, new T.HemisphereLight(0xd0e4ff, 0x9aa8c7, 1.85));
		harbor(this.scene);
		this.renderer.info.autoReset = false;
		this.scene.add(player.root);
		this.models = g.units.slice(1, 9).map((u) => {
			const r = rig(u.kind);
			this.scene.add(r.root);
			return r;
		});
		this.resize();
	}
	resize() {
		this.renderer.setPixelRatio(this.ratio);
		this.renderer.setSize(innerWidth, innerHeight, false);
		this.target.setSize(
			this.renderer.domElement.width,
			this.renderer.domElement.height,
		);
		this.target.texture.colorSpace = T.SRGBColorSpace;
		this.camera.aspect = innerWidth / innerHeight;
		this.camera.updateProjectionMatrix();
	}
	bolts = Array.from({ length: 36 }, () => {
		const mesh = new T.Mesh(
			new T.SphereGeometry(0.22, 6, 4),
			new T.MeshBasicMaterial(),
		);
		this.scene.add(mesh);
		return mesh;
	});
	draw(g: Game, alpha = 1) {
		this.renderer.info.reset();
		this.shade(g);
		this.fx.draw(g);
		const p = g.p,
			c = this.camera,
			t = g.t;
		this.items(g);
		this.boss(g);
		for (const u of g.units.slice(0, 9)) {
			const root = u.id === 0 ? this.player.root : this.models[u.id - 1].root;
			root.position.set(
				u.prev.x + (u.x - u.prev.x) * alpha,
				u.prev.y + (u.y - u.prev.y) * alpha,
				u.prev.z + (u.z - u.prev.z) * alpha,
			);
			root.rotation.set(-u.dead * 1.6, -u.yaw, 0);
			const shield = this.shields[u.id];
			shield.visible = u.act === "guard" && u.age >= shieldTiming.wind;
			shield.position.set(u.x, u.y + 2.6, u.z);
			shield.rotation.y = -u.yaw;
			if (!u.id) {
				this.player.draw(g);
				root.visible = true;
				continue;
			}
			const { body, limbs } = this.models[u.id - 1];
			if (dist(p, u) > 73 && g.frame % 4 && u.hp) {
				root.visible = true;
				continue;
			}
			root.visible = u.dead < 0.76;
			this.models[u.id - 1].mat.emissive.setHex(u.flash > 0 ? 0xff8052 : 0);
			const speed = Math.min(1, Math.hypot(u.vx, u.vz) / 8);
			const air = Math.abs(u.vy) > 0.01,
				hit = u.act === "hit",
				blade = u.act === "blade" || u.act === "combo",
				guard = u.act === "guard";
			const melee = u.act === "combo" ? arms.combo : arms.blade;
			const swingTime = blade
				? Math.sin(
						Math.PI *
							0.5 *
							clamp(
								u.age < melee.wind
									? u.age / melee.wind
									: (melee.end - u.age) / (melee.end - melee.wind),
								0,
								1,
							),
					)
				: 0;
			const aim = u.act === "fire" || u.act === "heavy",
				shot = u.act === "heavy" ? arms.heavy : arms.fire,
				raise = aim
					? clamp(Math.min(u.age / shot.wind, (shot.end - u.age) / 0.18), 0, 1)
					: 0,
				recoil =
					aim && u.age >= shot.wind
						? Math.max(0, 1 - (u.age - shot.wind) * 6)
						: 0;
			const side = clamp(
				(Math.cos(u.yaw) * u.vx + Math.sin(u.yaw) * u.vz) / 9,
				-1,
				1,
			);
			this.models[u.id - 1].pelvis.position.y =
				2.64 -
				Math.max(0, u.land) * 1.3 -
				Math.abs(Math.sin(t * 10)) * speed * 0.12;
			body.rotation.set(
				(hit
					? 0.32
					: u.boost
						? -0.34
						: guard
							? -0.16
							: Math.sin(t * 3) * 0.024) +
					recoil * 0.14,
				(u.act === "combo" ? 1 : -1) * swingTime * 0.98,
				-side * 0.14,
			);
			for (const { leg, knee, arm, jet, i } of limbs) {
				const swing = Math.sin(t * 10) * speed * i;
				leg.rotation.z = i * (0.12 + side * swing * 0.21);
				leg.rotation.x = air
					? i * 0.4 - u.vy * 0.014
					: u.boost
						? -0.41
						: swing * 0.58;
				knee.rotation.x = (air ? -0.65 : -0.1) - Math.max(0, swing) * 0.58;
				arm.rotation.x =
					i === 1
						? aim
							? 0.68 + 0.57 * raise + recoil * 0.18
							: 0.68
						: guard
							? 1.45
							: blade
								? 0.6 + 1.27 * swingTime
								: 0.19 - swing * 0.31;
				arm.rotation.z = i < 0 && guard ? 0.75 : i * 0.11;
				jet.visible = u.boost;
			}
		}
		const fov =
			55 +
			(p.boost || p.act === "dash"
				? Math.min(6, Math.hypot(p.vx, p.vz) * 0.18)
				: 0);
		if (Math.abs(c.fov - fov) > 0.01) {
			c.fov += (fov - c.fov) * 0.25;
			c.updateProjectionMatrix();
		}
		const foe = g.units[p.target],
			near = foe ? clamp(1 - dist(p, foe) / 17, 0, 1) : 0;
		const target = along(p, g.yaw + Math.PI / 2, 2.45 + near * 1.1);
		const desired = { ...along(target, g.yaw, -12), y: p.y + 6.3 + g.pitch };
		const start = { x: p.x, y: p.y + 4, z: p.z };
		let l = hitWall(start, desired, 0.24);
		if (l < 0.58) {
			desired.y += 12;
			desired.x = (desired.x + p.x) * 0.5;
			desired.z = (desired.z + p.z) * 0.5;
			l = hitWall(start, desired, 0.12);
		}
		const close = desired.y > p.y + 12;
		c.position
			.set(start.x, start.y, start.z)
			.lerp(new T.Vector3(desired.x, desired.y, desired.z), l);
		c.rotation.order = "YXZ";
		c.rotation.y = -g.yaw;
		c.rotation.x = close ? -1.23 : -0.212 - g.pitch * 0.07 + near * 0.05;
		if (l < 0.44) {
			c.position.set(p.x, p.y + 12, p.z);
			c.rotation.x = -1.48;
		}
		if (this.fx.shake > 0) {
			c.position.x += Math.sin(t * 137) * this.fx.shake;
			this.fx.shake *= 0.63;
		}
		for (let i = 0; i < this.models.length; i++) {
			const m = this.models[i];
			if (m.root.position.distanceToSquared(c.position) < 40)
				m.root.visible = false;
		}
		this.bolts.forEach((m, i) => {
			const b = g.shots[i];
			m.visible = !!b;
			if (b) {
				m.position.set(b.x, b.y, b.z);
				m.material.color.setHex(
					b.heavy ? 0xffab37 : b.owner.group ? 0xff3333 : 0x53ffff,
				);
				m.scale.set(b.heavy ? 2 : 1, b.heavy ? 2 : 1, 6);
				m.lookAt(b.x + b.vx, b.y + b.vy, b.z + b.vz);
			}
		});
		for (const shot of this.flashes) {
			const node =
				shot.source === 0
					? this.player.root
					: this.models[shot.source - 1]?.root;
			this.fx.add(shot, g, node?.getObjectByName("muzzle"));
		}
		this.flashes.length = 0;
		this.renderer.setRenderTarget(this.target);
		this.renderer.autoClear = false;
		this.renderer.clear();
		this.renderer.render(this.prime, this.flat);
		this.renderer.render(this.scene, c);
		this.renderer.setRenderTarget(null);
		this.renderer.render(this.quad, this.flat);
	}
}
