import { createExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, expect, it, vi } from "vitest";
import worker from "../src/index.ts";
import { callTool, mcp, mcpRequest } from "./mcp.ts";

afterEach(() => vi.restoreAllMocks());

interface Resource {
	uri: string;
	name: string;
	mimeType: string;
}

const MISSING = "note://note_000000000000000";

async function createNote(customer: string, text: string): Promise<string> {
	const saved = await callTool("create_note", { customer, text, kind: "call" });
	return String(saved.structuredContent!.id);
}

it("offers one address pattern that covers every note", async () => {
	const { resourceTemplates } = await mcp<{ resourceTemplates: { uriTemplate: string }[] }>(
		"resources/templates/list",
	);
	expect(resourceTemplates.map((template) => template.uriTemplate)).toEqual(["note://{id}"]);
});

it("lists a note under a name a person would recognise, and reads its text", async () => {
	const id = await createNote("Karachi Foods", "Ali wants a price list ☕");
	const { resources } = await mcp<{ resources: Resource[] }>("resources/list");
	const listed = resources.find((resource) => resource.uri === `note://${id}`);
	expect(listed?.name).toMatch(/^Karachi Foods, call, \d{4}-\d{2}-\d{2}$/);

	const read = await mcp<Record<string, unknown>>("resources/read", { uri: `note://${id}` });
	expect(read.contents).toEqual([
		{ uri: `note://${id}`, mimeType: "text/plain", text: "Ali wants a price list ☕" },
	]);
	expect(read).toMatchObject({ ttlMs: 0, cacheScope: "private" });
});

it("stops offering a deleted note", async () => {
	const id = await createNote("Lahore Traders", "Old news");
	await callTool("delete_note", { id });
	const { resources } = await mcp<{ resources: Resource[] }>("resources/list");
	expect(resources.map((resource) => resource.uri)).not.toContain(`note://${id}`);
	await expect(mcp("resources/read", { uri: `note://${id}` })).rejects.toThrow("-32602");
});

it.each([MISSING, "note://Karachi", "file:///etc/passwd"])("answers not found for %s", async (uri) => {
	await expect(mcp("resources/read", { uri })).rejects.toThrow("-32602");
});

it.each([
	["resources/list", {}, "list"],
	["resources/read", { uri: MISSING }, "get"],
] as const)("%s hides the technical reason when storage fails", async (method, params, kvMethod) => {
	vi.spyOn(env.NOTES, kvMethod).mockRejectedValue(new Error("internal detail"));
	const log = vi.spyOn(console, "error").mockImplementation(() => {});
	await expect(mcp(method, params)).rejects.toThrow(/^-32603: The notes can't be read right now/);
	expect(log).toHaveBeenCalledOnce();
});

it("tells listening apps when a note is created or deleted, and only then", async () => {
	// Calls the Worker's code directly. Workers doesn't let one request read another's stream,
	// so a test can't hold a connection open while it makes other calls the usual way.
	const send = (method: string, params: Record<string, unknown>) =>
		worker.fetch(mcpRequest(method, params), env, createExecutionContext());
	const call = async (name: string, args: Record<string, unknown>) =>
		(await send("tools/call", { name, arguments: args })).text();

	const response = await send("subscriptions/listen", {
		notifications: { resourcesListChanged: true },
	});
	const reader = response.body!.getReader();
	const decoder = new TextDecoder();
	let received = "";
	const waitFor = async (method: string, times: number) => {
		while (received.split(`"${method}"`).length - 1 < times) {
			const { value, done } = await reader.read();
			if (done) throw new Error(`Stream ended early: ${received}`);
			received += decoder.decode(value, { stream: true });
		}
	};
	await waitFor("notifications/subscriptions/acknowledged", 1);

	await call("delete_note", { id: "note_000000000000000" }); // Nothing to delete.
	const saved = await call("create_note", { customer: "Karachi Foods", text: "Hello" });
	await call("delete_note", { id: saved.match(/note_[0-9a-z]{15}/)![0] });
	await waitFor("notifications/resources/list_changed", 2);
	await reader.cancel();

	expect(received.split('"notifications/resources/list_changed"')).toHaveLength(3);
});
