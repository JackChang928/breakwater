import * as T from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { Game } from "../sim/game";
import { arms } from "../sim/config";
import { clamp } from "../sim/world";

const lower = ["stance", "walk", "strafe", "rise", "fall", "land", "boost"];
const upper = [
	"idle",
	"drive",
	"guard",
	"hit",
	"fire",
	"heavy",
	"blade",
	"combo",
	"destroy",
];
// Frame of contact in the Blender clip. The simulation owns time and damage.
const contact = { fire: 4 / 30, heavy: 10 / 30, blade: 7 / 30, combo: 9 / 30 };
const signs = [-1, 1];

export class Kestrel {
	root = new T.Group();
	mat = new T.MeshLambertMaterial({ vertexColors: true });
	actions = new Map<string, T.AnimationAction>();
	mixer: T.AnimationMixer;
	jets: T.Mesh[] = [];
	edge: T.Mesh;
	last = -1;
	gait = 0;
	lean = 0;
	lowerTime = 0;
	lowerName = "";
	constructor(readonly model: GLTF) {
		const armor = model.scene.getObjectByName("Armor");
		if (
			!(armor instanceof T.SkinnedMesh) ||
			!armor.geometry.hasAttribute("color")
		)
			throw Error("Kestrel 裝甲或骨架缺失");
		armor.material = this.mat;
		armor.frustumCulled = false;
		this.root.add(model.scene);
		this.mixer = new T.AnimationMixer(model.scene);
		for (const name of [...lower, ...upper]) {
			const clip = T.AnimationClip.findByName(model.animations, name);
			if (!clip?.duration) throw Error(`Kestrel 動畫缺失 ${name}`);
			const action = this.mixer.clipAction(clip);
			action.play().paused = true;
			action.weight = 0;
			this.actions.set(name, action);
		}
		const socket = (name: string) => {
			const node = model.scene.getObjectByName(name);
			if (!node) throw Error(`Kestrel 關節缺失 ${name}`);
			return node;
		};
		socket("muzzle");
		for (const side of signs) {
			const jet = new T.Mesh(
				new T.ConeGeometry(0.29, 1, 12).translate(0, 0.5, 0),
				new T.MeshBasicMaterial({
					color: 0x5affff,
					transparent: true,
					opacity: 0.88,
					blending: T.AdditiveBlending,
					depthWrite: false,
				}),
			);
			jet.rotation.set(1.97 + Math.PI / 2 + 0.26, 0, -side * 0.14);
			socket(side === 1 ? "thrusterR" : "thrusterL").add(jet);
			this.jets.push(jet);
		}
		this.edge = new T.Mesh(
			new T.BoxGeometry(0.14, 0.28, 2.65).translate(0, 0, -1.32),
			new T.MeshBasicMaterial({ color: 0x91ffff }),
		);
		this.edge.position.set(-0.22, 0.43, -0.65);
		socket("elbowL").add(this.edge);
	}
	// All authored clips have disjoint upper/lower tracks. Play both layers at
	// explicit times so a cancel can blend away without advancing a damage window.
	sample(layer: string[], name: string, time: number, dt: number) {
		const blend =
			dt < 0 ? 1 : 1 - Math.exp(-dt / (name === "hit" ? 0.016 : 0.036));
		for (const key of layer) {
			const a = this.actions.get(key);
			if (!a) continue;
			a.weight += ((key === name ? 1 : 0) - a.weight) * blend;
			if (key === name) a.time = clamp(time, 0, a.getClip().duration - 0.00001);
			a.enabled = a.weight > 0.0001;
		}
	}
	draw(g: Game) {
		const p = g.p,
			dt = this.last < 0 || g.t < this.last ? -1 : g.t - this.last;
		this.last = g.t;
		if (dt < 0) {
			this.gait = 0;
			this.lean = 0;
			this.lowerName = "";
		}
		const f = Math.cos(p.yaw) * -p.vz + Math.sin(p.yaw) * p.vx;
		const side = Math.cos(p.yaw) * p.vx + Math.sin(p.yaw) * p.vz;
		const lateral = Math.abs(side) > Math.abs(f);
		const dash = p.act === "dash",
			powered = p.boost || dash;
		const speed = Math.hypot(p.vx, p.vz);
		const lowerKey = !p.hp
			? "land"
			: p.vy > 0
				? "rise"
				: p.vy < 0
					? "fall"
					: p.land > 0
						? "land"
						: powered
							? "boost"
							: speed < 0.65
								? "stance"
								: lateral
									? "strafe"
									: "walk";
		if (this.lowerName !== lowerKey) {
			this.lowerName = lowerKey;
			this.lowerTime = 0;
		} else this.lowerTime += Math.max(dt, 0);
		this.gait =
			(this.gait +
				Math.max(dt, 0) * clamp((lateral ? side : f) / 5, -1.75, 1.75) +
				0.8) %
			0.8;
		this.sample(
			lower,
			lowerKey,
			lowerKey === "walk" || lowerKey === "strafe"
				? this.gait
				: lowerKey === "stance"
					? g.t % 2
					: lowerKey === "land"
						? 0.2 - p.land
						: this.lowerTime,
			dt,
		);
		let name = "idle",
			age = g.t % 2;
		if (!p.hp) {
			name = "destroy";
			age = p.dead;
		} else if (powered && !(p.act in contact)) {
			name = "drive";
			age = dash ? p.age : p.boostTime;
		} else if (p.act === "guard") {
			name = "guard";
			age = p.age;
		} else if (p.act === "hit") {
			name = "hit";
			age = (p.age + p.stunTime) / p.stunTime / 3;
		} else if (p.act in contact) {
			const key = p.act as keyof typeof contact;
			name = key;
			const { wind, end } = arms[key],
				at = contact[key],
				duration = this.actions.get(key)?.getClip().duration ?? end;
			age =
				p.age < wind
					? (at * p.age) / wind
					: at + ((p.age - wind) * (duration - at)) / (end - wind);
		}
		this.sample(upper, name, age, dt);
		this.mixer.update(0);
		this.lean +=
			(clamp(-side * 0.018, -0.39, 0.39) - this.lean) *
			(dt < 0 ? 1 : 1 - Math.exp(-dt * 12));
		this.model.scene.rotation.z = this.lean;
		this.model.scene.position.y = 0.62 * Math.abs(this.lean);
		this.mat.emissive.setHex(p.flash > 0 ? 0xff7a48 : 0);
		for (const jet of this.jets) {
			jet.visible = powered || p.vy > 4;
			jet.scale.y = (1.15 + speed * 0.074) * (0.95 + 0.09 * Math.sin(g.t * 93));
		}
		this.edge.visible = name === "blade" || name === "combo";
		this.edge.scale.z = clamp(
			Math.sin(
				(Math.PI * p.age) /
					(name === "blade" ? arms.blade.end : arms.combo.end),
			) * 1.8,
			0.05,
			1,
		);
	}
}
export async function loadKestrel() {
	const model = await new GLTFLoader().loadAsync(
		`${import.meta.env.BASE_URL}assets/Kestrel.glb`,
	);
	return new Kestrel(model);
}
