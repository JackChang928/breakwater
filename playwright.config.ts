import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
	testDir: "tests/e2e",
	timeout: 180000,
	workers: 1,
	use: { baseURL: "http://127.0.0.1:5190", actionTimeout: 18000 },
	webServer: {
		command: "npm run dev -- --host 127.0.0.1 --port 5190 --strictPort",
		url: "http://127.0.0.1:5190",
	},
	projects: [
		{
			name: "desktop",
			use: {
				browserName: "chromium",
				viewport: { width: 1100, height: 576 },
				launchOptions: { args: ["--enable-unsafe-swiftshader"] },
			},
		},
		{
			name: "touch",
			use: {
				...devices["iPhone 13 landscape"],
				browserName: "chromium",
				deviceScaleFactor: 1,
				launchOptions: { args: ["--enable-unsafe-swiftshader"] },
			},
		},
		{
			name: "webkit",
			use: {
				...devices["iPhone 13 landscape"],
				browserName: "webkit",
				deviceScaleFactor: 1,
				launchOptions: {
					executablePath:
						process.env.WEBKIT_EXECUTABLE ||
						(existsSync(".local-webkit/lib")
							? resolve("scripts/webkit-jammy.sh")
							: undefined),
				},
			},
		},
	],
});
