import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { writeFile } from "node:fs/promises";
const server = await createServer({
	server: { host: "127.0.0.1", port: 5187, hmr: false },
});
await server.listen();
const browser = await chromium.launch({
	args: ["--enable-unsafe-swiftshader"],
});
try {
	const video = process.argv.includes("--video");
	const size = { width: 844, height: 390 };
	const context = await browser.newContext({
		viewport: size,
		isMobile: true,
		hasTouch: true,
		recordVideo: video ? { dir: "test-results", size } : undefined,
	});
	const page = await context.newPage();
	page.on("pageerror", console.error);
	await page.goto(`${server.resolvedUrls.local[0]}?replay=core`);
	await page.waitForFunction(() => window.read);
	await page.locator("#start").tap();
	const capture = async () => {
		for (const [time, label] of [
			[3, "patrol"],
			[17, "foundry"],
			[35, "arena"],
			[37, "warning"],
			[53, "salvage"],
			[66, "pad"],
		]) {
			await page.waitForFunction((t) => window.read().t > t, time, {
				timeout: 120000,
			});
			await page.screenshot({ path: `docs/screenshots/${label}.png` });
		}
	};
	const screens = video ? capture() : Promise.resolve();
	const data = await page.evaluate(
		() =>
			new Promise((resolve) => {
				const rows = [];
				let last = performance.now();
				function sample() {
					const now = performance.now(),
						s = window.read();
					rows.push([s.t, now - last, s.calls, s.ratio]);
					last = now;
					if (!s.result) requestAnimationFrame(sample);
					else resolve(rows);
				}
				sample();
			}),
	);
	if (video) {
		await screens;
		await page.waitForTimeout(1200);
		await page.close();
		await page.video().saveAs("docs/battle.webm");
	} else {
		const metrics = (values) => {
			const a = values.map((r) => r[1]).sort((a, b) => a - b),
				med = a[Math.floor(a.length / 2)];
			return {
				seconds: a.reduce((x, y) => x + y, 0) / 1000,
				frames: a.length,
				median: med,
				p95: a[Math.floor(a.length * 0.95)],
				medianFPS: 1000 / med,
				peakCalls: Math.max(...values.map((r) => r[2])),
			};
		};
		const result = {
			browser: browser.version(),
			viewport: size,
			overall: metrics(data),
			byScale: Object.fromEntries(
				[...new Set(data.map((r) => r[3]))].map((scale) => [
					scale,
					metrics(data.filter((r) => r[3] === scale)),
				]),
			),
			samples: data,
		};
		console.log(result.overall, result.byScale);
		await writeFile("docs/performance.json", JSON.stringify(result));
	}
	await context.close();
} finally {
	await browser.close();
	await server.close();
}
