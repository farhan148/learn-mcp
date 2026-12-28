import { exports } from "cloudflare:workers";

const PROTOCOL_VERSION = "2026-07-28";

export interface ToolResult {
	isError?: boolean;
	content: { type: string; text: string }[];
	structuredContent?: Record<string, unknown>;
}

// Sends one MCP message to the Worker. There is no handshake in the 2026-07-28 spec,
// so every request says which protocol version and capabilities the client has.
export async function mcp<T>(method: string, params: Record<string, unknown> = {}): Promise<T> {
	const headers = new Headers({
		host: "localhost",
		"content-type": "application/json",
		accept: "application/json, text/event-stream",
		"mcp-protocol-version": PROTOCOL_VERSION,
		"mcp-method": method,
	});
	if (typeof params.name === "string") headers.set("mcp-name", params.name);

	const response = await exports.default.fetch("http://localhost/mcp", {
		method: "POST",
		headers,
		body: JSON.stringify({
			jsonrpc: "2.0",
			id: 1,
			method,
			params: {
				...params,
				_meta: {
					"io.modelcontextprotocol/protocolVersion": PROTOCOL_VERSION,
					"io.modelcontextprotocol/clientCapabilities": {},
				},
			},
		}),
	});

	const body = await response.text();
	// The server may answer with plain JSON or with an event stream ("data: {...}").
	const json = body.startsWith("{") ? body : body.match(/^data: (\{.*)$/m)?.[1];
	if (!json) throw new Error(`Unexpected reply (${response.status}): ${body}`);
	const message = JSON.parse(json) as { result?: T; error?: { message: string } };
	if (!message.result) throw new Error(`${response.status}: ${message.error?.message}`);
	return message.result;
}

export function callTool(name: string, args: Record<string, unknown>) {
	return mcp<ToolResult>("tools/call", { name, arguments: args });
}
