import * as T from "three";
// Bake rigid pieces into a single vertex-coloured draw per joint.
const block = new T.BoxGeometry().toNonIndexed(),
	rod = new T.CylinderGeometry(0.5, 0.5, 1, 12).toNonIndexed();
const outline = [
	[-0.32, -0.5],
	[0.32, -0.5],
	[0.5, -0.29],
	[0.5, 0.29],
	[0.32, 0.5],
	[-0.32, 0.5],
	[-0.5, 0.29],
	[-0.5, -0.29],
];
function plate() {
	const pts: number[] = [];
	function point(i: number, j: number) {
		const [x, z] = outline[i % 8],
			s = [0.78, 1, 1, 0.74][j];
		pts.push(x * s, [-0.5, -0.35, 0.26, 0.5][j], z * s);
	}
	for (let i = 0; i < 8; i++) {
		for (let j = 0; j < 3; j++) {
			point(i, j);
			point(i, j + 1);
			point(i + 1, j);
			point(i + 1, j);
			point(i, j + 1);
			point(i + 1, j + 1);
		}
		if (i >= 1 && i < 7) {
			point(0, 0);
			point(i, 0);
			point(i + 1, 0);
			point(0, 3);
			point(i + 1, 3);
			point(i, 3);
		}
	}
	return new T.BufferGeometry().setAttribute(
		"position",
		new T.Float32BufferAttribute(pts, 3),
	);
}
const shell = plate();
export class Forge {
	pos: number[] = [];
	colors: number[] = [];
	part(
		c: number,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		rx = 0,
		rz = 0,
		ry = 0,
		g = shell,
	) {
		const a = g.attributes.position,
			v = new T.Vector3(),
			q = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")),
			color = new T.Color(c);
		for (let i = 0; i < a.count; i++) {
			v.fromBufferAttribute(a, i);
			v.set(v.x * w, v.y * h, v.z * d).applyQuaternion(q);
			this.pos.push(x + v.x, y + v.y, z + v.z);
			this.colors.push(color.r, color.g, color.b);
		}
	}
	box(
		c: number,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		rx = 0,
		rz = 0,
		ry = 0,
	) {
		this.part(c, x, y, z, w, h, d, rx, rz, ry, block);
	}
	cyl(
		c: number,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		rx = 0,
		rz = 0,
	) {
		this.part(c, x, y, z, w, h, w, rx, rz, 0, rod);
	}
	mesh(mat: T.Material = new T.MeshLambertMaterial({ vertexColors: true })) {
		const g = new T.BufferGeometry();
		g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
		g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
		g.computeVertexNormals();
		return new T.Mesh(g, mat);
	}
}
export function joint(parent: T.Object3D, name: string, x = 0, y = 0, z = 0) {
	const node = new T.Group();
	node.name = name;
	node.position.set(x, y, z);
	parent.add(node);
	return node;
}
