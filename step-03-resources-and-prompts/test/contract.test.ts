import { expect, it } from "vitest";
import { callTool, mcp } from "./mcp.ts";

interface ToolInfo {
	name: string;
	title?: string;
	outputSchema?: object;
	annotations?: Record<string, boolean>;
}

it("labels each tool with what it can change", async () => {
	const { tools } = await mcp<{ tools: ToolInfo[] }>("tools/list");
	const labels = Object.fromEntries(tools.map((tool) => [tool.name, tool.annotations]));
	expect(labels.list_notes).toMatchObject({ readOnlyHint: true });
	expect(labels.get_note).toMatchObject({ readOnlyHint: true });
	expect(labels.create_note).toMatchObject({ readOnlyHint: false, destructiveHint: false });
	expect(labels.delete_note).toMatchObject({ readOnlyHint: false, destructiveHint: true });
	for (const tool of tools) {
		expect(tool.title).toBeTruthy();
		expect(tool.outputSchema).toBeDefined();
	}
});

it("sends only simple patterns, which every client's regex engine can read", async () => {
	const { tools } = await mcp<{ tools: ToolInfo[] }>("tools/list");
	const patterns = [...JSON.stringify(tools).matchAll(/"pattern":("(?:[^"\\]|\\.)*")/g)].map(
		(match) => JSON.parse(match[1]!) as string,
	);
	expect(new Set(patterns)).toEqual(new Set(["^note_[0-9a-z]{15}$"]));
});

it("returns the same facts as text and as structured data", async () => {
	const input = { customer: "Lahore Traders", text: "Met Sara about winter stock", kind: "meeting" };
	const created = await callTool("create_note", input);
	expect(created.structuredContent).toMatchObject(input);
	const id = String(created.structuredContent!.id);
	expect(created.content[0]!.text).toContain(id);

	const listed = await callTool("list_notes", { customer: "Lahore" });
	expect(listed.structuredContent).toEqual({
		notes: [expect.objectContaining({ id, customer: input.customer, preview: input.text })],
	});

	const read = await callTool("get_note", { id });
	expect(read.structuredContent).toEqual(created.structuredContent);
	expect(read.content[0]!.text).toContain(input.text);

	const deleted = await callTool("delete_note", { id });
	expect(deleted.structuredContent).toEqual({ deletedId: id });
});
