// Sample the production rig and animation clock, including game-only attachments.
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { writeFile } from "node:fs/promises";
const server = await createServer({
	server: { host: "127.0.0.1", port: 5192, hmr: false },
});
await server.listen();
const browser = await chromium.launch({
	args: ["--enable-unsafe-swiftshader"],
});
try {
	const page = await browser.newPage();
	await page.goto(server.resolvedUrls.local[0]);
	await page.waitForFunction(() => window.read);
	const png = await page.evaluate(async () => {
		const T = await import("/node_modules/three/build/three.module.js");
		const { loadKestrel } = await import("/src/render/kestrel.ts");
		const { Game } = await import("/src/sim/game.ts");
		const { arms } = await import("/src/sim/config.ts");
		const player = await loadKestrel();
		const gl = new T.WebGLRenderer({
			antialias: true,
			preserveDrawingBuffer: true,
		});
		gl.setSize(1440, 720);
		const scene = new T.Scene();
		scene.background = new T.Color(0x17232e);
		const sun = new T.DirectionalLight(0xffecd6, 2.4);
		sun.position.set(4, 8, -4);
		scene.add(
			player.root,
			new T.HemisphereLight(0xf2f7ff, 0x94a0b2, 1.9),
			sun,
			new T.GridHelper(30, 15, 0x40586c, 0x253749),
		);
		const cam = new T.OrthographicCamera(-4.6, 4.6, 4.6, -4.6, 0.1, 150);
		const out = document.createElement("canvas");
		out.width = 1440;
		out.height = 720;
		const ctx = out.getContext("2d");
		const shots = [
			["STANDBY", "", 0, 0.66],
			["THRUST", "dash", 0.26, 2.02],
			["CANNON   /   FIRE", "heavy", arms.heavy.wind, 1.16],
			["CANNON   /   KICK", "heavy", 0.54, 1.16],
			["GUARD", "guard", 0.26, -0.7],
			["SLASH   /   WINDUP", "blade", 0.126, -1.03],
			["SLASH   /   CONTACT", "blade", arms.blade.wind, -1.03],
			["FOLLOW-UP", "combo", arms.combo.wind, -1.03],
		];
		for (const [i, [label, act, age, yaw]] of shots.entries()) {
			const g = new Game();
			Object.assign(g.p, { act, age, vz: act === "dash" ? -34 : 0 });
			player.last = -1;
			player.draw(g);
			g.t = age;
			player.draw(g);
			const x = (i % 4) * 360,
				y = Math.floor(i / 4) * 360;
			gl.setViewport(x, 360 - y, 360, 360);
			gl.setScissor(x, 360 - y, 360, 360);
			gl.setScissorTest(true);
			cam.position.set(Math.sin(yaw) * 24, 6, -Math.cos(yaw) * 24);
			cam.lookAt(0, 2.7, act === "dash" ? 0.6 : i === 5 ? 0.42 : -0.65);
			gl.render(scene, cam);
			ctx.drawImage(gl.domElement, x, y, 360, 360, x, y, 360, 360);
			ctx.fillStyle = "#09202d";
			ctx.fillRect(x, y + 327, 360, 33);
			ctx.fillStyle = "#67ecde";
			ctx.font = "bold 15px monospace";
			ctx.fillText(`0${i + 1}`, x + 19, y + 349);
			ctx.fillStyle = "#dce8ed";
			ctx.fillText(label, x + 56, y + 349);
		}
		return out.toDataURL().split(",")[1];
	});
	await writeFile(
		"docs/screenshots/Kestrel-motion.png",
		Buffer.from(png, "base64"),
	);
} finally {
	await browser.close();
	await server.close();
}
