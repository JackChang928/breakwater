import type * as T from "three";
import { Forge } from "./forge";
import type { Game } from "../sim/game";
import { exit } from "../sim/config";
export function pickups(scene: T.Scene) {
	const b = new Forge();
	b.cyl(0x324855, exit.x, 0.02, exit.z, 21, 0.12);
	for (let i = 0; i < 20; i++) {
		const a = (i * Math.PI) / 10,
			x = exit.x + Math.sin(a) * 9,
			z = exit.z + Math.cos(a) * 9;
		b.box(0x60ffd1, x, 0.12, z, 2.42, 0.08, 0.33, 0, 0, a);
		if (i % 5 === 0) {
			b.box(0x28434a, x, 0.97, z, 0.61, 2, 0.61);
			b.box(0x5fffed, x, 2.49, z, 0.41, 1.17, 0.41);
		}
	}
	b.box(0x6affdc, 84, 0.14, 68, 7, 0.06, 0.33);
	b.box(0x6affdc, 84, 0.14, 68, 0.33, 0.06, 7);
	scene.add(b.mesh());
	const items = Array.from({ length: 8 }, (_, i) => {
		const m = new Forge(),
			c = i === 0 ? 0xffb72e : i === 7 ? 0xff6c2c : 0x6ab2c7;
		if (i === 0) {
			m.part(0x283138, 0, 1, 0, 3.9, 2, 2.48);
			m.part(c, 0, 1.91, 0, 4.15, 0.55, 2.64);
			for (const j of [-1, 1]) m.box(c, j * 1.32, 1, 0, 0.32, 2.05, 2.55);
		} else if (i === 7) {
			m.cyl(0x1d313e, 0, 1.5, 0, 3, 3);
			m.cyl(c, 0, 1.5, 0, 3.1, 1.54);
		} else
			for (let j = -2; j <= 2; j++)
				m.part(
					j % 2 ? 0x392d2c : 0x6d5044,
					j * 0.66,
					0.48,
					Math.sin(j),
					1.33,
					1.14,
					1.4,
					j,
					j,
				);
		m.box(c, 0, 3.1, 0, 0.093, 5, 0.093);
		m.box(c, 0, 5.61, 0, 0.67, 0.67, 0.67, 0.23, 0.78);
		const mesh = m.mesh();
		scene.add(mesh);
		return mesh;
	});
	return (g: Game) =>
		items.forEach((mesh, i) => {
			const item = g.mission.items.find(
				(v) => (v.id === -1 ? 0 : v.id - 2) === i,
			);
			mesh.visible = !!item && !item.taken;
			if (item) mesh.position.set(item.x, 0, item.z);
		});
}
