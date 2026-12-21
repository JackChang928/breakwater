import { it, expect } from "vitest";
import { Game, input } from "../../src/sim/game";
import { valid } from "../../src/sim/config";
import { move } from "../../src/sim/world";
function step(g: Game, n: number, ...keys: string[]) {
	for (let i = 0; i < n; i++) g.tick({ ...input(), keys: new Set(keys) });
}
function duel() {
	const g = new Game();
	g.ai = false;
	g.units.forEach((u) => {
		if (u.id && u.id !== 3 && u.id !== 4) u.hp = 0;
	});
	return g;
}
it("cost", () => {
	for (const c of [
		[3000, 3000],
		[2500, 2000, 1500],
		[2000, 1500, 1500, 1000],
	])
		expect(valid(c)).toBe(true);
	for (const c of [[6000], [1, 2, 3, 4, 5], [3000, 3001], [-1, 2]])
		expect(valid(c)).toBe(false);
});
it("switch, clear on death, reacquire and break on range", () => {
	const g = duel();
	step(g, 9);
	expect(g.p.target).toBe(3);
	step(g, 10, "lock");
	expect(g.p.target).toBe(4);
	g.units[4].hp = 0;
	step(g, 11);
	expect(g.p.target).toBe(3);
	g.units[3].z = -30;
	step(g, 1);
	expect(g.p.target).toBe(-1);
});
it("early cancel preserves ammo and insufficient EN refuses cancel", () => {
	const g = duel();
	step(g, 1, "fire");
	step(g, 5, "boost");
	expect(g.p.act).toBe("");
	expect(g.p.ammo).toBe(6);
	expect(g.shots).toHaveLength(0);
	step(g, 11, "boost");
	expect(g.p.boost).toBe(true);
	expect(g.p.energy).toBeLessThan(88);
	const b = duel();
	b.p.energy = 11;
	b.p.delay = 2;
	step(b, 16, "heavy");
	step(b, 22, "boost");
	expect(b.p.act).toBe("heavy");
});
it("exhaustion, recovery and landing", () => {
	const g = duel();
	step(g, 220, "boost");
	expect(g.p.empty).toBe(true);
	step(g, 235);
	expect(g.p.energy).toBe(100);
	step(g, 40, "rise");
	expect(g.p.y).toBeGreaterThan(7);
	step(g, 60);
	expect(g.p.y).toBe(0);
});
it("wall stops walking, breaks lock after grace, blocks rounds", () => {
	const g = duel(),
		u = g.units[3];
	g.p.x = -62;
	u.x = -62;
	g.p.target = 3;
	g.launch(g.p, false);
	step(g, 20);
	expect(g.p.target).toBe(3);
	step(g, 32);
	expect(g.p.target).toBe(-1);
	expect(u.hp).toBe(550);
	for (let i = 0; i < 100; i++) move(g.p, 0, -1);
	expect(g.p.z).toBeGreaterThan(41);
});
it("dodge, then defeat", () => {
	const g = duel(),
		u = g.units[3];
	g.p.target = 3;
	g.launch(g.p, false);
	u.x -= 9;
	step(g, 45);
	expect(u.hp).toBe(550);
	step(g, 480, "fire");
	expect(g.units.slice(3, 5).some((v) => !v.hp)).toBe(true);
});
it("guard arc and break", () => {
	const g = duel(),
		p = g.p;
	step(g, 8, "guard");
	g.damage(p, 100, g.units[3]);
	expect(p.hp).toBe(875);
	expect(p.energy).toBe(90);
	p.yaw += Math.PI;
	g.damage(p, 100, g.units[3]);
	expect(p.hp).toBe(775);
	expect(p.act).toBe("hit");
});
it("one hit per melee window", () => {
	const g = duel();
	g.units[3].z = 62;
	g.units[3].x = -82;
	step(g, 10);
	step(g, 61, "blade");
	expect(g.units[3].hp).toBe(345);
});
it("guard breaks on last energy, stun interrupts windup", () => {
	const g = duel(),
		p = g.p;
	p.energy = 10;
	step(g, 8, "guard");
	g.damage(p, 100, g.units[3]);
	expect(p.act).toBe("hit");
	expect(p.energy).toBe(0);
	step(g, 70);
	step(g, 4, "heavy");
	g.damage(p, 50, g.units[3]);
	step(g, 24);
	expect(g.shots).toHaveLength(0);
});
it.each(["fire", "heavy"])("cancel %s windup versus recovery", (key) => {
	const early = duel();
	step(early, 6, key);
	step(early, 1, key, "boost");
	step(early, 40, key);
	expect(early.p.ammo).toBe(6);
	expect(early.p.cd).toBe(0);
	expect(early.shots.length).toBe(0);
	expect(early.p.act).toBe("");
	const late = duel();
	step(late, key === "fire" ? 11 : 28, key);
	expect(late.shots).toHaveLength(1);
	const b = late.shots[0];
	step(late, 1, "boost");
	expect(late.p.boost).toBe(true);
	expect(late.shots[0]).toBe(b);
	expect(late.p.ammo).toBe(key === "fire" ? 5 : 6);
	if (key === "heavy") expect(late.p.cd).toBeGreaterThan(4.9);
});
it("jet ramps into a peak, settles and coasts", () => {
	const g = duel(),
		speed = () => Math.hypot(g.p.vx, g.p.vz);
	step(g, 3, "boost");
	expect(speed()).toBeGreaterThan(5);
	expect(speed()).toBeLessThan(20);
	step(g, 6, "boost");
	expect(speed()).toBeCloseTo(35);
	step(g, 14, "boost");
	expect(speed()).toBeLessThan(35);
	expect(speed()).toBeGreaterThan(23);
	step(g, 14, "boost");
	expect(speed()).toBeCloseTo(23);
	step(g, 8);
	expect(speed()).toBeGreaterThan(10);
	step(g, 16);
	expect(speed()).toBeCloseTo(0);
});
function chaseTest(range: number) {
	const g = duel();
	g.units[4].hp = 0;
	const e = g.units[3];
	e.x = g.p.x;
	e.z = g.p.z - range;
	g.p.target = e.id;
	step(g, 1, "blade");
	return g;
}
it("melee lunge has a range cap, two energy costs, and a cancellable approach", () => {
	const near = chaseTest(3);
	expect(near.p.act).toBe("blade");
	expect(near.p.energy).toBe(100);
	const mid = chaseTest(17);
	expect(mid.p.act).toBe("dash");
	expect(mid.p.energy).toBe(86);
	step(mid, 8);
	step(mid, 1, "boost");
	step(mid, 55);
	expect(mid.units[3].hp).toBe(550);
	const long = chaseTest(28);
	expect(long.p.energy).toBe(77);
	step(long, 68);
	expect(long.units[3].hp).toBe(460);
	const far = chaseTest(29);
	expect(far.p.act).toBe("");
	expect(far.p.energy).toBe(100);
});
it("lost sight, sidestep and hitstun stop melee damage", () => {
	const g = chaseTest(24);
	step(g, 4);
	g.units[3].x = -62;
	g.units[3].z = 28;
	step(g, 2);
	expect(g.p.act).not.toBe("dash");
	const miss = chaseTest(3);
	miss.units[3].x += 6;
	step(miss, 40);
	expect(miss.units[3].hp).toBe(550);
	const hurt = chaseTest(18);
	hurt.damage(hurt.p, 20, hurt.units[3]);
	step(hurt, 40);
	expect(hurt.units[3].hp).toBe(550);
});
it("cancel before and after blade contact, no rollback or repeated hit", () => {
	const a = chaseTest(3);
	step(a, 10);
	step(a, 1, "boost");
	step(a, 30);
	expect(a.units[3].hp).toBe(550);
	const b = chaseTest(3);
	step(b, 16);
	step(b, 1, "boost");
	step(b, 30);
	expect(b.units[3].hp).toBe(460);
});
it("simultaneous thrust and rifle sustain both layers until a fresh cancel", () => {
	const g = duel();
	step(g, 17, "boost", "fire");
	expect(g.p.boost).toBe(true);
	expect(g.p.ammo).toBe(5);
	expect(Math.hypot(g.p.vx, g.p.vz)).toBeGreaterThan(30);
	step(g, 1, "fire");
	step(g, 1, "boost", "fire");
	expect(g.p.act).toBe("");
	expect(g.p.boost).toBe(true);
	expect(g.p.ammo).toBe(5);
});
it("last 12 EN buys an actual cancel burst even when the tank hits zero", () => {
	const g = duel();
	g.p.energy = 12;
	g.p.delay = 1;
	step(g, 5, "heavy");
	step(g, 10, "boost");
	expect(g.p.empty).toBe(true);
	expect(Math.hypot(g.p.vx, g.p.vz)).toBeCloseTo(35);
	step(g, 21, "boost");
	expect(g.p.boost).toBe(false);
	expect(g.p.cd).toBe(0);
});
