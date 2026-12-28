import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { registerNoteTools } from "./tools.ts";

// Runs once per request, so no two callers ever share a server.
function createServer() {
	const server = new McpServer({ name: "learn-mcp-step-02", version: "1.0.0" });
	registerNoteTools(server);
	return server;
}

// Built once, when the Worker starts. It holds no request data.
const handler = createMcpHandler(createServer, { route: "/mcp" });

export default {
	fetch(request, env, ctx) {
		return handler(request, env, ctx);
	},
} satisfies ExportedHandler<Env>;
