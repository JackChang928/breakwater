const notes: Record<string, number[]> = {
	dash: [125, 490, 0.36],
	confirm: [185, 65, 0.09],
	crush: [165, 37, 0.34],
	boost: [85, 270, 0.45],
	rise: [125, 520, 0.32],
	land: [91, 30, 0.18],
	pulse: [850, 91, 0.14],
	cannon: [440, 32, 0.43],
	slash: [1350, 120, 0.21],
	block: [360, 1100, 0.18],
	impact: [125, 33, 0.21],
	alarm: [410, 930, 0.63],
	blast: [251, 37, 0.51],
	wreck: [135, 25, 0.68],
	pickup: [586, 1172, 0.29],
	win: [392, 1568, 0.81],
	fail: [220, 55, 0.88],
	cancel: [710, 1400, 0.09],
	start: [235, 940, 0.31],
};
export class Sound {
	ctx?: AudioContext;
	muted = false;
	active = new Set<OscillatorNode>();
	unlock() {
		this.ctx ??= new AudioContext();
		void this.ctx.resume();
	}
	engine?: { osc: OscillatorNode; gain: GainNode };
	thrust(speed: number) {
		const c = this.ctx;
		if (!c || this.muted) return;
		if (!speed) {
			const motor = this.engine;
			if (motor) {
				motor.gain.gain.setTargetAtTime(0, c.currentTime, 0.035);
				motor.osc.stop(c.currentTime + 0.18);
				this.engine = undefined;
			}
			return;
		}
		if (!this.engine) {
			const osc = c.createOscillator(),
				gain = c.createGain();
			osc.type = "triangle";
			gain.gain.value = 0;
			osc.connect(gain).connect(c.destination);
			osc.onended = () => {
				osc.disconnect();
				gain.disconnect();
			};
			osc.start();
			this.engine = { osc, gain };
		}
		this.engine.osc.frequency.setTargetAtTime(
			54 + speed * 2.4,
			c.currentTime,
			0.032,
		);
		this.engine.gain.gain.setTargetAtTime(
			0.025 + speed * 0.0014,
			c.currentTime,
			0.028,
		);
	}
	stop() {
		this.engine?.osc.stop();
		this.engine = undefined;
		for (const n of this.active) n.stop();
		this.active.clear();
	}
	play(kind: string, volume = 1) {
		const c = this.ctx,
			n = notes[kind];
		if (!c || !n || this.muted || this.active.size > 15) return;
		const osc = c.createOscillator(),
			gain = c.createGain(),
			t = c.currentTime;
		osc.type = n[1] > n[0] ? "sine" : "sawtooth";
		osc.frequency.setValueAtTime(n[0], t);
		osc.frequency.exponentialRampToValueAtTime(n[1], t + n[2]);
		gain.gain.setValueAtTime(0.0001, t);
		gain.gain.exponentialRampToValueAtTime(0.09 * volume, t + 0.008);
		gain.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
		osc.connect(gain).connect(c.destination);
		osc.start();
		osc.stop(t + n[2]);
		this.active.add(osc);
		osc.onended = () => {
			osc.disconnect();
			gain.disconnect();
			this.active.delete(osc);
		};
	}
}
