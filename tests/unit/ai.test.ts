import { it, expect } from "vitest";
import { Game, input } from "../../src/sim/game";
import { decide } from "../../src/sim/ai";
import { dist } from "../../src/sim/world";
it("ten units, idle leash, first group only", () => {
	const g = new Game();
	expect(g.units.map((u) => u.group)).toEqual([0, 0, 0, 1, 1, 2, 2, 3, 3, 4]);
	for (let i = 0; i < 400; i++) g.tick(input());
	expect(g.p.hp).toBe(900);
	g.p.z = 35;
	for (let i = 0; i < 50; i++) g.tick(input());
	expect(g.units[3].target).toBeGreaterThanOrEqual(0);
	expect(g.units[5].ai.mode).toBe("Patrol");
});
it("rescue second attacker and focus on order", () => {
	const g = new Game(),
		tank = g.units[1];
	g.p.z = 31;
	tank.z = 26;
	g.p.target = 3;
	g.units[3].target = g.units[4].target = 0;
	decide(g, tank);
	expect(tank.target).toBe(4);
	g.order = 1;
	decide(g, tank);
	expect(tank.target).toBe(3);
	g.order = 2;
	decide(g, tank);
	expect(tank.ai.mode).toBe("Cover");
});
it("navigate around cover", () => {
	const g = new Game(),
		tank = g.units[1];
	g.p.x = -41;
	g.p.z = 48;
	tank.x = -41;
	tank.z = 85;
	g.order = 2;
	for (let i = 0; i < 450; i++) g.tick(input());
	expect(dist(tank, g.p)).toBeLessThan(12);
});
it("boss phases and warnings", () => {
	const g = new Game(),
		seen = new Set();
	g.p.x = 74;
	g.p.z = 3;
	g.units[9].hp = 1350;
	for (let i = 0; i < 810; i++) {
		g.tick(input());
		if (g.boss.mode === "warn") seen.add(g.boss.turn);
	}
	expect(seen.size).toBe(3);
	expect(g.boss.phase).toBe(2);
	expect(g.p.hp).toBeLessThan(900);
});
