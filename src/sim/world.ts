import { walls } from "./config";
export type Point = { x: number; z: number };
export type V = Point & { y: number };
export const clamp = (v: number, lo: number, hi: number) =>
	Math.max(lo, Math.min(v, hi));
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const angle = (a: Point, b: Point) => Math.atan2(b.x - a.x, a.z - b.z);
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const along = (a: Point, yaw: number, d: number) => ({
	x: a.x + Math.sin(yaw) * d,
	z: a.z - Math.cos(yaw) * d,
});
export function hitWall(a: V, b: V, pad = 0) {
	let first = 1;
	for (const w of walls) {
		let lo = 0,
			hi = first;
		for (const key of ["x", "z", "y"] as const) {
			const center = key === "y" ? w.h / 2 : w[key],
				r = (key === "x" ? w.w : key === "z" ? w.d : w.h) / 2 + pad;
			const delta = b[key] - a[key] || 1e-10,
				t = (center - a[key]) / delta,
				l = r / Math.abs(delta);
			lo = Math.max(lo, t - l);
			hi = Math.min(hi, t + l);
			if (lo > hi) break;
		}
		if (lo <= hi) first = lo;
	}
	return first;
}
export function floor(a: V, r = 1.15) {
	let h = 0;
	for (const w of walls)
		if (
			a.y >= w.h - 0.001 &&
			Math.abs(a.x - w.x) < w.w / 2 + r &&
			Math.abs(a.z - w.z) < w.d / 2 + r
		)
			h = Math.max(h, w.h);
	return h;
}
export function move(a: V, x: number, z: number, r = 1.15) {
	for (const k of ["x", "z"] as const) {
		const limit = (k === "x" ? 110 : 90) - r;
		a[k] = clamp(a[k] + (k === "x" ? x : z), -limit, limit);
		for (const w of walls) {
			const dx = w.w / 2 + r,
				dz = w.d / 2 + r;
			if (
				a.y < w.h - 0.001 &&
				Math.abs(a.x - w.x) < dx &&
				Math.abs(a.z - w.z) < dz
			) {
				const size = k === "x" ? dx : dz;
				a[k] = w[k] + (a[k] < w[k] ? -1 : 1) * (size + 0.0001);
			}
		}
	}
}
const clear = (a: Point, b: Point) =>
	hitWall({ x: a.x, y: 1, z: a.z }, { x: b.x, y: 1, z: b.z }, 1.28) === 1;
const nodes = walls
	.flatMap((w) =>
		[0, 1, 2, 3].map((i) => ({
			x: w.x + (w.w / 2 + 1.85) * (i % 2 ? 1 : -1),
			z: w.z + (w.d / 2 + 1.85) * (i < 2 ? 1 : -1),
		})),
	)
	.filter((n) => Math.abs(n.x) < 108 && Math.abs(n.z) < 88 && clear(n, n));
const edges = nodes.map((a) =>
	nodes.map((b) => (clear(a, b) ? dist(a, b) : Infinity)),
);
// Dijkstra on expanded obstacle corners. Return the first visible turn.
export function route(a: Point, dest: Point) {
	const start = { x: a.x, z: a.z };
	for (const w of walls)
		if (
			Math.abs(w.x - start.x) < w.w / 2 + 1.3 &&
			Math.abs(w.z - start.z) < w.d / 2 + 1.3
		) {
			if (Math.abs(w.x - start.x) - w.w / 2 > Math.abs(w.z - start.z) - w.d / 2)
				start.x = w.x + Math.sign(start.x - w.x) * (w.w / 2 + 1.4);
			else start.z = w.z + Math.sign(start.z - w.z) * (w.d / 2 + 1.4);
		}
	if (clear(start, dest)) return dest;
	const costs = nodes.map((n) => (clear(start, n) ? dist(start, n) : Infinity)),
		first = nodes.slice(),
		done = new Set<number>();
	let best = Infinity,
		goal = dest;
	while (done.size < nodes.length) {
		let i = -1;
		for (let j = 0; j < nodes.length; j++)
			if (!done.has(j) && costs[j] < (i < 0 ? best : costs[i])) i = j;
		if (i < 0) break;
		done.add(i);
		const total = costs[i] + dist(nodes[i], dest);
		if (total < best && clear(nodes[i], dest)) {
			best = total;
			goal = first[i];
		}
		edges[i].forEach((d, k) => {
			if (costs[i] + d < costs[k]) {
				costs[k] = costs[i] + d;
				first[k] = first[i];
			}
		});
	}
	return goal;
}
