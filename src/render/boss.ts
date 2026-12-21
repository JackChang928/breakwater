import * as T from "three";
import { Forge, joint } from "./forge";
import type { Game } from "../sim/game";
export function fortress(scene: T.Scene) {
	const root = joint(scene, "Leviathan"),
		body = joint(root, "carapace", 0, 8);
	const mat = new T.MeshLambertMaterial({ vertexColors: true }),
		dark = 0x182537,
		blue = 0x365573,
		gold = 0xff8027,
		light = 0xff3721,
		metal = 0x778699;
	const b = new Forge();
	b.cyl(dark, 0, -2, 0, 11, 4);
	b.part(blue, 0, 0.1, 0, 17, 4.5, 13);
	b.part(dark, 0, 1.9, 0, 14, 1.53, 10);
	b.part(blue, 0, 3, 0, 10, 1.44, 8);
	b.part(dark, 0, 0, -6.1, 8, 1.9, 2);
	b.box(light, 0, 0, -7.14, 5, 0.38, 0.15);
	const turrets: T.Group[] = [],
		legs: T.Group[] = [];
	for (const i of [-1, 1]) {
		b.part(metal, i * 6, 0, -4, 4, 2.4, 4, 0, i * 0.3);
		for (let j = 0; j < 6; j++)
			b.box(gold, i * (4 + j * 0.47), 0.1, -6.02, 0.22, 1.3, 0.16, 0, -0.3);
		const cannon = joint(body, `turret${i}`, i * 5.6, 3.6, -1),
			c = new Forge();
		c.cyl(dark, 0, 0, 0, 3.2, 1.4);
		c.part(blue, 0, 0.85, -1, 3, 2.5, 5);
		c.cyl(dark, 0, 0.87, -4.4, 1.6, 5, Math.PI / 2);
		c.cyl(metal, 0, 0.87, -6.6, 1.9, 0.84, Math.PI / 2);
		c.cyl(light, 0, 0.87, -7.1, 1.34, 0.24, Math.PI / 2);
		c.box(gold, 0, 1.66, -4.65, 0.49, 0.13, 2.9);
		cannon.add(c.mesh(mat));
		joint(cannon, `muzzle${i}`, 0, 0.87, -7.2);
		turrets.push(cannon);
		for (const j of [-1, 0, 1]) {
			const leg = joint(root, `strut${i}${j}`, i * 4, 6, j * 3.6),
				l = new Forge();
			leg.rotation.y = -i * j * 0.68;
			l.cyl(dark, i * 2, 0.46, 0, 1.85, 5, 0, -i * 1.34);
			l.part(blue, i * 4, 0.86, 0, 4.3, 2.58, 2.82, 0, i * 0.16);
			l.cyl(metal, i * 5, 0.23, 0, 2.24, 2.99, Math.PI / 2);
			l.cyl(dark, i * 6.2, -2.76, 0, 1.33, 6.8, 0, i * 0.39);
			l.part(blue, i * 6, -1.86, 0, 2.23, 4.6, 2.51, 0, i * 0.39);
			l.part(gold, i * 6.52, -3.09, 0, 2, 0.55, 2.42, 0, i * 0.39);
			l.part(dark, i * 7.2, -5.28, 0, 1.91, 1.75, 1.83);
			leg.add(l.mesh(mat));
			legs.push(leg);
		}
	}
	body.add(b.mesh(mat));
	const marks = Array.from({ length: 4 }, (_, i) => {
		const fan = i === 0,
			m = new T.Mesh(
				fan
					? new T.CircleGeometry(58, 40, Math.PI / 2 - 0.76, 1.52)
					: new T.RingGeometry(0.88, 1, 48),
				new T.MeshBasicMaterial({
					color: 0xff531c,
					side: T.DoubleSide,
					transparent: true,
					opacity: 0.6,
					depthWrite: false,
				}),
			);
		m.rotation.x = -Math.PI / 2;
		scene.add(m);
		return m;
	});
	const beam = new T.Mesh(
		new T.CylinderGeometry(0.35, 0.69, 1, 8),
		new T.MeshBasicMaterial({ color: 0xff7b20 }),
	);
	scene.add(beam);
	return (g: Game) => {
		const u = g.units[9],
			a = g.boss,
			w = a.mode === "warn",
			fire = a.mode === "strike",
			sweep = fire && a.turn === 0;
		root.visible = u.dead < 1.5;
		root.position.set(u.x, -u.dead * 6, u.z);
		root.rotation.set(u.dead * 0.43, -u.yaw, 0);
		mat.emissive.setHex(
			u.flash > 0
				? 0xff7521
				: w
					? 0x7a2505
					: a.mode === "recover"
						? 0x193643
						: 0,
		);
		body.position.y =
			(a.mode === "recover" ? 6 : 8) +
			Math.sin(g.t * 2) * 0.19 +
			(w ? Math.sin(g.t * 19) * 0.22 : 0);
		const angle = sweep ? 0.68 - (1.36 * a.left) / 1.15 : 0;
		for (const t of turrets) {
			t.rotation.x = w ? 0.28 : fire ? -0.19 : 0;
			t.rotation.y = -angle;
			t.position.z = fire ? 0 : -1;
		}
		legs.forEach((l, i) => {
			l.rotation.z = Math.sin(g.t * 3 + i * 4) * 0.044;
		});
		marks.forEach((m, i) => {
			m.visible =
				!!u.hp &&
				(w || fire) &&
				(a.turn === 0 ? !i : a.turn === 1 ? i === 1 : i > 0);
			if (!m.visible) return;
			const at = a.turn === 2 ? a.points[i - 1] : u;
			m.position.set(at.x, 0.17, at.z);
			m.scale.setScalar(i ? (a.turn === 1 ? 23 : 6) : 1);
			m.rotation.z = -u.yaw;
			m.material.opacity = fire ? 0.83 : 0.39 + Math.sin(g.t * 16) * 0.19;
		});
		beam.visible = sweep && !!u.hp;
		if (sweep) {
			const start = new T.Vector3(u.x, 12, u.z),
				end = new T.Vector3(
					u.x + 58 * Math.sin(u.yaw + angle),
					0,
					u.z - 58 * Math.cos(u.yaw + angle),
				);
			beam.position.lerpVectors(start, end, 0.5);
			beam.scale.y = start.distanceTo(end);
			beam.quaternion.setFromUnitVectors(
				new T.Vector3(0, 1, 0),
				end.sub(start).normalize(),
			);
		}
	};
}
