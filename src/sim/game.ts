import { Mission } from "./mission";
import { Boss, aiStep, mind, alert } from "./ai";
import {
	dt,
	drive,
	chase,
	arms,
	guard,
	fcs,
	roster,
	types,
	type Kind,
} from "./config";
import {
	move,
	clamp,
	hitWall,
	floor,
	angle,
	dist,
	wrap,
	along,
	type V,
} from "./world";
export type Intent = { x: number; z: number; keys: Set<string> };
export function input(): Intent {
	return { x: 0, z: 0, keys: new Set() };
}
export function unit(
	kind: Kind,
	group: number,
	x: number,
	z: number,
	id: number,
) {
	const s = types[kind];
	return {
		id,
		kind,
		s,
		group,
		x,
		z,
		y: 0,
		vx: 0,
		vz: 0,
		vy: 0,
		hp: s.hp,
		energy: s.energy,
		yaw: group ? Math.PI : 0,
		boost: false,
		boostTime: 0,
		coast: 0,
		startX: 0,
		startZ: 0,
		glideX: 0,
		glideZ: 0,
		thrustYaw: 0,
		chaseId: -1,
		lockYaw: 0,
		lockout: false,
		holdPose: 0,
		kickX: 0,
		kickZ: 0,
		stunTime: 0,

		act: "" as Action,
		age: 0,
		ammo: arms.fire.mag,
		reload: 0,
		cd: 0,
		flash: 0,
		land: 0,
		target: -1,
		delay: 0,
		empty: false,
		used: false,
		immune: 0,
		dead: 0,
		buffer: "",
		ttl: 0,
		home: { x, z },
		mark: 0,
		ai: mind(),
		prev: { x, y: 0, z },
	};
}
export type Unit = ReturnType<typeof unit>;
type Attack = keyof typeof arms;
type Action = Attack | "dash" | "" | "guard" | "release" | "hit";
type Shot = V & {
	owner: Unit;
	vx: number;
	vy: number;
	vz: number;
	left: number;
	heavy: boolean;
};
export type Fx = V & { kind: string; source: number; time: number };
export const center = (u: Unit) => ({ x: u.x, y: u.y + u.s.scale * 3, z: u.z });
export const sees = (a: Unit, b: Unit) => hitWall(center(a), center(b)) === 1;
const hostile = (a: Unit, b: Unit) => !!a.group !== !!b.group;
function ease(f: number) {
	const x = clamp(f, 0, 1);
	return x * x * (3 - 2 * x);
}
function turn(current: number, next: number, rate: number) {
	return current + clamp(wrap(next - current), -rate * dt, rate * dt);
}
export class Game {
	hint = "";
	hintUntil = 0;
	warn(text: string) {
		this.hint = text;
		this.hintUntil = this.t + 0.55;
	}

