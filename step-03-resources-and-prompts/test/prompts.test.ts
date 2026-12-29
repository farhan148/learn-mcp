import { expect, it } from "vitest";
import { mcp } from "./mcp.ts";

interface PromptResult {
	messages: { role: string; content: { type: string; text: string } }[];
}

async function summarize(args: Record<string, unknown>): Promise<string> {
	const { messages } = await mcp<PromptResult>("prompts/get", {
		name: "summarize_notes",
		arguments: args,
	});
	expect(messages).toHaveLength(1);
	expect(messages[0]!.role).toBe("user");
	return messages[0]!.content.text;
}

it("offers one prompt with an optional tag", async () => {
	const { prompts } = await mcp<{
		prompts: { name: string; description: string; arguments: { name: string; required?: boolean }[] }[];
	}>("prompts/list");
	expect(prompts.map((prompt) => prompt.name)).toEqual(["summarize_notes"]);
	expect(prompts[0]!.arguments.map((argument) => argument.name)).toEqual(["tag"]);
	expect(prompts[0]!.arguments[0]!.required).toBeFalsy();
	expect(prompts[0]!.description).toContain("call, meeting, email, other, or empty for all notes");
});

it("only names tools and addresses that this server really has", async () => {
	const text = await summarize({});
	const { tools } = await mcp<{ tools: { name: string }[] }>("tools/list");
	const { resourceTemplates } = await mcp<{ resourceTemplates: { uriTemplate: string }[] }>(
		"resources/templates/list",
	);
	const named = text.match(/\b[a-z]+_notes?\b/g)!;
	expect(new Set(named)).toEqual(new Set(["list_notes", "get_note"]));
	for (const name of named) expect(tools.map((tool) => tool.name)).toContain(name);
	expect(text).toContain(resourceTemplates[0]!.uriTemplate);
});

it("covers the last 7 days", async () => {
	const since = Date.parse((await summarize({})).match(/since (\S+)/)![1]!);
	const days = (Date.now() - since) / (24 * 60 * 60 * 1000);
	expect(days).toBeCloseTo(7, 2);
});

it("limits the summary to the tag, and treats an empty tag as all notes", async () => {
	expect(await summarize({ tag: "meeting" })).toContain('of the kind "meeting"');
	expect(await summarize({ tag: "" })).not.toContain("of the kind");
	expect(await summarize({})).not.toContain("of the kind");
});

it("refuses an unknown tag and says which ones exist", async () => {
	await expect(summarize({ tag: "lunch" })).rejects.toThrow(/-32602: .*call, meeting, email, other/);
});
