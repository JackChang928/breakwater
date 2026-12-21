import * as T from "three";
import type { Game, Fx } from "../sim/game";
import { floor } from "../sim/world";
import { walls } from "../sim/config";
export function shadows(scene: T.Scene) {
	const c = document.createElement("canvas");
	c.width = c.height = 128;
	const ctx = c.getContext("2d");
	if (!ctx) throw Error("Canvas 2D unavailable");
	const r = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
	r.addColorStop(0, "#05101df0");
	r.addColorStop(0.48, "#06121bb7");
	r.addColorStop(1, "#05132100");
	ctx.fillStyle = r;
	ctx.fillRect(0, 0, 128, 128);
	const mat = new T.MeshBasicMaterial({
		map: new T.CanvasTexture(c),
		transparent: true,
		depthWrite: false,
	});
	const geo = new T.PlaneGeometry();
	const blobs = Array.from({ length: 10 }, () => {
		const m = new T.Mesh(geo, mat);
		m.rotation.x = -Math.PI / 2;
		scene.add(m);
		return m;
	});
	const blocks = new T.InstancedMesh(
		geo,
		new T.MeshBasicMaterial({
			color: 0x091323,
			opacity: 0.31,
			transparent: true,
			depthWrite: false,
		}),
		walls.length,
	);
	walls.forEach((w, i) => {
		blocks.setMatrixAt(
			i,
			new T.Matrix4()
				.makeRotationX(-Math.PI / 2)
				.scale(new T.Vector3(w.w + w.h * 0.56, w.d + w.h * 0.23, 1))
				.setPosition(w.x - w.h * 0.28, 0.04, w.z - w.h * 0.115),
		);
	});
	scene.add(blocks);
	return (g: Game) =>
		blobs.forEach((m, i) => {
			const u = g.units[i],
				f = floor(u),
				s = u.s.scale * (i === 9 ? 2 : 1);
			m.visible = !!u.hp;
			m.scale.set(6 * s, 4 * s, 1);
			m.position.set(u.x - 0.45 * s, f + 0.14, u.z - 0.21 * s);
		});
}
export class Sparks {
	sphere = new T.IcosahedronGeometry(1, 1);
	ring = new T.RingGeometry(0.82, 1, 32);
	arc = new T.RingGeometry(0.84, 1, 24, 1, 0.2, 2.72);
	shield = new T.SphereGeometry(3, 18, 10, Math.PI * 1.2, Math.PI * 0.6);
	pool = Array.from({ length: 52 }, () => ({
		m: new T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>(
			this.sphere,
			new T.MeshBasicMaterial({
				transparent: true,
				side: T.DoubleSide,
				depthWrite: false,
			}),
		),
		time: -99,
		length: 1,
		r: 1,
		flat: false,
	}));
	index = 0;
	shake = 0;
	constructor(scene: T.Scene) {
		for (const f of this.pool) {
			scene.add(f.m);
			f.m.visible = false;
		}
	}
	reset() {
		for (const f of this.pool) f.time = -99;
		this.shake = 0;
	}
	add(e: Fx, g: Game, muzzle?: T.Object3D) {
		const k = e.kind,
			u = g.units[e.source];
		if (k === "confirm" || k === "crush") {
			this.shake = Math.max(this.shake, k === "confirm" ? 0.058 : 0.22);
			return;
		}
		if (k === "alarm" || k === "pickup" || k === "rise") return;
		const fire = k === "cannon" || k === "pulse",
			boom = k === "wreck" || k === "burst",
			slash = k === "slash",
			block = k === "block";
		if (!e.source) {
			const force =
				k === "cannon"
					? 0.24
					: slash
						? 0.28
						: k === "impact"
							? 0.18
							: k === "pulse"
								? 0.055
								: k === "land" || block
									? 0.11
									: 0;
			this.shake = Math.max(this.shake, force);
		}
		const f = this.pool[this.index++ % this.pool.length],
			m = f.m;
		f.length = boom ? 0.68 : fire ? 0.12 : 0.28;
		f.time = e.time;
		f.r = boom
			? k === "wreck" && u.group === 4
				? 13
				: 5
			: slash
				? 5
				: block
					? 3
					: fire
						? k === "pulse"
							? 0.76
							: 1.7
						: 1.94;
		m.position.set(e.x, e.y, e.z);
		m.rotation.set(0, 0, 0);
		if (fire && muzzle) muzzle.getWorldPosition(m.position);
		f.flat =
			slash || k === "dash" || k === "land" || k === "cancel" || k === "blast";
		m.geometry = slash ? this.arc : f.flat ? this.ring : this.sphere;
		if (f.flat) {
			m.rotation.order = "YXZ";
			m.rotation.set(-Math.PI / 2, -u.yaw, slash ? 0.2 : 0);
			if (!slash) m.position.y = u.y + 0.19;
		}
		m.material.color.setHex(
			boom
				? 0xff8327
				: block || k === "dash" || k === "cancel"
					? 0x3cffff
					: slash || (fire && !u.group)
						? 0xbaffff
						: 0xffdd8b,
		);
	}
	draw(g: Game) {
		for (const f of this.pool) {
			const a = (g.t - f.time) / f.length;
			f.m.visible = a < 1 && a >= 0;
			if (f.m.visible) {
				f.m.scale.setScalar(f.r * (0.38 + 0.82 * a));
				f.m.material.opacity = 1 - a;
			}
		}
	}
}