	units = roster.map((r, i) => unit(...r, i));
	p = this.units[0];
	t = 0;
	yaw = 0;
	pitch = 0;
	order = 0;
	result = "";
	shots: Shot[] = [];
	spare: Shot[] = [];
	events: Fx[] = [];
	previous = new Set<string>();
	blocked = 0;
	freeUntil = 0;
	pending = -1;
	acquire = 0;
	cycle: number[] = [];
	mission = new Mission();
	ai = true;
	boss = new Boss();
	frame = 0;
	hurt = 0;
	seed = 731;
	random() {
		this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
		return this.seed / 4294967296;
	}
	emit(kind: string, u: Unit, at = center(u)) {
		this.events.push({ ...at, kind, time: this.t, source: u.id });
	}
	lock(switching: boolean) {
		const p = this.p,
			old = this.units[p.target];
		if (old) {
			this.blocked = sees(p, old) ? 0 : this.blocked + dt;
			if (!old.hp || dist(p, old) > fcs.track || this.blocked >= fcs.grace) {
				p.target = -1;
				this.blocked = 0;
			}
		}
		if (p.target < 0 || switching) {
			const delta = (u: Unit) => Math.abs(wrap(angle(p, u) - this.yaw));
			const ids = this.units
				.filter(
					(u) =>
						u.hp &&
						u.group &&
						dist(p, u) <= fcs.range &&
						delta(u) <= fcs.cone &&
						sees(p, u),
				)
				.sort(
					(a, b) =>
						delta(a) - delta(b) || dist(p, a) - dist(p, b) || a.id - b.id,
				)
				.map((u) => u.id);
			if (switching) {
				const order = this.cycle
					.filter((n) => ids.includes(n))
					.concat(ids.filter((n) => !this.cycle.includes(n)));
				this.cycle = order;
				const next = order[(order.indexOf(p.target) + 1) % order.length];
				if (next !== undefined) {
					this.pending = next;
					p.target = -1;
					this.acquire = 0;
					this.blocked = 0;
				}
			}
			if (!ids.includes(this.pending)) {
				this.pending = ids[0] ?? -1;
				this.acquire = 0;
				this.cycle = ids;
			}
			if (this.pending >= 0) this.acquire += dt;
			if (this.pending >= 0 && this.acquire >= fcs.delay) {
				p.target = this.pending;
				this.pending = -1;
			}
		}
		const target = this.units[p.target];
		if (target) {
			this.yaw += wrap(angle(p, target) - this.yaw) * 0.14;
			this.pitch *= 0.92;
		}
	}
	change(u: Unit, act: Action) {
		u.act = act;
		u.age = 0;
		u.used = false;
		// Ranged attacks share the upper body while propulsion keeps its own clock.
		if (!u.hp || u !== this.p || (act && act !== "fire" && act !== "heavy"))
			u.boost = false;
		u.coast = 0;
		u.holdPose = 0;
		if (act === "hit" || !u.hp) u.chaseId = -1;
	}
	spend(u: Unit, n: number) {
		u.energy = Math.max(0, u.energy - n);
		if (!u.energy) u.empty = true;
		u.delay = drive.delay;
	}
	ignite(u: Unit, cancel: boolean, heading: number) {
		const cost = cancel ? drive.cancel : drive.ignition;
		if (u.empty || u.energy < cost) return false;
		this.change(u, "");
		u.boost = true;
		u.boostTime = 0;
		u.startX = u.vx;
		u.startZ = u.vz;
		u.thrustYaw = heading;
		this.spend(u, cost);
		u.ttl = 0;
		if (cancel) {
			u.lockout = true;
			u.chaseId = -1;
			this.emit("cancel", u);
		}
		return true;
	}
	startMelee(u: Unit, t: Unit) {
		const d = dist(u, t),
			reach = t.group === 4 ? 8 : chase.reach;
		if (!t.hp || !sees(u, t) || Math.abs(t.y - u.y) > 5) {
			this.warn("格鬥路徑受阻");
			return;
		}
		if (d > chase.range) {
			this.warn("格鬥距離超過 28m");
			return;
		}
		if (d > reach) {
			const cost = d > chase.far ? chase.farCost : chase.cost;
			if (u.empty || u.energy < cost) {
				this.warn("格鬥衝刺能量不足");
				return;
			}
			this.spend(u, cost);
			this.change(u, "dash");
			this.emit("dash", u);
		} else this.change(u, "blade");
		this.hintUntil = 0;
		u.chaseId = t.id;
		u.lockYaw = angle(u, t);
		u.ttl = 0;
	}
	control(u: Unit, a: Intent, pressed: Set<string>) {
		const k = a.keys,
			player = u === this.p,
			dir = player ? this.yaw : 0;
		const len = Math.min(1, Math.hypot(a.x, a.z));
		const locked = this.units[u.target];
		const attacking =
			u.act === "dash" || u.act === "blade" || u.act === "combo";
		let t = player && attacking ? this.units[u.chaseId] : locked;
		if (player && attacking) u.yaw = u.lockYaw;
		else
			u.yaw = t
				? angle(u, t)
				: player
					? dir
					: len
						? Math.atan2(a.x, -a.z)
						: u.yaw;
		let heading = len ? dir + Math.atan2(a.x, -a.z) : u.yaw;
		u.cd = Math.max(0, u.cd - dt);
		u.delay -= dt;
		u.immune -= dt;
		u.ttl -= dt;
		if (u.holdPose > 0) u.holdPose -= dt;
		else u.age += dt;
		if (u.reload > 0) {
			u.reload = Math.max(0, u.reload - dt);
			if (!u.reload) u.ammo = arms.fire.mag;
		}
		if (!k.has("blade") && !k.has("fire") && !k.has("heavy")) u.lockout = false;
		const cmd = ["boost", "rise", "blade", "heavy", "fire", "guard"].find((v) =>
			pressed.has(v),
		);
		if (cmd) {
			u.buffer = cmd;
			u.ttl = 0.12;
		}
		const want = (v: string) => k.has(v) || (u.ttl > 0 && u.buffer === v);
		const attack = (v: string) => want(v) && (!u.lockout || pressed.has(v));
		const grounded = u.y <= floor(u) && u.vy <= 0;
		if (u.act === "hit" && u.age >= 0) this.change(u, "");
		if (u.act === "release" && u.age >= guard.end) this.change(u, "");
		if (u.act === "guard" && !k.has("guard")) this.change(u, "release");
		// A fresh tap wins before emission. An emitted shot or a recorded hit is never rolled back.
		const cancel =
			player && pressed.has("boost") && (u.act === "dash" || u.act in arms);
		const cancelled = cancel && this.ignite(u, true, heading);
		if (cancel && !cancelled) this.warn("取消需要 12 EN");
		if (u.act === "dash") {
			if (
				!t?.hp ||
				t.id !== u.target ||
				!sees(u, t) ||
				Math.abs(t.y - u.y) > 5 ||
				u.age >= chase.timeout
			) {
				this.change(u, "release");
				u.lockout = true;
			} else {
				u.lockYaw = turn(u.lockYaw, angle(u, t), chase.turn);
				u.yaw = u.lockYaw;
				if (dist(u, t) <= (t.group === 4 ? 8 : chase.reach)) {
					this.change(u, "blade");
					u.vx *= 0.18;
					u.vz *= 0.18;
				}
			}
		}
		if (u.act in arms) {
			const spec = arms[u.act as Attack];
			if (!u.used && u.age >= spec.wind - 1e-8) {
				if (u.act === "fire" || u.act === "heavy") {
					if (u.act === "heavy") u.cd = arms.heavy.cd;
					this.launch(u, u.act === "heavy");
					u.used = true;
				} else if (
					t?.hp &&
					dist(u, t) < (t.group === 4 ? 9 : 4.9) &&
					Math.abs(u.y - t.y) < 5 &&
					Math.abs(wrap(angle(u, t) - u.yaw)) < chase.arc &&
					sees(u, t) &&
					u.age <= spec.wind + spec.active
				) {
					this.damage(t, spec.damage * u.s.power, u, true);
					this.emit("slash", u);
					u.used = true;
					u.holdPose = 0.065;
				}
			}
			if (u.age >= spec.end - 1e-8) this.change(u, "");
			else if (
				u.act === "blade" &&
				u.age >= spec.wind + spec.active - 1e-8 &&
				attack("blade") &&
				t?.hp
			) {
				this.change(u, "combo");
				u.lockYaw = angle(u, t);
				u.ttl = 0;
			}
		}
		if (!u.act && !cancelled) {
			if (
				player &&
				!u.boost &&
				pressed.has("boost") &&
				!this.ignite(u, false, heading)
			)
				this.warn("推進能量不足");
			if (want("guard") && !u.empty && u.energy >= guard.cost)
				this.change(u, "guard");
			else if (want("rise") && grounded && u.energy >= drive.jump && !u.empty) {
				u.vy = Math.sqrt(2 * drive.gravity * drive.height);
				this.spend(u, drive.jump);
				this.emit("rise", u);
				u.ttl = 0;
			} else if (
				attack("blade") &&
				locked &&
				(player || dist(u, locked) <= 8)
			) {
				if (player) {
					t = locked;
					this.startMelee(u, locked);
				} else this.change(u, "blade");
			} else if (attack("heavy") && !u.cd) this.change(u, "heavy");
			else if (attack("fire") && u.ammo) this.change(u, "fire");
			else if (!player) u.boost = want("boost") && !u.empty;
			if (u.act) u.ttl = 0;
		}
		if (
			player &&
			u.boost &&
			u.boostTime >= drive.minimum &&
			(!k.has("boost") || u.empty)
		) {
			u.boost = false;
			u.coast = drive.coast;
			u.glideX = u.vx;
			u.glideZ = u.vz;
		}
		if (u.boost) {
			u.boostTime += dt;
			this.spend(u, drive.drain * dt);
			if (!player && u.empty) u.boost = false;
		} else if (
			grounded &&
			u.act !== "hit" &&
			u.act !== "guard" &&
			u.act !== "dash" &&
			u.delay <= 0
		) {
			u.energy = Math.min(u.s.energy, u.energy + drive.regen * dt);
			if (u.energy >= 15) u.empty = false;
		}
		let speed = (u.boost ? u.s.boost : u.s.speed) * len;
		if (u.boost && !len) speed = u.s.boost;
		if (u.act === "hit") speed = 0;
		else if (u.act) speed *= 0.52;
		if ((u.act === "blade" || u.act === "combo") && t && u.age < 0.22) {
			heading = u.yaw;
			speed = clamp(
				(dist(u, t) - (t.group === 4 ? 7 : 3)) * 8,
				0,
				player ? 10 : 23,
			);
		}
		if (player && u.act === "dash") {
			const speed = Math.min(
				chase.speed * ease((u.age + 0.04) / 0.16),
				Math.max(0, dist(u, t) - (t.group === 4 ? 7 : 3)) / dt,
			);
			u.vx = Math.sin(u.lockYaw) * speed;
			u.vz = -Math.cos(u.lockYaw) * speed;
		} else if (player && u.boost) {
			if (len) u.thrustYaw = turn(u.thrustYaw, heading, 7.5);
			const ramp = ease(u.boostTime / drive.ramp);
			const speed =
				drive.peak +
				(drive.boost - drive.peak) *
					ease((u.boostTime - drive.burst) / (drive.cruise - drive.burst));
			u.vx = u.startX * (1 - ramp) + Math.sin(u.thrustYaw) * speed * ramp;
			u.vz = u.startZ * (1 - ramp) - Math.cos(u.thrustYaw) * speed * ramp;
		} else if (player && u.coast > 0) {
			u.coast = Math.max(0, u.coast - dt);
			const remain = ease(u.coast / drive.coast);
			u.vx = u.glideX * remain + Math.sin(heading) * speed * (1 - remain);
			u.vz = u.glideZ * remain - Math.cos(heading) * speed * (1 - remain);
		} else {
			const blend = u.boost
				? 0.32
				: u.s.role === "tank"
					? 0.15
					: u.s.role === "wing"
						? 0.27
						: 0.21;
			u.vx += (Math.sin(heading) * speed - u.vx) * blend;
			u.vz += (-Math.cos(heading) * speed - u.vz) * blend;
		}
		const dx = (u.vx + u.kickX) * dt,
			dz = (u.vz + u.kickZ) * dt,
			x = u.x,
			z = u.z;
		move(u, dx, dz);
		u.kickX *= 0.84;
		u.kickZ *= 0.84;
		if (u.act === "dash" && Math.hypot(u.x - x - dx, u.z - z - dz) > 0.01) {
			this.change(u, "release");
			u.lockout = true;
			u.vx = u.vz = 0;
		}
		const ground = floor(u);
		if (u.y > ground || u.vy > 0) {
			u.vy -= (u.empty ? 48 : drive.gravity) * dt;
			u.y += u.vy * dt;
			if (u.y <= ground) {
				u.y = ground;
				u.vy = 0;
				u.delay = drive.delay;
				u.land = 0.2;
				this.emit("land", u);
			}
		}
	}
	damage(v: Unit, n: number, from: Unit, strong = false) {
		if (!v.hp) return;
		if (v === this.p) {
			this.hurt = this.t + 2;
			this.mission.lastHit = this.t;
		}
		if (v.group === 4 && this.boss.mode === "recover") n *= 1.2;
		if (v.group) alert(this, v, from);
		const blocked =
			v.act === "guard" &&
			v.age >= guard.wind &&
			Math.abs(wrap(angle(v, from) - v.yaw)) <= guard.cone &&
			v.energy >= guard.cost;
		if (blocked) {
			this.spend(v, guard.cost);
			n *= guard.factor;
		}
		v.hp = Math.max(0, v.hp - Math.round(n));
		v.flash = 0.14;
		if (v.group !== 4) {
			const push =
				(blocked
					? 2
					: strong
						? from.act === "combo"
							? 40
							: from.act === "blade"
								? 16
								: 26
						: 2.8) / v.s.scale;
			const away = angle(from, v);
			v.kickX = Math.sin(away) * push;
			v.kickZ = -Math.cos(away) * push;
		}
		if (from === this.p && from.act !== "blade" && from.act !== "combo")
			this.emit(strong ? "crush" : "confirm", v);

		this.emit(blocked ? "block" : "impact", v);
		if (!v.hp) {
			v.ai.mode = "Destroyed";
			this.change(v, "");
			this.emit("wreck", v);
			return;
		}
		if (
			v.group !== 4 &&
			((!blocked && v.immune <= 0) || (blocked && v.energy < 10))
		) {
			this.change(v, "hit");
			v.stunTime = strong ? 0.45 : 0.18;
			v.age = -v.stunTime;
			v.immune = 0.78;
			v.ttl = 0;
		}
	}
	launch(u: Unit, heavy: boolean) {
		const spec = heavy ? arms.heavy : arms.fire,
			t = this.units[u.target],
			start = center(u);
		if (!heavy) {
			u.ammo--;
			if (!u.ammo) u.reload = arms.fire.reload;
		}
		const goal = t ? center(t) : { ...along(u, u.yaw, 60), y: start.y };
		if (t) {
			const time = (dist(u, t) / spec.speed) * (u === this.p ? fcs.lead : 0.38);
			goal.x += time * t.vx;
			goal.z += time * t.vz;
			if (u !== this.p) {
				goal.x += (this.random() - 0.5) * 3;
				goal.z += (this.random() - 0.5) * 3;
			}
		}
		const x = goal.x - start.x,
			y = goal.y - start.y,
			z = goal.z - start.z,
			f = spec.speed / Math.max(0.01, Math.hypot(x, y, z));
		const shot = this.spare.pop() ?? ({} as Shot);
		this.shots.push(
			Object.assign(shot, start, {
				owner: u,
				vx: x * f,
				vy: y * f,
				vz: z * f,
				left: spec.range,
				heavy,
			}),
		);
		for (const v of this.units)
			if (v.group && !u.group && dist(v, u) < 32) alert(this, v, u);
		this.emit(heavy ? "cannon" : "pulse", u);
	}
	projectiles() {
		for (let i = this.shots.length - 1; i >= 0; i--) {
			const b = this.shots[i],
				spec = b.heavy ? arms.heavy : arms.fire;
			const step = Math.min(dt, b.left / spec.speed),
				x = b.vx * step,
				y = b.vy * step,
				z = b.vz * step;
			let first = hitWall(b, { x: b.x + x, y: b.y + y, z: b.z + z }),
				victim: Unit | undefined;
			for (const u of this.units) {
				if (!u.hp || !hostile(u, b.owner)) continue;
				const c = center(u),
					dx = c.x - b.x,
					dy = c.y - b.y,
					dz = c.z - b.z;
				const r = u.group === 4 ? 6 : 1.53 * u.s.scale;
				const len = x * x + y * y + z * z,
					dot = x * dx + y * dy + z * dz,
					det = dot * dot - len * (dx * dx + dy * dy + dz * dz - r * r);
				if (det < 0 || dot + Math.sqrt(det) < 0) continue;
				const f = Math.max(0, (dot - Math.sqrt(det)) / len);
				if (f < first) {
					first = f;
					victim = u;
				}
			}
			b.x += first * x;
			b.y += first * y;
			b.z += first * z;
			b.left -= step * spec.speed;
			if (victim || first < 1 || b.left <= 0.00001) {
				if (b.heavy) this.emit("burst", b.owner, { x: b.x, y: b.y, z: b.z });
				for (const u of this.units)
					if (
						u === victim ||
						(b.heavy &&
							u.hp &&
							hostile(u, b.owner) &&
							Math.hypot(u.x - b.x, u.z - b.z, center(u).y - b.y) <
								arms.heavy.radius &&
							hitWall(center(u), b) === 1)
					)
						this.damage(u, spec.damage * b.owner.s.power, b.owner, b.heavy);
				this.spare.push(b);
				this.shots.splice(i, 1);
			}
		}
	}
	tick(a: Intent) {
		if (this.result) return;
		this.events.length = 0;
		this.t += dt;
		for (const u of this.units) {
			u.flash -= dt;
			u.land -= dt;
			if (!u.hp) u.dead += dt;
			Object.assign(u.prev, { x: u.x, y: u.y, z: u.z });
		}
		const pressed = new Set([...a.keys].filter((k) => !this.previous.has(k)));
		this.previous = a.keys;
		if (this.t >= this.freeUntil || pressed.has("lock")) {
			this.freeUntil = 0;
			this.lock(pressed.has("lock"));
		}
		this.control(this.p, a, pressed);
		this.frame++;
		if (this.ai) aiStep(this);
		this.projectiles();
		this.mission.update(this, a.keys.has("use"));
	}
}
