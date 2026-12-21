export const dt = 1 / 60;
export const fcs = {
	range: 65,
	track: 75,
	cone: (50 * Math.PI) / 180,
	delay: 0.15,
	grace: 0.8,
	lead: 0.72,
	switchPolicy: "angle-distance-id",
	assist: "auto",
};
export const drive = {
	speed: 9,
	boost: 23,
	peak: 35,
	ignition: 6,
	ramp: 0.12,
	burst: 0.25,
	cruise: 0.55,
	minimum: 0.19,
	coast: 0.35,
	capacity: 100,
	drain: 28,
	jump: 15,
	height: 8,
	regen: 35,
	delay: 0.45,
	cancel: 12,
	gravity: 32,
};
export const arms = {
	fire: {
		wind: 0.16,
		active: 0,
		end: 0.48,
		damage: 70,
		speed: 95,
		range: 75,
		mag: 6,
		reload: 2.2,
	},
	heavy: {
		wind: 0.45,
		active: 0,
		end: 1.15,
		damage: 145,
		speed: 55,
		range: 75,
		radius: 6,
		cd: 5,
	},
	blade: { wind: 0.22, active: 0.15, end: 0.79, damage: 90 },
	combo: { wind: 0.32, active: 0.18, end: 1.05, damage: 115 },
};
export const guard = {
	cone: (55 * Math.PI) / 180,
	factor: 0.25,
	cost: 10,
	wind: 0.1,
	end: 0.2,
};
function spec(
	cost: number,
	hp: number,
	speed: number,
	role: string,
	reach: number,
	pace: number,
	power: number,
	scale = 1,
	boost = speed * 2.25,
	energy = 100,
) {
	return { cost, hp, speed, role, reach, pace, power, scale, boost, energy };
}
export const types = {
	Kestrel: spec(
		2500,
		900,
		drive.speed,
		"pilot",
		0,
		0,
		1,
		1,
		drive.boost,
		drive.capacity,
	),
	Bulwark: spec(2000, 1150, 7, "tank", 18, 1.55, 0.54, 1.13),
	Wisp: spec(1500, 650, 11, "wing", 29, 1.65, 0.46, 0.89),
	Skirmisher: spec(1500, 550, 6, "patrol", 22, 2, 0.5, 0.94),
	Striker: spec(2500, 850, 9, "rush", 4, 1.4, 0.75),
	Scout: spec(1000, 450, 10, "sniper", 32, 1.8, 0.43, 0.85),
	Defender: spec(3000, 1200, 6, "tank", 16, 1.7, 0.65, 1.15),
	Gunner: spec(2000, 750, 7, "gun", 35, 1.65, 0.73),
	Leviathan: spec(0, 2700, 2, "boss", 35, 0, 1, 2.6),
};
export type Kind = keyof typeof types;
export const roster: [Kind, number, number, number][] = [
	["Kestrel", 0, -82, 68],
	["Bulwark", 0, -90, 57],
	["Wisp", 0, -71, 58],
	["Skirmisher", 1, -86, 11],
	["Skirmisher", 1, -72, 7],
	["Striker", 2, -11, -11],
	["Scout", 2, 9, -24],
	["Defender", 3, 36, -60],
	["Gunner", 3, 54, -65],
	["Leviathan", 4, 78, -21],
];
export function valid(costs: number[]) {
	return (
		costs.length >= 2 &&
		costs.length <= 4 &&
		costs.every((c) => Number.isInteger(c) && c > 0) &&
		costs.reduce((a, b) => a + b, 0) <= 6000
	);
}
export const data = { x: 0, z: 4 },
	exit = { x: 84, z: 68 };
export const walls = [
	[-102, 39, 10, 24, 9],
	[-62, 37, 16, 8, 7],
	[-52, 14, 11, 20, 11],
	[-97, -12, 20, 8, 7],
	[-79, -37, 18, 12, 13],
	[-42, -39, 14, 32, 10],
	[-41, 67, 11, 24, 8],
	[-26, 32, 22, 9, 6],
	[-24, -2, 8, 18, 9],
	[-10, -50, 14, 17, 16],
	[8, 43, 12, 16, 11],
	[18, 11, 9, 14, 6],
	[22, -30, 10, 13, 13],
	[25, -76, 12, 13, 9],
	[70, -75, 13, 16, 15],
	[44, 26, 15, 18, 11],
	[47, -11, 7, 7, 15],
	[60, -40, 7, 7, 15],
	[90, -49, 7, 7, 15],
	[85, 8, 7, 7, 15],
	[104, -2, 9, 22, 10],
	[64, 45, 13, 9, 6],
].map(([x, z, w, d, h]) => ({ x, z, w, d, h }));

export const chase = {
	range: 28,
	far: 20,
	cost: 14,
	farCost: 23,
	speed: 34,
	timeout: 1,
	turn: 2.8,
	reach: 4,
	arc: Math.PI * 0.31,
};
