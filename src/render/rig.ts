import * as T from "three";
import { Forge, joint } from "./forge";
import { types, type Kind } from "../sim/config";
const black = 0x16202c,
	steel = 0x536274,
	chrome = 0x96a6ac,
	white = 0xe6e5dc,
	red = 0xf04a28,
	pi = Math.PI;
export function rig(kind: Kind) {
	const s = types[kind],
		heavy = s.role === "tank",
		light = s.role === "wing" || s.role === "sniper",
		player = kind === "Kestrel",
		ally = player || kind === "Bulwark" || kind === "Wisp";
	const armor = player
		? white
		: ally
			? heavy
				? 0x477696
				: 0x60c9c4
			: heavy
				? 0x693e47
				: 0x9d4236;
	const trim = player ? red : ally ? white : 0xff993c,
		lamp = ally ? 0x43ffff : 0xff3317;
	const mat = new T.MeshLambertMaterial({ vertexColors: true });
	const root = new T.Group();
	root.name = "root";
	root.scale.setScalar(s.scale);
	const pelvis = joint(root, "pelvis", 0, 2.65),
		body = joint(pelvis, "torso", 0, 0.46),
		head = joint(body, "headSensor", 0, 1.8, -0.17);
	const b = new Forge();
	b.part(black, 0, 0.62, 0, 1.55, 2, 1.06);
	b.part(steel, 0, -0.46, 0, 1.58, 0.67, 1);
	b.part(armor, 0, 1, 0, heavy ? 2.7 : 2.1, 1.28, 1.45, -0.14);
	b.part(trim, 0, 1, -0.64, 1.13, 0.52, 0.42, 0.28);
	b.box(black, 0, 0.99, -0.868, 0.53, 0.18, 0.05);
	b.box(lamp, 0, 0.99, -0.9, 0.38, 0.07, 0.04);
	b.part(black, 0, 1, 0.83, 1.36, 1.38, 0.59);
	for (let j = 0; j < 5; j++)
		b.box(steel, 0, 0.69 + j * 0.16, 1.15, 0.55, 0.07, 0.09);
	const h = new Forge();
	h.part(black, 0, 0.13, 0, 0.84, 0.69, 0.84);
	h.part(armor, 0, 0.36, -0.05, 0.99, 0.47, 1.14, -0.13);
	h.box(lamp, 0, 0.1, -0.438, 0.69, 0.125, 0.06);
	h.cyl(black, 0.35, 0.65, 0.22, 0.055, light ? 1.5 : 0.74);
	head.add(h.mesh(mat));
	const limbs = [];
	for (const i of [-1, 1]) {
		const side = i < 0 ? "left" : "right",
			id = i < 0 ? "L" : "R";
		const leg = joint(pelvis, `${side}Leg`, i * 0.54, 0, 0),
			knee = joint(leg, `knee${id}`, 0, -1.2, -0.12);
		const a = new Forge(),
			k = new Forge();
		a.cyl(black, 0, -0.51, 0, 0.55, 1.28);
		a.part(armor, 0, -0.59, -0.11, 0.8, 0.9, 0.83, 0.13, -i * 0.08);
		a.part(armor, i * 0.32, -0.18, 0.05, 0.48, 0.84, 0.94, -0.08, i * 0.31);
		a.box(trim, i * 0.32, -0.24, 0.54, 0.24, 0.13, 0.05);
		k.cyl(black, 0, 0, 0, 0.65, 0.88, 0, pi / 2);
		k.cyl(chrome, 0, 0, 0, 0.36, 0.91, 0, pi / 2);
		k.part(armor, 0, -0.57, 0.16, 0.85, 1.09, 0.92, -0.19);
		k.part(steel, 0, -0.44, 0.53, 0.55, 0.65, 0.41, 0.2);
		for (const j of [-1, 1])
			k.cyl(chrome, j * 0.2, -0.8, 0.55, 0.105, 0.66, -0.13);
		k.part(trim, 0, -0.06, -0.35, 0.69, 0.68, 0.44, 0.3);
		k.part(black, 0, -1.29, -0.1, 0.92, 0.32, 1.46);
		k.part(armor, 0, -1.1, -0.22, 0.88, 0.45, 1.28, -0.13);
		k.box(black, 0, -1.1, 0.43, 0.65, 0.2, 0.19);
		leg.add(a.mesh(mat));
		knee.add(k.mesh(mat));
		const arm = joint(body, `${side}Arm`, i * (heavy ? 1.52 : 1.26), 1.17, 0),
			u = new Forge();
		u.cyl(black, 0, -0.84, 0, 0.51, 1.86);
		u.part(steel, 0, -0.48, 0, 0.65, 0.8, 0.72);
		u.part(
			trim,
			0.19 * i,
			0,
			0,
			heavy ? 1.69 : light ? 0.83 : 1.19,
			heavy ? 1.45 : 0.94,
			1.36,
			0,
			0.23 * i,
		);
		u.part(
			armor,
			0.12 * i,
			0.29,
			0.1,
			heavy ? 1.65 : 1.04,
			0.46,
			1.22,
			0.08,
			0.23 * i,
		);
		u.box(black, 0.18 * i, -0.07, 0.68, 0.6, 0.25, 0.07, 0, 0.23 * i);
		for (let j = -1; j <= 1; j++)
			u.box(
				chrome,
				0.18 * i + j * 0.14,
				-0.07 + j * 0.03 * i,
				0.73,
				0.055,
				0.14,
				0.04,
				0,
				-0.25,
			);
		u.cyl(black, 0, -1, 0, 0.51, 0.76, 0, pi / 2);
		u.part(armor, 0.08 * i, -1.41, -0.26, 0.7, 0.94, 0.84, 0.49);
		u.part(black, 0, -1.84, -0.58, 0.56, 0.48, 0.55);
		if (heavy && i < 0) {
			u.part(armor, -0.44, -1.16, -0.4, 0.57, 2.53, 1.79);
			u.box(trim, -0.74, -1.12, -0.48, 0.05, 0.32, 1.48);
		}
		if (light || kind === "Striker")
			u.part(armor, i * 0.62, 0.37, 0.21, 0.32, 1.95, 0.68, 0.25, -i * 0.67);
		if (i > 0) {
			const start = u.pos.length;
			const mount = joint(arm, "weaponMount", 0, -1.78, -0.5);
			mount.rotation.x = -1.25;
			joint(mount, "muzzle", 0, 0, -3.04);
			u.part(black, 0.1, -1.78, -1.13, 0.65, 0.66, 2.5);
			u.part(armor, 0.1, -1.66, -1.61, 0.7, 0.45, 1.43);
			u.cyl(steel, 0.1, -1.78, -2.8, 0.35, 1.5, pi / 2);
			u.part(black, 0.1, -1.78, -3.22, 0.49, 0.52, 0.64);
			u.box(lamp, 0.1, -1.78, -3.56, 0.26, 0.24, 0.04);
			u.box(steel, 0.1, -2.21, -1.14, 0.41, 0.72, 0.46, -0.25);
			for (let j = 0; j < 4; j++)
				u.box(black, 0.46, -1.69, -1.55 - j * 0.17, 0.045, 0.18, 0.09);
			for (let j = start; j < u.pos.length; j += 3) {
				const y = u.pos[j + 1] + 1.78,
					z = u.pos[j + 2] + 0.5;
				u.pos[j + 1] = y * Math.cos(1.25) + z * Math.sin(1.25) - 1.78;
				u.pos[j + 2] = z * Math.cos(1.25) - y * Math.sin(1.25) - 0.5;
			}
		}
		arm.add(u.mesh(mat));
		arm.rotation.x = i > 0 ? 0.68 : 0.18;
		leg.rotation.z = i * 0.12;
		const tx = 0.68 * i;
		b.part(armor, tx, 1.04, 0.99, 0.73, 1.53, 0.87, -0.31, -i * 0.12);
		b.cyl(steel, tx, 0.58, 1.36, 0.71, 0.66, 1.97);
		b.cyl(black, tx, 0.44, 1.66, 0.82, 0.34, 1.97);
		b.cyl(chrome, tx, 0.37, 1.82, 0.65, 0.07, 1.97);
		b.cyl(lamp, tx, 0.35, 1.87, 0.51, 0.07, 1.97);
		if (heavy || kind === "Gunner") {
			b.part(steel, tx, 1.94, 0.61, 0.71, 0.75, 1.67);
			b.cyl(black, tx, 1.98, -0.99, 0.43, 2.18, pi / 2);
		}
		const jet = joint(body, `thruster${id}`, tx, 0.35, 1.91);
		const flame = new T.Mesh(
			new T.ConeGeometry(0.32, 2, 10),
			new T.MeshBasicMaterial({
				color: lamp,
				transparent: true,
				opacity: 0.77,
				blending: T.AdditiveBlending,
			}),
		);
		flame.position.y = 1;
		jet.rotation.x = 1.97;
		jet.add(flame);
		limbs.push({ leg, knee, arm, jet, i });
	}
	body.add(b.mesh(mat));
	return { root, body, limbs, mat, pelvis };
}
