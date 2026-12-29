import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { registerNotePrompts } from "./prompts.ts";
import { registerNoteResources } from "./resources.ts";
import { registerNoteTools } from "./tools.ts";

// Runs once per request, so no two callers ever share a server.
function createServer(): McpServer {
	const server = new McpServer({ name: "learn-mcp-step-03", version: "1.0.0" });
	// Every note is also a resource, so a new or deleted note changes the resource list.
	registerNoteTools(server, () => handler.notify.resourcesChanged());
	registerNoteResources(server);
	registerNotePrompts(server);
	return server;
}

// Built once, when the Worker starts. It holds no notes, only the open listening connections.
const handler = createMcpHandler(createServer, { route: "/mcp" });

export default {
	fetch(request, env, ctx) {
		return handler(request, env, ctx);
	},
} satisfies ExportedHandler<Env>;
