import { expect, it } from "vitest";
import { callTool, mcp } from "./mcp.ts";

const textOf = async (name: string, args: Record<string, unknown>) =>
	(await callTool(name, args)).content[0]!.text;

const idIn = (text: string) => text.match(/note_[0-9a-z]{15}/)![0];

it("lists the four notes tools", async () => {
	const { tools } = await mcp<{ tools: { name: string }[] }>("tools/list");
	expect(tools.map((tool) => tool.name).sort()).toEqual([
		"create_note",
		"delete_note",
		"get_note",
		"list_notes",
	]);
});

it("saves a note, finds it by customer, reads it and deletes it", async () => {
	const text = "Called Ali, wants a price list on Friday";
	const id = idIn(await textOf("create_note", { customer: "Karachi Foods", text, kind: "call" }));

	// The search ignores capitals and accepts part of the name.
	expect(await textOf("list_notes", { customer: "karachi" })).toContain(id);
	expect(await textOf("get_note", { id })).toContain(text);

	expect(await textOf("delete_note", { id })).toContain("Deleted");
	expect(await textOf("get_note", { id })).toContain("No note");
	expect(await textOf("delete_note", { id })).toContain("No note");
});

it("lists newest first, a page at a time, without repeats", async () => {
	const ids: string[] = [];
	for (let i = 1; i <= 5; i++) {
		ids.push(idIn(await textOf("create_note", { customer: "Page Test", text: `Note ${i}` })));
		await new Promise((resolve) => setTimeout(resolve, 5));
	}

	const seen: string[] = [];
	let after: string | undefined;
	do {
		const page = await textOf("list_notes", { customer: "Page Test", limit: 2, after });
		seen.push(...[...page.matchAll(/^note_[0-9a-z]{15}/gm)].map((match) => match[0]));
		after = page.match(/after="(note_[0-9a-z]{15})"/)?.[1];
	} while (after);

	expect(seen).toEqual(ids.reverse());
});

it("shortens long notes in the list but keeps them whole in get_note", async () => {
	const text = "🚚".repeat(1000);
	const id = idIn(await textOf("create_note", { customer: "Long Test", text }));
	const list = await textOf("list_notes", { customer: "Long Test" });
	expect(list).toContain(`${"🚚".repeat(80)}…`);
	expect(list).not.toContain("🚚".repeat(81));
	expect(await textOf("get_note", { id })).toContain(text);
});

it.each([
	["create_note", { customer: "Karachi Foods" }],
	["create_note", { customer: "  ", text: "Hello" }],
	["create_note", { customer: "Karachi Foods", text: "x".repeat(2001) }],
	["create_note", { customer: "Karachi Foods", text: "Hello", kind: "lunch" }],
	["get_note", { id: "1" }],
	["delete_note", { id: "all" }],
	["list_notes", { limit: 500 }],
])("refuses bad input to %s: %j", async (name, args) => {
	expect((await callTool(name, args)).isError).toBe(true);
});
