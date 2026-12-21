import { data, exit, dt } from "./config";
import { dist, hitWall, type Point } from "./world";
import type { Game } from "./game";
import { center } from "./game";
export type Item = Point & {
	id: number;
	name: string;
	value: number;
	taken: boolean;
};
export class Mission {
	items: Item[] = [
		{ ...data, id: -1, name: "資料箱", value: 1000, taken: false },
	];
	near?: Item;
	progress = 0;
	extraction = 0;
	zone = false;
	value = 0;
	count = 0;
	core = false;
	lastHit = -10;
	get hasData() {
		return this.items[0].taken;
	}
	update(g: Game, use: boolean) {
		const p = g.p;
		for (const e of g.events)
			if (e.kind === "wreck" && e.source >= 3) {
				const boss = e.source === 9;
				this.items.push({
					id: e.source,
					x: e.x,
					z: e.z,
					name: boss ? "核心" : "殘骸",
					value: boss ? 5000 : 250,
					taken: false,
				});
			}
		if (!p.hp || g.frame >= 720 * 60) {
			g.result = "失敗";
			return;
		}
		const near = this.items.find(
			(i) =>
				!i.taken &&
				Math.hypot(i.x - p.x, i.z - p.z, p.y) <= 6 &&
				hitWall(center(p), { x: i.x, y: 1, z: i.z }) === 1,
		);
		if (near !== this.near || !use) this.progress = 0;
		this.near = near;
		if (near && use) this.progress += dt;
		if (near && this.progress >= 1.5 - 1e-8) {
			near.taken = true;
			this.value += near.value;
			this.count++;
			this.core ||= near.id === 9;
			this.near = undefined;
			this.progress = 0;
			g.emit("pickup", p);
		}
		this.zone = dist(p, exit) <= 9 && p.y < 0.2;
		if (!this.zone || !this.hasData || this.lastHit === g.t)
			this.extraction = 0;
		else this.extraction += dt;
		if (this.extraction >= 5 - 1e-8) g.result = "成功";
	}
}
