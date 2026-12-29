import { exports } from "cloudflare:workers";

const PROTOCOL_VERSION = "2026-07-28";

export interface ToolResult {
	isError?: boolean;
	content: { type: string; text: string }[];
	structuredContent?: Record<string, unknown>;
}

// Builds one MCP message for the Worker. There is no handshake in the 2026-07-28 spec,
// so every request says which protocol version and capabilities the client has.
export function mcpRequest(method: string, params: Record<string, unknown> = {}): Request<unknown, IncomingRequestCfProperties> {
	const headers = new Headers({
		host: "localhost",
		"content-type": "application/json",
		accept: "application/json, text/event-stream",
		"mcp-protocol-version": PROTOCOL_VERSION,
		"mcp-method": method,
	});
	const target = params.name ?? params.uri;
	if (typeof target === "string") headers.set("mcp-name", target);

	return new Request<unknown, IncomingRequestCfProperties>("http://localhost/mcp", {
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
}

export async function mcp<T>(method: string, params: Record<string, unknown> = {}): Promise<T> {
	const response = await exports.default.fetch(mcpRequest(method, params));
	const body = await response.text();
	// The server may answer with plain JSON or with an event stream ("data: {...}").
	const json = body.startsWith("{") ? body : body.match(/^data: (\{.*)$/m)?.[1];
	if (!json) throw new Error(`Unexpected reply (${response.status}): ${body}`);
	const message = JSON.parse(json) as { result?: T; error?: { code: number; message: string } };
	if (!message.result) throw new Error(`${message.error?.code}: ${message.error?.message}`);
	return message.result;
}

export function callTool(name: string, args: Record<string, unknown>) {
	return mcp<ToolResult>("tools/call", { name, arguments: args });
}
