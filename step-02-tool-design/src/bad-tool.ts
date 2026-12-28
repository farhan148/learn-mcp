import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { createNote } from "./notes.ts";

// A DELIBERATELY BAD version of create_note, kept to compare with the good one in tools.ts.
// index.ts never registers it, so it isn't on the live server. See TOOL-COMPARISON.md.
export function registerBadTool(server: McpServer) {
	server.registerTool("save", { inputSchema: z.object({ data: z.unknown() }) }, async ({ data }) => {
		await createNote({ customer: "unknown", kind: "other", text: String(data) });
		return { content: [{ type: "text", text: "ok" }] };
	});
}
