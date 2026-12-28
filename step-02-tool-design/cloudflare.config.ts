import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "learn-mcp-step-02",
		compatibilityDate: "2026-12-27",
		entrypoint,
		env: {
			// The learn-mcp-step-02-notes store. Local dev and tests use a private copy on your computer instead.
			NOTES: bindings.kv({ id: "03cdab69826b49fa954dca6494cc82ef" }),
		},
		observability: {
			enabled: true,
			logs: { enabled: true },
		},
	},
});
