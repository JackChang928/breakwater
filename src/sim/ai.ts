import { dt, exit } from "./config";
import { angle, along, dist, move, route, wrap, type Point } from "./world";
import { input, sees, type Game, type Unit } from "./game";
export function mind() {
	return {
		mode: "Patrol",
		alert: 0,
		shot: 0,
		goal: { x: 0, z: 0 },
		a: input(),
		guard: 0,
		last: { x: 0, z: 0 },
		stuck: 0,
	};
}
export function alert(g: Game, u: Unit, point: Point) {
	for (const v of g.units)
		if (v.group === u.group && u.group && u.group !== 4 && v.hp) {
			if (v.ai.alert < g.t) v.ai.mode = "Alert";
			v.ai.alert = g.t + 4;
			v.ai.goal = { x: point.x, z: point.z };
		}
}
export function decide(g: Game, u: Unit) {
	const { ai, s } = u,
		p = g.p,
		a = input(),
		friend = !u.group,
		time = g.t;
	const possible = g.units.filter(
		(v) =>
			v.hp &&
			!!v.group !== !!u.group &&
			dist(v, u) < (friend ? 54 : ai.alert > time ? 55 : 39) &&
			sees(u, v),
	);
	const threat = (v: Unit) =>
		dist(u, v) + (friend ? dist(v, p) * 0.4 : v.id === 1 ? -5 : 0);
	possible.sort((l, r) => threat(l) - threat(r));
	let t: Unit | undefined = possible[0],
		goal: Point = u.home;
	if (friend) {
		const side = u.id === 1 ? -1 : 1,
			cover = g.order === 2 || dist(p, exit) < 14;
		const rescue = possible.filter((v) => v.target === 0 || dist(v, p) < 14);
		const focus = possible.find((v) => v.id === p.target);
		if (cover) t = possible.sort((a, b) => dist(p, a) - dist(p, b))[0];
		else if (g.order === 1 && focus) t = focus;
		else if (
			s.role === "tank" &&
			(rescue.length >= 2 || g.hurt > time || p.hp < 400)
		)
			t = rescue.find((v) => v !== focus) ?? t;
		const direction = t ? angle(p, t) : g.yaw;
		goal = along(
			along(p, direction, cover ? 3 : 7),
			direction + (side * Math.PI) / 2,
			cover ? 4 : 7,
		);
		ai.mode = cover ? "Cover" : "Formation";
		if (t && !cover && dist(p, t) < 60) {
			ai.mode = t === focus ? "Focus" : rescue.includes(t) ? "Rescue" : "Flank";
			goal =
				s.role === "tank"
					? along(p, direction, Math.min(dist(p, t) * 0.57, 12))
					: along(
							along(p, direction, u.hp < 280 ? -10 : 5),
							direction + Math.PI / 2,
							14,
						);
			if (s.role === "wing") t.mark = time + 1;
		}
		if (dist(u, p) > 24 || dist(p, exit) < 12) {
			goal = dist(p, exit) < 12 ? along(exit, (side * Math.PI) / 2, 5) : p;
			t = undefined;
		}
	} else if (
		dist(u, u.home) > 49 ||
		(ai.mode === "Disengage" && dist(u, u.home) > 10)
	) {
		ai.mode = "Disengage";
		t = undefined;
		ai.alert = 0;
	} else if (t) {
		alert(g, u, t);
		ai.mode = "Engage";
		const d = dist(u, t),
			reach = s.reach;
		goal = along(t, angle(t, u), reach);
		if (s.role === "tank") {
			const partner = g.units.find(
				(v) => v !== u && v.group === u.group && v.hp,
			);
			if (partner && dist(t, partner) < 32)
				goal = along(partner, angle(partner, t), 6);
		} else if (Math.abs(d - reach) < 6 && s.role !== "rush") {
			ai.mode = "Reposition";
			goal = along(
				u,
				angle(u, t) + (Math.PI / 2) * Math.sign(Math.sin(time * 0.85 + u.id)),
				5,
			);
		}
	} else if (ai.alert > time) {
		ai.mode = "Alert";
		goal = ai.goal;
	} else {
		ai.mode = "Patrol";
		goal = along(u.home, time * 0.35 + u.id, 5);
	}
	u.target = t?.id ?? -1;
	if (t) {
		const d = dist(u, t);
		if (
			s.role === "tank" &&
			u.energy > 23 &&
			t.act &&
			ai.guard < time - 2 &&
			g.random() < 0.42
		)
			ai.guard = time + 0.52;
		if (time < ai.guard) a.keys.add("guard");
		else if (!u.act && time >= ai.shot && !u.reload) {
			const melee = d < 7,
				heavy =
					!u.cd && (s.role === "gun" || s.role === "tank") && g.random() < 0.38;
			a.keys.add(melee ? "blade" : heavy ? "heavy" : "fire");
			ai.shot = time + s.pace + g.random() * 0.46;
		}
	}
	ai.stuck = dist(ai.last, u) < 0.12 && dist(u, goal) > 3 ? ai.stuck + 1 : 0;
	ai.last = { x: u.x, z: u.z };
	const next = route(u, goal);
	if (dist(u, goal) > 1.6) {
		const h = angle(u, next) + (ai.stuck > 5 ? Math.PI / 2 : 0);
		a.x = Math.sin(h);
		a.z = -Math.cos(h);
		if (
			((friend && dist(p, u) > 16) ||
				(s.role === "rush" && t && dist(u, t) > 12)) &&
			u.energy > 25 &&
			!a.keys.size
		)
			a.keys.add("boost");
	}
	ai.a = a;
}
export function aiStep(g: Game) {
	for (const u of g.units.slice(1, 9)) {
		if (!u.hp) continue;
		if ((g.frame + u.id) % 8 === 0) decide(g, u);
		const a = u.ai.a;
		if (
			u.target >= 0 &&
			(!g.units[u.target].hp || !sees(u, g.units[u.target]))
		) {
			u.target = -1;
			a.keys.clear();
		}
		g.control(u, a, new Set());
		for (const v of g.units)
			if (v !== u && v.hp && Math.abs(v.y - u.y) < 4) {
				const d = dist(u, v),
					r = v.group === 4 ? 7 : 2.9;
				if (d < r) {
					const n = angle(v, u);
					move(u, Math.sin(n) * (r - d) * 0.32, -Math.cos(n) * (r - d) * 0.32);
				}
			}
	}
	bossStep(g);
}
export const patterns = ["扇形掃射", "重力衝擊", "定點炮擊"];
export class Boss {
	mode = "idle";
	phase = 1;
	index = 0;
	left = 0;
	next = 0;
	turn = 0;
	points: Point[] = [];
	struck = new Set<number>();
	cool = [0, 0, 0];
}
function bossStep(g: Game) {
	const b = g.boss,
		u = g.units[9];
	if (!u.hp) return;
	b.phase = u.hp <= 1350 ? 2 : 1;
	b.left -= dt;
	if (b.mode === "recover" && b.left <= 0) b.mode = "idle";
	if (b.mode === "idle") {
		const t = g.units.find(
			(v) => v.hp && !v.group && dist(u, v) < 55 && sees(u, v),
		);
		u.target = t?.id ?? -1;
		if (!t) return;
		const yaw = angle(u, t);
		u.yaw += wrap(yaw - u.yaw) * 0.05;
		if (dist(u, t) > 31 && dist(u, u.home) < 5)
			move(u, Math.sin(yaw) * dt, -Math.cos(yaw) * dt, 6);
		if (g.t < b.next || b.cool[b.index] > g.t) return;
		b.turn = b.index;
		b.index = (b.index + 1) % 3;
		b.points = [
			{ x: t.x, z: t.z },
			along(t, yaw + 1.32, 8),
			along(t, yaw - 1.32, 8),
		];
		u.yaw = yaw;
		b.mode = "warn";
		b.left = [1.2, 1, 1.3][b.turn];
		b.struck.clear();
		b.cool[b.turn] = g.t + [6, 7, 5][b.turn];
		g.emit("alarm", u);
	}
	if (b.mode === "warn" && b.left <= 0) {
		b.mode = "strike";
		b.left = b.turn === 0 ? 1.15 : 0.32;
		g.emit("blast", u);
	}
	if (b.mode !== "strike") return;
	for (const v of g.units.slice(0, 3)) {
		if (!v.hp || b.struck.has(v.id)) continue;
		const d = dist(u, v),
			theta = wrap(angle(u, v) - u.yaw);
		const hit =
			b.turn === 0
				? d < 58 &&
					Math.abs(theta - (0.68 - (1.36 * b.left) / 1.15)) < 0.08 &&
					sees(u, v)
				: b.turn === 1
					? d < 23 && v.y < 4 && sees(u, v)
					: b.points.some((q) => dist(q, v) < 6);
		if (hit) {
			b.struck.add(v.id);
			g.damage(v, [135, 165, 150][b.turn], u, true);
		}
	}
	if (b.left <= 0) {
		b.mode = "recover";
		b.left = 1;
		b.next = g.t + (b.phase === 2 ? 1.55 : 1.85);
	}
}
