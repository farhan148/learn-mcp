import { env } from "cloudflare:workers";
import { afterEach, expect, it, vi } from "vitest";
import { callTool } from "./mcp.ts";

afterEach(() => vi.restoreAllMocks());

const MISSING_ID = "note_000000000000000";

// Every message must tell the model what to do next, not just what went wrong.
it.each([
	["get_note", { id: MISSING_ID }, "Use list_notes"],
	["delete_note", { id: MISSING_ID }, "Use list_notes"],
	["get_note", { id: "Karachi Foods" }, "Use list_notes"],
	["delete_note", {}, "Use list_notes"],
	["create_note", { text: "Hello" }, "Give the customer's company name"],
	["create_note", { customer: " ", text: "Hello" }, "Give the customer's company name"],
	["create_note", { customer: "Karachi\nFoods", text: "Hello" }, "Use a single line of text"],
	["create_note", { customer: "Karachi Foods" }, "Give the text of the note"],
	["create_note", { customer: "Karachi Foods", text: "x".repeat(2001) }, "split it into several notes"],
	["create_note", { customer: "Karachi Foods", text: "Hello", kind: "lunch" }, '"call"|"meeting"|"email"|"other"'],
	["list_notes", { limit: 500 }, "<=20"],
])("%s explains how to recover", async (name, args, advice) => {
	const result = await callTool(name, args);
	expect(result.isError).toBe(true);
	expect(result.content[0]!.text).toContain(advice);
});

it("treats an empty list as a normal answer, with a suggestion", async () => {
	const result = await callTool("list_notes", { customer: "Nobody Ltd" });
	expect(result.isError).toBeFalsy();
	expect(result.structuredContent).toEqual({ notes: [] });
	expect(result.content[0]!.text).toContain("shorter part of the name");
});

it.each([
	["list_notes", {}, "list", "Try again"],
	["get_note", { id: MISSING_ID }, "get", "Try again"],
	["create_note", { customer: "Karachi Foods", text: "Hello" }, "put", "check list_notes before saving it again"],
	["delete_note", { id: MISSING_ID }, "get", "deleting the same note twice is safe"],
] as const)("%s hides the technical reason when storage fails", async (name, args, method, advice) => {
	vi.spyOn(env.NOTES, method).mockRejectedValue(new Error("internal detail"));
	const log = vi.spyOn(console, "error").mockImplementation(() => {});

	const result = await callTool(name, args);
	expect(result.isError).toBe(true);
	expect(result.content[0]!.text).toContain(advice);
	expect(result.content[0]!.text).not.toContain("internal detail");
	expect(log).toHaveBeenCalledOnce();
});
