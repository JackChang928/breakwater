import { loadKestrel } from "./render/kestrel";
import { Hud, clock } from "./hud";
import { Sound } from "./audio";
import { Game, type Intent } from "./sim/game";
import { dt } from "./sim/config";
import { Controls, el } from "./input";
import { View } from "./render/view";
async function run() {
	let g = new Game(),
		playing = false,
		last = 0,
		acc = 0,
		paused = false,
		lost = false;
	let slow = 0,
		frames = 0;
	const canvas = el("world") as HTMLCanvasElement,
		v = new View(canvas, g, await loadKestrel()),
		input = new Controls(() => g);
	const start = el("start") as HTMLButtonElement;
	const sound = new Sound(),
		hud = new Hud(sound);
	let bot: ((g: Game) => Intent) | undefined;
	if (import.meta.env.DEV) {
		const mode = new URLSearchParams(location.search).get("replay");
		if (mode) bot = (await import("../tests/pilot")).pilot(mode === "core");
		Object.assign(window, {
			read: () =>
				structuredClone({
					p: g.p,
					t: g.t,
					calls: v.renderer.info.render.calls,
					clips: v.player.actions.size,
					lower: v.player.lowerName,
					result: g.result,
					paused,
					mission: g.mission,
					phase: g.boss,
					units: g.units.map((u) => u.hp),
					ratio: v.ratio,
				}),
		});
	}
	start.disabled = false;
	start.textContent = "▶ 出擊";
	start.onclick = () => {
		try {
			sound.unlock();
		} catch {
			sound.muted = true;
		}
		if (lost) {
			location.reload();
			return;
		}
		document.body.classList.remove("result");
		if (g.result) {
			sound.stop();
			g = new Game();
			bot = undefined;
			v.fx.reset();
			acc = 0;
		}
		input.clear();
		sound.play("start");
		playing = true;
		paused = false;
		last = 0;
		el("panel").hidden = true;
	};
	function pause() {
		sound.stop();
		input.clear();
		last = 0;
		if (!playing) return;
		paused = true;
		el("panel").hidden = false;
		el("summary").textContent = "戰鬥暫停";
		start.textContent = "▶ 繼續";
	}
	window.onresize = () => {
		v.resize();
		input.clear();
		if (innerHeight > innerWidth) pause();
	};
	window.onblur = pause;
	document.onvisibilitychange = () => {
		if (document.hidden) pause();
	};
	canvas.addEventListener("webglcontextlost", (e) => {
		e.preventDefault();
		pause();
		lost = true;
		el("panel").hidden = false;
		el("summary").textContent = "繪圖中斷";
		start.textContent = "重新載入";
	});
	canvas.addEventListener("webglcontextrestored", () => {
		el("summary").textContent = "繪圖已恢復，請重新出擊";
	});
	function frame(now: number) {
		if (
			playing &&
			!paused &&
			innerWidth > innerHeight &&
			!document.hidden &&
			last &&
			!lost
		) {
			slow += now - last;
			if (++frames >= 60) {
				if (slow / frames > 36 && v.ratio > 0.75) {
					v.ratio = Math.max(0.75, v.ratio - 0.25);
					v.resize();
				}
				slow = 0;
				frames = 0;
			}
			acc +=
				import.meta.env.DEV && bot && location.search.includes("fast=1")
					? 0.5
					: Math.min(0.2, (now - last) / 1000);
			while (acc >= dt && !g.result) {
				const boost = g.p.boost;
				g.tick(bot ? bot(g) : input.read());
				if (g.p.boost && !boost) sound.play("boost");
				for (const e of g.events) {
					if (e.kind === "pulse" || e.kind === "cannon") v.flashes.push(e);
					else v.fx.add(e, g);
					sound.play(
						e.kind,
						e.source === 0 ||
							e.source === 9 ||
							e.kind === "confirm" ||
							e.kind === "crush"
							? 1
							: 0.3,
					);
				}
				acc -= dt;
			}
			sound.thrust(
				!g.result && (g.p.boost || g.p.act === "dash")
					? Math.hypot(g.p.vx, g.p.vz)
					: 0,
			);
			if (g.result) {
				document.body.classList.add("result");
				sound.play(g.p.hp && g.result === "成功" ? "win" : "fail");
				playing = false;
				input.clear();
				el("panel").hidden = false;
				start.textContent = "再出擊";
				el("summary").innerHTML =
					"<h2>任務" +
					g.result +
					"</h2>用時 " +
					clock(g.t) +
					"　擊倒 " +
					g.units.slice(3, 9).filter((u) => !u.hp).length +
					"　MA " +
					(g.units[9].hp ? "存活" : "擊破") +
					"<br>友軍 " +
					g.units.slice(1, 3).filter((u) => u.hp).length +
					"/2　回收 " +
					g.mission.count +
					" 件　" +
					g.mission.value +
					" CR<br>" +
					g.mission.items
						.filter((i) => i.taken)
						.map((i) => i.name)
						.join(" · ");
			}
		}
		last = now;
		if (!lost) {
			v.draw(g, Math.min(acc / dt, 1));
			hud.update(g, v.camera, now, playing);
		}
		requestAnimationFrame(frame);
	}
	frame(0);
}
run().catch((e) => {
	el("summary").textContent = String(e);
	console.error(e);
});
