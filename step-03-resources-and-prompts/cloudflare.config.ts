import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "learn-mcp-step-03",
		compatibilityDate: "2026-12-28",
		entrypoint,
		env: {
			// The learn-mcp-step-03-notes store. Local dev and tests use a private copy on your computer instead.
			NOTES: bindings.kv({ id: "d00e2889c4eb42f086d9d722837bdecc" }),
		},
		observability: {
			enabled: true,
			logs: { enabled: true },
		},
	},
});
