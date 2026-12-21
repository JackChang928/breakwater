import { test, expect } from "@playwright/test";
import sharp from "sharp";
declare global {
	interface Window {
		samples: number[];
		read: () => {
			p: {
				boost: boolean;
				z: number;
				hp: number;
				ammo: number;
				cd: number;
				energy: number;
			};
			clips: number;
			paused: boolean;
			t: number;
			result: string;
			units: number[];
			mission: { core: boolean };
		};
	}
}
const errors: string[] = [];
test.beforeEach(({ page }) => {
	errors.length = 0;
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(m.text());
	});
});
test.afterEach(() => expect(errors).toEqual([]));
test("battlefield, multi-input, rotation and resume", async ({
	page,
}, info) => {
	const desktop = info.project.name === "desktop";
	await page.goto("/");
	const start = page.locator("#start");
	await expect(start).toBeEnabled({ timeout: 25000 });
	await page.waitForTimeout(800);
	const img = await page.screenshot({
		path: `docs/screenshots/${info.project.name}.png`,
	});
	const meta = await sharp(img).metadata();
	const stats = await sharp(
		await sharp(img)
			.extract({
				left: Math.floor(meta.width * 0.35),
				top: Math.floor(meta.height * 0.33),
				width: 160,
				height: 140,
			})
			.png()
			.toBuffer(),
	).stats();
	expect(stats.channels[0].stdev).toBeGreaterThan(15);
	expect((await page.evaluate(() => window.read())).units).toHaveLength(10);
	expect((await page.evaluate(() => window.read())).clips).toBe(16);
	if (desktop) {
		await start.click();
		// Fire the heavy before closing in. No hostile is in range yet, so nothing
		// can hit the 0.45 s windup, and a hit during windup cancels the shot.
		await page.keyboard.press("r");
		await page.waitForFunction(() => window.read().p.cd > 0, null, {
			timeout: 5000,
		});
		await page.keyboard.down("w");
		await page.keyboard.down("Shift");
		await page.waitForTimeout(600);
		await page.keyboard.up("Shift");
		await page.keyboard.up("w");
	} else {
		await start.tap();
		if (info.project.name === "touch") {
			const session = await page.context().newCDPSession(page);
			const pts = await Promise.all(
				["pad", "boost", "fire"].map(async (id, i) => {
					const b = await page.locator(`#${id}`).boundingBox();
					if (!b) throw Error(id);
					return {
						x: b.x + b.width / 2,
						y: b.y + b.height * (i ? 0.5 : 0.22),
						id: i + 1,
					};
				}),
			);
			await session.send("Input.dispatchTouchEvent", {
				type: "touchStart",
				touchPoints: pts,
			});
			await page.waitForFunction(
				() => {
					const { p } = window.read();
					return p.boost && p.energy < 100 && p.ammo < 6 && p.z < 67;
				},
				null,
				{ timeout: 5000 },
			);
			await session.send("Input.dispatchTouchEvent", {
				type: "touchEnd",
				touchPoints: [],
			});
		} else {
			await page.locator("#rise").tap();
			await page.locator("#fire").tap();
		}
		await page.locator("#heavy").tap();
	}
	await page.waitForTimeout(800);
	const snap = await page.evaluate(() => window.read());
	expect(snap.t).toBeGreaterThan(0);
	if (info.project.name !== "webkit") expect(snap.p.z).toBeLessThan(67);
	expect(snap.p.cd > 0 || snap.p.ammo < 6).toBe(true);
	await page.setViewportSize({ width: 390, height: 844 });
	await expect(page.locator("#rotate")).toBeVisible();
	await page.waitForFunction(() => window.read().paused);
	await page.setViewportSize({ width: 844, height: 390 });
	await start.click();
	await page.waitForFunction(() => !window.read().paused);
	expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
test("normal input route and clean restart", async ({ page }, info) => {
	// Exercise the direct route on both desktop and WebKit.
	const core = info.project.name === "touch";
	await page.goto(`/?fast=1&replay=${core ? "core" : "safe"}`);
	await page.locator("#start").click();
	await page.waitForFunction(() => window.read().result !== "", null, {
		timeout: 152000,
	});
	const g = await page.evaluate(() => window.read());
	expect(g.result).toBe("成功");
	expect(g.mission.core).toBe(core);
	await page.screenshot({
		path: `docs/screenshots/${info.project.name}-result.png`,
	});
	await page.locator("#start").click();
	const next = await page.evaluate(() => window.read());
	expect(next.t).toBeLessThan(3);
	expect(next.p.hp).toBe(900);
	expect(next.units[9]).toBe(2700);
});
test("rapid battlefield taps keep scale and deliver each command", async ({
	page,
}, info) => {
	test.skip(info.project.name === "desktop");
	await page.goto("/");
	await page.locator("#start").tap();
	const order = page.locator("#order");
	const pos = await order.boundingBox();
	if (!pos) throw Error("order button missing");
	await page.evaluate(() => {
		const samples: number[] = [];
		window.visualViewport?.addEventListener("resize", () =>
			samples.push(window.visualViewport?.scale ?? 0),
		);
		Object.assign(window, { samples });
	});
	for (let i = 0; i < 8; i++)
		await page.touchscreen.tap(pos.x + pos.width / 2, pos.y + pos.height / 2);
	await expect(order).toHaveText("掩護");
	for (let i = 0; i < 5; i++) await page.touchscreen.tap(410, 160);
	await page.waitForTimeout(400);
	const state = await page.evaluate(() => {
		const samples = window.samples;
		const fire = document.getElementById("fire");
		return {
			scales: [...samples, window.visualViewport?.scale],
			gesture: document.dispatchEvent(
				new Event("gesturestart", { cancelable: true }),
			),
			double: fire?.dispatchEvent(
				new MouseEvent("dblclick", { bubbles: true, cancelable: true }),
			),
			active: document.querySelectorAll(".active").length,
		};
	});
	expect(state.scales.every((s) => s === 1)).toBe(true);
	expect(state.gesture).toBe(false);
	expect(state.double).toBe(false);
	expect(state.active).toBe(0);
});
