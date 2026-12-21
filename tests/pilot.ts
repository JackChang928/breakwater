import { data, exit } from "../src/sim/config";
import { Game, input } from "../src/sim/game";
import { angle, dist, type Point } from "../src/sim/world";
// Replay uses only normal stick, camera, firing and interaction intents.
export function pilot(boss: boolean) {
	const path: Point[] = [
		{ x: -53, z: 50 },
		{ x: -8, z: 49 },
		data,
		...(boss
			? [
					{ x: 2, z: 26 },
					{ x: 30, z: 42 },
					{ x: 57, z: 32 },
					{ x: 70, z: 6 },
				]
			: [{ x: -5, z: 61 }]),
		exit,
	];
	let n = 0;
	return (g: Game) => {
		const a = input(),
			p = g.p,
			m = g.mission;
		let q = path[n] ?? exit;
		const arena = boss && n === 6;
		if (arena && g.units[9].hp === 0 && !m.core)
			q = m.items.find((v) => v.id === 9) ?? q;
		const d = dist(p, q);
		if (d < 3 && !(q === data && !m.hasData) && !(arena && !m.core)) n++;
		const theta = angle(p, q) - g.yaw;
		if (d > 2.3) {
			a.x = Math.sin(theta);
			a.z = -Math.cos(theta);
		}
		if (p.target === -1)
			g.yaw += Math.atan2(Math.sin(theta), Math.cos(theta)) * 0.08;
		if ((q === data && d < 5) || (arena && m.near?.id === 9)) a.keys.add("use");
		if (arena && g.units[9].hp && d < 5 && p.target < 0)
			g.yaw = angle(p, g.units[9]);
		if (p.target >= 0) {
			a.keys.add("fire");
			if (!p.cd) a.keys.add("heavy");
			if (dist(p, g.units[p.target]) < 6) a.keys.add("blade");
		}
		return a;
	};
}
export function play(boss: boolean, trace = false) {
	const g = new Game(),
		next = pilot(boss);
	for (let i = 0; i < 60 * 180 && !g.result; i++) {
		g.tick(next(g));
		if (trace && i % 300 === 0)
			console.log(
				i / 60,
				Math.round(g.p.x),
				Math.round(g.p.z),
				g.p.hp,
				g.p.target,
				g.units.map((u) => u.hp).join(","),
				g.mission.count,
			);
	}
	return g;
}
