import * as T from "three";
import { el } from "./input";
import { icon } from "./icons";
import { data, exit, chase } from "./sim/config";
import { angle, dist, wrap, clamp } from "./sim/world";
import { sees, type Game } from "./sim/game";
import { patterns } from "./sim/ai";
import type { Sound } from "./audio";
export const clock = (n: number) =>
	new Date(Math.max(0, n) * 1000).toISOString().slice(14, 19);
function set(id: string, value: string) {
	const node = el(id);
	if (node.textContent !== value) node.textContent = value;
}
function bar(id: string, f: number) {
	el(id).style.width = `${f * 100}%`;
}
const cyan = "#5ffff3",
	orange = "#ffad35";
export class Hud {
	last = -1;
	pos = new T.Vector3();
	constructor(sound: Sound) {
		el("status").innerHTML =
			'<div class="callsign"><b>❯❯</b> KESTREL <strong id="hp"></strong></div><div class="meter"><i id="health"></i></div><div class="meter"><i id="energy"></i></div><div id="ammo"></div><aside id="wing"></aside>';
		el("mission").innerHTML =
			'<strong id="timer"></strong><span id="objective"></span>';
		el("labels").innerHTML =
			'<div id="brand"><b>❯❯</b> BREAKWATER</div><canvas id="radar" width="200" height="200"></canvas><button aria-label="靜音" id="sound">' +
			icon("sound") +
			'</button><div id="tip"></div><div id="target"><div id="foe"></div><div class="meter"><i id="enemyhp"></i></div></div><div id="boss"><span id="phase"></span><div class="meter"><i id="bhp"></i></div></div><div id="marker"></div><div id="message"></div><div id="hurt"></div>';
		el("sound").onclick = () => {
			sound.muted = !sound.muted;
			if (sound.muted) sound.stop();
			el("sound").innerHTML = icon(sound.muted ? "mute" : "sound");
		};
	}
	update(g: Game, c: T.Camera, now: number, playing: boolean) {
		const p = g.p,
			u = g.units[p.target],
			m = g.mission,
			q = m.hasData ? exit : data;
		const target = el("target");
		target.hidden = !u;
		target.classList.toggle("large", u?.group === 4);
		if (u) {
			const pos = this.pos.set(u.x, u.y + u.s.scale * 3, u.z).project(c);
			target.style.left = `${(pos.x + 1) * 50}vw`;
			target.style.top = `${(1 - pos.y) * 50}dvh`;
			target.style.color = g.blocked ? "#ffc85b" : "#ff5842";
		}
		if (now - this.last < 75 && !g.result) return;
		this.last = now;
		el("brand").hidden = playing || !!g.result;
		el("hurt").style.opacity = p.flash > 0 ? "1" : "0";
		set("hp", `${p.hp} / 900`);
		bar("health", p.hp / 900);
		bar("energy", p.energy / 100);
		el("energy").style.background = p.empty
			? "#ff5332"
			: p.delay > 0
				? "#ffa840"
				: cyan;
		set(
			"ammo",
			"EN " +
				Math.floor(p.energy) +
				"　▰ " +
				(p.reload ? `${p.reload.toFixed(1)}s` : `${p.ammo} / 6`) +
				"　◆ " +
				(p.cd ? `${p.cd.toFixed(1)}s` : "READY"),
		);
		set(
			"wing",
			g.units
				.slice(1, 3)
				.map(
					(v) =>
						v.kind.toUpperCase() +
						" " +
						(v.hp ? `${Math.ceil((v.hp / v.s.hp) * 100)}%` : "×"),
				)
				.join("　"),
		);
		set("timer", clock(Math.ceil(720 - g.t)));
		set("objective", m.hasData ? "前往撤離點" : "回收資料箱");
		set(
			"tip",
			playing && g.t < 3
				? "移動接敵　·　自動鎖定　·　長按射擊"
				: m.count
					? `${m.count} 件　${m.value} CR`
					: "",
		);
		(el("order").lastElementChild as HTMLElement).textContent = [
			"協同",
			"集火",
			"掩護",
		][g.order];
		(el("heavy").lastElementChild as HTMLElement).textContent = p.cd
			? p.cd.toFixed(1)
			: "重炮";
		const lunge =
			u &&
			!g.blocked &&
			dist(p, u) <= chase.range &&
			dist(p, u) > (u.group === 4 ? 8 : chase.reach);
		(el("blade").lastElementChild as HTMLElement).textContent = lunge
			? "格鬥衝"
			: "格鬥";
		el("use").hidden = !m.near;
		(el("use").lastElementChild as HTMLElement).textContent =
			m.near?.name ?? "回收";
		if (u) {
			set(
				"foe",
				(g.blocked ? "遮蔽" : u.kind.toUpperCase()) +
					" " +
					Math.ceil(dist(u, p)) +
					"m",
			);
			bar("enemyhp", u.hp / u.s.hp);
		}
		const boss = g.units[9],
			b = g.boss;
		el("boss").hidden = !boss.hp || dist(p, boss) > 63;
		bar("bhp", boss.hp / 2700);
		set(
			"phase",
			"MA  /  LEVIATHAN   0" +
				b.phase +
				"　" +
				(b.mode === "warn"
					? `⚠ ${patterns[b.turn]}`
					: b.mode === "recover"
						? "弱點暴露"
						: ""),
		);
		const diff = wrap(angle(p, q) - g.yaw);
		const x = clamp(50 + diff * 45, 22, 78);
		el("marker").style.left = `${x}%`;
		el("marker").style.top = u && Math.abs(x - 50) < 14 ? "48%" : "30%";
		set(
			"marker",
			(diff < -0.74 ? "◀ " : diff > 0.74 ? "▶ " : "◇ ") +
				Math.ceil(dist(p, q)) +
				" m",
		);
		set(
			"message",
			m.zone
				? !m.hasData
					? "尚缺任務資料"
					: g.t - m.lastHit < 0.45
						? "受擊中斷"
						: `撤離 ${Math.floor(m.extraction * 20)}%`
				: m.near
					? `長按回收 ${Math.floor((m.progress / 1.5) * 100)}%`
					: g.t < g.hintUntil
						? g.hint
						: p.act === "dash"
							? "» 格鬥衝刺"
							: p.empty
								? "推進耗盡"
								: p.act === "guard"
									? "◈ 防禦中"
									: "",
		);
		const r = (el("radar") as HTMLCanvasElement).getContext("2d");
		if (!r) return;
		r.clearRect(0, 0, 200, 200);
		r.strokeStyle = "#bbf3ff62";
		r.lineWidth = 2;
		r.beginPath();
		r.arc(100, 100, 58, 0, 7);
		r.stroke();
		r.beginPath();
		r.moveTo(0, 100);
		r.lineTo(200, 100);
		r.moveTo(100, 0);
		r.lineTo(100, 200);
		r.stroke();
		r.fillStyle = "#8addff33";
		r.beginPath();
		r.moveTo(100, 100);
		r.arc(100, 100, 99, -2.38, -0.76);
		r.fill();
		r.fillStyle = "white";
		r.beginPath();
		r.moveTo(100, 86);
		r.lineTo(111, 111);
		r.lineTo(100, 107);
		r.lineTo(89, 111);
		r.fill();
		const dot = (v: { x: number; z: number }, col: string, size: number) => {
			const a = angle(p, v) - g.yaw,
				d = Math.min(86, dist(p, v) * 1.3);
			r.fillStyle = col;
			r.save();
			r.translate(100 + Math.sin(a) * d, 100 - Math.cos(a) * d);
			r.rotate(Math.PI / 4);
			r.fillRect(-size, -size, size * 2, size * 2);
			r.restore();
		};
		for (const v of g.units)
			if (
				v.hp &&
				v !== p &&
				(!v.group || v.mark > g.t || (dist(p, v) < 65 && sees(p, v)))
			)
				dot(v, v.group ? "#ff5541" : cyan, v.group === 4 ? 10 : 6);
		for (const item of m.items)
			if (!item.taken && item.id > 0) dot(item, "white", 4);
		dot(q, orange, 8);
	}
}
