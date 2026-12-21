import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import { SkinnedMesh, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Kestrel } from "../../src/render/kestrel";
import { Game } from "../../src/sim/game";
import { arms } from "../../src/sim/config";

async function load() {
	const bytes = readFileSync("public/assets/Kestrel.glb");
	const gltf = await new GLTFLoader().parseAsync(
		Uint8Array.from(bytes).buffer,
		"",
	);
	return new Kestrel(gltf);
}

it("binds rigid armor and independent lower and upper body tracks", async () => {
	const model = await load();
	const mesh = model.root.getObjectByName("Armor");
	if (!(mesh instanceof SkinnedMesh)) throw Error("Missing skinned armor");
	expect(mesh.skeleton.bones).toHaveLength(18);
	expect(mesh.geometry.getAttribute("skinWeight").getX(0)).toBe(1);
	expect(model.actions.size).toBe(16);
	const tracks = (name: string) =>
		model.actions
			.get(name)
			?.getClip()
			.tracks.map((t) => t.name)
			.sort();
	const lower = tracks("stance") ?? [],
		upper = tracks("idle") ?? [];
	expect(lower.some((t) => upper.includes(t))).toBe(false);
	for (const [name] of model.actions) {
		expect(tracks(name)).toEqual(
			["walk", "strafe", "rise", "fall", "land", "boost", "stance"].includes(
				name,
			)
				? lower
				: upper,
		);
	}
});
it("fires horizontally on dispatch and emits thrust behind the player", async () => {
	const model = await load(),
		g = new Game();
	const point = (name: string) =>
		model.root.getObjectByName(name)?.getWorldPosition(new Vector3()) ??
		new Vector3();
	model.draw(g);
	const rest = point("muzzle");
	g.p.boost = true;
	g.p.boostTime = g.t = 0.15;
	g.p.vz = -35;
	model.draw(g);
	expect(point("muzzle").y).toBeGreaterThan(0);
	const jet = model.jets[0];
	expect(jet.localToWorld(new Vector3(0, 1, 0)).z).toBeGreaterThan(
		point("thrusterL").z + 2,
	);
	for (const key of ["fire", "heavy"] as const) {
		g.p.act = key;
		g.p.age = arms[key].wind;
		g.t += g.p.age;
		model.draw(g);
		expect(model.lowerName).toBe("boost");
		const tip = point("muzzle");
		expect(tip.y).toBeGreaterThan(rest.y + 1);
		expect(tip.z).toBeLessThan(-4);
		expect(Math.abs(tip.y - point("weaponMount").y)).toBeLessThan(0.1);
	}
});
