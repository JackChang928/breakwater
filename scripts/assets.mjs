import sharp from "sharp";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
for (const n of [180, 192, 512])
	await sharp("art/icon.svg").resize(n).png().toFile(`public/assets/${n}.png`);
const server = await createServer({
	server: { host: "127.0.0.1", port: 5188 },
});
await server.listen();
const browser = await chromium.launch({
	args: ["--enable-unsafe-swiftshader"],
});
try {
	const page = await browser.newPage();
	await page.goto(server.resolvedUrls.local[0]);
	await page.waitForFunction(() => window.read);
	const report = await page.evaluate(async () => {
		const T = await import("/node_modules/three/build/three.module.js");
		const { rig } = await import("/src/render/rig.ts");
		const { fortress } = await import("/src/render/boss.ts");
		const { GLTFExporter } = await import(
			"/node_modules/three/examples/jsm/exporters/GLTFExporter.js"
		);
		const { GLTFLoader } = await import(
			"/node_modules/three/examples/jsm/loaders/GLTFLoader.js"
		);
		const result = [];
		const renderer = new T.WebGLRenderer({
			antialias: true,
			preserveDrawingBuffer: true,
		});
		renderer.setSize(1200, 320);
		const { types } = await import("/src/sim/config.ts");
		for (const name of Object.keys(types)) {
			const scene = new T.Scene(),
				boss = name === "Leviathan";
			scene.background = new T.Color(0x273848);
			if (boss) fortress(scene);
			const obj = boss ? scene.children[0] : rig(name).root;
			obj.traverse((n) => {
				if (n.name.startsWith("thruster")) n.children[0].visible = false;
			});
			const glb = await new GLTFExporter().parseAsync(obj, {
				binary: true,
				onlyVisible: false,
			});
			const loaded = (await new GLTFLoader().parseAsync(glb, "")).scene;
			const nodes = boss
				? ["Leviathan", "carapace", "muzzle1", "turret-1"]
				: [
						"root",
						"pelvis",
						"torso",
						"headSensor",
						"leftArm",
						"rightArm",
						"leftLeg",
						"rightLeg",
						"weaponMount",
						"muzzle",
						"thrusterL",
						"thrusterR",
					];
			for (const key of nodes)
				if (!loaded.getObjectByName(key)) throw Error(`${name} ${key}`);
			let tris = 0;
			obj.traverse((n) => {
				if (n.isMesh)
					tris +=
						(n.geometry.index ?? n.geometry.attributes.position).count / 3;
			});
			scene.clear();
			scene.add(obj, new T.HemisphereLight(0xf2f7ff, 0x94a0b2, 1.82));
			const sun = new T.DirectionalLight(0xffecd6, 2.1);
			sun.position.set(5, 8, -5);
			scene.add(sun);
			const size = boss ? 15 : 3.94,
				y = boss ? 7 : 2.65;
			const cam = new T.OrthographicCamera(-size, size, size, -size, 0.1, 150);
			for (const [j, a] of [0, Math.PI / 2, Math.PI, 2.46].entries()) {
				renderer.setViewport(j * 300, 0, 300, 320);
				renderer.setScissor(j * 300, 0, 300, 320);
				renderer.setScissorTest(true);
				cam.position.set(Math.sin(a) * 42, y + 6, -Math.cos(a) * 42);
				cam.lookAt(0, y, 0);
				renderer.render(scene, cam);
			}
			const blob = await new Promise((resolve) => {
				const r = new FileReader();
				r.onload = () => resolve(r.result.split(",")[1]);
				r.readAsDataURL(new Blob([glb]));
			});
			result.push({
				name,
				tris,
				blob,
				img: renderer.domElement.toDataURL().split(",")[1],
			});
		}
		return result;
	});
	await mkdir("art/models", { recursive: true });
	for (const { name, tris, blob, img } of report) {
		console.log(name, tris);
		await writeFile(`art/models/${name}.glb`, Buffer.from(blob, "base64"));
		await writeFile(`docs/screenshots/${name}.png`, Buffer.from(img, "base64"));
	}
} finally {
	await browser.close();
	await server.close();
}
