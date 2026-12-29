import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
	// config: true reads the Worker's settings from cloudflare.config.ts.
	plugins: [cloudflareTest({ config: true })],
	// The first test in each file also starts the Workers runtime, which can take several seconds.
	test: { testTimeout: 20_000 },
});
