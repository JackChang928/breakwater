// Serve only the built game to peers on the selected home /24 network.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const ip = process.argv[2];
if (!/^192\.168\.\d{1,3}\.\d{1,3}$/.test(ip))
	throw Error("Expected home LAN address");
const subnet = ip.slice(0, ip.lastIndexOf(".") + 1);
const root = path.resolve(__dirname, "../dist");
const mime = {
	".glb": "model/gltf-binary",
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".css": "text/css",
	".png": "image/png",
	".json": "application/json",
	".webmanifest": "application/manifest+json",
	".txt": "text/plain",
};
const files = new Map();
for (const file of fs.readdirSync(root, { recursive: true })) {
	const type = mime[path.extname(file)];
	if (type)
		files.set(`/${file.split(path.sep).join("/")}`, {
			type,
			data: fs.readFileSync(path.join(root, file)),
		});
}
http
	.createServer((req, res) => {
		if (!req.socket.remoteAddress.startsWith(subnet))
			return res.writeHead(403).end();
		if (req.method !== "GET" && req.method !== "HEAD")
			return res.writeHead(405).end();
		const key = req.url.split("?")[0];
		const asset = files.get(key === "/" ? "/index.html" : key);
		if (!asset) return res.writeHead(404).end();
		res.writeHead(200, {
			"Content-Type": asset.type,
			"Content-Length": asset.data.length,
			"Cache-Control": "no-store",
		});
		res.end(asset.data);
	})
	.listen(Number(process.argv[3] || 4173), ip);
