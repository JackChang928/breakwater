import { icon } from "./icons";
import { input, type Game } from "./sim/game";
import { clamp } from "./sim/world";
export function el(id: string) {
	const node = document.getElementById(id);
	if (!node) throw Error(`Missing ${id}`);
	return node;
}
// The battlefield uses Pointer Events exclusively. Cancel Safari's parallel
// touch gestures here, without swallowing clicks on Start or Sound.
function protectBattlefield() {
	const options = { passive: false, capture: true };
	const viewport = window.visualViewport;
	const zoomed = () => (viewport?.scale ?? 1) > 1.01;
	const updateZoom = () => {
		document.documentElement.classList.toggle("zoomed", zoomed());
	};
	updateZoom();
	viewport?.addEventListener("resize", updateZoom);
	const preventZoom = (event: Event) => {
		if (event.cancelable && !zoomed()) event.preventDefault();
	};
	for (const node of [el("world"), el("pad"), el("buttons")]) {
		for (const type of ["touchstart", "touchmove", "touchend", "dblclick"])
			node.addEventListener(type, preventZoom, options);
	}
	// Two fingers may start on different controls. WebKit then sends
	// the combined gesture to a common ancestor instead of either button.
	for (const type of ["gesturestart", "gesturechange"])
		document.addEventListener(type, preventZoom, options);
}
const actions: [string, string, number, number][] = [
	["fire", "射擊", 0.74, 1.15],
	["boost", "推進", 2.05, 0.24],
	["heavy", "重炮", 0.06, 0.18],
	["blade", "格鬥", 1.05, 0.03],
	["lock", "換敵", 0.02, 2.41],
	["guard", "防禦", 2.13, 1.58],
	["rise", "躍升", -3.34, 0.19],
	["order", "協同", -3.29, 1.43],
	["use", "回收", 3.38, 0.52],
];
const mapping: Record<string, string> = {
	KeyW: "w",
	KeyS: "s",
	KeyA: "a",
	KeyD: "d",
	KeyR: "heavy",
	KeyQ: "lock",
	KeyF: "blade",
	KeyE: "use",
	Space: "rise",
	KeyC: "order",
	ShiftLeft: "boost",
	ShiftRight: "boost",
	AltLeft: "guard",
	AltRight: "guard",
};
export class Controls {
	held = new Map<number | string, string>();
	buffer = new Set<string>();
	look = new Map<number, { x: number; y: number; travel: number }>();
	constructor(get: () => Game) {
		protectBattlefield();
		for (const [key, label, x, y] of actions) {
			const b = document.createElement("button");
			b.dataset.key = key;
			b.id = key;
			b.innerHTML = `${icon(key)}<span>${label}</span>`;
			b.title = label;
			b.style[x < 0 ? "left" : "right"] = `calc(var(--u) * ${Math.abs(x)})`;
			b.style.bottom = `calc(var(--u) * ${y})`;
			el("buttons").append(b);
		}
		const press = (id: string | number, k: string) => {
			this.held.set(id, k);
			document.getElementById(k)?.classList.add("active");
			this.buffer.add(k);
			if (k === "order") get().order = (get().order + 1) % 3;
		};
		window.onkeydown = (e) => {
			const k = mapping[e.code];
			if (k) {
				e.preventDefault();
				if (!e.repeat) press(e.code, k);
			}
		};
		window.onkeyup = (e) => {
			document.getElementById(mapping[e.code])?.classList.remove("active");
			this.held.delete(e.code);
		};
		window.oncontextmenu = (e) => e.preventDefault();
		window.onpointerdown = (e) => {
			const node = (e.target as HTMLElement).closest<HTMLElement>(
				"[data-key],canvas",
			);
			if (!node) return;
			e.preventDefault();
			node.setPointerCapture(e.pointerId);
			const key = node.dataset.key;
			if (key) press(e.pointerId, key);
			else if (e.pointerType === "mouse" && e.button !== 1)
				press(e.pointerId, e.button === 2 ? "guard" : "fire");
			if (!key)
				this.look.set(e.pointerId, { x: e.clientX, y: e.clientY, travel: 0 });
			this.drag(e);
		};
		window.onpointermove = (e) => {
			const p = this.look.get(e.pointerId),
				g = get();
			if (p) {
				p.travel += e.clientX - p.x;
				if (g.p.target >= 0 && Math.abs(p.travel) > 34) {
					g.p.target = -1;
					g.pending = -1;
					g.acquire = 0;
					g.blocked = 0;
					g.freeUntil = g.t + 1.4;
				}
				if (g.p.target < 0) {
					g.yaw += (e.clientX - p.x) * 0.006;
					g.pitch = clamp(g.pitch + (e.clientY - p.y) * 0.032, -3, 5);
				}
				p.x = e.clientX;
				p.y = e.clientY;
			}
			this.drag(e);
		};
		const release = (e: PointerEvent) => {
			if (this.held.get(e.pointerId) === "move") this.center();
			document
				.getElementById(this.held.get(e.pointerId) ?? "")
				?.classList.remove("active");
			this.held.delete(e.pointerId);
			this.look.delete(e.pointerId);
		};
		window.onpointerup = release;
		window.onpointercancel = release;
		window.addEventListener("lostpointercapture", release);
	}
	dx = 0;
	dz = 0;
	center() {
		this.dx = this.dz = 0;
		el("stick").style.transform = "";
	}
	drag(e: PointerEvent) {
		if (this.held.get(e.pointerId) !== "move") return;
		const b = el("pad").getBoundingClientRect(),
			x = e.clientX - b.left - b.width / 2,
			z = e.clientY - b.top - b.height / 2,
			m = Math.max(Math.hypot(x, z), b.width * 0.33);
		this.dx = x / m;
		this.dz = z / m;
		el("stick").style.transform =
			"translate(" +
			this.dx * b.width * 0.31 +
			"px," +
			this.dz * b.width * 0.31 +
			"px)";
	}
	clear() {
		document.querySelectorAll(".active").forEach((b) => {
			b.classList.remove("active");
		});
		this.held.clear();
		this.look.clear();
		this.buffer.clear();
		this.center();
	}
	read() {
		const a = input(),
			k = new Set([...this.held.values(), ...this.buffer]);
		this.buffer.clear();
		a.keys = k;
		a.x = this.dx + Number(k.has("d")) - Number(k.has("a"));
		a.z = this.dz + Number(k.has("s")) - Number(k.has("w"));
		return a;
	}
}
